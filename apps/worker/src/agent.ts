import { GoogleGenerativeAI, type Content, type Part } from "@google/generative-ai";
import { allGeminiFunctions, type ToolName, TOOL_NAMES } from "@avyro/tools-sdk";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { publishStreamEvent } from "./stream.js";
import { invokeTool } from "./tools-client.js";
import { fetchFlow } from "./flows-client.js";
import {
  appendAssistantMessage,
  createAgentRun,
  disableAiForConversation,
  finishAgentRun,
  loadAgentConfig,
  loadAgentConfigForIntent,
  loadRecentMessages,
  persistTrace
} from "./db.js";

export type AgentJobPayload = {
  tenantId: string;
  conversationId: string;
  messageId: string;
  content: string;
};

type RouterDecision = {
  intent: string;
  confidence: number;
  escalateNow: boolean;
  escalateReason: string | null;
  /** Apostala Flujo 0: target flow key for active_flow injection */
  flowTarget: string | null;
  /** Apostala Flujo 0: number of clarification turns used (0-2) */
  clarificationCount: number;
};

const genAI = new GoogleGenerativeAI(config.gemini.apiKey);

// Herramientas que operan sobre la conversacion en curso. Para estas, el
// conversationId se fuerza al id real del job (nunca se confia en el del LLM).
const CONVERSATION_SCOPED_TOOLS = new Set<ToolName>([
  "get_recent_messages",
  "assign_manual_review",
  "create_zendesk_ticket",
  "update_zendesk_ticket",
  "register_pos_incident"
]);

// Retry helper: respects Google's Retry-After delay from 429 responses
async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err: unknown) {
      attempt++;
      const status = (err as { status?: number }).status;
      const msg = (err as { message?: string }).message ?? "";
      const retryMatch = msg.match(/retry in (\d+(?:\.\d+)?)s/i);
      const waitSec = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) : 30;
      if (status === 429 && attempt < maxAttempts) {
        logger.warn({ attempt, waitSec }, `gemini 429 — retrying in ${waitSec}s`);
        await new Promise((r) => setTimeout(r, waitSec * 1000));
        continue;
      }
      throw err;
    }
  }
}

// Greeting fast-path: detect salutations without calling Gemini
const GREETING_PATTERNS = [
  /^(hola|hi|hey|buenas?|buenos?\s*d[ií]as?|buenas?\s*tardes?|buenas?\s*noches?|saludos?|qu[ée]\s*tal|c[oó]mo\s*est[aá]s?|hello|buen\s*d[ií]a)[\s!.?,]*$/i,
];

const GREETING_REPLIES = [
  "¡Hola! ¿En qué puedo ayudarte hoy?",
  "¡Buenas! Cuéntame, ¿qué necesitas?",
  "¡Hola! Estoy aquí para ayudarte. ¿En qué te puedo asistir?",
  "¡Bienvenido! ¿Cómo puedo ayudarte?",
];

function isGreeting(text: string): boolean {
  return GREETING_PATTERNS.some((p) => p.test(text.trim()));
}

function randomGreetingReply(): string {
  return GREETING_REPLIES[Math.floor(Math.random() * GREETING_REPLIES.length)];
}

/**
 * Router system prompt for Apostala Paraguay (Flujo 0).
 * Categorias: cuenta_acceso, cuenta_bloqueada, premio_ticket, premio_no_pagado,
 *             punto_venta, anulacion, asesor_humano, sin_clasificar, saludo, otro.
 * Productos fase 1: Megaloto y Quiniela.
 * Deportivas: deshabilitado fase 1 — clasificar como "otro" con nota.
 * Maximo 2 aclaraciones antes de escalar con sin_clasificar.
 * HU-P2-002
 */
