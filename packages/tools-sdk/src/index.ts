import { z } from "zod";

export const TOOL_REGISTRY_VERSION = "2";

// ──────────────────────────────────────────────────────────────
// get_customer
// ──────────────────────────────────────────────────────────────
export const getCustomerInput = z
  .object({
    phone: z.string().min(7).max(20).optional(),
    document: z.string().min(3).max(40).optional()
  })
  .refine((v) => Boolean(v.phone || v.document), { message: "phone_or_document_required" });

export const getCustomerOutput = z.object({
  found: z.boolean(),
  contactId: z.string().nullable(),
  fullName: z.string().nullable(),
  email: z.string().nullable(),
  primaryPhone: z.string().nullable(),
  status: z.string().nullable(),
  verified: z.boolean().nullable()
});

// ──────────────────────────────────────────────────────────────
// get_ticket_status
// ──────────────────────────────────────────────────────────────
export const getTicketStatusInput = z.object({
  ticketId: z.string().min(1).max(100)
});

export const getTicketStatusOutput = z.object({
  found: z.boolean(),
  ticketId: z.string().nullable(),
  title: z.string().nullable(),
  status: z.string().nullable(),
  priority: z.string().nullable(),
  slaDueAt: z.string().nullable(),
  resolvedAt: z.string().nullable(),
  createdAt: z.string().nullable()
});

// ──────────────────────────────────────────────────────────────
// get_recent_messages
// ──────────────────────────────────────────────────────────────
export const getRecentMessagesInput = z.object({
  conversationId: z.string().uuid(),
  limit: z.number().int().min(1).max(20).default(10)
});

export const getRecentMessagesOutput = z.object({
  messages: z.array(
    z.object({
      id: z.string(),
      direction: z.string(),
      senderType: z.string(),
      body: z.string(),
      createdAt: z.string()
    })
  )
});

// ──────────────────────────────────────────────────────────────
// assign_manual_review
// ──────────────────────────────────────────────────────────────
export const assignManualReviewInput = z.object({
  conversationId: z.string().uuid(),
  reason: z.string().min(2).max(500),
  suggestedResponse: z.string().max(2000).optional()
});

export const assignManualReviewOutput = z.object({
  escalated: z.literal(true),
  conversationId: z.string()
});

// ──────────────────────────────────────────────────────────────
// create_zendesk_ticket
// ──────────────────────────────────────────────────────────────

/** Tags base siempre incluidos en tickets de Bheex/Apostala */
export const ZENDESK_BASE_TAGS = ["bheex-auto", "escalado-ia"] as const;

export const ZENDESK_PRODUCT_TAGS = ["megaloto", "quiniela"] as const;

export const ZENDESK_FLOW_TAGS = [
  "sin-clasificar",
  "cuenta-bloqueada",
  "ticket-no-encontrado",
  "premio-no-pagado",
  "punto-venta",
  "incidencia-tecnica",
  "anulacion",
  "kodexa",
  "urgente",
  "asesor-solicitado"
] as const;

export const createZendeskTicketInput = z.object({
  conversationId: z.string().uuid(),
  title: z.string().min(3).max(300),
  description: z.string().min(1).max(5000),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  tags: z.array(z.string().min(1).max(100)).max(30).default([]),
  /** Producto Apostala afectado */
  product: z.enum(["megaloto", "quiniela", "deportivas", "general"]).default("general"),
  /** Canal de origen del mensaje */
  channelOrigin: z.string().max(50).optional(),
  /** Si el cliente fue verificado en la sesion */
  userVerified: z.boolean().default(false),
  /** Intencion clasificada por el router IA */
  intentIa: z.string().max(100).optional(),
  /** Nivel de urgencia para el campo personalizado Zendesk */
  urgencyLevel: z.enum(["bajo", "medio", "alto", "critico"]).optional(),
  /** Transcript del chat (se agrega como nota interna) */
  transcript: z.string().max(10000).optional()
});

export const createZendeskTicketOutput = z.object({
  ok: z.boolean(),
  ticketId: z.string().nullable(),
  externalId: z.string().nullable(),
  url: z.string().nullable(),
  errorCode: z.string().nullable()
});

