"use client";

// The landing input. Submits a company name, gets a requestId back, and
// routes to the result page where polling takes over.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";

const EXAMPLES = ["Stripe", "Anthropic", "Linear"];

export function SearchHero() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const companyName = name.trim();
    if (companyName.length < 2) {
      setError("Enter at least 2 characters.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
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
      router.push(`/briefing/${requestId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex flex-col gap-3"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter a company name — e.g. Stripe, OpenAI, Notion"
          disabled={submitting}
          className="w-full rounded-xl border border-white/15 bg-white/5 px-5 py-4 text-base text-white placeholder:text-slate-500 outline-none transition focus:border-white/40 focus:bg-white/10 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-4 text-base font-semibold text-slate-900 transition hover:bg-slate-200 disabled:opacity-70"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" /> Starting…
            </>
          ) : (
            <>
              Generate Briefing <ArrowRight className="h-5 w-5" />
            </>
          )}
        </button>
      </form>

      {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
        <span>✦ Powered by live web data</span>
        <span>✦ Structured for investors</span>
        <span>✦ Free to try</span>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => setName(ex)}
            disabled={submitting}
            className="rounded-full border border-white/15 px-4 py-1.5 text-sm text-slate-300 transition hover:border-white/40 hover:text-white disabled:opacity-60"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
