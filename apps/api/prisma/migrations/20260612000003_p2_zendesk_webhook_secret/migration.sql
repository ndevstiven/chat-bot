-- Migration: HU-P2-012 — Zendesk webhook signing secret and Ticket.externalId for state-sync
-- Adds webhookSigningSecret column to ZendeskIntegration.
-- Nullable: tenants that don't use webhooks leave this null, and the endpoint
-- will reject calls with 501 Not Implemented if null.

ALTER TABLE "ZendeskIntegration"
  ADD COLUMN IF NOT EXISTS "webhookSigningSecret" TEXT;

COMMENT ON COLUMN "ZendeskIntegration"."webhookSigningSecret" IS
  'HMAC-SHA256 secret for validating Zendesk webhook signatures (x-zendesk-webhook-signature header). Never log this value.';

-- Add externalId to Ticket for Zendesk ticket linking
-- Allows webhook to find the internal Ticket given a Zendesk ticket ID.
ALTER TABLE "Ticket"
  ADD COLUMN IF NOT EXISTS "externalId" TEXT;

CREATE INDEX IF NOT EXISTS "Ticket_tenantId_externalId_idx"
  ON "Ticket" ("tenantId", "externalId");

COMMENT ON COLUMN "Ticket"."externalId" IS
  'External ticket ID in Zendesk (or other ticketing system). Set when create_zendesk_ticket is called.';
