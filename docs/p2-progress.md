# Persona 2 — Progress Tracker
# Branch: feat/p2-ai-flows-integrations
# Last updated: 2026-06-12

## Status Legend
- DONE — committed, typecheck clean, tests passing
- IN_PROGRESS — work started, not committed
- PENDING — not started

## HU Status

| HU | Title | Status | Commit | Notes |
|----|-------|--------|--------|-------|
| HU-P2-001 | Flow normalization: Apostala Paraguay | DONE | c2192b0 | All 20+ flow .md files updated; Colombia refs removed; +595/cédula paraguaya |
| HU-P2-002 | Flow 0 router (intent classification) | DONE | 90345a1 | ROUTER_SYSTEM with 10 Apostala intents; APOSTALA_INTENT_FLOW_MAP; flowTarget in RouterDecision |
| HU-P2-003 | Flow 1: identity validation | DONE | acfc318 | sessionData JSONB on Conversation; markConversationVerified/isConversationVerified in worker/db.ts; migration 20260612000002 |
| HU-P2-004 | Flow 1B: blocked account | DONE | acfc318 | account-blocked.md normalized; always escalates [cuenta-bloqueada][urgente] |
| HU-P2-005 | Flow 2: ticket/prize query | DONE | c2192b0 | prize-validation.md normalized; tools registered in tools-sdk + service dispatch |
| HU-P2-006 | Flow 3: prize not paid (urgent) | DONE | c2192b0 | prize-not-paid.md normalized; SLA 4 horas habiles; auto-escalate on overdue |
| HU-P2-007 | Flow 4: POS support | DONE | c2192b0 | pos-support.md created; register_pos_incident tool in tools-sdk + service |
| HU-P2-008 | Flow 5: cancellation request | DONE | c2192b0 | cancellation-request.md created; Kodexa fields before escalation |
| HU-P2-009 | Flow 6: manual escalation | DONE | c2192b0 | general-routing.md covers manual escalation path [sin-clasificar] |
| HU-P2-010 | Zendesk API client | DONE | e874776 | ZendeskClient (HMAC auth, retry, timeout); ZendeskService (tags, custom fields, degraded); mock |
| HU-P2-011 | Zendesk tags and custom fields | DONE | e874776 | ZENDESK_BASE_TAGS/PRODUCT_TAGS/FLOW_TAGS constants; buildTags+buildCustomFields in ZendeskService |
| HU-P2-012 | Zendesk state sync webhook | DONE | 323abac | POST /webhooks/zendesk/:tenantId/ticket-status; HMAC-SHA256; idempotent; closes Conversation on terminal; 24 tests |
| HU-P2-013 | Lottery API client (Megaloto/Quiniela) | DONE | e874776 | LotteryClient per product; findCustomer/getTicket/getPaymentPolicy/registerIncident; mock with product isolation |
| HU-P2-014 | AI tool adapters | DONE | e874776 | tools-sdk v2: create_zendesk_ticket, update_zendesk_ticket, register_pos_incident; 28 tests |

## Migrations

| Migration | Description | Status |
|-----------|-------------|--------|
| 20260612000001_p2_integrations_schema | ZendeskIntegration, ExternalApiConfig, PosIncident tables | Manual SQL only |
| 20260612000002_p2_conversation_session_data | Conversation.sessionData JSONB | Manual SQL only |
| 20260612000003_p2_zendesk_webhook_secret | ZendeskIntegration.webhookSigningSecret + Ticket.externalId | Manual SQL only |

## Test Coverage

| Test File | Tests | Status |
|-----------|-------|--------|
| apps/api/src/modules/internal-tools/__tests__/tool-adapters.test.ts | 28 | PASS |
| apps/api/src/modules/integrations/zendesk/__tests__/zendesk-webhook.test.ts | 24 | PASS |
| Total | 52 | PASS |

## Key Files Modified

### Worker
- apps/worker/src/agent.ts — ROUTER_SYSTEM, APOSTALA_INTENT_FLOW_MAP, RouterDecision.flowTarget
- apps/worker/src/db.ts — markConversationVerified, isConversationVerified (sessionData column)
- apps/worker/src/stream.ts — flowTarget in intent StreamEvent

### API - AI Module
- apps/api/src/modules/ai/flows/support/general-routing.md — Flujo 0
- apps/api/src/modules/ai/flows/account/identity-validation.md — Flujo 1
- apps/api/src/modules/ai/flows/account/account-blocked.md — Flujo 1B
- apps/api/src/modules/ai/flows/prizes/prize-validation.md — Flujo 2
- apps/api/src/modules/ai/flows/prizes/prize-not-paid.md — Flujo 3
- apps/api/src/modules/ai/flows/pos/pos-support.md — Flujo 4 (NEW)
- apps/api/src/modules/ai/flows/cancellations/cancellation-request.md — Flujo 5 (NEW)
- apps/api/src/modules/ai/config/flow-map.ts — added cancellation_request, pos_support

### API - Integrations
- apps/api/src/modules/integrations/zendesk/zendesk.client.ts — HTTP client, retry, timeout
- apps/api/src/modules/integrations/zendesk/zendesk.service.ts — NestJS service, tags, custom fields, degraded
- apps/api/src/modules/integrations/zendesk/zendesk.mock.ts — in-memory mock
- apps/api/src/modules/integrations/zendesk/zendesk.types.ts — types
- apps/api/src/modules/integrations/zendesk/zendesk.module.ts — NestJS module + webhook
- apps/api/src/modules/integrations/zendesk/zendesk-webhook.controller.ts — POST /webhooks/zendesk/:tenantId/ticket-status (NEW)
- apps/api/src/modules/integrations/zendesk/zendesk-webhook.service.ts — HMAC verify + sync logic (NEW)
- apps/api/src/modules/integrations/lottery/lottery.client.ts — per-product client
- apps/api/src/modules/integrations/lottery/lottery.service.ts — NestJS service
- apps/api/src/modules/integrations/lottery/lottery.mock.ts — mock with product isolation
- apps/api/src/modules/integrations/lottery/lottery.types.ts — DTOs

### API - Internal Tools
- apps/api/src/modules/internal-tools/internal-tools.service.ts — dispatch for 7 tools including Zendesk/POS
- apps/api/src/modules/internal-tools/internal-tools.module.ts — imports ZendeskModule + LotteryModule

### SDK
- packages/tools-sdk/src/index.ts — v2: 3 new tools, ZodEnum support, tag constants

### Schema
- apps/api/prisma/schema.prisma — ZendeskIntegration, ExternalApiConfig, PosIncident, Conversation.sessionData, Ticket.externalId, ZendeskIntegration.webhookSigningSecret

## Constraints Respected
- No docker, no prisma migrate dev, no push
- No touch to auth/users/rbac (Persona 1) or apps/web (Persona 3)
- No touch to /BOT, /BOT-p1, /BOT-p3
- Deportivas = fase 2 disabled in all flows
- Token never in logs (sanitizeForStorage + log guards)
- One commit per HU (or grouped where tightly coupled)
- Conventional Commits in Spanish with HU code
