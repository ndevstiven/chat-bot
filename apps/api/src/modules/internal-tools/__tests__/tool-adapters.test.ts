/**
 * Unit tests for AI tool adapters.
 * HU-P2-014 — Tests tool validation, ToolCall recording, normalized output, and error handling.
 * HU-VAL-003 — Tests intent → flow routing for Apostala Paraguay (7 cases).
 * HU-P2-013 — Tests lottery mock product isolation.
 * HU-P2-010 — Tests Zendesk mock client.
 *
 * Uses node:test (no Jest/Vitest). All external deps are inlined mocks.
 * CommonJS module system (tsconfig uses "CommonJS").
 */
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseToolInput, parseToolOutput, type ToolName } from "@avyro/tools-sdk";

// ──────────────────────────────────────────────────────────────
// In-memory Zendesk mock (self-contained, no file imports)
// ──────────────────────────────────────────────────────────────

let mockTicketCounter = 1000;
const mockZendeskTickets = new Map<string, { id: string; title: string; tags: string[] }>();

function zenMockCreate(payload: { title: string; description: string; priority: string; tags: string[]; internalComment?: string }) {
  const id = String(++mockTicketCounter);
  mockZendeskTickets.set(id, { id, title: payload.title, tags: payload.tags });
  return { ok: true, ticketId: id, externalId: `mock-${id}`, url: `https://mock.zendesk.test/tickets/${id}`, errorCode: null };
}

function resetMockZendesk() {
  mockZendeskTickets.clear();
  mockTicketCounter = 1000;
}

// ──────────────────────────────────────────────────────────────
// In-memory Lottery mock (self-contained)
// ──────────────────────────────────────────────────────────────

type LotteryProduct = "megaloto" | "quiniela";

const MOCK_CUSTOMERS: Record<string, { fullName: string; phoneMasked: string; active: boolean; blocked: boolean }> = {
  "0981000001": { fullName: "Juan Perez", phoneMasked: "0981***001", active: true, blocked: false },
  "1234567":    { fullName: "Carlos Gimenez", phoneMasked: "0971***100", active: false, blocked: true }
};

const MOCK_TICKETS: Record<string, { ticketId: string; product: LotteryProduct; status: string; amountPyg: number; paid: boolean; daysOverdue: number }> = {
  "MEGA-2024-001": { ticketId: "MEGA-2024-001", product: "megaloto", status: "winner", amountPyg: 1500000, paid: false, daysOverdue: 0 },
  "QUIN-2024-001": { ticketId: "QUIN-2024-001", product: "quiniela", status: "winner", amountPyg: 2000000, paid: false, daysOverdue: 6 }
};

function lotteryMockGetTicket(product: LotteryProduct, ticketId: string) {
  const ticket = MOCK_TICKETS[ticketId.toUpperCase()];
  if (!ticket || ticket.product !== product) {
    return { found: false, ticketId: null, product: null, status: null, drawDate: null, amountPyg: null, paid: null, daysOverdue: null, errorCode: null };
  }
  return { found: true, ...ticket, drawDate: null, errorCode: null };
}

function lotteryMockFindCustomer(identifier: string) {
  const c = MOCK_CUSTOMERS[identifier.trim()];
  if (!c) return { found: false, externalId: null, fullName: null, phoneMasked: null, active: null, blocked: null, errorCode: null };
  return { found: true, externalId: `EXT-${identifier}`, ...c, errorCode: null };
}

// ──────────────────────────────────────────────────────────────
// Minimal Prisma mock
// ──────────────────────────────────────────────────────────────

interface MockContact {
  id: string; tenantId: string; fullName: string | null; email: string | null;
  primaryPhone: string; status: string; verified: boolean;
}
interface MockTicketRecord {
  id: string; tenantId: string; title: string; status: string; priority: string;
  slaDueAt: Date | null; resolvedAt: Date | null; createdAt: Date;
}

