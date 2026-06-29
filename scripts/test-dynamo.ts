/**
 * Smoke test for the DynamoDB layer: create → read → update → read → delete.
 * Requires a live table and valid AWS creds in the environment.
 *
 * Table schema (provision before running):
 *   PK: requestId (S)
 *   GSI1 "companySlug-createdAt-index": GSI1PK (S) / GSI1SK (S)
 *   GSI2 "status-createdAt-index":      GSI2PK (S) / GSI2SK (S)
 *   TTL attribute: ttl
 *
 * Run: pnpm dlx tsx scripts/test-dynamo.ts
 */
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import {
  createBriefingRequest,
  getBriefingByRequestId,
  updateBriefingStatus,
} from "../lib/dynamodb";

const TABLE = process.env.DYNAMODB_TABLE_NAME ?? "pitchpilot-briefings";

async function main() {
  const id = await createBriefingRequest("Test Co");
  console.error("created", id);

  const a = await getBriefingByRequestId(id);
  console.error("read (PENDING):", a?.status, "ttl set:", Boolean(a?.ttl));

  await updateBriefingStatus(id, "COMPLETED", {
    briefingData: JSON.stringify({ ok: true }),
    processingTimeMs: 1234,
  });
  const b = await getBriefingByRequestId(id);
  console.error("read (COMPLETED):", b?.status, "data set:", Boolean(b?.briefingData));

  const doc = DynamoDBDocumentClient.from(
    new DynamoDBClient({ region: process.env.AWS_REGION }),
  );
  await doc.send(new DeleteCommand({ TableName: TABLE, Key: { requestId: id } }));
  console.error("deleted", id);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
