/**
 * ZendeskWebhookService — processes Zendesk ticket status change events.
 *
 * Responsibilities:
 * 1. Load tenant's ZendeskIntegration to get the signing secret
 * 2. Validate HMAC-SHA256 signature (timing-safe comparison)
 * 3. Map Zendesk status → internal TicketStatus
 * 4. Update Ticket record; close Conversation if ticket is solved/closed
 * 5. Write AuditLog entry
 *
 * HU-P2-012
 */
import { Injectable, Logger } from "@nestjs/common";
import { createHmac, timingSafeEqual } from "node:crypto";
import { PrismaService } from "../../../modules/prisma/prisma.service.js";
import type { ZendeskTicketStatusPayload } from "./zendesk-webhook.controller.js";

/** Zendesk status → internal TicketStatus mapping */
const ZENDESK_STATUS_MAP: Record<string, string> = {
  new: "OPEN",
  open: "IN_PROGRESS",
  pending: "WAITING_CUSTOMER",
  hold: "WAITING_EXTERNAL",
  solved: "RESOLVED",
  closed: "CLOSED"
};

/** TicketStatus values that indicate the issue is done — close the Conversation */
const TERMINAL_STATUSES = new Set(["RESOLVED", "CLOSED"]);

type WebhookResult =
  | { error: "signing_secret_not_configured" }
  | { error: "tenant_not_found" }
  | { error: "invalid_signature" }
  | { error: "ticket_not_found" }
  | { ticketId: string; newStatus: string; conversationClosed: boolean; error?: never };

@Injectable()
export class ZendeskWebhookService {
  private readonly log = new Logger("ZendeskWebhookService");

  constructor(private readonly prisma: PrismaService) {}

  async processTicketStatusChange(args: {
    tenantId: string;
    signature: string;
    timestamp: string;
    rawBody: string;
    payload: ZendeskTicketStatusPayload;
  }): Promise<WebhookResult> {
    // 1. Load signing secret for this tenant
    const integration = await this.prisma.zendeskIntegration.findUnique({
      where: { tenantId: args.tenantId },
      select: { webhookSigningSecret: true, enabled: true }
    });

    if (!integration) {
      return { error: "tenant_not_found" };
    }

    if (!integration.webhookSigningSecret) {
      return { error: "signing_secret_not_configured" };
    }

    // 2. Validate HMAC-SHA256 signature
    // Zendesk signs: HMAC-SHA256(secret, timestamp + body), encoded as base64
    const valid = this.verifySignature(
      integration.webhookSigningSecret,
      args.timestamp,
      args.rawBody,
      args.signature
    );

    if (!valid) {
      return { error: "invalid_signature" };
    }

    // 3. Extract Zendesk ticket id and status
    const zendeskTicketId = String(args.payload.ticket?.id ?? "");
    const zendeskStatus = args.payload.ticket?.status?.toLowerCase() ?? "";
    const internalStatus = ZENDESK_STATUS_MAP[zendeskStatus];

    if (!internalStatus) {
      // Unknown status — log and accept silently to avoid Zendesk retries
      this.log.warn({ tenantId: args.tenantId, zendeskStatus }, "unknown zendesk status — ignoring");
      return { ticketId: zendeskTicketId, newStatus: zendeskStatus, conversationClosed: false };
    }

    // 4. Find our internal Ticket by externalId (we store Zendesk ticket id in externalId)
    const ticket = await this.prisma.ticket.findFirst({
      where: { tenantId: args.tenantId, externalId: zendeskTicketId },
      select: { id: true, conversationId: true, status: true }
    });

    if (!ticket) {
      this.log.warn({ tenantId: args.tenantId, zendeskTicketId }, "no matching internal ticket for zendesk event");
      return { error: "ticket_not_found" };
    }

    // Skip if already at same or terminal status (idempotency)
    if (ticket.status === internalStatus || TERMINAL_STATUSES.has(ticket.status ?? "")) {
      this.log.log({ ticketId: ticket.id, internalStatus }, "ticket status already synced or terminal — skipping");
      return { ticketId: ticket.id, newStatus: internalStatus, conversationClosed: false };
    }

    // 5. Update Ticket status
    await this.prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        status: internalStatus as any,
        resolvedAt: TERMINAL_STATUSES.has(internalStatus) ? new Date() : undefined
      }
    });

    // 6. If terminal, close the linked Conversation (if not already closed/resolved)
    let conversationClosed = false;
    if (TERMINAL_STATUSES.has(internalStatus) && ticket.conversationId) {
      const updateResult = await this.prisma.conversation.updateMany({
        where: {
          id: ticket.conversationId,
          tenantId: args.tenantId,
          status: { notIn: ["RESOLVED", "CLOSED"] }
        },
        data: {
          status: internalStatus === "RESOLVED" ? "RESOLVED" : "CLOSED",
          closedAt: new Date()
        }
      });
      conversationClosed = updateResult.count > 0;
    }

    // 7. Audit log
    await this.prisma.auditLog
      .create({
        data: {
          tenantId: args.tenantId,
          actorType: "system",
          action: "zendesk.ticket.status_synced",
          entityType: "ticket",
          entityId: ticket.id,
          metadata: {
            zendeskTicketId,
            zendeskStatus,
            internalStatus,
            conversationClosed,
            conversationId: ticket.conversationId
          }
        }
      })
      .catch((e) => this.log.error({ err: e.message }, "failed to write audit log for zendesk sync"));

    return { ticketId: ticket.id, newStatus: internalStatus, conversationClosed };
  }

  // ──────────────────────────────────────────────────────────────
  // HMAC verification
  // Zendesk docs: https://developer.zendesk.com/documentation/event-connectors/webhooks/verifying/
  // Signature = base64(HMAC-SHA256(signingSecret, timestamp + body))
  // ──────────────────────────────────────────────────────────────
  private verifySignature(secret: string, timestamp: string, rawBody: string, signature: string): boolean {
    try {
      // Reject stale requests older than 5 minutes (300 seconds)
      const ts = parseInt(timestamp, 10);
      if (!Number.isFinite(ts)) return false;
      const skewSeconds = Math.abs(Date.now() / 1000 - ts);
      if (skewSeconds > 300) {
        this.log.warn({ skewSeconds }, "zendesk webhook timestamp too old");
        return false;
      }

      const expected = createHmac("sha256", secret)
        .update(timestamp + rawBody)
        .digest("base64");

      const expectedBuf = Buffer.from(expected);
      const receivedBuf = Buffer.from(signature);

      // Lengths must match for timingSafeEqual to work
      if (expectedBuf.length !== receivedBuf.length) return false;

      return timingSafeEqual(expectedBuf, receivedBuf);
    } catch {
      return false;
    }
  }
}