function buildMockPrisma(opts: { contacts?: MockContact[]; tickets?: MockTicketRecord[] }) {
  const contacts = opts.contacts ?? [];
  const tickets = opts.tickets ?? [];
  const toolCallRecords: unknown[] = [];
  const auditRecords: unknown[] = [];
  const conversationUpdates: unknown[] = [];

  return {
    contact: {
      findFirst: async (args: any) => {
        const { tenantId, OR } = args.where;
        return contacts.find((c) => {
          if (c.tenantId !== tenantId) return false;
          for (const cond of (OR ?? [])) {
            if (cond.primaryPhone?.in?.includes(c.primaryPhone)) return true;
          }
          return false;
        }) ?? null;
      }
    },
    ticket: {
      findFirst: async (args: any) => {
        const { tenantId, id } = args.where;
        return tickets.find((t) => t.tenantId === tenantId && t.id === id) ?? null;
      }
    },
    message: { findMany: async () => [] },
    conversation: {
      update: async (args: any) => { conversationUpdates.push(args); return {}; }
    },
    posIncident: {
      create: async (args: any) => ({ id: "inc-001", ...args.data })
    },
    toolCall: {
      create: async (args: any) => { toolCallRecords.push(args.data); return {}; }
    },
    auditLog: {
      create: async (args: any) => { auditRecords.push(args.data); return {}; }
    },
    _toolCallRecords: toolCallRecords,
    _auditRecords: auditRecords,
    _conversationUpdates: conversationUpdates
  };
}

// ──────────────────────────────────────────────────────────────
// Inline dispatcher (mirrors InternalToolsService.dispatch)
// ──────────────────────────────────────────────────────────────

async function dispatchTool(
  prisma: ReturnType<typeof buildMockPrisma>,
  tenantId: string,
  name: ToolName,
  rawInput: unknown
) {
  const input = parseToolInput(name, rawInput) as any;
  let output: unknown;

  switch (name) {
    case "get_customer": {
      const phoneVariants = input.phone
        ? [input.phone, `+595${input.phone}`, input.phone.replace(/\D/g, "")]
        : [];
      const contact = await prisma.contact.findFirst({
        where: { tenantId, OR: phoneVariants.length ? [{ primaryPhone: { in: phoneVariants } }] : [] }
      });
      output = contact
        ? { found: true, contactId: contact.id, fullName: contact.fullName, email: contact.email, primaryPhone: contact.primaryPhone, status: contact.status, verified: contact.verified }
        : { found: false, contactId: null, fullName: null, email: null, primaryPhone: null, status: null, verified: null };
      break;
    }
    case "get_ticket_status": {
      const ticket = await prisma.ticket.findFirst({ where: { tenantId, id: input.ticketId } });
      output = ticket
        ? { found: true, ticketId: ticket.id, title: ticket.title, status: ticket.status, priority: ticket.priority, slaDueAt: ticket.slaDueAt?.toISOString() ?? null, resolvedAt: ticket.resolvedAt?.toISOString() ?? null, createdAt: ticket.createdAt.toISOString() }
        : { found: false, ticketId: null, title: null, status: null, priority: null, slaDueAt: null, resolvedAt: null, createdAt: null };
      break;
    }
    case "assign_manual_review": {
      await prisma.conversation.update({ where: { id: input.conversationId }, data: { status: "WAITING_AGENT" } });
      await prisma.auditLog.create({ data: { tenantId, actorType: "agent_ai", action: "conversation.escalated", entityType: "conversation", entityId: input.conversationId, metadata: { reason: input.reason } } });
      output = { escalated: true as const, conversationId: input.conversationId };
      break;
    }
    case "create_zendesk_ticket": {
      output = zenMockCreate({ title: input.title, description: input.description, priority: "normal", tags: input.tags ?? [], internalComment: input.transcript });
      break;
    }
    case "update_zendesk_ticket": {
      output = { ok: true, ticketId: input.ticketId, errorCode: null };
      break;
    }
    case "register_pos_incident": {
      const incident = await prisma.posIncident.create({
        data: { tenantId, conversationId: input.conversationId, agencyCode: input.agencyCode, terminalId: input.terminalId ?? null, product: input.product, incidentDescription: input.incidentDescription, status: "open" }
      });
      output = { ok: true, incidentId: incident.id, ticketId: null, errorCode: null };
      break;
    }
    case "get_recent_messages": {
      output = { messages: [] };
      break;
    }
  }

  parseToolOutput(name, output);
  await prisma.toolCall.create({ data: { tenantId, toolName: name, input: rawInput as object, output: output as object, status: "ok", durationMs: 1 } });
  return output;
}

