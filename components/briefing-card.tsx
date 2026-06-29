"use client";

// The rendered investor briefing — the payoff screen. Styled as a premium
// one-page financial document: white card, small-caps section headers,
// bold metrics, amber risks, green-tinted verdict. Print-friendly via the
// `print-area` class targeted by globals.css @media print.

import { Printer, Share2, AlertTriangle } from "lucide-react";
import type { BriefingOutput } from "@/lib/types";
import { MetricChip } from "@/components/metric-chip";
import { RiskBadge } from "@/components/risk-badge";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
      {children}
    </h2>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
      {children}
    </span>
  );
}

export function BriefingCard({
  briefing,
  processingTimeMs,
}: {
  briefing: BriefingOutput;
  processingTimeMs?: number;
}) {
  const { company, snapshot, market, risks, verdict, meta } = briefing;

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${company.name} — briefing`, url });
      } catch {
        // user dismissed the share sheet; nothing to do
      }
    } else {
      await navigator.clipboard.writeText(url);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <article className="print-area overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Header */}
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 p-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {company.name}
            </h1>
            <p className="mt-1 text-slate-600">{company.tagline}</p>
            <p className="mt-3 text-xs text-slate-500">
              Founded: {company.founded} &nbsp;·&nbsp; HQ: {company.headquarters}
              &nbsp;·&nbsp;{" "}
              <a
                href={
                  company.website?.startsWith("http")
                    ? company.website
                    : `https://${company.website}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-slate-300 hover:text-slate-700"
              >
                {company.website}
              </a>
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
              {company.stage}
            </span>
            <span className="text-xs font-medium text-slate-500">
              {company.industry}
            </span>
          </div>
        </header>

        {/* Snapshot */}
        <section className="border-b border-slate-100 p-6">
          <SectionLabel>Snapshot</SectionLabel>
          <p className="text-sm leading-relaxed text-slate-700">
            {snapshot.description}
          </p>
          {snapshot.keyMetrics.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {snapshot.keyMetrics.map((m, i) => (
                <MetricChip key={i} label={m.label} value={m.value} />
              ))}
            </div>
          )}
        </section>

        {/* Recent news */}
        {snapshot.recentNews.length > 0 && (
          <section className="border-b border-slate-100 p-6">
            <SectionLabel>Recent News</SectionLabel>
            <ul className="space-y-2">
              {snapshot.recentNews.map((n, i) => (
                <li key={i} className="flex gap-2 text-sm text-slate-700">
                  <span className="text-slate-300">·</span>
                  <span className="flex-1">{n.headline}</span>
                  <span className="shrink-0 text-xs text-slate-400">
                    {n.date}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Market */}
        <section className="border-b border-slate-100 p-6">
          <SectionLabel>Market Position</SectionLabel>
          <p className="text-sm leading-relaxed text-slate-700">
            {market.position}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">
              Competitors:
            </span>
            {market.competitors.map((c, i) => (
              <Pill key={i}>{c}</Pill>
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-700">
            <span className="font-semibold">TAM:</span> {market.tam}
          </p>
        </section>

        {/* Risks */}
        <section className="border-b border-slate-100 p-6">
          <div className="mb-3 flex items-center justify-between">
            <SectionLabel>Risks</SectionLabel>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <div className="space-y-2">
            {risks.map((r, i) => (
              <RiskBadge key={i} label={r.label} description={r.description} />
            ))}
          </div>
        </section>

        {/* Verdict */}
        <section className="border-b border-slate-100 bg-emerald-50/60 p-6">
          <SectionLabel>Verdict</SectionLabel>
          <p className="text-sm leading-relaxed text-slate-800">
            {verdict.summary}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-emerald-700">Watch:</span>
            {verdict.watchMetrics.map((w, i) => (
              <span
                key={i}
                className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800"
              >
                {w}
              </span>
            ))}
          </div>
        </section>

        {/* Footer / provenance */}
        <footer className="flex items-center justify-between gap-4 p-6">
          <p className="text-xs text-slate-400">
            {typeof processingTimeMs === "number" &&
              `Generated in ${(processingTimeMs / 1000).toFixed(1)}s · `}
            Based on {meta.sourcesConsulted} sources · {meta.confidenceNote}
          </p>
          <div className="no-print flex gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
            <button
              onClick={share}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Share2 className="h-3.5 w-3.5" /> Share
            </button>
          </div>
        </footer>
      </article>
    </div>
  );
}
