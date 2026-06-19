-- Migration: HU-P2-003 — session-scoped data for AI flows (identity verification, flow state)
-- Adds sessionData JSON column to Conversation for in-session identity verification state.
-- Safe to add: nullable with default, no existing rows affected.

ALTER TABLE "Conversation"
  ADD COLUMN IF NOT EXISTS "sessionData" JSONB NOT NULL DEFAULT '{}';

COMMENT ON COLUMN "Conversation"."sessionData" IS
  'Session-scoped data for AI flows: verified identity, flow state, clarification count. Reset on conversation close.';
