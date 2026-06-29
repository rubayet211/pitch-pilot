// A single risk item, styled amber to read as caution without alarm.

export function RiskBadge({
  label,
  description,
}: {
  label: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
      <div className="text-sm font-semibold text-amber-900">{label}</div>
      <div className="mt-1 text-sm leading-relaxed text-amber-800/90">
        {description}
      </div>
    </div>
  );
}
