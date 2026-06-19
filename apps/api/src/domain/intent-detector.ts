import type { IntentCode, IntentDetection } from "@avyro/shared";

const rules: Array<{ intent: IntentCode; patterns: RegExp[]; requiresHuman?: boolean; requiredIdentity?: IntentDetection["requiredIdentity"] }> = [
  { intent: "missing_receipt", patterns: [/comprobante/i, /recibo/i, /tirilla/i], requiredIdentity: "document" },
  { intent: "missing_invoice", patterns: [/factura/i], requiredIdentity: "document" },
  { intent: "balance_query", patterns: [/saldo/i], requiredIdentity: "strong" },
  { intent: "recent_bets", patterns: [/apuesta/i, /jugad/i], requiredIdentity: "strong" },
  { intent: "pending_prizes", patterns: [/premio/i, /gan(e|é|e)/i], requiredIdentity: "strong" },
  { intent: "payment_claim", patterns: [/pago/i, /retiro/i, /no me pagaron/i], requiresHuman: true, requiredIdentity: "strong" },
  { intent: "recover_access", patterns: [/acceso/i, /clave/i, /contrase(n|ñ)a/i], requiresHuman: true, requiredIdentity: "strong" },
  { intent: "human_handoff", patterns: [/asesor/i, /humano/i, /agente/i], requiresHuman: true, requiredIdentity: "none" }
];

export function detectIntent(text: string): IntentDetection {
  const normalized = text.trim();
  const match = rules.find((rule) => rule.patterns.some((pattern) => pattern.test(normalized)));

  if (!match) {
    return {
      intent: "unknown",
      confidence: 0.35,
      requiresHuman: true,
      requiredIdentity: "none"
    };
  }

  return {
    intent: match.intent,
    confidence: 0.82,
    requiresHuman: Boolean(match.requiresHuman),
    requiredIdentity: match.requiredIdentity ?? "phone"
  };
}

export function suggestedReply(detection: IntentDetection): string {
  if (detection.requiresHuman) {
    return "Voy a transferirte con un asesor. Ya deje el caso priorizado con el contexto de esta conversacion.";
  }

  const copy: Record<IntentCode, string> = {
    missing_receipt: "Puedo ayudarte a reenviar el comprobante. Para proteger tu informacion, primero validare tu identidad.",
    missing_invoice: "Puedo ayudarte a consultar y reenviar la factura. Primero validare tu identidad.",
    balance_query: "Puedo consultar tu saldo de forma segura. Necesito validar tu identidad antes de mostrar informacion sensible.",
    recent_bets: "Puedo consultar tus apuestas recientes despues de validar tu identidad.",
    pending_prizes: "Puedo revisar si tienes premios pendientes despues de validar tu identidad.",
    payment_claim: "Tu reclamo de pago requiere revision de un asesor autorizado.",
    recover_access: "La recuperacion de acceso requiere validacion reforzada con un asesor.",
    human_handoff: "Voy a transferirte con un asesor.",
    unknown: "Necesito mas informacion para ayudarte. Si prefieres, puedo transferirte con un asesor."
  };

  return copy[detection.intent];
}
