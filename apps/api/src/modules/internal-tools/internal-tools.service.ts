import { Injectable, Logger } from "@nestjs/common";
import { createHash } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service.js";
import { ZendeskService } from "../integrations/zendesk/zendesk.service.js";
import { LotteryService } from "../integrations/lottery/lottery.service.js";
import { parseToolInput, parseToolOutput, type ToolName } from "@avyro/tools-sdk";

@Injectable()
export class InternalToolsService {
  private readonly log = new Logger("InternalTools");

  constructor(
    private readonly prisma: PrismaService,
    private readonly zendesk: ZendeskService,
    private readonly lottery: LotteryService
  ) {}

  async invoke(tenantId: string, runId: string | null, name: ToolName, rawInput: unknown) {
    const startedAt = Date.now();
    let status: "ok" | "error" = "ok";
    let output: unknown = null;
    let error: string | null = null;

    try {
      const input = parseToolInput(name, rawInput);
      output = await this.dispatch(tenantId, name, input);
      parseToolOutput(name, output);
      return { data: output };
    } catch (e) {
      status = "error";
      error = e instanceof Error ? e.message : "unknown_error";
      output = { error };
      this.log.warn(`tool ${name} failed: ${error}`);
      throw e;
    } finally {
      const durationMs = Date.now() - startedAt;
      // Sanitize input/output before persisting: remove any token-like fields
      const safeInput = this.sanitizeForStorage(rawInput);
      const safeOutput = this.sanitizeForStorage(output);

      await this.prisma.toolCall
        .create({
          data: {
            tenantId,
            runId: runId ?? undefined,
            toolName: name,
            input: (safeInput ?? {}) as object,
            output: (safeOutput ?? {}) as object,
            status,
            error: error ?? undefined,
            durationMs
          }
        })
        .catch((err) => this.log.error(`failed to persist tool call: ${err.message}`));
    }
  }

  private async dispatch(tenantId: string, name: ToolName, input: any): Promise<unknown> {
    switch (name) {
      case "get_customer":
        return this.getCustomer(tenantId, input);
      case "get_ticket_status":
        return this.getTicketStatus(tenantId, input);
      case "get_recent_messages":
        return this.getRecentMessages(tenantId, input);
      case "assign_manual_review":
        return this.assignManualReview(tenantId, input);
      case "create_zendesk_ticket":
        return this.createZendeskTicket(tenantId, input);
      case "update_zendesk_ticket":
        return this.updateZendeskTicket(tenantId, input);
      case "register_pos_incident":
        return this.registerPosIncident(tenantId, input);
    }
  }

  // ──────────────────────────────────────────────────────────────
  // get_customer
  // Normalize phone variants (Paraguayan +595 prefix) + document hash lookup
  // ──────────────────────────────────────────────────────────────
  private async getCustomer(tenantId: string, input: { phone?: string; document?: string }) {
    // Paraguayan phone normalization variants
    const phoneVariants = input.phone
      ? [
          input.phone,
          input.phone.startsWith("+595") ? input.phone.slice(4) : `+595${input.phone}`,
          input.phone.replace(/\D/g, ""),
          `+595${input.phone.replace(/\D/g, "")}`
        ]
      : [];

    // Hash document for secure lookup (stored as SHA-256 hex)
    const docHash = input.document
      ? createHash("sha256").update(input.document.trim()).digest("hex")
      : null;

    const contact = await this.prisma.contact.findFirst({
      where: {
        tenantId,
        OR: [
          ...(phoneVariants.length ? [{ primaryPhone: { in: phoneVariants } }] : []),
          ...(docHash ? [{ documentNumberHash: docHash }] : [])
        ]
      }
    });

    if (!contact) {
      return {
        found: false,
        contactId: null,
        fullName: null,
        email: null,
        primaryPhone: null,
        status: null,
        verified: null
      };
    }

    return {
      found: true,
      contactId: contact.id,
      fullName: contact.fullName,
      email: contact.email,
      primaryPhone: contact.primaryPhone,
      status: contact.status,
      verified: contact.verified
    };
  }

  // ──────────────────────────────────────────────────────────────
  // get_ticket_status
  // ──────────────────────────────────────────────────────────────
  private async getTicketStatus(tenantId: string, input: { ticketId: string }) {
    const ticket = await this.prisma.ticket.findFirst({
      where: { tenantId, id: input.ticketId }
    });
    if (!ticket) {
      return {
        found: false,
        ticketId: null,
        title: null,
        status: null,
        priority: null,
        slaDueAt: null,
        resolvedAt: null,
        createdAt: null
      };
    }
    return {
      found: true,
      ticketId: ticket.id,
      title: ticket.title,
      status: ticket.status,
      priority: ticket.priority,
      slaDueAt: ticket.slaDueAt?.toISOString() ?? null,
      resolvedAt: ticket.resolvedAt?.toISOString() ?? null,
      createdAt: ticket.createdAt.toISOString()
    };
  }

