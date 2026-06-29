// Loading placeholder shaped like the real briefing card. Showing the final
// structure (rather than a bare spinner) makes the wait feel intentional and
// previews where the data will land. Pure presentational server component —
// the live status/progress lives in StatusPoller's loading view above it.

export function BriefingSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card-bg">
      {/* Dark header placeholder */}
      <div className="bg-hero-bg px-5 py-[18px]">
        <div className="h-3.5 w-[45%] animate-pp-pulse rounded bg-white/[0.12]" />
        <div
          className="mt-2.5 h-2 w-[65%] animate-pp-pulse rounded bg-white/[0.07]"
          style={{ animationDelay: "0.2s" }}
        />
      </div>

      {/* Body */}
      <div className="p-5">
        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[52px] animate-pp-pulse rounded-lg bg-metric-bg"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
        <div className="mt-4 space-y-2.5">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-10 animate-pp-pulse rounded-lg border border-risk-border bg-risk-bg"
              style={{ animationDelay: `${0.3 + i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
