// Result page. A server component that resolves the company name (for the tab
// title and the error-retry path) and hands the requestId to the client-side
// poller, where all the live state lives.

import type { Metadata } from "next";
import { BriefingNav } from "@/components/briefing-nav";
import { StatusPoller } from "@/components/status-poller";
import { getBriefingByRequestId } from "@/lib/dynamodb";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ requestId: string }>;
}): Promise<Metadata> {
  const { requestId } = await params;
  try {
    const record = await getBriefingByRequestId(requestId);
    if (record?.companyName) {
      return { title: `${record.companyName} — PitchPilot` };
    }
  } catch {
    // Fall through to the default title.
  }
  return { title: "Briefing — PitchPilot" };
}

export default async function BriefingPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const { requestId } = await params;
  const record = await getBriefingByRequestId(requestId).catch(() => null);
  const companyName = record?.companyName ?? "";

  return (
    <div className="flex min-h-dvh flex-col bg-page-bg">
      <BriefingNav />
      <main className="flex-1 px-6 py-8">
        <div className="mx-auto w-full max-w-[640px]">
          <StatusPoller requestId={requestId} companyName={companyName} />
        </div>
      </main>
    </div>
  );
}
