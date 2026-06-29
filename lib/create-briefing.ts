// Client-side helper that kicks off a briefing generation. Posts the company
// name and returns the new requestId so the caller can route to the result
// page where polling takes over. Shared by the hero, the nav search, and the
// error-state retry button so the request shape stays consistent.

export async function createBriefing(companyName: string): Promise<string> {
  const res = await fetch("/api/briefings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ companyName }),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Something went wrong.");
  }

  const { requestId } = (await res.json()) as { requestId: string };
  return requestId;
}
