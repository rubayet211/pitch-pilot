// Result page. A thin server component that hands the requestId to the
// client-side poller — all the live state lives there.

import Link from "next/link";
import { StatusPoller } from "@/components/status-poller";

export default async function BriefingPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const { requestId } = await params;

  return (
    <main className="min-h-dvh bg-slate-100 px-6 py-10">
      <div className="mx-auto mb-8 max-w-3xl">
        <Link
          href="/"
          className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 transition-colors hover:text-slate-900"
        >
          PitchPilot
        </Link>
      </div>
      <StatusPoller requestId={requestId} />
    </main>
  );
}