  // ──────────────────────────────────────────────────────────────
  // get_recent_messages
  // ──────────────────────────────────────────────────────────────
  private async getRecentMessages(tenantId: string, input: { conversationId: string; limit: number }) {
    const messages = await this.prisma.message.findMany({
      where: { tenantId, conversationId: input.conversationId },
      orderBy: { createdAt: "desc" },
      take: input.limit
    });
    return {
      messages: messages.reverse().map((m) => ({
        id: m.id,
        direction: m.direction,
        senderType: m.senderType,
        body: m.body,
        createdAt: m.createdAt.toISOString()
      }))
    };
  }

  // ──────────────────────────────────────────────────────────────
  // assign_manual_review
  // ──────────────────────────────────────────────────────────────
  private async assignManualReview(
    tenantId: string,
    input: { conversationId: string; reason: string; suggestedResponse?: string }
  ) {
    // Scope por tenant (defensa en profundidad) y updateMany para no lanzar
    // P2025 si el conversationId no existe en este tenant; devuelve error
    // recuperable que el agente IA puede manejar.
    const updated = await this.prisma.conversation.updateMany({
      where: { id: input.conversationId, tenantId },
      data: { status: "WAITING_AGENT", aiEnabled: false, currentHandlerType: "human" }
    });
    if (updated.count === 0) {
      const err = new Error("conversation_not_found");
      (err as Error & { recoverable?: boolean }).recoverable = true;
      throw err;
    }
    await this.prisma.auditLog.create({
      data: {
        tenantId,
        actorType: "agent_ai",
        action: "conversation.escalated",
        entityType: "conversation",
        entityId: input.conversationId,
        metadata: { reason: input.reason, suggestedResponse: input.suggestedResponse ?? null }
      }
    });
    return { escalated: true as const, conversationId: input.conversationId };
  }

  // ──────────────────────────────────────────────────────────────
  // create_zendesk_ticket
  // ──────────────────────────────────────────────────────────────
  private async createZendeskTicket(tenantId: string, input: any) {
    const result = await this.zendesk.createTicket(tenantId, input);
    if (!result.ok) {
      const err = new Error(result.errorCode ?? "zendesk_error");
      (err as any).code = result.errorCode;
      (err as any).recoverable = true;
      throw err;
    }

    // Link Zendesk ticket ID back to the most recent internal Ticket for this conversation
    // so webhook state-sync can find the matching record.
    if (result.ticketId && input.conversationId) {
      await this.prisma.ticket
        .updateMany({
          where: {
            tenantId,
            conversationId: input.conversationId,
            externalId: null
          },
          data: { externalId: result.ticketId }
        })
        .catch(() => {
          // Non-fatal: webhook sync will simply not find a match; audit log covers the gap
        });
    }

    return result;
  }

  // ──────────────────────────────────────────────────────────────
  // update_zendesk_ticket
  // ──────────────────────────────────────────────────────────────
  private async updateZendeskTicket(tenantId: string, input: any) {
    const result = await this.zendesk.updateTicket(tenantId, input);
    if (!result.ok) {
      const err = new Error(result.errorCode ?? "zendesk_error");
      (err as any).code = result.errorCode;
      (err as any).recoverable = true;
      throw err;
    }
    return result;
  }

  // ──────────────────────────────────────────────────────────────
  // register_pos_incident
  // ──────────────────────────────────────────────────────────────
  private async registerPosIncident(
    tenantId: string,
    input: {
      conversationId: string;
      agencyCode: string;
      incidentDescription: string;
      product: "megaloto" | "quiniela" | "general";
      terminalId?: string;
    }
  ) {
    const product = input.product === "general" ? "megaloto" : input.product;

    // Register in lottery API (or mock)
    const lotteryResult = await this.lottery.registerIncident(
      tenantId,
      product as "megaloto" | "quiniela",
      input.incidentDescription
    );

    // Persist in local PosIncident table
    const incident = await this.prisma.posIncident.create({
      data: {
        tenantId,
        conversationId: input.conversationId,
        agencyCode: input.agencyCode,
        terminalId: input.terminalId ?? null,
        product: product,
        incidentDescription: input.incidentDescription,
        status: "open"
      }
    });

    return {
      ok: true,
      incidentId: incident.id,
      ticketId: lotteryResult.incidentId ?? null,
      errorCode: lotteryResult.errorCode
    };
  }

  // ──────────────────────────────────────────────────────────────
  // Helpers
  // ──────────────────────────────────────────────────────────────

  /**
   * Remove sensitive fields before persisting tool call records.
   * Token, password, hash fields must never appear in ToolCall.input/output.
   */
  private sanitizeForStorage(data: unknown): unknown {
    if (!data || typeof data !== "object") return data;
    const SENSITIVE_KEYS = new Set([
      "token", "tokenEncrypted", "authHeader", "password", "passwordHash",
      "secret", "apiKey", "authorization", "bearer"
    ]);
    const clean = (obj: Record<string, unknown>): Record<string, unknown> => {
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj)) {
        if (SENSITIVE_KEYS.has(key.toLowerCase())) {
          result[key] = "[REDACTED]";
        } else if (value && typeof value === "object" && !Array.isArray(value)) {
          result[key] = clean(value as Record<string, unknown>);
        } else {
          result[key] = value;
        }
      }
      return result;
    };
    return clean(data as Record<string, unknown>);
  }
}