const ROUTER_SYSTEM = `Eres el clasificador de intenciones de Apostala Paraguay (Flujo 0).
Productos fase 1: Megaloto y Quiniela. Deportivas esta deshabilitado en fase 1.
Devuelve UNICAMENTE JSON valido con la forma:
{"intent": string, "confidence": number entre 0 y 1, "escalateNow": false, "escalateReason": null, "clarificationCount": number, "flowTarget": string}.

Intenciones validas:
- "cuenta_acceso": cliente no puede entrar, olvido clave, problema de sesion
- "cuenta_bloqueada": cuenta suspendida o bloqueada explicitamente
- "premio_ticket": consulta de estado de radicado o premio (Megaloto/Quiniela)
- "premio_no_pagado": premio confirmado no recibido o fuera de plazo
- "punto_venta": vendedor, agencia, terminal, incidencia tecnica en punto de venta
- "anulacion": solicitud de anulacion de apuesta
- "asesor_humano": solicita asesor humano explicitamente
- "sin_clasificar": mensaje ambiguo tras aclaracion o ininteligible
- "saludo": saludo sin problema especifico
- "otro": no relacionado con los productos disponibles

flowTarget mapeo:
- cuenta_acceso -> "identity_validation"
- cuenta_bloqueada -> "account_blocked"
- premio_ticket -> "prize_validation"
- premio_no_pagado -> "prize_not_paid"
- punto_venta -> "pos_support"
- anulacion -> "cancellation_request"
- asesor_humano -> "human_handoff"
- sin_clasificar -> "general_routing"
- saludo -> ""
- otro -> ""

clarificationCount: numero de veces que se pidio aclaracion (0 si es primer mensaje).
Si clarificationCount >= 2 y la intencion sigue siendo sin_clasificar, pon escalateNow=true.
Nunca escales por tu cuenta en otros casos. El agente de soporte decide si escalar.`;

/** Maps Apostala intents to flow keys */
const APOSTALA_INTENT_FLOW_MAP: Record<string, string> = {
  cuenta_acceso:    "identity_validation",
  cuenta_bloqueada: "account_blocked",
  premio_ticket:    "prize_validation",
  premio_no_pagado: "prize_not_paid",
  punto_venta:      "pos_support",
  anulacion:        "cancellation_request",
  asesor_humano:    "human_handoff",
  sin_clasificar:   "general_routing"
};

const INTENT_AGENT_NAMES: Record<string, string> = {
  saludo:           "Apostala Soporte",
  cuenta_acceso:    "Agente de Cuentas",
  cuenta_bloqueada: "Agente de Cuentas",
  premio_ticket:    "Agente de Premios",
  premio_no_pagado: "Agente de Premios",
  punto_venta:      "Soporte Punto de Venta",
  anulacion:        "Agente de Anulaciones",
  asesor_humano:    "Asesor Humano",
  sin_clasificar:   "Apostala Soporte",
  otro:             "Apostala Soporte",
  // Legacy intents (kept for backward compat)
  greeting:       "Apostala Soporte",
  account_status: "Agente de Cuentas",
  ticket_status:  "Agente de Premios",
  payment_issue:  "Agente de Pagos",
  refund:         "Agente de Pagos",
  legal:          "Agente de Soporte",
  complaint:      "Agente de Soporte",
  info_request:   "Apostala Soporte",
  other:          "Apostala Soporte",
};

// Convert recent DB messages to Gemini Content history format.
// Gemini requires history to start with 'user' role — drop any leading model messages.
function buildHistory(messages: Array<{ role: "user" | "model"; body: string }>): Content[] {
  const firstUser = messages.findIndex((m) => m.role === "user");
  const trimmed = firstUser > 0 ? messages.slice(firstUser) : messages;
  return trimmed.map((m) => ({
    role: m.role,
    parts: [{ text: m.body }]
  }));
}

const DEFAULT_CFG = {
  agent_name: "Soporte Avyro",
  language: "es",
  tone: "profesional",
  system_prompt: "Eres asistente de soporte. Responde en espanol, claro y conciso. Verifica datos con las herramientas antes de afirmar.",
  manual_review_threshold: config.defaultManualReviewThreshold,
  allow_database_tools: true,
  always_escalate: [] as string[],
  active_flow: null as string | null,
  handled_intents: [] as string[],
  enabled: true
};

