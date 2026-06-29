"use client";

// The landing hero. A single dark, focused surface: nothing competes with
// the input. Submits a company name, gets a requestId back, and routes to the
// result page where polling takes over.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search } from "lucide-react";
import { createBriefing } from "@/lib/create-briefing";

const EXAMPLES = ["Stripe", "Anthropic", "Linear", "Notion"];

const TRUST = ["Live web data", "No login needed", "Print-ready PDF"];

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
      const requestId = await createBriefing(companyName);
      router.push(`/briefing/${requestId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-[760px] flex-1 flex-col items-center justify-center bg-hero-bg px-6 py-16">
      <div className="w-full max-w-[480px]">
        {/* Eyebrow */}
        <div className="flex items-center justify-center gap-3">
          <span className="h-px w-6 bg-hero-muted/50" aria-hidden="true" />
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-hero-muted">
            AI intelligence layer
          </span>
        </div>

        {/* Headline */}
        <h1 className="mt-6 text-balance text-center text-[31px] font-semibold leading-tight tracking-[-0.01em] text-hero-text">
          Investor briefings in <span className="text-accent">30 seconds</span>{" "}
          flat
        </h1>
        <p className="mx-auto mt-4 max-w-[440px] text-pretty text-center text-[13px] leading-relaxed text-hero-sub">
          Type any company name. Get a structured one-page briefing built from
          live web data — no login, no subscription.
        </p>

        {/* Search box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="mt-7"
        >
          <div className="flex h-12 items-center gap-2.5 rounded-[10px] border border-input-border bg-input-bg pl-4 pr-1.5 transition focus-within:border-accent focus-within:shadow-[0_0_0_3px_rgba(100,116,240,0.25)]">
            <Search className="h-4 w-4 shrink-0 text-hero-muted" aria-hidden="true" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Stripe, Notion, Figma"
              aria-label="Company name"
              disabled={submitting}
              className="h-full flex-1 bg-transparent text-[14px] text-hero-text outline-none placeholder:text-hero-muted disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-accent px-3.5 text-[13px] font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-80"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-pp-spin" />
                  Generating…
                </>
              ) : (
                <>
                  Generate <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <p role="alert" className="mt-2 text-[12px] text-danger">
            {error}
          </p>
        )}

        {/* Example chips */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setName(ex)}
              disabled={submitting}
              className="rounded-full border border-[rgba(100,116,240,0.3)] bg-[rgba(100,116,240,0.1)] px-3 py-1.5 text-[12px] text-[#aab4d4] transition hover:border-[rgba(100,116,240,0.55)] hover:bg-[rgba(100,116,240,0.2)] hover:text-hero-text disabled:opacity-60"
            >
              {ex}
            </button>
          ))}
        </div>

        {/* Trust row */}
        <div className="mt-[38px] flex flex-wrap items-center justify-center gap-x-[18px] gap-y-2">
          {TRUST.map((t) => (
            <span
              key={t}
              className="flex items-center gap-1.5 text-[11px] text-[#4a5878]"
            >
              <span
                className="h-1 w-1 rounded-full bg-[#4a5878]"
                aria-hidden="true"
              />
              {t}
            </span>
          ))}
        </div>
      </div>
    </main>
  );
}
