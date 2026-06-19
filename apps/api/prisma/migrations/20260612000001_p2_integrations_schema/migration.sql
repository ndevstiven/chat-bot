-- Migration: P2 Integrations Schema
-- HU-P2-010 (Zendesk client), HU-P2-013 (Megaloto/Quiniela clients), HU-P2-007 (POS incidents)
-- Created: 2026-06-12
-- Author: Persona 2 (AI Flows & Integrations)

-- ──────────────────────────────────────────────────────────────
-- ZendeskIntegration — one per tenant
-- Token stored encrypted, never in plaintext in logs
-- ──────────────────────────────────────────────────────────────
CREATE TABLE "ZendeskIntegration" (
    "id"              TEXT         NOT NULL,
    "tenantId"        TEXT         NOT NULL,
    "baseUrl"         TEXT         NOT NULL,
    "tokenEncrypted"  TEXT         NOT NULL,
    "defaultGroupId"  TEXT,
    "customFieldsMap" JSONB        NOT NULL DEFAULT '{}',
    "baseTags"        JSONB        NOT NULL DEFAULT '["bheex-auto","escalado-ia"]',
    "enabled"         BOOLEAN      NOT NULL DEFAULT TRUE,
    "mockMode"        BOOLEAN      NOT NULL DEFAULT FALSE,
    "lastError"       TEXT,
    "lastErrorAt"     TIMESTAMP(3),
    "degraded"        BOOLEAN      NOT NULL DEFAULT FALSE,
    "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"       TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ZendeskIntegration_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ZendeskIntegration_tenantId_key" ON "ZendeskIntegration"("tenantId");

ALTER TABLE "ZendeskIntegration"
    ADD CONSTRAINT "ZendeskIntegration_tenantId_fkey"
    FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ──────────────────────────────────────────────────────────────
-- ExternalApiConfig — one per tenant+product (megaloto, quiniela)
-- ──────────────────────────────────────────────────────────────
CREATE TABLE "ExternalApiConfig" (
    "id"            TEXT         NOT NULL,
    "tenantId"      TEXT         NOT NULL,
    "product"       TEXT         NOT NULL,
    "baseUrl"       TEXT         NOT NULL,
    "authSecretRef" TEXT,
    "mockMode"      BOOLEAN      NOT NULL DEFAULT TRUE,
    "enabled"       BOOLEAN      NOT NULL DEFAULT TRUE,
    "lastError"     TEXT,
    "lastErrorAt"   TIMESTAMP(3),
    "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"     TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExternalApiConfig_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExternalApiConfig_tenantId_product_key" ON "ExternalApiConfig"("tenantId", "product");
CREATE INDEX "ExternalApiConfig_tenantId_product_idx" ON "ExternalApiConfig"("tenantId", "product");

ALTER TABLE "ExternalApiConfig"
    ADD CONSTRAINT "ExternalApiConfig_tenantId_fkey"
    FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ──────────────────────────────────────────────────────────────
-- PosIncident — point-of-sale incident log
-- ──────────────────────────────────────────────────────────────
CREATE TABLE "PosIncident" (
    "id"                  TEXT         NOT NULL,
    "tenantId"            TEXT         NOT NULL,
    "conversationId"      TEXT,
    "agencyCode"          TEXT         NOT NULL,
    "terminalId"          TEXT,
    "product"             TEXT         NOT NULL DEFAULT 'general',
    "incidentDescription" TEXT         NOT NULL,
    "zendeskTicketId"     TEXT,
    "status"              TEXT         NOT NULL DEFAULT 'open',
    "createdAt"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"           TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PosIncident_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PosIncident_tenantId_agencyCode_createdAt_idx" ON "PosIncident"("tenantId", "agencyCode", "createdAt");

ALTER TABLE "PosIncident"
    ADD CONSTRAINT "PosIncident_tenantId_fkey"
    FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
