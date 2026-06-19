-- HU-P2-015: Campos nuevos en AiAgentConfig
-- agentType: identifica los 5 agentes estandar del plan profesional
-- allowedFlows: lista de flowKeys permitidos; debe tener al menos uno para habilitar el agente

ALTER TABLE "AiAgentConfig"
  ADD COLUMN IF NOT EXISTS "agentType"    TEXT NOT NULL DEFAULT 'custom',
  ADD COLUMN IF NOT EXISTS "allowedFlows" TEXT[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS "AiAgentConfig_tenantId_agentType_idx"
  ON "AiAgentConfig"("tenantId", "agentType");
