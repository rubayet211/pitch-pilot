// GET /api/briefings/[requestId] — the poll endpoint.
// Returns the current row so the client can advance its state machine.

import { getBriefingByRequestId } from "@/lib/dynamodb";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/briefings/[requestId]">,
) {
  const { requestId } = await ctx.params;

  try {
    const record = await getBriefingByRequestId(requestId);
    if (!record) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    return Response.json(record);
  } catch (err) {
    console.error("Failed to fetch briefing:", err);
    return Response.json(
      { error: "Could not fetch briefing" },
      { status: 500 },
    );
  }
}
