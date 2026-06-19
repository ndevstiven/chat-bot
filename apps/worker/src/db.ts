// Lightweight Postgres access for the worker. The worker only reads agent
// configs and writes agent_runs / agent_traces / message updates. All
// business data writes (tool effects) go through the api via HTTP, never here.
import { Client, type ClientConfig } from "pg";
import { logger } from "./logger.js";

const url = process.env.DATABASE_URL;

let client: Client | null = null;

async function getClient(): Promise<Client> {
  if (client) return client;
  if (!url) throw new Error("DATABASE_URL_missing");
  const cfg: ClientConfig = { connectionString: url };
  const c = new Client(cfg);
  await c.connect();
  c.on("error", (err) => {
    logger.warn({ err: err.message }, "postgres connection error — will reconnect on next query");
    client = null;
  });
  c.on("end", () => { client = null; });
  client = c;
  logger.info("worker connected to postgres");
  return client;
}

type AgentConfigRow = {
  name: string;
  agent_name: string;
  language: string;
  tone: string;
  system_prompt: string;
  manual_review_threshold: number;
  allow_database_tools: boolean;
  always_escalate: unknown;
  active_flow: string | null;
  handled_intents: string[];
  enabled: boolean;
};

const AGENT_CONFIG_SELECT = `
  SELECT name,
         "agentName" as agent_name,
         language,
         tone,
         "systemPrompt" as system_prompt,
         "manualReviewThreshold" as manual_review_threshold,
         "allowDatabaseTools" as allow_database_tools,
         "alwaysEscalate" as always_escalate,
         "activeFlow" as active_flow,
         "handledIntents" as handled_intents,
         enabled
    FROM "AiAgentConfig"
   WHERE "tenantId" = $1
     AND enabled = true`;

export async function loadAgentConfig(tenantId: string) {
  const c = await getClient();
  const res = await c.query<AgentConfigRow>(
    `${AGENT_CONFIG_SELECT}
     ORDER BY "isDefault" DESC, "createdAt" ASC
     LIMIT 1`,
    [tenantId]
  );
  return res.rows[0] ?? null;
}

export async function loadAgentConfigForIntent(tenantId: string, intent: string) {
  const c = await getClient();
  // First: find a specialized agent that explicitly handles this intent
  const specialized = await c.query<AgentConfigRow>(
    `${AGENT_CONFIG_SELECT}
       AND "handledIntents" @> $2::jsonb
     ORDER BY "createdAt" ASC
     LIMIT 1`,
    [tenantId, JSON.stringify([intent])]
  );
  if (specialized.rows[0]) return specialized.rows[0];
  // Fallback: default agent (isDefault=true) or oldest
  const fallback = await c.query<AgentConfigRow>(
    `${AGENT_CONFIG_SELECT}
     ORDER BY "isDefault" DESC, "createdAt" ASC
     LIMIT 1`,
    [tenantId]
  );
  return fallback.rows[0] ?? null;
}

export async function createAgentRun(args: {
  tenantId: string;
  conversationId: string;
  triggerMessageId: string | null;
}) {
  const c = await getClient();
  const id = crypto.randomUUID();
  await c.query(
    `INSERT INTO "AgentRun" (id, "tenantId", "conversationId", "triggerMessageId", status)
       VALUES ($1, $2, $3, $4, 'running')`,
    [id, args.tenantId, args.conversationId, args.triggerMessageId]
  );
  return id;
}

export async function persistTrace(args: {
  tenantId: string;
  runId: string;
  node: string;
  model?: string | null;
  tokensIn?: number | null;
  tokensOut?: number | null;
  latencyMs?: number | null;
  confidence?: number | null;
  decision?: unknown;
}) {
  const c = await getClient();
  await c.query(
    `INSERT INTO "AgentTrace" (id,"tenantId","runId",node,model,"tokensIn","tokensOut","latencyMs",confidence,decision)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb)`,
    [
      crypto.randomUUID(),
      args.tenantId,
      args.runId,
      args.node,
      args.model ?? null,
      args.tokensIn ?? null,
      args.tokensOut ?? null,
      args.latencyMs ?? null,
      args.confidence ?? null,
      JSON.stringify(args.decision ?? {})
    ]
  );
}

