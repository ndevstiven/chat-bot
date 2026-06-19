# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Avyro** — multi-tenant SaaS for AI-powered customer support chat. Current production client: **Apostala Paraguay** (gaming/lottery). Core channel: embeddable Preact widget. WhatsApp integration deferred to v2.

The worker's router phase and intent→flow mapping are hardcoded for Apostala Paraguay (intents: `cuenta_acceso`, `cuenta_bloqueada`, `premio_ticket`, `premio_no_pagado`, `punto_venta`, `anulacion`, `asesor_humano`, `sin_clasificar`, `saludo`, `otro`). Products enabled phase 1: Megaloto, Quiniela. Deportivas disabled.

## Commands

### Full stack (Docker)

```bash
make up               # Build & start all services, wait for API health, then migrate + seed
make down             # Stop stack
make hosts            # Print /etc/hosts entries for Traefik (prod domains)
make infra            # Start only postgres, redis, qdrant, minio, traefik
make logs svc=api     # Tail a service's logs
make ps               # List services
make prisma-migrate   # Run prisma migrate dev inside API container
make prisma-deploy    # Run prisma migrate deploy (production)
make prisma-seed      # Seed database
make psql             # PostgreSQL shell
make redis-cli        # Redis shell
make clean            # Remove all volumes (data loss)
make prod-build       # Build prod images (requires REGISTRY env)
make prod-push        # Push images to registry
make prod-up          # Deploy prod stack (docker-compose.prod.yml)
make prod-down        # Stop prod stack
```

### Per workspace (no Docker)

```bash
# Root — runs across all workspaces
npm run dev
npm run build
npm run lint
npm run test
npm run typecheck

# API
cd apps/api && npm run dev          # tsx watch src/main.ts
cd apps/api && npm run prisma:generate
cd apps/api && npm run prisma:migrate
cd apps/api && npm run prisma:seed

# Web
cd apps/web && npm run dev          # Next.js on :3000

# Widget
cd apps/widget && npm run dev       # Vite on :4200

# Worker
cd apps/worker && npm run dev       # tsx watch src/main.ts
```

Tests use Node's built-in test runner — no Jest/Vitest. To run a single test file:

```bash
node --test apps/api/src/modules/auth/tests/auth.service.test.ts
```

Test files live under `src/**/*.test.ts` or `src/**/__tests__/`. Use `node:test` and `node:assert` (strict mode); no mocking library — tests use manual stubs.

## Architecture

### Services & Ports

| Service | Port | Stack |
|---------|------|-------|
| API | 4000 | NestJS 11 + Prisma 6.8 |
| Web (admin) | 3000 | Next.js 15 App Router |
| Widget | 4200 | Vite + Preact (iframe pattern) |
| Worker (AI jobs) | 4100 internal | Node + BullMQ 5 |
| PostgreSQL | 5432 | v16 |
| Redis | 6379 | v7 (BullMQ + session) |
| Qdrant (vector DB) | 6333/6334 | v1.12.4 |
| MinIO (S3) | 9000/9001 | object storage |
| Traefik | 8081/8082 | reverse proxy |

### Request → AI flow

1. Widget posts message to `POST /api/v1/widget/messages`
2. API writes `Conversation` + `Message` to PostgreSQL
3. API enqueues BullMQ job on queue `ai.classification` (Redis)
4. Worker runs two Gemini phases: **router** classifies intent with confidence score; **agent** generates multi-turn response with tool-calling
5. Greeting fast-path: canned response returned immediately if message matches greeting patterns (no LLM call)
6. Worker calls internal tools via `POST /internal/tools` (secret-authenticated); tools include `get_recent_messages`, `assign_manual_review`, `create_zendesk_ticket`
7. Worker optionally queries Qdrant for RAG context, filtered by `tenant_id`
8. Worker publishes SSE events to widget via Redis pub/sub; writes `AgentRun`, `AgentTrace`, `ToolCall` records
9. Web dashboard reads results via REST API

### Monorepo layout

