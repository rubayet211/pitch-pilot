# PitchPilot — Architecture

PitchPilot generates one-page investor briefings on any company from live
public web data. This document explains the system for an engineer reviewing
the code, with emphasis on the DynamoDB-centered async pipeline.

## TL;DR

A user submits a company name. The request returns in <50ms with a `requestId`
after a single atomic DynamoDB write — **no AI or search work happens on the
user's request**. A decoupled background worker does the slow work and writes
the result back onto the same row. The frontend polls that row until it
settles. DynamoDB is the coordination substrate, not just storage.

## Request flow

```
 Browser                  /api/briefings         DynamoDB            /api/process            Tavily / Claude
   │  POST {companyName}        │                    │                     │                       │
   ├───────────────────────────▶                    │                     │                       │
   │                            │  Put PENDING row   │                     │                       │
   │                            ├───────────────────▶│                     │                       │
   │                            │  fire-and-forget   │                     │                       │
   │                            ├─────────────────────────────────────────▶│                       │
   │   201 { requestId }        │                    │                     │  Update PROCESSING    │
   ◀────────────────────────────┤                    │◀────────────────────┤                       │
   │                            │                    │                     │  search()             │
   │                            │                    │                     ├──────────────────────▶│
   │  GET /[requestId]  (×N, 2s)│                    │                     │  generate()           │
   ├───────────────────────────────────────────────▶│                     ├──────────────────────▶│
   │   { status: PROCESSING }   │                    │                     │  Update COMPLETED     │
   ◀────────────────────────────────────────────────┤                     ├──────────────────────▶│
   │  GET /[requestId]          │                    │                     │                       │
   ├───────────────────────────────────────────────▶│                     │                       │
   │   { status: COMPLETED, briefingData }           │                     │                       │
   ◀────────────────────────────────────────────────┤                     │                       │
   render briefing             │                    │                     │                       │
```

## Why DynamoDB (the queue pattern, not CRUD)

The naive design runs Tavily + Claude inside the user's POST and blocks for
20–40s. That times out, serializes load, and couples the user's connection to
a slow third-party. Instead:

- The user-facing write is a **single-item Put** — atomic, single-digit-ms,
  and horizontally unbounded. DynamoDB sustains this at any concurrency
  without provisioning a connection pool, so thousands of simultaneous submits
  do not contend.
- The **row itself is the work ticket**. Its `status` field is the queue
  state. The worker transitions it; the client observes it. No separate broker,
  no SQS, no websocket infra to win a hackathon.
- Polling is a **point read by primary key** — the cheapest, most predictable
  DynamoDB access pattern there is. Every poll is O(1) regardless of table size.

This is event-driven decoupling: the fast path and the slow path scale
independently and never share a request lifetime.

## Table: `pitchpilot-briefings`

| Attribute          | Type   | Rationale |
| ------------------ | ------ | --------- |
| `requestId` (PK)   | String | UUID v4. Single-item Get/Update target for the poll + worker. |
| `companyName`      | String | Raw user input, preserved for display. |
| `companySlug`      | String | Normalized key; also the GSI1 partition. |
| `status`           | String | `PENDING`/`PROCESSING`/`COMPLETED`/`FAILED` — the queue state. |
| `createdAt`        | String | ISO 8601; GSI sort key for "newest first". |
| `updatedAt`        | String | ISO 8601; last transition time. |
| `briefingData`     | String | `JSON.stringify(BriefingOutput)`, set on COMPLETED. |
| `errorMessage`     | String | Set on FAILED so the UI shows a real error, never an infinite spinner. |
| `processingTimeMs` | Number | Worker wall-clock; shown in the footer as proof of speed. |
| `ttl`              | Number | Unix epoch + 7 days. DynamoDB deletes expired rows for free. |

### Global Secondary Indexes

- **GSI1 `companySlug-createdAt-index`** (`GSI1PK`=companySlug, `GSI1SK`=createdAt)
  Query every briefing for a company, newest first — dedup / "already have a
  recent briefing" checks without scanning.
- **GSI2 `status-createdAt-index`** (`GSI2PK`=status, `GSI2SK`=createdAt)
  Query all rows in a given state, newest first — powers the recent-completed
  feed and demo-time monitoring of in-flight work.

`GSI*PK/SK` are denormalized copies of `companySlug`/`status`/`createdAt`.
`updateBriefingStatus` rewrites `GSI2PK` on every transition so the status
index never surfaces a stale state.

### TTL strategy

Every row is written with `ttl = now + 7 days`. DynamoDB's TTL reaper deletes
expired rows asynchronously at no cost and without consuming write capacity —
so the demo dataset cleans itself up and storage never grows unbounded.

## Scaling narrative

Because the user path is one atomic Put and one point-read poll, and the heavy
work is offloaded to independently-scaling worker invocations, the system
absorbs bursts by fanning out: N concurrent submits create N rows and N worker
invocations with zero shared bottleneck. DynamoDB on-demand capacity scales
with traffic; there is no connection pool, broker, or lock to saturate.

## Connection reuse

The DynamoDB and Anthropic clients are instantiated once at module scope
(`lib/dynamodb.ts`, `lib/ai.ts`). Serverless runtimes cache the module across
warm invocations, so connection setup is paid once per container, not per
request.

## Environment variables

See `.env.local.example`. AWS creds (scoped to the table), `ANTHROPIC_API_KEY`,
`TAVILY_API_KEY`, `DYNAMODB_TABLE_NAME`, `AWS_REGION`.

## Local dev setup

1. `cp .env.local.example .env.local` and fill in the values.
2. Create the table + GSIs (see `scripts/test-dynamo.ts` header for the schema,
   or provision via the AWS console / IaC).
3. `pnpm install`
4. `pnpm dev` → http://localhost:3000

## Future work (intentionally out of scope)

- Rate limiting on `/api/briefings` (per-IP token bucket).
- Auth + saved-briefing dashboard.
- Conditional dedup: reuse a fresh COMPLETED briefing via GSI1 instead of
  regenerating (the index already supports it).
