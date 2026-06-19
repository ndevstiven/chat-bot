-- AlterTable: add name and isDefault columns to AiAgentConfig
ALTER TABLE "AiAgentConfig" ADD COLUMN IF NOT EXISTS "name" TEXT NOT NULL DEFAULT 'Agente Principal';
ALTER TABLE "AiAgentConfig" ADD COLUMN IF NOT EXISTS "isDefault" BOOLEAN NOT NULL DEFAULT false;

-- DropIndex: remove the old unique constraint on tenantId
DROP INDEX IF EXISTS "AiAgentConfig_tenantId_key";

-- CreateIndex: add composite index on tenantId and isDefault
CREATE INDEX IF NOT EXISTS "AiAgentConfig_tenantId_isDefault_idx" ON "AiAgentConfig"("tenantId", "isDefault");