```
apps/
  api/          NestJS REST API; feature modules under src/modules/
  web/          Next.js 15 admin dashboard; App Router at app/(auth) and app/(dashboard)
  widget/       Vite+Preact embeddable chat; loader.ts injects via iframe
  worker/       BullMQ processor; agent.ts is core AI orchestration
packages/
  shared/       TypeScript type definitions only, no runtime deps
  tools-sdk/    Zod tool schemas + LLM function adapters
infra/
  docker/       Dockerfiles per service + nginx configs
  traefik/      TLS dynamic config for prod
docs/           Architecture, API design, AI engine, DB design docs
```

### API modules

All modules under `apps/api/src/modules/`. Each follows the pattern: `*.module.ts` → `*.controller.ts` → `*.service.ts` → `dto/`.

| Module | Purpose |
|--------|---------|
| `auth` | Login, MFA (TOTP), token refresh, tenant switching |
| `users` | User CRUD, invitation flow |
| `rbac` | Role/permission CRUD; permission catalog |
| `tenants` | Tenant creation, suspension, plan management |
| `tenant-config` | Per-tenant configuration settings |
| `contacts` | Customer/player CRUD; unique by phone per tenant |
| `conversations` | Chat threads, status transitions, SSE streaming |
| `messages` | Inbound/outbound messages with escalation tracking |
| `tickets` | Intent-classified issues, SLA tracking |
| `campaigns` | Campaign management |
| `templates` | Message templates |
| `business` | Business data (bets, prizes, receipts, invoices) |
| `channels` | Channel config (webchat, WhatsApp, Instagram) |
| `whatsapp` | WhatsApp integration (deferred to v2) |
| `widget` | Public API: session tokens, inbound messages, SSE stream |
| `agent-config` | Per-tenant LLM system prompts, tool flags, tone, thresholds |
| `agent-runs` | AI audit trail: one `AgentRun` per classification |
| `tool-calls` | Tool invocation history |
| `integrations` | Zendesk webhooks, external APIs |
| `internal-tools` | Secret-authenticated endpoint for worker → API calls |
| `ai` | LLM client and orchestration helpers |
| `search` | Cross-resource search |
| `metrics` | Analytics endpoints |
| `audit` | Immutable action log per tenant |
| `realtime` | In-memory SSE event publishing |
| `queue` | BullMQ queue setup |
| `health` | Liveness/readiness probes |

### Common code patterns

**Guards** (applied globally in `AppModule`):
- `JwtAuthGuard` — validates Bearer token; blocks `mfaPending` tokens on non-MFA endpoints
- `PermissionsGuard` — enforces `@Permissions(...)` decorator against the user's permissions array

**Decorators** (`apps/api/src/common/decorators/`):
- `@Public()` — skips both guards
- `@Permissions('conversations.read', 'conversations.manage')` — all listed perms required
- `@CurrentUser()` — injects `RequestUser` (`{ sub, tenantId, email, permissions, mfaPending }`)
- `@TenantId()` — injects `tenantId` from JWT claim or `X-Tenant-Id` header

**Multi-tenancy in services**: always filter by `tenantId` first in every Prisma query. The `tenantId` comes from `@TenantId()` in the controller, injected via JWT claim. Never query across tenants.

**Validation**: global `ValidationPipe` with `whitelist: true, transform: true`; DTOs use `class-validator` + `class-transformer`. Unknown fields are stripped automatically.

**Global prefix**: all REST routes are under `/api/v1/`.

### JWT token structure

```typescript
type RequestUser = {
  sub: string;           // user ID
  tenantId: string;
  email: string;
  fullName?: string;
  permissions: string[]; // e.g. ["conversations.read", "users.manage"]
  mfaPending?: boolean;
}
```

Access token TTL: 15 min. Refresh token TTL: 30 days (stored hashed in DB).

### Multi-tenancy

Every table has a `tenant_id` FK. Filtering is enforced at the application layer — always scope queries by `tenant_id`. Roles are per-tenant; Permissions are global (shared catalog). Qdrant collections are filtered by `tenant_id` payload.

### TypeScript configuration notes

