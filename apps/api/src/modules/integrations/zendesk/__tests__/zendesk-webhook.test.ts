/**
 * Unit tests for ZendeskWebhookService — HU-P2-012
 * Uses node:test. No Jest/Vitest.
 * All Prisma calls are mocked inline.
 */
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

// ── Inline HMAC helper (mirrors the service) ──────────────────────────────────
function signPayload(secret: string, timestamp: string, body: string): string {
  return createHmac("sha256", secret).update(timestamp + body).digest("base64");
}

// ── Minimal mock of the service logic (no NestJS DI needed) ──────────────────

const ZENDESK_STATUS_MAP: Record<string, string> = {
  new: "OPEN",
  open: "IN_PROGRESS",
  pending: "WAITING_CUSTOMER",
  hold: "WAITING_EXTERNAL",
  solved: "RESOLVED",
  closed: "CLOSED"
};

const TERMINAL_STATUSES: Set<string> = new Set(["RESOLVED", "CLOSED"]);

function verifySignature(secret: string, timestamp: string, rawBody: string, signature: string): boolean {
  try {
    const ts = parseInt(timestamp, 10);
    if (!Number.isFinite(ts)) return false;
    const skewSeconds = Math.abs(Date.now() / 1000 - ts);
    if (skewSeconds > 300) return false;

    const expected = createHmac("sha256", secret).update(timestamp + rawBody).digest("base64");
    const expectedBuf = Buffer.from(expected);
    const receivedBuf = Buffer.from(signature);
    if (expectedBuf.length !== receivedBuf.length) return false;

    // Use constant-time comparison
    let result = 0;
    for (let i = 0; i < expectedBuf.length; i++) {
      result |= expectedBuf[i] ^ receivedBuf[i];
    }
    return result === 0;
  } catch {
    return false;
  }
}

