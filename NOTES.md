# PitchPilot — Build Notes

Persistent memory across context. Update after each phase.

## Decisions

- **Next 16.2.9, not 15.** AGENTS.md warns "NOT the Next.js you know." Read
  node_modules docs: route/page `params` are now **Promises** (await them);
  GET route handlers are dynamic by default; `maxDuration` is a route-segment
  export (`export const maxDuration = 60` in process route), not next.config.
  `RouteContext<'/path'>` global helper used for typed params.
- **pnpm**, not npm (pnpm-lock.yaml present).
- **Hand-rolled UI** with `cn()` + Tailwind v4 instead of `shadcn init` —
  deterministic offline build, no registry/network risk. shadcn primitives are
  just styled tailwind; documented in ARCHITECTURE/CLAUDE.
- **`crypto.randomUUID()`** instead of a `uuid` dep — built-in to Node.
- **Fire-and-forget worker** dispatched to `request.nextUrl.origin` so it works
  on localhost without VERCEL_URL.
- Model: `claude-sonnet-4-6`.

## Status

- [x] Phase 1 — scaffold, deps (aws-sdk, anthropic, lucide, cva/clsx/twmerge), env example
- [x] Phase 2 — `lib/dynamodb.ts`: singleton client, create/update/get/byCompany/recent, TTL, GSI maintenance
- [x] Phase 3 — `lib/search.ts` (Tavily), `lib/ai.ts` (Claude, strict JSON parse + validate)
- [x] Phase 4 — API routes: POST/GET briefings, GET [requestId] poll, POST process worker
- [x] Phase 5 — UI: landing + hero, result page, status-poller state machine, briefing-card, skeleton, chips, print CSS
- [x] Phase 6 — ARCHITECTURE.md, CLAUDE.md, this file
- [x] `pnpm build` green, 0 TS errors, all 6 routes compiled

## Not runnable here

No AWS/Anthropic/Tavily creds in this env → can't exercise the live pipeline.
`pnpm build` (typecheck + compile) is the green-light evidence. End-to-end
("Stripe" generates briefing) requires creds + a provisioned table.

## Out of scope (guardrails)

No auth, no saved dashboard, no email, no payments, no rate limiting (noted as
future work), no multi-language, no company comparison.