export async function runAgent(payload: AgentJobPayload) {
  const runStart = Date.now();
  let totalTokensIn = 0;
  let totalTokensOut = 0;

  // Load default agent config (for enabled check + fallback)
  const defaultCfg = (await loadAgentConfig(payload.tenantId)) ?? DEFAULT_CFG;

  const runId = await createAgentRun({
    tenantId: payload.tenantId,
    conversationId: payload.conversationId,
    triggerMessageId: payload.messageId
  });

  if (!defaultCfg.enabled) {
    await escalate({ payload, runId, reason: "agent_disabled", confidence: 0, runStart, totalTokensIn, totalTokensOut });
    return;
  }

  // ──────────────────────────────────────────────────────────────
  // Fast-path: greetings → instant reply, zero tokens
  // ──────────────────────────────────────────────────────────────
  if (isGreeting(payload.content)) {
    const greetName = defaultCfg.agent_name ?? "Soporte";
    const reply = randomGreetingReply();
    const outboundId = await appendAssistantMessage({
      tenantId: payload.tenantId,
      conversationId: payload.conversationId,
      body: reply,
      runId,
      confidence: 1,
      escalated: false
    });
    await publishStreamEvent(payload.conversationId, { type: "agent_name", name: greetName });
    await publishStreamEvent(payload.conversationId, { type: "intent", intent: "greeting", confidence: 1, route: "fast_path" });
    await publishStreamEvent(payload.conversationId, { type: "message", id: outboundId, body: reply });
    await publishStreamEvent(payload.conversationId, { type: "done", confidence: 1, latencyMs: Date.now() - runStart });
    await finishAgentRun({ runId, status: "completed", intent: "greeting", confidence: 1, escalated: false, totalLatencyMs: Date.now() - runStart, totalTokensIn: 0, totalTokensOut: 0 });
    return;
  }

  // Load recent conversation messages for memory context
  const recentMessages = await loadRecentMessages(payload.conversationId, config.memoryMaxMessages);

  // ──────────────────────────────────────────────────────────────
  // 1. Router — classify intent with JSON response mode
  // ──────────────────────────────────────────────────────────────
  await publishStreamEvent(payload.conversationId, { type: "typing" });
  const routerStart = Date.now();
  let routerDecision: RouterDecision;

  try {
    const routerModel = genAI.getGenerativeModel({
      model: config.gemini.routerModel,
      systemInstruction: ROUTER_SYSTEM,
      generationConfig: {
        responseMimeType: "application/json",
        maxOutputTokens: config.gemini.maxRouterTokens,
        temperature: 0
      }
    });

    const contextHint =
      recentMessages.length > 0
        ? `Contexto previo (${recentMessages.length} mensajes): ${recentMessages.map((m) => `[${m.role}]: ${m.body}`).join(" | ")}\n\nMensaje actual: ${payload.content}`
        : payload.content;

    const routerResult = await withRetry(() => routerModel.generateContent(contextHint));
    const usage = routerResult.response.usageMetadata;
    totalTokensIn += usage?.promptTokenCount ?? 0;
    totalTokensOut += usage?.candidatesTokenCount ?? 0;

    routerDecision = parseRouter(routerResult.response.text());
  } catch (err) {
    logger.error({ err }, "router failed");
    await failRun({
      payload,
      runId,
      error: err instanceof Error ? err.message : "router_failed",
      runStart,
      totalTokensIn,
      totalTokensOut
    });
    return;
  }

  await persistTrace({
    tenantId: payload.tenantId,
    runId,
    node: "router",
    model: config.gemini.routerModel,
    tokensIn: totalTokensIn,
    tokensOut: totalTokensOut,
    latencyMs: Date.now() - routerStart,
    confidence: routerDecision.confidence,
    decision: routerDecision
  });

  // ──────────────────────────────────────────────────────────────
  // 2. Load specialized agent for this intent (falls back to default)
  // ──────────────────────────────────────────────────────────────
  const cfg = (await loadAgentConfigForIntent(payload.tenantId, routerDecision.intent)) ?? DEFAULT_CFG;

  const agentDisplayName = cfg.agent_name ?? INTENT_AGENT_NAMES[routerDecision.intent] ?? "Soporte";

  await publishStreamEvent(payload.conversationId, {
    type: "intent",
    intent: routerDecision.intent,
    confidence: routerDecision.confidence,
    route: routerDecision.escalateNow ? "escalate" : "support",
    flowTarget: routerDecision.flowTarget ?? undefined
  });
  await publishStreamEvent(payload.conversationId, { type: "agent_name", name: agentDisplayName });


  // ──────────────────────────────────────────────────────────────
  // 3. Support agent — multi-turn with tool calling
  //    Flow selection: use router flowTarget (Apostala Flujo 0) or
  //    tenant-configured active_flow as fallback.
  // ──────────────────────────────────────────────────────────────
  // Apostala Flujo 0: router provides flowTarget for the specific flow.
  // Priority: routerDecision.flowTarget > cfg.active_flow
  const resolvedFlow = routerDecision.flowTarget ?? cfg.active_flow ?? null;
  const flowContent = resolvedFlow ? await fetchFlow(resolvedFlow, payload.tenantId) : "";
  const supportStart = Date.now();
  const supportSystemPrompt =
    [
      flowContent,
      cfg.system_prompt ? `## Configuración adicional\n${cfg.system_prompt}` : ""
    ]
      .filter(Boolean)
      .join("\n\n") +
    `\nTono: ${cfg.tone}. Idioma: espanol paraguayo profesional. Nunca inventes datos del cliente: usa las herramientas disponibles.` +
    `\nProductos habilitados fase 1: Megaloto, Quiniela. Deportivas = deshabilitado, no ofrecer.` +
    `\nIntencion clasificada: ${routerDecision.intent} (confianza: ${routerDecision.confidence}). Flujo activo: ${resolvedFlow ?? "ninguno"}.` +
    `\n\n## Contexto de sesion\nconversationId: ${payload.conversationId}\ntenantId: ${payload.tenantId}\nUsa EXACTAMENTE estos valores cuando llames a herramientas que requieran conversationId o tenantId.`;

  const tools = cfg.allow_database_tools ? allGeminiFunctions() : [];

  const supportModel = genAI.getGenerativeModel({
    model: config.gemini.supportModel,
    systemInstruction: supportSystemPrompt,
    tools: tools.length ? [{ functionDeclarations: tools as any }] : undefined,
    generationConfig: {
      maxOutputTokens: config.gemini.maxSupportTokens,
      temperature: 0.2
    }
  });

  // History: all previous messages except the current one (already sent as the new message)
  const history = buildHistory(recentMessages);

  const chat = supportModel.startChat({ history });

  let supportResult = await withRetry(() => chat.sendMessage(payload.content));
  let supportUsage = supportResult.response.usageMetadata;
  totalTokensIn += supportUsage?.promptTokenCount ?? 0;
  totalTokensOut += supportUsage?.candidatesTokenCount ?? 0;

  let finalText = "";
  let toolHops = 0;
  const maxHops = 4;

  while (toolHops <= maxHops) {
    const functionCalls = supportResult.response.functionCalls();

    if (!functionCalls || functionCalls.length === 0) {
      finalText = supportResult.response.text().trim();
      break;
    }

    // Execute each tool call
    const functionResponses: Part[] = [];

    for (const fc of functionCalls) {
      const name = fc.name as ToolName;
      if (!TOOL_NAMES.includes(name)) {
        functionResponses.push({ functionResponse: { name, response: { error: "unknown_tool" } } } as Part);
        continue;
      }

      // Las herramientas con alcance de conversacion nunca deben confiar en el
      // conversationId que genera el LLM: puede alucinarlo (UUID inventado) o
      // apuntar a otra conversacion/tenant. Se sobrescribe siempre con el id
      // real del job en curso.
      const rawArgs = (fc.args ?? {}) as Record<string, unknown>;
      const toolInput = CONVERSATION_SCOPED_TOOLS.has(name)
        ? { ...rawArgs, conversationId: payload.conversationId }
        : rawArgs;

      const callRes = await invokeTool({
        tenantId: payload.tenantId,
        runId,
        toolName: name,
        input: toolInput
      });

      await publishStreamEvent(payload.conversationId, {
        type: "tool_used",
        tool: name,
        ok: callRes.ok,
        durationMs: callRes.durationMs
      });

      if (name === "assign_manual_review" && callRes.ok) {
        const out = (callRes.output ?? {}) as { conversationId?: string };
        await escalate({
          payload,
          runId,
          reason: "support_agent_escalation",
          confidence: routerDecision.confidence,
          runStart,
          totalTokensIn,
          totalTokensOut,
          conversationIdOverride: out.conversationId
        });
        return;
      }

      functionResponses.push({
        functionResponse: {
          name,
          response: callRes.ok ? callRes.output ?? {} : { error: callRes.error ?? "tool_failed" }
        }
      } as Part);
    }

    // Send tool results back to Gemini
    supportResult = await withRetry(() => chat.sendMessage(functionResponses));
    supportUsage = supportResult.response.usageMetadata;
    totalTokensIn += supportUsage?.promptTokenCount ?? 0;
    totalTokensOut += supportUsage?.candidatesTokenCount ?? 0;
    toolHops++;
  }

  if (!finalText) {
    finalText = "Lo siento, no pude generar una respuesta. Estoy escalando con un agente humano.";
    await escalate({
      payload,
      runId,
      reason: "no_final_text",
      confidence: routerDecision.confidence,
      runStart,
      totalTokensIn,
      totalTokensOut
    });
    return;
  }

  await persistTrace({
    tenantId: payload.tenantId,
    runId,
    node: "support",
    model: config.gemini.supportModel,
    tokensIn: totalTokensIn,
    tokensOut: totalTokensOut,
    latencyMs: Date.now() - supportStart,
    confidence: routerDecision.confidence,
    decision: { toolHops, finalLength: finalText.length }
  });

  // Persist final AI message
  const outboundId = await appendAssistantMessage({
    tenantId: payload.tenantId,
    conversationId: payload.conversationId,
    body: finalText,
    runId,
    confidence: routerDecision.confidence,
    escalated: false
  });

  await publishStreamEvent(payload.conversationId, {
    type: "message",
    id: outboundId,
    body: finalText
  });

  const totalLatencyMs = Date.now() - runStart;

  await finishAgentRun({
    runId,
    status: "completed",
    intent: routerDecision.intent,
    confidence: routerDecision.confidence,
    escalated: false,
    totalLatencyMs,
    totalTokensIn,
    totalTokensOut
  });

  await publishStreamEvent(payload.conversationId, {
    type: "done",
    confidence: routerDecision.confidence,
    latencyMs: totalLatencyMs
  });
}