The API uses `experimentalDecorators: true` and `emitDecoratorMetadata: true` (required for NestJS DI). The widget uses `jsxImportSource: preact` and React compat aliases (`react` → `preact/compat`). Worker uses ES2022 modules (not CommonJS). Web uses Next.js bundler module resolution with `@/*` path alias.

### AI / LLM configuration

Models configurable via env vars (all Gemini):
- `GEMINI_MODEL_ROUTER` (default `gemini-flash-latest`) — intent classification (router phase)
- `GEMINI_MODEL_SUPPORT` (default `gemini-flash-latest`) — support responses (agent phase)
- `GEMINI_EMBEDDING_MODEL` (default `text-embedding-004`) — RAG embeddings
- `GEMINI_MAX_ROUTER_TOKENS` (default `256`) — token budget for router phase
- `GEMINI_MAX_SUPPORT_TOKENS` (default `1024`) — token budget for agent phase

OpenAI SDK (`openai` package) is also installed in worker as a fallback adapter. `@avyro/tools-sdk` exposes both `allGeminiFunctions()` and `toolToOpenAiFunction()` adapters.

Per-tenant overrides stored in `AiAgentConfig` (system prompt, tone, thresholds, tool flags).

Worker job payload: `{ tenantId, conversationId, messageId, content }` on queue `ai.classification`.

### Shared packages

**`@avyro/shared`** — pure type definitions, no runtime deps. Exports: `ConversationStatus`, `TicketStatus`, `MessageDirection`, `MessageType`, `IntentCode` enums; `Contact`, `Conversation`, `Message`, `Ticket`, `IntentDetection`, `ApiEnvelope<T>` interfaces.

**`@avyro/tools-sdk`** — Zod schemas + LLM adapters. Available tools: `get_customer`, `get_ticket_status`, `get_recent_messages`, `assign_manual_review`, `create_zendesk_ticket`, `update_zendesk_ticket`, `register_pos_incident`. Adapters strip `additionalProperties` for Gemini compatibility. Parsers: `parseToolInput<T>()`, `parseToolOutput<T>()`.

### AI Flows system

Conversation flows are markdown files in `apps/api/src/modules/ai/flows/` organized by category (`account/`, `betting/`, `payments/`, `prizes/`, `pos/`, `support/`, `cancellations/`). The canonical list is `FLOW_MAP` in `apps/api/src/modules/ai/config/flow-map.ts`.

Flows can be overridden per-tenant via the `FlowVersion` DB model (draft → published → archived lifecycle). Resolution priority: published DB version for tenant → fallback to `.md` file. The worker fetches the resolved content via `GET /api/v1/internal/flows/:key?tenant=<tenantId>` (secret-authenticated).

The router selects a `flowTarget` key (e.g. `prize_validation`, `account_blocked`) which the worker injects into the support agent's system prompt. Tenant admins can author custom flow versions through the dashboard (`flujos-ia` route) using `POST /api/v1/ai/flows/:key/versions` + publish action.

### Worker architecture

Core files in `apps/worker/src/`:
- `agent.ts` — AI orchestration: router phase → agent phase → tool calling → RAG
- `stream.ts` — Redis pub/sub SSE event publishing to widget
- `tools-client.ts` — HTTP client for worker → API tool calls (`POST /internal/tools`)
- `flows-client.ts` — Flows integration client
- `db.ts` — Direct PostgreSQL client (pg, not Prisma)
- `config.ts` — Configuration from env

Worker exposes `/health` and `/ready` HTTP endpoints (`health.ts`) and handles graceful shutdown on SIGTERM/SIGINT. Uses pino for structured logging.

**Tool security invariant**: tools in `CONVERSATION_SCOPED_TOOLS` (`get_recent_messages`, `assign_manual_review`, `create_zendesk_ticket`, `update_zendesk_ticket`, `register_pos_incident`) always have `conversationId` forcibly overwritten from the job payload before calling the API — the LLM's `conversationId` argument is never trusted to prevent hallucinated or cross-tenant IDs.

### Key Prisma models

