// DynamoDB access layer for PitchPilot.
//
// DynamoDB is not used here as a passive store — it is the coordination point
// of an async, event-driven pipeline. A request row moves through
// PENDING -> PROCESSING -> COMPLETED|FAILED, and the frontend polls the row
// until it settles. The GSIs let us answer real product questions cheaply
// (latest briefing per company, all in-flight work) without table scans.

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import type { BriefingRecord, BriefingStatus } from "@/lib/types";
import { slugifyCompany } from "@/lib/utils";

// The client is created once at module scope. In serverless runtimes the
// module is cached across warm invocations, so we pay the connection setup
// cost once per container rather than once per request.
const client = new DynamoDBClient({ region: process.env.AWS_REGION });
const doc = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

const TABLE = process.env.DYNAMODB_TABLE_NAME ?? "pitchpilot-briefings";
const GSI1 = "companySlug-createdAt-index";
const GSI2 = "status-createdAt-index";
const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

// Write a PENDING row and return its requestId. This is the fast path the
// user-facing POST waits on — a single atomic Put, no AI work inline.
export async function createBriefingRequest(companyName: string): Promise<string> {
  const requestId = crypto.randomUUID();
  const now = new Date().toISOString();
  const companySlug = slugifyCompany(companyName);

  const record: BriefingRecord = {
    requestId,
    companyName,
    companySlug,
    status: "PENDING",
    createdAt: now,
    updatedAt: now,
    ttl: Math.floor(Date.now() / 1000) + TTL_SECONDS,
    GSI1PK: companySlug,
    GSI1SK: now,
    GSI2PK: "PENDING",
    GSI2SK: now,
  };

  await doc.send(new PutCommand({ TableName: TABLE, Item: record }));
  return requestId;
}

// Transition a row's status and optionally attach result/error fields.
// When the status changes we also rewrite GSI2PK so the status index stays
// consistent — querying for PROCESSING rows must not surface stale PENDING ones.
export async function updateBriefingStatus(
  requestId: string,
  status: BriefingStatus,
  data?: Partial<
    Pick<BriefingRecord, "briefingData" | "errorMessage" | "processingTimeMs">
  >,
): Promise<void> {
  const now = new Date().toISOString();

  const names: Record<string, string> = {
    "#status": "status",
    "#updatedAt": "updatedAt",
    "#g2pk": "GSI2PK",
  };
  const values: Record<string, unknown> = {
    ":status": status,
    ":updatedAt": now,
    ":g2pk": status,
  };
  const sets = ["#status = :status", "#updatedAt = :updatedAt", "#g2pk = :g2pk"];

  if (data?.briefingData !== undefined) {
    names["#briefingData"] = "briefingData";
    values[":briefingData"] = data.briefingData;
    sets.push("#briefingData = :briefingData");
  }
  if (data?.errorMessage !== undefined) {
    names["#errorMessage"] = "errorMessage";
    values[":errorMessage"] = data.errorMessage;
    sets.push("#errorMessage = :errorMessage");
  }
  if (data?.processingTimeMs !== undefined) {
    names["#processingTimeMs"] = "processingTimeMs";
    values[":processingTimeMs"] = data.processingTimeMs;
    sets.push("#processingTimeMs = :processingTimeMs");
  }

  await doc.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: { requestId },
      UpdateExpression: `SET ${sets.join(", ")}`,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
    }),
  );
}

// Point read by primary key — the poll path. Returns null on miss.
export async function getBriefingByRequestId(
  requestId: string,
): Promise<BriefingRecord | null> {
  const res = await doc.send(
    new GetCommand({ TableName: TABLE, Key: { requestId } }),
  );
  return (res.Item as BriefingRecord | undefined) ?? null;
}

// All briefings for a company, newest first, via GSI1. Used to detect that a
// company already has a recent briefing before kicking off new work.
export async function getBriefingsByCompany(
  companySlug: string,
): Promise<BriefingRecord[]> {
  const res = await doc.send(
    new QueryCommand({
      TableName: TABLE,
      IndexName: GSI1,
      KeyConditionExpression: "GSI1PK = :slug",
      ExpressionAttributeValues: { ":slug": companySlug },
      ScanIndexForward: false, // newest first
    }),
  );
  return (res.Items as BriefingRecord[] | undefined) ?? [];
}

// Recent COMPLETED briefings via GSI2, newest first. Powers the
// "recently generated" feed and demo-time monitoring.
export async function getRecentBriefings(limit = 10): Promise<BriefingRecord[]> {
  const res = await doc.send(
    new QueryCommand({
      TableName: TABLE,
      IndexName: GSI2,
      KeyConditionExpression: "GSI2PK = :status",
      ExpressionAttributeValues: { ":status": "COMPLETED" },
      ScanIndexForward: false,
      Limit: limit,
    }),
  );
  return (res.Items as BriefingRecord[] | undefined) ?? [];
}
