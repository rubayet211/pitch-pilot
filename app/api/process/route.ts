// POST /api/process — the background worker.
//
// This is the slow path, decoupled from the user request. It owns the
// PROCESSING -> COMPLETED|FAILED transition. Callers fire-and-forget, so the
// response value is irrelevant to them; what matters is the DynamoDB row it
// leaves behind. Every failure is captured onto the row as FAILED + message
// so the frontend can show a real error instead of hanging on PENDING.

import { updateBriefingStatus } from "@/lib/dynamodb";
import { searchCompanyData } from "@/lib/search";
import { generateBriefing } from "@/lib/ai";

// Vercel Pro permits long-running functions; the AI step can take tens of
// seconds. Set generously so a slow generation is not killed mid-flight.
export const maxDuration = 60;

export async function POST(request: Request) {
  let body: { requestId?: string; companyName?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { requestId, companyName } = body;
  if (!requestId || !companyName) {
    return Response.json(
      { error: "requestId and companyName are required" },
      { status: 400 },
    );
  }

  const startedAt = Date.now();
  try {
    await updateBriefingStatus(requestId, "PROCESSING");

    const results = await searchCompanyData(companyName);
    const briefing = await generateBriefing(companyName, results);

    await updateBriefingStatus(requestId, "COMPLETED", {
      briefingData: JSON.stringify(briefing),
      processingTimeMs: Date.now() - startedAt,
    });

    return Response.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`Processing failed for ${requestId}:`, err);
    await updateBriefingStatus(requestId, "FAILED", {
      errorMessage: message,
    }).catch((e) => console.error("Also failed to mark FAILED:", e));
    return Response.json({ ok: false }, { status: 200 });
  }
}
