"use client";

// Transient confirmation that the share link was copied. Auto-dismisses after
// 3 seconds via the onDone callback supplied by the parent.

import { useEffect } from "react";
import { Check } from "lucide-react";

export function ShareToast({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      role="status"
      className="fixed bottom-7 left-1/2 z-50 flex -translate-x-1/2 animate-pp-toast-in items-center gap-2.5 rounded-lg bg-text-primary px-4 py-[11px] shadow-[0_8px_24px_rgba(7,13,26,0.35)]"
    >
      <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-verdict-green">
        <Check className="h-3 w-3 text-white" strokeWidth={3} aria-hidden="true" />
      </span>
      <span className="text-[12px] font-medium text-[#f4f5fb]">
        Link copied to clipboard
      </span>
    </div>
  );
}
