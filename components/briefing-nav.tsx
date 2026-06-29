"use client";

// Persistent header on the result page. The center search field starts a fresh
// generation for a different company; the right button returns to the landing
// page to start over.

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { createBriefing } from "@/lib/create-briefing";

export function BriefingNav() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const companyName = name.trim();
    if (companyName.length < 2 || submitting) return;
    setSubmitting(true);
    try {
      const requestId = await createBriefing(companyName);
      setName("");
      router.push(`/briefing/${requestId}`);
    } catch {
      setSubmitting(false);
    }
  }

  return (
    <nav className="sticky top-0 z-20 flex h-11 items-center justify-between gap-4 border-b border-border bg-nav-bg px-4">
      <Link
        href="/"
        className="shrink-0 text-[13px] font-semibold text-text-primary"
      >
        Pitch<span className="text-accent">Pilot</span>
      </Link>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="hidden w-full max-w-[340px] sm:block"
      >
        <div className="flex h-7 items-center gap-2 rounded-[7px] border border-border bg-page-bg px-2.5 transition focus-within:border-accent">
          {submitting ? (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-pp-spin text-text-muted" />
          ) : (
            <Search
              className="h-3.5 w-3.5 shrink-0 text-text-muted"
              aria-hidden="true"
            />
          )}
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Research another company…"
            aria-label="Research another company"
            disabled={submitting}
            className="h-full w-full bg-transparent text-[12px] text-text-primary outline-none placeholder:text-text-muted disabled:opacity-60"
          />
        </div>
      </form>

      <Link
        href="/"
        className="shrink-0 rounded-[7px] border border-border px-[11px] py-[5px] text-[12px] text-text-secondary transition hover:bg-page-bg hover:text-text-primary"
      >
        ← New briefing
      </Link>
    </nav>
  );
}