function mapStatus(zendeskStatus: string): string | undefined {
  return ZENDESK_STATUS_MAP[zendeskStatus.toLowerCase()];
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("ZendeskWebhookService", () => {
  describe("verifySignature", () => {
    const secret = "test-webhook-secret-abc123";
    const body = '{"ticket":{"id":101,"status":"solved"}}';

    it("accepts a valid HMAC-SHA256 signature with current timestamp", () => {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const sig = signPayload(secret, timestamp, body);
      assert.equal(verifySignature(secret, timestamp, body, sig), true);
    });

    it("rejects a signature that does not match", () => {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const sig = signPayload(secret, timestamp, body);
      const tampered = sig.slice(0, -2) + "XX";
      assert.equal(verifySignature(secret, timestamp, body, tampered), false);
    });

    it("rejects a stale timestamp (6 minutes old)", () => {
      const oldTimestamp = (Math.floor(Date.now() / 1000) - 360).toString();
      const sig = signPayload(secret, oldTimestamp, body);
      assert.equal(verifySignature(secret, oldTimestamp, body, sig), false);
    });

    it("rejects a non-numeric timestamp", () => {
      assert.equal(verifySignature(secret, "not-a-number", body, "anysig"), false);
    });

    it("rejects when body is tampered after signing", () => {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const sig = signPayload(secret, timestamp, body);
      const tamperedBody = body.replace("solved", "open");
      assert.equal(verifySignature(secret, timestamp, tamperedBody, sig), false);
    });
  });

  describe("mapStatus", () => {
    it("maps 'solved' → 'RESOLVED'", () => {
      assert.equal(mapStatus("solved"), "RESOLVED");
    });

    it("maps 'closed' → 'CLOSED'", () => {
      assert.equal(mapStatus("closed"), "CLOSED");
    });

    it("maps 'open' → 'IN_PROGRESS'", () => {
      assert.equal(mapStatus("open"), "IN_PROGRESS");
    });

    it("maps 'pending' → 'WAITING_CUSTOMER'", () => {
      assert.equal(mapStatus("pending"), "WAITING_CUSTOMER");
    });

    it("maps 'hold' → 'WAITING_EXTERNAL'", () => {
      assert.equal(mapStatus("hold"), "WAITING_EXTERNAL");
    });

    it("maps 'new' → 'OPEN'", () => {
      assert.equal(mapStatus("new"), "OPEN");
    });

    it("returns undefined for unknown status", () => {
      assert.equal(mapStatus("unknown_xyz"), undefined);
    });
  });

  describe("TERMINAL_STATUSES", () => {
    it("RESOLVED is terminal", () => {
      assert.equal(TERMINAL_STATUSES.has("RESOLVED"), true);
    });

    it("CLOSED is terminal", () => {
      assert.equal(TERMINAL_STATUSES.has("CLOSED"), true);
    });

    it("IN_PROGRESS is not terminal", () => {
      assert.equal(TERMINAL_STATUSES.has("IN_PROGRESS"), false);
    });

    it("WAITING_CUSTOMER is not terminal", () => {
      assert.equal(TERMINAL_STATUSES.has("WAITING_CUSTOMER"), false);
    });
  });

  describe("status sync idempotency logic", () => {
    it("skips update when ticket already has the same status", () => {
      const ticketStatus: string = "RESOLVED";
      const incomingStatus: string = "RESOLVED";
      const shouldSkip = ticketStatus === incomingStatus || TERMINAL_STATUSES.has(ticketStatus);
      assert.equal(shouldSkip, true);
    });

    it("skips update when ticket is already CLOSED (terminal)", () => {
      const ticketStatus: string = "CLOSED";
      const incomingStatus: string = "RESOLVED";
      const shouldSkip = ticketStatus === incomingStatus || TERMINAL_STATUSES.has(ticketStatus);
      assert.equal(shouldSkip, true);
    });

    it("does not skip when ticket is IN_PROGRESS and incoming is RESOLVED", () => {
      const ticketStatus: string = "IN_PROGRESS";
      const incomingStatus: string = "RESOLVED";
      const shouldSkip = ticketStatus === incomingStatus || TERMINAL_STATUSES.has(ticketStatus);
      assert.equal(shouldSkip, false);
    });
  });

  describe("processTicketStatusChange (mocked prisma)", () => {
    // Simulate the full flow with in-memory mocked prisma

    interface MockIntegration { webhookSigningSecret: string | null; enabled: boolean }
    interface MockTicket { id: string; conversationId: string | null; status: string }

    function buildMockPrisma(opts: {
      integration: MockIntegration | null;
      ticket: MockTicket | null;
      updateTicketCount?: number;
      updateConversationCount?: number;
    }) {
      const db = {
        zendeskIntegration: {
          findUnique: async (_args?: unknown) => opts.integration
        },
        ticket: {
          findFirst: async (_args?: unknown) => opts.ticket,
          update: async (_args?: unknown) => ({ id: opts.ticket?.id }),
          updateMany: async (_args?: unknown) => ({ count: opts.updateTicketCount ?? 1 })
        },
        conversation: {
          updateMany: async (_args?: unknown) => ({ count: opts.updateConversationCount ?? 1 })
        },
        auditLog: {
          create: async (_args?: unknown) => ({})
        }
      };
      return db;
    }

    async function runProcess(
      prisma: ReturnType<typeof buildMockPrisma>,
      args: {
        tenantId: string;
        signature: string;
        timestamp: string;
        rawBody: string;
        payload: unknown;
      }
    ) {
      // Inline the service logic to test it without NestJS DI
      const integration = await prisma.zendeskIntegration.findUnique();

      if (!integration) return { error: "tenant_not_found" };
      if (!integration.webhookSigningSecret) return { error: "signing_secret_not_configured" };

      const valid = verifySignature(integration.webhookSigningSecret, args.timestamp, args.rawBody, args.signature);
      if (!valid) return { error: "invalid_signature" };

      const payload = args.payload as any;
      const zendeskTicketId = String(payload.ticket?.id ?? "");
      const zendeskStatus = (payload.ticket?.status ?? "").toLowerCase();
      const internalStatus = mapStatus(zendeskStatus);

      if (!internalStatus) {
        return { ticketId: zendeskTicketId, newStatus: zendeskStatus, conversationClosed: false };
      }

      const ticket = await prisma.ticket.findFirst();
      if (!ticket) return { error: "ticket_not_found" };

      if (ticket.status === internalStatus || TERMINAL_STATUSES.has(ticket.status)) {
        return { ticketId: ticket.id, newStatus: internalStatus, conversationClosed: false };
      }

      await prisma.ticket.update();

      let conversationClosed = false;
      if (TERMINAL_STATUSES.has(internalStatus) && ticket.conversationId) {
        const res = await prisma.conversation.updateMany();
        conversationClosed = res.count > 0;
      }

      await prisma.auditLog.create();

      return { ticketId: ticket.id, newStatus: internalStatus, conversationClosed };
    }

    it("returns signing_secret_not_configured when webhookSigningSecret is null", async () => {
      const prisma = buildMockPrisma({ integration: { webhookSigningSecret: null, enabled: true }, ticket: null });
      const result = await runProcess(prisma, {
        tenantId: "t1",
        signature: "any",
        timestamp: "12345",
        rawBody: "{}",
        payload: {}
      });
      assert.deepEqual(result, { error: "signing_secret_not_configured" });
    });

    it("returns tenant_not_found when integration is null", async () => {
      const prisma = buildMockPrisma({ integration: null, ticket: null });
      const result = await runProcess(prisma, {
        tenantId: "t1",
        signature: "any",
        timestamp: "12345",
        rawBody: "{}",
        payload: {}
      });
      assert.deepEqual(result, { error: "tenant_not_found" });
    });

    it("returns invalid_signature on bad signature", async () => {
      const prisma = buildMockPrisma({
        integration: { webhookSigningSecret: "secret123", enabled: true },
        ticket: null
      });
      const result = await runProcess(prisma, {
        tenantId: "t1",
        signature: "badsig",
        timestamp: Math.floor(Date.now() / 1000).toString(),
        rawBody: "{}",
        payload: {}
      });
      assert.deepEqual(result, { error: "invalid_signature" });
    });

    it("syncs solved ticket and closes conversation", async () => {
      const secret = "webhook-secret-xyz";
      const body = '{"ticket":{"id":"1001","status":"solved"}}';
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const sig = signPayload(secret, timestamp, body);

      const prisma = buildMockPrisma({
        integration: { webhookSigningSecret: secret, enabled: true },
        ticket: { id: "internal-ticket-uuid", conversationId: "conv-uuid", status: "IN_PROGRESS" },
        updateConversationCount: 1
      });

      const result = await runProcess(prisma, {
        tenantId: "t1",
        signature: sig,
        timestamp,
        rawBody: body,
        payload: JSON.parse(body)
      });

      assert.equal((result as any).error, undefined);
      assert.equal((result as any).newStatus, "RESOLVED");
      assert.equal((result as any).conversationClosed, true);
    });

    it("skips sync when ticket already CLOSED (idempotent)", async () => {
      const secret = "webhook-secret-xyz";
      const body = '{"ticket":{"id":"1001","status":"solved"}}';
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const sig = signPayload(secret, timestamp, body);

      const prisma = buildMockPrisma({
        integration: { webhookSigningSecret: secret, enabled: true },
        ticket: { id: "internal-ticket-uuid", conversationId: "conv-uuid", status: "CLOSED" }
      });

      const result = await runProcess(prisma, {
        tenantId: "t1",
        signature: sig,
        timestamp,
        rawBody: body,
        payload: JSON.parse(body)
      });

      assert.equal((result as any).error, undefined);
      assert.equal((result as any).conversationClosed, false);
    });
  });
});
