// Claude briefing generator. Turns raw search snippets into a strict
// BriefingOutput JSON object. We constrain the model hard — system prompt
// forbids prose, the schema is inlined, and we validate the parse before
// trusting it — because the whole render pipeline depends on this shape.

import Anthropic from "@anthropic-ai/sdk";
import type { BriefingOutput, SearchResult } from "@/lib/types";

const MODEL = "claude-sonnet-4-6";

// Created once at module scope; reused across warm invocations.
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT =
  "You are a financial analyst generating structured investor briefings. " +
  "You must respond with ONLY valid JSON matching the provided schema. " +
  "No markdown, no code fences, no explanation, no preamble.";

const SCHEMA = `interface BriefingOutput {
  company: { name: string; tagline: string; founded: string; headquarters: string; website: string; industry: string; stage: string; };
  snapshot: { description: string; keyMetrics: { label: string; value: string }[]; recentNews: { headline: string; date: string }[]; };
  market: { position: string; competitors: string[]; tam: string; };
  risks: { label: string; description: string }[];
  verdict: { summary: string; watchMetrics: string[]; };
  meta: { generatedAt: string; sourcesConsulted: number; confidenceNote: string; };
}`;

export async function generateBriefing(
  companyName: string,
  searchResults: SearchResult[],
): Promise<BriefingOutput> {
  const sources = searchResults
    .map(
      (r, i) => `[${i + 1}] ${r.title}\n${r.url}\n${r.content}`,
    )
    .join("\n\n");

  const userPrompt = `Schema (respond with an object matching this exactly):
${SCHEMA}

Web search results for "${companyName}":
${sources}

Generate a complete investor briefing for ${companyName} using the search data above.
Provide 3-5 keyMetrics, 2-3 recentNews items, 3-4 competitors, exactly 3 risks, and 2-3 watchMetrics.
Set meta.sourcesConsulted to ${searchResults.length} and meta.generatedAt to the current ISO 8601 timestamp.
Return ONLY the JSON object.`;

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4000,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt }],
  });

  const block = message.content[0];
  if (!block || block.type !== "text") {
    throw new Error("Claude returned no text content");
  }

  const briefing = parseBriefing(block.text);
  validateBriefing(briefing);
  return briefing;
}

// The model is instructed to return bare JSON, but defensively strip any
// stray code fence before parsing.
function parseBriefing(raw: string): BriefingOutput {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");
  try {
    return JSON.parse(cleaned) as BriefingOutput;
  } catch {
    throw new Error("Claude response was not valid JSON");
  }
}

// Fail loudly if a required branch of the schema is missing — better a clean
// FAILED row than a half-rendered briefing.
function validateBriefing(b: BriefingOutput): void {
  const ok =
    b?.company?.name &&
    b?.snapshot?.description &&
    Array.isArray(b?.snapshot?.keyMetrics) &&
    Array.isArray(b?.snapshot?.recentNews) &&
    b?.market?.position &&
    Array.isArray(b?.market?.competitors) &&
    Array.isArray(b?.risks) &&
    b?.verdict?.summary &&
    Array.isArray(b?.verdict?.watchMetrics) &&
    b?.meta;
  if (!ok) {
    throw new Error("Claude response missing required briefing fields");
  }
}