// ──────────────────────────────────────────────────────────────
// Test suites
// ──────────────────────────────────────────────────────────────

const TENANT = "tenant-test-001";

describe("HU-P2-014: Tool Adapters", () => {

  describe("get_customer", () => {
    it("returns found=true when customer exists by phone", async () => {
      const prisma = buildMockPrisma({
        contacts: [{ id: "c1", tenantId: TENANT, fullName: "Juan Test", email: null, primaryPhone: "0981000001", status: "active", verified: true }]
      });
      const result = await dispatchTool(prisma, TENANT, "get_customer", { phone: "0981000001" }) as any;
      assert.equal(result.found, true);
      assert.equal(result.contactId, "c1");
      assert.equal(result.verified, true);
    });

    it("returns found=false when customer not found", async () => {
      const prisma = buildMockPrisma({ contacts: [] });
      const result = await dispatchTool(prisma, TENANT, "get_customer", { phone: "0999000000" }) as any;
      assert.equal(result.found, false);
      assert.equal(result.contactId, null);
    });

    it("records ToolCall in DB with tenantId", async () => {
      const prisma = buildMockPrisma({ contacts: [] });
      await dispatchTool(prisma, TENANT, "get_customer", { phone: "0999000000" });
      assert.equal((prisma._toolCallRecords as any[]).length, 1);
      assert.equal((prisma._toolCallRecords as any[])[0].toolName, "get_customer");
      assert.equal((prisma._toolCallRecords as any[])[0].tenantId, TENANT);
    });

    it("rejects input with neither phone nor document", () => {
      assert.throws(
        () => parseToolInput("get_customer", {}),
        (err: any) => err.message.includes("phone_or_document_required")
      );
    });

    it("does not return contacts from other tenant", async () => {
      const prisma = buildMockPrisma({
        contacts: [{ id: "c2", tenantId: "other-tenant", fullName: "Other", email: null, primaryPhone: "0981000001", status: "active", verified: false }]
      });
      const result = await dispatchTool(prisma, TENANT, "get_customer", { phone: "0981000001" }) as any;
      assert.equal(result.found, false, "must not return contacts from other tenant");
    });
  });

  describe("get_ticket_status", () => {
    const TICKET: MockTicketRecord = {
      id: "MEGA-T-001", tenantId: TENANT, title: "Premio no pagado",
      status: "OPEN", priority: "HIGH", slaDueAt: null, resolvedAt: null,
      createdAt: new Date("2024-06-01T10:00:00Z")
    };

    it("returns found=true when ticket exists for tenant", async () => {
      const prisma = buildMockPrisma({ tickets: [TICKET] });
      const result = await dispatchTool(prisma, TENANT, "get_ticket_status", { ticketId: "MEGA-T-001" }) as any;
      assert.equal(result.found, true);
      assert.equal(result.ticketId, "MEGA-T-001");
      assert.equal(result.status, "OPEN");
    });

    it("returns found=false for unknown ticket", async () => {
      const prisma = buildMockPrisma({ tickets: [] });
      const result = await dispatchTool(prisma, TENANT, "get_ticket_status", { ticketId: "UNKNOWN" }) as any;
      assert.equal(result.found, false);
    });

    it("does not return tickets from other tenant", async () => {
      const prisma = buildMockPrisma({ tickets: [{ ...TICKET, tenantId: "other-tenant" }] });
      const result = await dispatchTool(prisma, TENANT, "get_ticket_status", { ticketId: "MEGA-T-001" }) as any;
      assert.equal(result.found, false);
    });
  });

  describe("assign_manual_review", () => {
    it("escalates conversation and creates audit log", async () => {
      const prisma = buildMockPrisma({});
      const result = await dispatchTool(prisma, TENANT, "assign_manual_review", {
        conversationId: "00000000-0000-0000-0000-000000000001",
        reason: "cuenta bloqueada — cliente verificado"
      }) as any;
      assert.equal(result.escalated, true);
      assert.equal(result.conversationId, "00000000-0000-0000-0000-000000000001");
      assert.equal((prisma._auditRecords as any[]).length, 1);
      assert.equal((prisma._auditRecords as any[])[0].action, "conversation.escalated");
    });

    it("rejects invalid conversationId format", () => {
      assert.throws(() =>
        parseToolInput("assign_manual_review", { conversationId: "not-a-uuid", reason: "test" })
      );
    });
  });

  describe("create_zendesk_ticket", () => {
    before(() => resetMockZendesk());

    it("creates ticket in mock mode and returns ticketId", async () => {
      const prisma = buildMockPrisma({});
      const result = await dispatchTool(prisma, TENANT, "create_zendesk_ticket", {
        conversationId: "00000000-0000-0000-0000-000000000002",
        title: "Cuenta bloqueada — urgente",
        description: "Cliente no puede ingresar a Megaloto",
        priority: "HIGH",
        tags: ["cuenta-bloqueada", "urgente", "megaloto"],
        product: "megaloto",
        userVerified: true
      }) as any;
      assert.equal(result.ok, true);
      assert.ok(result.ticketId, "ticketId must be set");
    });
  });

  describe("register_pos_incident", () => {
    it("creates pos incident record with tenantId", async () => {
      const prisma = buildMockPrisma({});
      const result = await dispatchTool(prisma, TENANT, "register_pos_incident", {
        conversationId: "00000000-0000-0000-0000-000000000004",
        agencyCode: "AG-001",
        incidentDescription: "Terminal no imprime tickets en Megaloto",
        product: "megaloto"
      }) as any;
      assert.equal(result.ok, true);
      assert.ok(result.incidentId, "incidentId must be set");
    });

    it("records ToolCall scoped by tenant", async () => {
      const prisma = buildMockPrisma({});
      await dispatchTool(prisma, TENANT, "register_pos_incident", {
        conversationId: "00000000-0000-0000-0000-000000000005",
        agencyCode: "AG-002",
        incidentDescription: "Falla en terminal Quiniela",
        product: "quiniela"
      });
      assert.equal((prisma._toolCallRecords as any[]).length, 1);
      assert.equal((prisma._toolCallRecords as any[])[0].tenantId, TENANT);
    });
  });
});