- **Tenant / User / Role / Permission** — auth + RBAC
- **Contact** — customer/player, unique by phone per tenant
- **Conversation / Message** — core chat thread; `Conversation.status` enum: `NEW, OPEN, WAITING_AGENT, PENDING_CUSTOMER, PENDING_EXTERNAL, RESOLVED, CLOSED`
- **Ticket** — intent-classified issue derived from conversation
- **AgentRun / AgentTrace / ToolCall** — AI audit trail per turn
- **AiAgentConfig** — per-tenant LLM settings
- **AuditLog** — immutable action log

`prisma/schema.prisma` in `apps/api/` is the source of truth; `database/schema.sql` is legacy.

Migrations live in `apps/api/prisma/migrations/` with naming `YYYYMMDDhhmmss_<description>/migration.sql`. Apply with `prisma migrate deploy` in production.

### Widget delivery

Widget is built as a Vite+Preact SPA with two entry points: the app (`index.html`) and a standalone `loader.ts` that compiles to `loader.js`. The loader is injected as a `<script>` tag by embedding sites; it reads `data-tenant` from the tag and injects the widget as an iframe.

Session stored in `localStorage` under key `avyro.widget.session.v2`. SSE events: `typing`, `intent`, `tool_used`, `message`, `escalated`, `agent_assigned`, `done`.

### Web app structure

`apps/web/app/` uses two App Router route groups:
- `(auth)/` — login page
- `(dashboard)/` — 38+ admin pages: conversations, agent-runs, tenants, users, roles-y-permisos, canales, tickets, integrations, configuracion, auditoria, manual-review, flujos-ia, metrics, etc.

`apps/web/` also contains: `components/` (shared UI), `features/` (domain-specific logic), `hooks/` (React hooks), `lib/` (utilities). UI kit is shadcn/ui + Tailwind CSS 4 + Framer Motion.

## Key env vars

```
DATABASE_URL
REDIS_URL
JWT_SECRET
GEMINI_API_KEY
GEMINI_MODEL_ROUTER          # default: gemini-flash-latest
GEMINI_MODEL_SUPPORT         # default: gemini-flash-latest
GEMINI_EMBEDDING_MODEL       # default: text-embedding-004
GEMINI_MAX_ROUTER_TOKENS     # default: 256
GEMINI_MAX_SUPPORT_TOKENS    # default: 1024
MEMORY_MAX_MESSAGES          # agent conversation window, default: 10
QDRANT_URL
INTERNAL_API_URL             # Worker → API base URL (default: http://localhost:4000)
INTERNAL_API_SECRET          # Worker → API secret
NEXT_PUBLIC_API_URL
NEXT_PUBLIC_WIDGET_URL
ALLOWED_ORIGINS              # CORS, comma-separated
WORKER_CONCURRENCY           # default: 5
QUEUE_AI_CLASSIFICATION      # BullMQ queue name (default: ai.classification)
QUEUE_AI_RESPONSE            # BullMQ queue name for responses
DEFAULT_MANUAL_REVIEW_THRESHOLD  # default: 0.65 (escalation confidence threshold)
ALWAYS_ESCALATE_KEYWORDS     # comma-separated; default includes "legal,refund,fraude"
```

Copy `.env.example` → `.env` before first run. Use `127.0.0.1` (not `localhost`) for local service URLs if you have IPv6 conflicts with other Node processes.

## Conventions

### Commits

Follow Conventional Commits with workspace scopes:
```
feat(api): add widget endpoints
fix(web): wrap login suspense
chore(prisma): add FlowVersion migration
```
Valid scopes: `api`, `web`, `widget`, `worker`, `tools-sdk`, `prisma`, `infra`, `docs`.

### Pull requests

PR body must include: summary, tests run, environment or migration notes, screenshots for UI changes (dashboard/widget), and a callout for any new secrets or `.env` changes.

## Infrastructure notes

### Traefik + Docker Desktop

Docker Desktop 29 has an API version mismatch with Traefik 3.x (`/v1.24` vs `/v1.45`). Dev uses an nginx-based `docker-api-rewrite` proxy (in `infra/docker/docker-api-rewrite/`) to bridge this. In dev, services bind directly to host ports instead of going through Traefik. Production uses Let's Encrypt via Traefik (`docker-compose.prod.yml`).