// ──────────────────────────────────────────────────────────────
// update_zendesk_ticket
// ──────────────────────────────────────────────────────────────
export const updateZendeskTicketInput = z.object({
  conversationId: z.string().uuid(),
  ticketId: z.string().min(1).max(100),
  comment: z.string().max(5000).optional(),
  addTags: z.array(z.string().min(1).max(100)).max(20).optional(),
  status: z.enum(["open", "pending", "hold", "solved", "closed"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional()
});

export const updateZendeskTicketOutput = z.object({
  ok: z.boolean(),
  ticketId: z.string().nullable(),
  errorCode: z.string().nullable()
});

// ──────────────────────────────────────────────────────────────
// register_pos_incident
// ──────────────────────────────────────────────────────────────
export const registerPosIncidentInput = z.object({
  conversationId: z.string().uuid(),
  agencyCode: z.string().min(1).max(50),
  incidentDescription: z.string().min(5).max(2000),
  product: z.enum(["megaloto", "quiniela", "general"]).default("general"),
  terminalId: z.string().max(100).optional()
});

export const registerPosIncidentOutput = z.object({
  ok: z.boolean(),
  incidentId: z.string().nullable(),
  ticketId: z.string().nullable(),
  errorCode: z.string().nullable()
});

// ──────────────────────────────────────────────────────────────
// Tool registry
// ──────────────────────────────────────────────────────────────

export type ToolDefinition<I extends z.ZodTypeAny, O extends z.ZodTypeAny> = {
  name: string;
  description: string;
  input: I;
  output: O;
};

export const TOOLS = {
  get_customer: {
    name: "get_customer",
    description:
      "Busca un cliente de Apostala Paraguay por telefono o numero de cedula. Devuelve datos basicos del registro. Usar antes de hablar de la cuenta del cliente.",
    input: getCustomerInput,
    output: getCustomerOutput
  },
  get_ticket_status: {
    name: "get_ticket_status",
    description:
      "Devuelve el estado actual de un ticket o radicado por su id. Usar cuando el cliente pregunte por un caso, reclamo o premio.",
    input: getTicketStatusInput,
    output: getTicketStatusOutput
  },
  get_recent_messages: {
    name: "get_recent_messages",
    description:
      "Devuelve los ultimos mensajes de la conversacion actual para entender contexto previo. Limite por defecto 10.",
    input: getRecentMessagesInput,
    output: getRecentMessagesOutput
  },
  assign_manual_review: {
    name: "assign_manual_review",
    description:
      "Escala la conversacion a un asesor humano de Apostala. Usar cuando: cuenta bloqueada, premio urgente, cliente lo solicita, tema fuera de alcance, o confianza baja.",
    input: assignManualReviewInput,
    output: assignManualReviewOutput
  },
  create_zendesk_ticket: {
    name: "create_zendesk_ticket",
    description:
      "Crea un ticket en Zendesk con los datos del caso. Usar para escalar problemas de cuenta bloqueada, premios no pagados, anulaciones y cualquier caso que requiera seguimiento del equipo.",
    input: createZendeskTicketInput,
    output: createZendeskTicketOutput
  },
  update_zendesk_ticket: {
    name: "update_zendesk_ticket",
    description:
      "Actualiza un ticket Zendesk existente con comentario, tags o estado. Usar para agregar contexto adicional o transcript como nota interna.",
    input: updateZendeskTicketInput,
    output: updateZendeskTicketOutput
  },
  register_pos_incident: {
    name: "register_pos_incident",
    description:
      "Registra una incidencia tecnica de punto de venta o vendedor de Apostala. Usar cuando un vendedor o agencia reporta un problema tecnico en su terminal.",
    input: registerPosIncidentInput,
    output: registerPosIncidentOutput
  }
} as const satisfies Record<string, ToolDefinition<z.ZodTypeAny, z.ZodTypeAny>>;

export type ToolName = keyof typeof TOOLS;
export const TOOL_NAMES = Object.keys(TOOLS) as ToolName[];

// ──────────────────────────────────────────────────────────────
// Zod → OpenAI/Gemini JSON Schema adapters
// ──────────────────────────────────────────────────────────────

function zodToOpenAiParameters(schema: z.ZodTypeAny): Record<string, unknown> {
  if (schema instanceof z.ZodEffects) return zodToOpenAiParameters(schema._def.schema);
  if (!(schema instanceof z.ZodObject)) return { type: "object", properties: {}, additionalProperties: false };
  const shape = schema.shape as Record<string, z.ZodTypeAny>;
  const properties: Record<string, unknown> = {};
  const required: string[] = [];
  for (const [key, value] of Object.entries(shape)) {
    properties[key] = zodFieldToJsonSchema(value);
    if (!value.isOptional()) required.push(key);
  }
  return {
    type: "object",
    properties,
    required,
    additionalProperties: false
  };
}

function zodFieldToJsonSchema(field: z.ZodTypeAny): Record<string, unknown> {
  if (field instanceof z.ZodOptional) return zodFieldToJsonSchema(field._def.innerType);
  if (field instanceof z.ZodDefault) return zodFieldToJsonSchema(field._def.innerType);
  if (field instanceof z.ZodNullable) {
    const inner = zodFieldToJsonSchema(field._def.innerType);
    const type = (inner.type as string | string[] | undefined) ?? "string";
    return { ...inner, type: Array.isArray(type) ? [...type, "null"] : [type, "null"] };
  }
  if (field instanceof z.ZodString) {
    const out: Record<string, unknown> = { type: "string" };
    const checks = (field._def as { checks?: Array<{ kind: string; value: number }> }).checks ?? [];
    for (const c of checks) {
      if (c.kind === "min") out.minLength = c.value;
      if (c.kind === "max") out.maxLength = c.value;
      if (c.kind === "uuid") out.format = "uuid";
    }
    return out;
  }
  if (field instanceof z.ZodNumber) {
    const out: Record<string, unknown> = { type: "number" };
    const checks = (field._def as { checks?: Array<{ kind: string; value: number }> }).checks ?? [];
    for (const c of checks) {
      if (c.kind === "int") out.type = "integer";
      if (c.kind === "min") out.minimum = c.value;
      if (c.kind === "max") out.maximum = c.value;
    }
    return out;
  }
  if (field instanceof z.ZodBoolean) return { type: "boolean" };
  if (field instanceof z.ZodLiteral) {
    return { const: field._def.value };
  }
  if (field instanceof z.ZodEnum) {
    return { type: "string", enum: field._def.values };
  }
  if (field instanceof z.ZodArray) {
    return { type: "array", items: zodFieldToJsonSchema(field._def.type) };
  }
  if (field instanceof z.ZodObject) {
    return zodToOpenAiParameters(field);
  }
  return { type: "string" };
}

export function toolToOpenAiFunction(tool: ToolDefinition<z.ZodTypeAny, z.ZodTypeAny>) {
  return {
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: zodToOpenAiParameters(tool.input)
    }
  };
}

export function allOpenAiFunctions() {
  return Object.values(TOOLS).map(toolToOpenAiFunction);
}

export function allGeminiFunctions() {
  return Object.values(TOOLS).map((tool) => ({
    name: tool.name,
    description: tool.description,
    parameters: (() => {
      const params = zodToOpenAiParameters(tool.input) as Record<string, unknown>;
      // Gemini doesn't support additionalProperties — strip it recursively
      const strip = (obj: Record<string, unknown>): Record<string, unknown> => {
        const { additionalProperties: _, ...rest } = obj;
        if (rest.properties && typeof rest.properties === "object") {
          rest.properties = Object.fromEntries(
            Object.entries(rest.properties as Record<string, unknown>).map(([k, v]) => [
              k,
              strip(v as Record<string, unknown>)
            ])
          );
        }
        return rest;
      };
      return strip(params);
    })()
  }));
}

export function parseToolInput<T extends ToolName>(
  name: T,
  raw: unknown
): z.infer<(typeof TOOLS)[T]["input"]> {
  return TOOLS[name].input.parse(raw) as z.infer<(typeof TOOLS)[T]["input"]>;
}

export function parseToolOutput<T extends ToolName>(
  name: T,
  raw: unknown
): z.infer<(typeof TOOLS)[T]["output"]> {
  return TOOLS[name].output.parse(raw) as z.infer<(typeof TOOLS)[T]["output"]>;
}