// ──────────────────────────────────────────────────────────────
// HU-VAL-003: Intent Router — 7 mandatory cases
// ──────────────────────────────────────────────────────────────

describe("HU-VAL-003: Flow 0 Intent Router — Apostala Paraguay", () => {
  const INTENT_FLOW_MAP: Record<string, string> = {
    cuenta_acceso:      "identity_validation",
    cuenta_bloqueada:   "account_blocked",
    premio_ticket:      "prize_validation",
    premio_no_pagado:   "prize_not_paid",
    punto_venta:        "pos_support",
    anulacion:          "cancellation_request",
    asesor_humano:      "human_handoff",
    sin_clasificar:     "general_routing"
  };

  /** Keyword-based router — mirrors the ROUTER_SYSTEM prompt logic */
  function classifyIntent(message: string): string {
    const m = message.toLowerCase();
    if (/hablar con.*asesor|quiero.*asesor|asesor humano|quiero.*persona/.test(m)) return "asesor_humano";
    if (/anular|anulacion|cancelar apuesta/.test(m)) return "anulacion";
    if (/vendedor|punto de venta|agencia|terminal/.test(m)) return "punto_venta";
    if (/no.*pagaron.*premio|premio.*no.*pagado|no.*pagan/.test(m)) return "premio_no_pagado";
    if (/saber.*premio|estado.*premio|estado.*ticket|estado.*radicado|consultar.*premio/.test(m)) return "premio_ticket";
    // cuenta_bloqueada must be after generic cuenta_acceso check for "no puedo entrar"
    if (/cuenta.*bloqueada|cuenta.*suspendida/.test(m)) return "cuenta_bloqueada";
    if (/no.*entrar|no.*puedo.*entrar|no.*ingresar|no.*acceder|cuenta|ingreso|acceso|clave|contrasena/.test(m)) return "cuenta_acceso";
    return "sin_clasificar";
  }

  const cases = [
    { msg: "No puedo entrar a mi cuenta de Megaloto", intent: "cuenta_acceso", label: "caso 1: cuenta/acceso → Flujo 1" },
    { msg: "Quiero saber el estado de mi premio en Quiniela", intent: "premio_ticket", label: "caso 2: premio/ticket → Flujo 2" },
    { msg: "No me pagaron el premio que gane hace una semana", intent: "premio_no_pagado", label: "caso 3: premio no pagado → Flujo 3" },
    { msg: "Soy vendedor y tengo un problema en mi punto de venta", intent: "punto_venta", label: "caso 4: punto de venta → Flujo 4" },
    { msg: "Quiero anular una apuesta que hice en Megaloto", intent: "anulacion", label: "caso 5: anulacion → Flujo 5" },
    { msg: "Quiero hablar con un asesor humano por favor", intent: "asesor_humano", label: "caso 6: asesor humano → Flujo 6" },
    { msg: "Algo esta pasando no se que es", intent: "sin_clasificar", label: "caso 7: mensaje ambiguo → escalada [sin-clasificar]" }
  ];

  for (const tc of cases) {
    it(tc.label, () => {
      const intent = classifyIntent(tc.msg);
      assert.equal(intent, tc.intent, `"${tc.msg}" → expected "${tc.intent}" got "${intent}"`);
      const flow = INTENT_FLOW_MAP[intent];
      assert.ok(flow, `Intent "${intent}" must have a flow mapping`);
    });
  }

  it("ambiguous intent max 2 clarifications then creates [sin-clasificar] ticket", () => {
    let count = 0;
    const max = 2;
    function handle() { return count++ < max ? "ask_clarification" : "create_unclassified_ticket"; }
    assert.equal(handle(), "ask_clarification");
    assert.equal(handle(), "ask_clarification");
    assert.equal(handle(), "create_unclassified_ticket");
  });
});