function parseRouter(raw: string): RouterDecision {
  try {
    const parsed = JSON.parse(raw) as Partial<RouterDecision & { flowTarget?: string; clarificationCount?: number }>;
    const intent = typeof parsed.intent === "string" ? parsed.intent : "otro";
    const flowTarget =
      typeof parsed.flowTarget === "string" && parsed.flowTarget
        ? parsed.flowTarget
        : (APOSTALA_INTENT_FLOW_MAP[intent] ?? null);

    return {
      intent,
      confidence:
        typeof parsed.confidence === "number" && parsed.confidence >= 0 && parsed.confidence <= 1
          ? parsed.confidence
          : 0.4,
      escalateNow: Boolean(parsed.escalateNow),
      escalateReason: typeof parsed.escalateReason === "string" ? parsed.escalateReason : null,
      flowTarget,
      clarificationCount: typeof parsed.clarificationCount === "number" ? Math.min(parsed.clarificationCount, 2) : 0
    };
  } catch {
    return { intent: "otro", confidence: 0.3, escalateNow: false, escalateReason: null, flowTarget: "general_routing", clarificationCount: 0 };
  }
}

async function escalate(args: {
  payload: AgentJobPayload;
  runId: string;
  reason: string;
  confidence: number;
  runStart: number;
  totalTokensIn: number;
  totalTokensOut: number;
  conversationIdOverride?: string;
  pendingReply?: string;
}) {
  const body =
    args.pendingReply ??
    "Te conecto con un asesor humano. En breve un miembro del equipo continuara la conversacion.";

  const outboundId = await appendAssistantMessage({
    tenantId: args.payload.tenantId,
    conversationId: args.conversationIdOverride ?? args.payload.conversationId,
    body,
    runId: args.runId,
    confidence: args.confidence,
    escalated: true
  });

  // Persist escalation state so next inbound message doesn't re-trigger AI
  await disableAiForConversation(args.conversationIdOverride ?? args.payload.conversationId);

  await publishStreamEvent(args.payload.conversationId, { type: "escalated", reason: args.reason });
  await publishStreamEvent(args.payload.conversationId, { type: "message", id: outboundId, body });
  await publishStreamEvent(args.payload.conversationId, {
    type: "done",
    confidence: args.confidence,
    latencyMs: Date.now() - args.runStart
  });

  await finishAgentRun({
    runId: args.runId,
    status: "escalated",
    intent: null,
    confidence: args.confidence,
    escalated: true,
    totalLatencyMs: Date.now() - args.runStart,
    totalTokensIn: args.totalTokensIn,
    totalTokensOut: args.totalTokensOut
  });
}

async function failRun(args: {
  payload: AgentJobPayload;
  runId: string;
  error: string;
  runStart: number;
  totalTokensIn: number;
  totalTokensOut: number;
}) {
  await publishStreamEvent(args.payload.conversationId, { type: "error", error: args.error });
  await publishStreamEvent(args.payload.conversationId, {
    type: "done",
    latencyMs: Date.now() - args.runStart
  });
  await finishAgentRun({
    runId: args.runId,
    status: "failed",
    intent: null,
    confidence: null,
    escalated: false,
    totalLatencyMs: Date.now() - args.runStart,
    totalTokensIn: args.totalTokensIn,
    totalTokensOut: args.totalTokensOut,
    error: args.error
  });
}
