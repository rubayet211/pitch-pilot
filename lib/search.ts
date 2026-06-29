// Tavily web-search wrapper. Returns the raw evidence the AI reasons over.
// We keep this thin and provider-specific so lib/ai.ts stays agnostic about
// where the source material came from.

import type { SearchResult } from "@/lib/types";

const TAVILY_ENDPOINT = "https://api.tavily.com/search";

// Fetch the top web results for a company. The query is biased toward the
// facts an investor briefing needs (funding, revenue, headcount, recent news).
export async function searchCompanyData(
  companyName: string,
): Promise<SearchResult[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) throw new Error("TAVILY_API_KEY is not set");

  const res = await fetch(TAVILY_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      query: `${companyName} company funding revenue employees news 2025 2026`,
      search_depth: "advanced",
      max_results: 8,
    }),
  });

  if (!res.ok) {
    throw new Error(`Tavily search failed: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as {
    results?: { title: string; url: string; content: string }[];
  };

  return (data.results ?? []).map((r) => ({
    title: r.title,
    url: r.url,
    content: r.content,
  }));
}
