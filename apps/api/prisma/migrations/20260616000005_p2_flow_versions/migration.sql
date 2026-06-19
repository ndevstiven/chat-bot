-- HU-P2-016: Tabla de versiones de flujos IA por tenant
-- Una sola version puede estar published por (tenantId, flowKey) a la vez.
-- El indice parcial lo garantiza a nivel DB.

CREATE TABLE IF NOT EXISTS "FlowVersion" (
  "id"              TEXT        NOT NULL DEFAULT gen_random_uuid()::TEXT,
  "tenantId"        TEXT        NOT NULL,
  "flowKey"         TEXT        NOT NULL,
  "version"         INTEGER     NOT NULL,
  "status"          TEXT        NOT NULL DEFAULT 'draft',
  "content"         TEXT        NOT NULL,
  "publishedAt"     TIMESTAMP(3),
  "archivedAt"      TIMESTAMP(3),
  "createdByUserId" TEXT,
  "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "FlowVersion_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "FlowVersion"
  ADD CONSTRAINT "FlowVersion_tenantId_fkey"
    FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX IF NOT EXISTS "FlowVersion_tenantId_flowKey_version_key"
  ON "FlowVersion"("tenantId", "flowKey", "version");

-- Garantiza una sola version publicada por flujo/tenant
CREATE UNIQUE INDEX IF NOT EXISTS "FlowVersion_published_unique"
  ON "FlowVersion"("tenantId", "flowKey")
  WHERE "status" = 'published';

CREATE INDEX IF NOT EXISTS "FlowVersion_tenantId_flowKey_status_idx"
  ON "FlowVersion"("tenantId", "flowKey", "status");