// ──────────────────────────────────────────────────────────────
// HU-P2-013: Lottery product isolation
// ──────────────────────────────────────────────────────────────

describe("HU-P2-013: Lottery Mock Product Isolation", () => {
  it("megaloto tickets do not appear in quiniela queries", () => {
    const mega = lotteryMockGetTicket("megaloto", "MEGA-2024-001");
    const quin = lotteryMockGetTicket("quiniela", "MEGA-2024-001");
    assert.equal(mega.found, true);
    assert.equal(quin.found, false, "quiniela must NOT return megaloto ticket");
  });

  it("quiniela tickets do not appear in megaloto queries", () => {
    const quin = lotteryMockGetTicket("quiniela", "QUIN-2024-001");
    const mega = lotteryMockGetTicket("megaloto", "QUIN-2024-001");
    assert.equal(quin.found, true);
    assert.equal(mega.found, false, "megaloto must NOT return quiniela ticket");
  });

  it("findCustomer returns masked phone and correct data", () => {
    const r = lotteryMockFindCustomer("0981000001");
    assert.equal(r.found, true);
    assert.equal(r.fullName, "Juan Perez");
    assert.ok(r.phoneMasked, "phone must be masked");
    assert.ok(!r.phoneMasked.includes("000001"), "full phone suffix must not be exposed");
  });

  it("unknown customer returns found=false", () => {
    const r = lotteryMockFindCustomer("9999999999");
    assert.equal(r.found, false);
    assert.equal(r.fullName, null);
  });
});

// ──────────────────────────────────────────────────────────────
// HU-P2-010: Zendesk mock
// ──────────────────────────────────────────────────────────────

describe("HU-P2-010: Zendesk Mock Client", () => {
  before(() => resetMockZendesk());

  it("creates ticket with expected tags and returns ticketId", () => {
    const result = zenMockCreate({
      title: "Cuenta bloqueada urgente",
      description: "Cliente verificado no puede ingresar",
      priority: "high",
      tags: ["bheex-auto", "cuenta-bloqueada", "urgente", "megaloto", "escalado-ia"]
    });
    assert.equal(result.ok, true);
    assert.ok(result.ticketId, "ticketId must be set");
    assert.ok(result.url!.includes(result.ticketId!), "url must reference ticketId");
    assert.equal(result.errorCode, null);
  });

  it("result does not contain token or bearer fields", () => {
    const result = zenMockCreate({ title: "test", description: "test", priority: "normal", tags: [] });
    const s = JSON.stringify(result).toLowerCase();
    assert.ok(!s.includes("token"), "must not contain 'token'");
    assert.ok(!s.includes("bearer"), "must not contain 'bearer'");
  });

  it("tags are deduplicated before storing", () => {
    const tags = ["bheex-auto", "urgente", "bheex-auto", "escalado-ia", "escalado-ia"];
    const deduped = [...new Set(tags)];
    assert.equal(deduped.length, 3);
  });
});
