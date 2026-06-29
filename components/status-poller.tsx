"use client";

// Client-side state machine that drives the result page. It polls the row
// every 2s and renders the matching view:
//   PENDING    -> skeleton, "Finding company data…"
//   PROCESSING -> skeleton, "Generating briefing…"
//   COMPLETED  -> the briefing card
//   FAILED     -> error with retry
// Polling stops as soon as the row reaches a terminal state.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import type { BriefingOutput, BriefingRecord } from "@/lib/types";
import { BriefingCard } from "@/components/briefing-card";
import { BriefingSkeleton } from "@/components/briefing-skeleton";

const POLL_MS = 2000;

export function StatusPoller({ requestId }: { requestId: string }) {
  const [record, setRecord] = useState<BriefingRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch(`/api/briefings/${requestId}`, {
          cache: "no-store",
        });
        if (res.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        const data = (await res.json()) as BriefingRecord;
        if (cancelled) return;
        setRecord(data);

        // Keep polling only while work is in flight.
        if (data.status === "PENDING" || data.status === "PROCESSING") {
          timer.current = setTimeout(poll, POLL_MS);
        }
      } catch {
        if (!cancelled) timer.current = setTimeout(poll, POLL_MS);
      }
    }

    poll();
    return () => {
      cancelled = true;
      if (timer.current) clearTimeout(timer.current);
    };
  }, [requestId]);

  if (notFound) {
    return <ErrorState message="This briefing could not be found." />;
  }

  if (!record || record.status === "PENDING") {
    return <BriefingSkeleton label="Finding company data…" />;
  }

  if (record.status === "PROCESSING") {
    return <BriefingSkeleton label="Generating briefing…" />;
  }

  if (record.status === "FAILED") {
    return (
      <ErrorState
        message={record.errorMessage ?? "Briefing generation failed."}
      />
    );
  }

  // COMPLETED
  let briefing: BriefingOutput | null = null;
  try {
    briefing = record.briefingData
      ? (JSON.parse(record.briefingData) as BriefingOutput)
      : null;
  } catch {
    briefing = null;
  }

  if (!briefing) {
    return <ErrorState message="Briefing data was corrupted." />;
  }

  return (
    <BriefingCard
      briefing={briefing}
      processingTimeMs={record.processingTimeMs}
    />
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="mx-auto w-full max-w-md text-center">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
        <p className="mt-4 text-sm text-slate-700">{message}</p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700"
        >
          Try Again
        </Link>
      </div>
    </div>
  );
}