export async function finishAgentRun(args: {
  runId: string;
  status: "completed" | "failed" | "escalated";
  intent: string | null;
  confidence: number | null;
  escalated: boolean;
  totalLatencyMs: number;
  totalTokensIn: number;
  totalTokensOut: number;
  error?: string | null;
}) {
  const c = await getClient();
  await c.query(
    `UPDATE "AgentRun"
        SET status=$2, intent=$3, confidence=$4, escalated=$5,
            "totalLatencyMs"=$6, "totalTokensIn"=$7, "totalTokensOut"=$8,
            error=$9, "finishedAt"=now()
      WHERE id=$1`,
    [
      args.runId,
      args.status,
      args.intent,
      args.confidence,
      args.escalated,
      args.totalLatencyMs,
      args.totalTokensIn,
      args.totalTokensOut,
      args.error ?? null
    ]
  );
}

export async function appendAssistantMessage(args: {
  tenantId: string;
  conversationId: string;
  body: string;
  runId: string;
  confidence: number;
  escalated: boolean;
}) {
  const c = await getClient();
  const res = await c.query<{ id: string }>(
    `INSERT INTO "Message" (id, "tenantId","conversationId",direction,"senderType",type,body,status,"aiConfidence","aiRunId",escalated,"updatedAt")
       VALUES (gen_random_uuid(), $1,$2,'outbound','ai','text',$3,'sent',$4,$5,$6,now())
       RETURNING id`,
    [args.tenantId, args.conversationId, args.body, args.confidence, args.runId, args.escalated]
  );
  await c.query(
    `UPDATE "Conversation" SET "lastMessageAt" = now() WHERE id = $1`,
    [args.conversationId]
  );
  return res.rows[0].id;
}

export async function loadRecentMessages(
  conversationId: string,
  limit: number
): Promise<Array<{ role: "user" | "model"; body: string }>> {
  const c = await getClient();
  const res = await c.query<{ direction: string; sender_type: string; body: string }>(
    `SELECT direction, "senderType" as sender_type, body
       FROM "Message"
      WHERE "conversationId" = $1
        AND type = 'text'
        AND body IS NOT NULL
        AND body != ''
      ORDER BY "createdAt" DESC
      LIMIT $2`,
    [conversationId, limit]
  );
  // Reverse so oldest first, map to Gemini roles
  return res.rows
    .reverse()
    .map((row) => ({
      role: row.direction === "inbound" ? ("user" as const) : ("model" as const),
      body: row.body
    }));
}

export async function disableAiForConversation(conversationId: string): Promise<void> {
  const c = await getClient();
  await c.query(
    `UPDATE "Conversation"
        SET status = 'WAITING_AGENT',
            "aiEnabled" = false,
            "currentHandlerType" = 'human'
      WHERE id = $1
        AND status NOT IN ('RESOLVED', 'CLOSED')`,
    [conversationId]
  );
}

/**
 * Mark a conversation as identity-verified in the current session.
 * Stores verifiedContactId in metadata for the duration of the conversation.
 * HU-P2-003
 */
export async function markConversationVerified(
  conversationId: string,
  contactId: string,
  tenantId: string
): Promise<void> {
  const c = await getClient();
  // Store verification state in Conversation.sessionData (JSON field merge)
  await c.query(
    `UPDATE "Conversation"
        SET "sessionData" = COALESCE("sessionData", '{}') ||
            jsonb_build_object(
              'verified', true,
              'verifiedContactId', $2::text,
              'verifiedAt', now()::text
            )
      WHERE id = $1
        AND "tenantId" = $3`,
    [conversationId, contactId, tenantId]
  );
}

/**
 * Check if a conversation is currently identity-verified in session.
 * HU-P2-003
 */
export async function isConversationVerified(
  conversationId: string,
  tenantId: string
): Promise<{ verified: boolean; contactId: string | null }> {
  const c = await getClient();
  const res = await c.query<{ sessionData: Record<string, unknown> }>(
    `SELECT "sessionData" FROM "Conversation"
      WHERE id = $1 AND "tenantId" = $2`,
    [conversationId, tenantId]
  );
  if (!res.rows.length) return { verified: false, contactId: null };
  const meta = res.rows[0].sessionData ?? {};
  return {
    verified: meta["verified"] === true,
    contactId: typeof meta["verifiedContactId"] === "string" ? meta["verifiedContactId"] : null
  };
}

export async function closeDb() {
  if (client) {
    await client.end().catch(() => {});
    client = null;
  }
}
