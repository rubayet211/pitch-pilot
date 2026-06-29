// Landing page. Dark, focused, single hero — nothing competes with the input.

import { SearchHero } from "@/components/search-hero";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#0a0f1e] px-6 py-16 text-white">
      <header className="mb-12 text-center">
        <div className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
          PitchPilot
        </div>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Investor briefings in 30 seconds
        </h1>
        <p className="mx-auto mt-3 max-w-md text-slate-400">
          One-page, structured intelligence on any company — generated live from
          the public web.
        </p>
      </header>

      <SearchHero />
    </div>
  );
}
