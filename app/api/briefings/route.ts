// POST /api/briefings  — create a briefing request (fast path)
// GET  /api/briefings  — list recent COMPLETED briefings (GSI2)
//
// The POST does the minimum: validate, write a PENDING row, fire the worker,
// return the requestId. It never blocks on AI or search work.

import { type NextRequest } from "next/server";
import {
  createBriefingRequest,
  getRecentBriefings,
} from "@/lib/dynamodb";

const NAME_RE = /^[a-zA-Z0-9 .,&'-]{2,100}$/;

export async function POST(request: NextRequest) {
  let body: { companyName?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const companyName =
    typeof body.companyName === "string" ? body.companyName.trim() : "";

  if (!NAME_RE.test(companyName)) {
    return Response.json(
      { error: "companyName must be 2-100 chars, letters/numbers/basic punctuation only" },
      { status: 400 },
    );
  }

  try {
    const requestId = await createBriefingRequest(companyName);

    // Fire-and-forget the background worker. We intentionally do NOT await:
    // the user gets their requestId immediately and polls for the result.
    // The worker runs as a separate request on the same deployment origin.
    const origin = request.nextUrl.origin;
    void fetch(`${origin}/api/process`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, companyName }),
    }).catch((err) => {
      // A failed dispatch must not crash the response; the row stays PENDING
      // and can be retried. Surface it in logs only.
      console.error("Failed to dispatch /api/process:", err);
    });

    return Response.json({ requestId }, { status: 201 });
  } catch (err) {
    console.error("Failed to create briefing request:", err);
    return Response.json(
      { error: "Could not create briefing request" },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const recent = await getRecentBriefings(10);
    return Response.json({ briefings: recent });
  } catch (err) {
    console.error("Failed to list recent briefings:", err);
    return Response.json(
      { error: "Could not list briefings" },
      { status: 500 },
    );
  }
}
