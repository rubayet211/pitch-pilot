@AGENTS.md

# PitchPilot

AI-generated one-page investor briefings on any company, built live from public
web data. Next.js 16 (App Router) + DynamoDB async pipeline + Claude + Tavily.

## Stack

- Next.js 16.2.9 (App Router, Turbopack), React 19, TypeScript strict
- Tailwind CSS v4 (`@import "tailwindcss"`, hand-rolled components — no shadcn CLI)
- DynamoDB via `@aws-sdk/client-dynamodb` + `@aws-sdk/lib-dynamodb`
- Claude `claude-sonnet-4-6` via `@anthropic-ai/sdk`
- Tavily for web search
- Package manager: **pnpm**

## DynamoDB: `pitchpilot-briefings`

- PK: `requestId` (UUID). Status flows PENDING → PROCESSING → COMPLETED|FAILED.
- GSI1 `companySlug-createdAt-index` (GSI1PK=companySlug, GSI1SK=createdAt).
- GSI2 `status-createdAt-index` (GSI2PK=status, GSI2SK=createdAt).
- `ttl` = now + 7 days (auto-expiry). Full rationale in ARCHITECTURE.md.

## File map

- `lib/` — `types.ts` (BriefingOutput contract), `dynamodb.ts` (all table ops,
  singleton client), `search.ts` (Tavily), `ai.ts` (Claude + strict JSON),
  `utils.ts` (`cn`, `slugifyCompany`).
- `app/api/briefings/route.ts` — POST create (fast path), GET recent.
- `app/api/briefings/[requestId]/route.ts` — GET poll.
- `app/api/process/route.ts` — background worker (search + generate).
- `app/page.tsx` — landing. `app/briefing/[requestId]/page.tsx` — result.
- `components/` — search-hero, status-poller, briefing-card, skeleton, chips.

## Conventions

- TypeScript strict, named exports, **no `any`**.
- Never hardcode credentials — always `process.env`.
- Comments explain *why*, not *what*.
- Next 16: route/page `params` are Promises — `await` them. GET handlers are
  dynamic by default. `maxDuration` is a route-segment export, not next.config.

## Run locally

```
cp .env.local.example .env.local   # fill in values
pnpm install
pnpm dev                            # http://localhost:3000
pnpm build                          # production build / typecheck
pnpm dlx tsx scripts/test-dynamo.ts # DynamoDB smoke test (needs live table)
```
