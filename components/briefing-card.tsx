"use client";

// The rendered investor briefing — the payoff screen. A premium one-page
// document: dark header, small-caps section labels, monospaced metrics, amber
// risks, green-tinted verdict. Print-friendly via the `print-area` class
// targeted by globals.css @media print.

import { useState } from "react";
import { Printer, Share2 } from "lucide-react";
import type { BriefingOutput } from "@/lib/types";
import { MetricChip } from "@/components/metric-chip";
import { RiskBadge } from "@/components/risk-badge";
import { ShareToast } from "@/components/share-toast";

const MODEL = "claude-sonnet-4-6";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 text-[9px] font-semibold uppercase tracking-[0.1em] text-text-muted">
      {children}
    </h2>
  );
}

function MetaPill({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-[5px] border border-white/10 bg-white/[0.06] px-2 py-1 text-[9px] text-[#aab4d4]">
      {children}
    </span>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function BriefingCard({ briefing }: { briefing: BriefingOutput }) {
  const { company, snapshot, market, risks, verdict, meta } = briefing;
  const [showToast, setShowToast] = useState(false);

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShowToast(true);
    } catch {
      // Clipboard blocked (e.g. insecure context); silently ignore.
    }
  }

  return (
    <>
      <article className="print-area animate-pp-fade-up overflow-hidden rounded-xl border border-border bg-card-bg shadow-[0_1px_3px_rgba(20,30,60,0.05)]">
        {/* Dark header */}
        <header className="bg-hero-bg p-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[16px] font-bold text-hero-text">
              {company.name}
            </h1>
            <span className="rounded-[5px] bg-[rgba(100,116,240,0.16)] px-[7px] py-[3px] text-[9px] uppercase tracking-[0.08em] text-[#8b97e8]">
              {company.stage}
            </span>
          </div>
          <p className="mt-1.5 mb-3.5 text-[10px] text-hero-muted">
            {company.tagline}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <MetaPill>Founded {company.founded}</MetaPill>
            <MetaPill>{company.headquarters}</MetaPill>
            <MetaPill>{company.industry}</MetaPill>
            {company.website && <MetaPill>{company.website}</MetaPill>}
          </div>
        </header>

        {/* White body */}
        <div className="p-5">
          {/* Snapshot */}
          <section>
            <SectionLabel>Snapshot</SectionLabel>
            <p className="text-[11px] leading-[1.6] text-[#3a4159]">
              {snapshot.description}
            </p>
          </section>

          {/* Key metrics */}
          {snapshot.keyMetrics.length > 0 && (
            <section className="mt-5">
              <SectionLabel>Key Metrics</SectionLabel>
              <div className="grid grid-cols-3 gap-2.5">
                {snapshot.keyMetrics.map((m, i) => (
                  <MetricChip key={i} label={m.label} value={m.value} />
                ))}
              </div>
            </section>
          )}

          {/* Recent news */}
          {snapshot.recentNews.length > 0 && (
            <section className="mt-5">
              <SectionLabel>Recent News</SectionLabel>
              <ul className="space-y-2">
                {snapshot.recentNews.map((n, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="shrink-0 whitespace-nowrap font-mono text-[9px] text-text-muted">
                      {n.date}
                    </span>
                    <span className="text-[11px] leading-[1.45] text-[#3a4159]">
                      {n.headline}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Market */}
          {market && (
            <section className="mt-5">
              <SectionLabel>Market</SectionLabel>
              <p className="text-[11px] leading-[1.6] text-[#3a4159]">
                {market.position}
              </p>
              <dl className="mt-3 space-y-2.5">
                {market.tam && (
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-2.5">
                    <dt className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.08em] text-text-muted sm:w-[88px]">
                      TAM
                    </dt>
                    <dd className="text-[11px] leading-[1.45] text-[#3a4159]">
                      {market.tam}
                    </dd>
                  </div>
                )}
                {market.competitors.length > 0 && (
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-2.5">
                    <dt className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.08em] text-text-muted sm:w-[88px]">
                      Competitors
                    </dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {market.competitors.map((c, i) => (
                        <span
                          key={i}
                          className="rounded-full border border-border bg-page-bg px-2 py-0.5 text-[9px] font-medium text-text-secondary"
                        >
                          {c}
                        </span>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          {/* Risks */}
          {risks.length > 0 && (
            <section className="mt-5">
              <SectionLabel>Risks</SectionLabel>
              <div className="space-y-2">
                {risks.map((r, i) => (
                  <RiskBadge key={i} label={r.label} description={r.description} />
                ))}
              </div>
            </section>
          )}

          {/* Investor verdict */}
          <section className="mt-5">
            <SectionLabel>Investor Verdict</SectionLabel>
            <div className="rounded-lg border border-verdict-border bg-verdict-bg px-3.5 py-3.5">
              <p className="mb-2.5 text-[11px] leading-[1.6] text-verdict-text">
                {verdict.summary}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {verdict.watchMetrics.map((w, i) => (
                  <span
                    key={i}
                    className="rounded-full border border-verdict-border bg-card-bg px-[9px] py-1 text-[9px] font-medium text-verdict-green"
                  >
                    {w}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Footer / provenance */}
        <footer className="flex items-center justify-between gap-4 border-t border-footer-border px-5 py-3">
          <p className="font-mono text-[9px] text-text-muted">
            {meta.sourcesConsulted} sources · {MODEL} ·{" "}
            {formatDate(meta.generatedAt)}
          </p>
          <div className="no-print flex gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print briefing"
              className="inline-flex items-center gap-1.5 rounded-[7px] border border-border bg-card-bg px-[11px] py-1.5 text-[11px] font-medium text-text-secondary transition hover:bg-page-bg hover:text-text-primary"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" /> Print
            </button>
            <button
              type="button"
              onClick={share}
              aria-label="Copy share link"
              className="inline-flex items-center gap-1.5 rounded-[7px] border border-border bg-card-bg px-[11px] py-1.5 text-[11px] font-medium text-text-secondary transition hover:bg-page-bg hover:text-text-primary"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share
            </button>
          </div>
        </footer>
      </article>

      {showToast && <ShareToast onDone={() => setShowToast(false)} />}
    </>
  );
}
