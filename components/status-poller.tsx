"use client";

// Client-side state machine that drives the result page. It polls the row
// every 2s and renders the matching view:
//   PENDING / PROCESSING -> progress card + skeleton
//   COMPLETED            -> the briefing card
//   FAILED / 404         -> error with retry
// Polling stops as soon as the row reaches a terminal state. A 60s client-side
// timeout surfaces a friendly message if work never settles.

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import type { BriefingOutput, BriefingRecord } from "@/lib/types";
import { BriefingCard } from "@/components/briefing-card";
import { BriefingSkeleton } from "@/components/briefing-skeleton";
import { createBriefing } from "@/lib/create-briefing";

const POLL_MS = 2000;
const TIMEOUT_MS = 60000;

const STAGES = [
  "Searching the web…",
  "Reading 8 sources…",
  "Extracting key metrics…",
  "Assessing risks…",
  "Writing the verdict…",
];

const HINTS = ["Stripe", "Anthropic", "Notion"];

export function StatusPoller({
  requestId,
  companyName,
}: {
  requestId: string;
  companyName: string;
}) {
  const [record, setRecord] = useState<BriefingRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTimeout = useCallback(() => setTimedOut(true), []);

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

  // 404
  if (notFound) {
    return (
      <ErrorState
        companyName={companyName}
        title="Briefing not found"
        body="We couldn't find this briefing. It may have expired — try generating a fresh one."
      />
    );
  }

  // FAILED — surface the worker's stored cause when present, otherwise fall
  // back to the common "not enough public data" explanation.
  if (record?.status === "FAILED") {
    return (
      <ErrorState
        companyName={companyName}
        title="Couldn't generate briefing"
        body={
          record.errorMessage?.trim() ||
          "We couldn't find enough public data for this company. Try a larger or better-known company."
        }
      />
    );
  }

  // Timed out while still loading
  if (timedOut && record?.status !== "COMPLETED") {
    return (
      <ErrorState
        companyName={companyName}
        title="This is taking longer than usual"
        body="The briefing is still being generated. You can keep waiting, or try again in a moment."
      />
    );
  }

  // COMPLETED
  if (record?.status === "COMPLETED") {
    let briefing: BriefingOutput | null = null;
    try {
      briefing = record.briefingData
        ? (JSON.parse(record.briefingData) as BriefingOutput)
        : null;
    } catch {
      briefing = null;
    }

    if (!briefing) {
      return (
        <ErrorState
          companyName={companyName}
          title="Couldn't generate briefing"
          body="The briefing data was corrupted. Please try generating it again."
        />
      );
    }

    return <BriefingCard briefing={briefing} />;
  }

  // PENDING / PROCESSING / not yet loaded
  return <LoadingState onTimeout={handleTimeout} />;
}

function LoadingState({ onTimeout }: { onTimeout: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const sec = setInterval(() => setElapsed((e) => e + 1), 1000);
    const st = setInterval(
      () => setStage((s) => Math.min(s + 1, STAGES.length - 1)),
      3000,
    );
    const to = setTimeout(onTimeout, TIMEOUT_MS);
    return () => {
      clearInterval(sec);
      clearInterval(st);
      clearTimeout(to);
    };
  }, [onTimeout]);

  return (
    <>
      <div className="mb-4 rounded-xl border border-border bg-card-bg p-5">
        <div className="flex items-center gap-3">
          <span
            className="h-[18px] w-[18px] shrink-0 animate-pp-spin rounded-full border-2 border-footer-border border-t-accent"
            aria-hidden="true"
          />
          <div className="flex-1" aria-live="polite">
            <div className="text-[13px] font-semibold text-text-primary">
              {STAGES[stage]}
            </div>
            <div className="mt-0.5 text-[11px] text-[#8a93b0]">
              Scanning 8 sources
            </div>
          </div>
          <span className="rounded-full bg-[rgba(100,116,240,0.1)] px-2.5 py-1 font-mono text-[11px] text-accent">
            {elapsed}s
          </span>
        </div>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-footer-border">
          <div className="h-full animate-pp-progress rounded-full bg-accent" />
        </div>
      </div>

      <BriefingSkeleton />
    </>
  );
}

function ErrorState({
  companyName,
  title,
  body,
}: {
  companyName: string;
  title: string;
  body: string;
}) {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  async function regenerate(name: string) {
    const target = name.trim();
    if (target.length < 2 || retrying) return;
    setRetrying(true);
    try {
      const requestId = await createBriefing(target);
      router.push(`/briefing/${requestId}`);
    } catch {
      setRetrying(false);
    }
  }

  return (
    <div
      role="alert"
      className="mx-auto w-full max-w-[360px] rounded-xl border border-border bg-card-bg px-8 py-9 text-center"
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#fff1f2]">
        <AlertCircle className="h-5 w-5 text-danger" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-[13px] font-semibold text-text-primary">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-[280px] text-[11px] leading-[1.55] text-[#8a93b0]">
        {body}
      </p>

      {companyName && (
        <button
          type="button"
          onClick={() => regenerate(companyName)}
          disabled={retrying}
          className="mx-auto mt-5 inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-[9px] text-[12px] font-medium text-white transition hover:brightness-110 disabled:opacity-70"
        >
          {retrying ? (
            <Loader2 className="h-3.5 w-3.5 animate-pp-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Try again
        </button>
      )}

      <p className="mt-[18px] text-[11px] text-text-muted">
        or try:{" "}
        {HINTS.map((h, i) => (
          <span key={h}>
            {i > 0 && " · "}
            <button
              type="button"
              onClick={() => regenerate(h)}
              disabled={retrying}
              className="text-accent hover:underline disabled:opacity-70"
            >
              {h}
            </button>
          </span>
        ))}
      </p>
    </div>
  );
}
