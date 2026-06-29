// A single key metric (value + label) rendered as a compact stat cell.
// Monospaced value reads as a precise figure; tiny uppercase label below.

export function MetricChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-metric-bg px-3 py-[11px]">
      <div className="font-mono text-[13px] font-medium leading-tight text-text-primary">
        {value}
      </div>
      <div className="mt-1 text-[8px] uppercase tracking-[0.06em] text-text-muted">
        {label}
      </div>
    </div>
  );
}
