// A single risk item, styled amber to read as caution without alarm. The
// "⚠ " prefix on the label is a deliberate non-color cue so the risk reads as
// a warning even when color is unavailable.

export function RiskBadge({
  label,
  description,
}: {
  label: string;
  description: string;
}) {
  return (
    <div className="flex gap-[9px] rounded-lg border border-risk-border bg-risk-bg px-3 py-2.5">
      <span
        className="mt-1 h-[7px] w-[7px] shrink-0 rounded-full bg-risk-amber"
        aria-hidden="true"
      />
      <p className="text-[10.5px] leading-[1.5] text-[#6f6438]">
        <span className="font-semibold text-risk-text">{"⚠ "}{label}</span>
        {" — "}
        {description}
      </p>
    </div>
  );
}
