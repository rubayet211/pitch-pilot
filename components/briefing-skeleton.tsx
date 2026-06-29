// Loading placeholder shaped like the real briefing. Showing the final
// structure (rather than a spinner) makes the wait feel intentional and
// previews where the data will land.

function Bar({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-slate-200 ${className}`} />;
}

export function BriefingSkeleton({ label }: { label: string }) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-4 text-center text-sm font-medium text-slate-500">
        {label}
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Header */}
        <div className="border-b border-slate-100 p-6">
          <Bar className="h-7 w-1/2" />
          <Bar className="mt-3 h-4 w-3/4" />
          <Bar className="mt-3 h-3 w-2/3" />
        </div>
        {/* Body sections */}
        {[0, 1, 2].map((i) => (
          <div key={i} className="border-b border-slate-100 p-6">
            <Bar className="h-3 w-24" />
            <Bar className="mt-3 h-4 w-full" />
            <Bar className="mt-2 h-4 w-5/6" />
            {i === 0 && (
              <div className="mt-4 grid grid-cols-3 gap-3">
                <Bar className="h-16" />
                <Bar className="h-16" />
                <Bar className="h-16" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
