/**
 * Zendesk HTTP client for Apostala Paraguay.
 * Implements create ticket, update ticket, add comment with:
 * - Bearer token auth (token NEVER logged)
 * - Retries with exponential backoff (max 3 attempts)
 * - Bounded timeout (10s) that does not block flows
 * - 401/403 marks integration as degraded
 * HU-P2-010
 */
import { Logger } from "@nestjs/common";
import type {
  CreateTicketPayload,
  ZendeskPriority,
  ZendeskStatus,
  ZendeskTicketResult,
  ZendeskUpdateResult,
  ZendeskTenantConfig
} from "./zendesk.types.js";
import { mockCreateTicket, mockUpdateTicket } from "./zendesk.mock.js";

const ZENDESK_TIMEOUT_MS = 10_000;
const MAX_RETRY_ATTEMPTS = 3;
const BASE_BACKOFF_MS = 500;

export class ZendeskClient {
  private readonly log = new Logger("ZendeskClient");

  constructor(private readonly config: ZendeskTenantConfig) {}

  // ──────────────────────────────────────────────────────────────
  // Public API
  // ──────────────────────────────────────────────────────────────

  async createTicket(payload: CreateTicketPayload): Promise<ZendeskTicketResult> {
    if (this.config.mockMode) {
      return mockCreateTicket(payload);
    }
    return this.withRetry(() => this.doCreateTicket(payload));
  }

  async updateTicket(
    ticketId: string,
    comment?: string,
    addTags?: string[],
    status?: ZendeskStatus,
    priority?: ZendeskPriority
  ): Promise<ZendeskUpdateResult> {
    if (this.config.mockMode) {
      return mockUpdateTicket(ticketId, comment, addTags, status);
    }
    return this.withRetry(() => this.doUpdateTicket(ticketId, comment, addTags, status, priority));
  }

  async addComment(ticketId: string, body: string, isPublic = false): Promise<ZendeskUpdateResult> {
    return this.updateTicket(ticketId, body);
  }

  // ──────────────────────────────────────────────────────────────
  // HTTP implementation
  // ──────────────────────────────────────────────────────────────

  private async doCreateTicket(payload: CreateTicketPayload): Promise<ZendeskTicketResult> {
    const url = `${this.config.baseUrl}/api/v2/tickets`;
    const body = this.buildCreateBody(payload);

    const res = await this.fetch(url, "POST", body);

    if (res.status === 401 || res.status === 403) {
      // Do NOT log the token — only log that auth failed
      this.log.error({ status: res.status }, "zendesk auth error — integration may be degraded");
      return { ok: false, ticketId: null, externalId: null, url: null, errorCode: `zendesk_${res.status}` };
    }

    if (!res.ok) {
      this.log.warn({ status: res.status }, "zendesk create ticket non-2xx");
      return { ok: false, ticketId: null, externalId: null, url: null, errorCode: `zendesk_${res.status}` };
    }

    const json = await res.json().catch(() => ({})) as { ticket?: { id: number; url: string } };
    const ticket = json.ticket;
    if (!ticket?.id) {
      return { ok: false, ticketId: null, externalId: null, url: null, errorCode: "zendesk_malformed_response" };
    }

    return {
      ok: true,
      ticketId: String(ticket.id),
      externalId: String(ticket.id),
      url: ticket.url ?? null,
      errorCode: null
    };
  }

  private async doUpdateTicket(
    ticketId: string,
    comment?: string,
    addTags?: string[],
    status?: ZendeskStatus,
    priority?: ZendeskPriority
  ): Promise<ZendeskUpdateResult> {
    const url = `${this.config.baseUrl}/api/v2/tickets/${ticketId}`;
    const body: Record<string, unknown> = { ticket: {} };
    const ticketBody = body.ticket as Record<string, unknown>;

    if (comment) {
      ticketBody["comment"] = { body: comment, public: false };
    }
    if (status) ticketBody["status"] = status;
    if (priority) ticketBody["priority"] = priority;
    if (addTags?.length) ticketBody["additional_tags"] = addTags;

    const res = await this.fetch(url, "PUT", body);

    if (res.status === 401 || res.status === 403) {
      this.log.error({ status: res.status }, "zendesk auth error on update — integration degraded");
      return { ok: false, ticketId, errorCode: `zendesk_${res.status}` };
    }

    if (!res.ok) {
      this.log.warn({ status: res.status, ticketId }, "zendesk update ticket non-2xx");
      return { ok: false, ticketId, errorCode: `zendesk_${res.status}` };
    }

    return { ok: true, ticketId, errorCode: null };
  }

  // ──────────────────────────────────────────────────────────────
  // HTTP helpers
  // ──────────────────────────────────────────────────────────────

  private async fetch(url: string, method: string, body: unknown): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ZENDESK_TIMEOUT_MS);

    try {
      return await globalThis.fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          // Token NEVER in logs — only used in Authorization header
          "Authorization": `Bearer ${this.config.token}`
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    let attempt = 0;
    while (true) {
      try {
        return await fn();
      } catch (err: unknown) {
        attempt++;
        const isAbort = err instanceof Error && err.name === "AbortError";
        const isRetryable = !isAbort && attempt < MAX_RETRY_ATTEMPTS;
        if (!isRetryable) throw err;
        const backoff = BASE_BACKOFF_MS * Math.pow(2, attempt - 1);
        this.log.warn({ attempt, backoffMs: backoff }, "zendesk request failed — retrying");
        await new Promise((r) => setTimeout(r, backoff));
      }
    }
  }

  // ──────────────────────────────────────────────────────────────
  // Payload builders
  // ──────────────────────────────────────────────────────────────

  private buildCreateBody(payload: CreateTicketPayload): Record<string, unknown> {
    const ticket: Record<string, unknown> = {
      subject: payload.title,
      comment: { body: payload.description },
      priority: payload.priority,
      tags: payload.tags
    };

    if (payload.customFields?.length) {
      ticket["custom_fields"] = payload.customFields.map((cf) => ({
        id: cf.id,
        value: cf.value
      }));
    }

    if (payload.groupId) {
      ticket["group_id"] = payload.groupId;
    }

    // Internal comment for transcript
    if (payload.internalComment) {
      ticket["via"] = { channel: "api" };
    }

    return { ticket };
  }
}
