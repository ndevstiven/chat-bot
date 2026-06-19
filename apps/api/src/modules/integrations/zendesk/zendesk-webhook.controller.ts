/**
 * ZendeskWebhookController — receives Zendesk ticket status change events.
 * Validates HMAC-SHA256 signature, maps Zendesk status to internal TicketStatus,
 * updates Ticket and optionally closes the Conversation.
 * HU-P2-012
 *
 * Zendesk webhook signature format:
 *   Header: x-zendesk-webhook-signature
 *   Header: x-zendesk-webhook-signature-timestamp
 *   Signing: HMAC-SHA256(secret, timestamp + body)
 *   Encoding: base64
 */
import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Logger,
  NotFoundException,
  NotImplementedException,
  Param,
  Post,
  RawBodyRequest,
  Req
} from "@nestjs/common";
import { Request } from "express";
import { ZendeskWebhookService } from "./zendesk-webhook.service.js";

@Controller("webhooks/zendesk")
export class ZendeskWebhookController {
  private readonly log = new Logger("ZendeskWebhookController");

  constructor(private readonly webhookService: ZendeskWebhookService) {}

  /**
   * POST /webhooks/zendesk/:tenantId/ticket-status
   *
   * Zendesk sends this when a ticket changes status. Body is JSON with at least:
   * { ticket: { id, status, external_id } }
   *
   * tenantId in the path allows multi-tenant routing without exposing global secrets.
   */
  @Post(":tenantId/ticket-status")
  @HttpCode(200)
  async handleTicketStatusChange(
    @Param("tenantId") tenantId: string,
    @Headers("x-zendesk-webhook-signature") signature: string | undefined,
    @Headers("x-zendesk-webhook-signature-timestamp") timestamp: string | undefined,
    @Body() body: unknown,
    @Req() req: RawBodyRequest<Request>
  ): Promise<{ received: true }> {
    // Raw body needed for HMAC verification — must match exactly what Zendesk sent
    const rawBody = req.rawBody?.toString("utf-8") ?? JSON.stringify(body);

    if (!signature || !timestamp) {
      this.log.warn({ tenantId }, "missing zendesk webhook signature headers");
      throw new BadRequestException("missing_signature_headers");
    }

    const result = await this.webhookService.processTicketStatusChange({
      tenantId,
      signature,
      timestamp,
      rawBody,
      payload: body as ZendeskTicketStatusPayload
    });

    if (result.error === "signing_secret_not_configured") {
      throw new NotImplementedException("zendesk_webhook_not_configured");
    }
    if (result.error === "tenant_not_found") {
      // Return 200 anyway to avoid Zendesk retries for permanently missing tenants
      this.log.error({ tenantId }, "tenant not found for zendesk webhook");
      return { received: true };
    }
    if (result.error === "invalid_signature") {
      this.log.warn({ tenantId }, "invalid zendesk webhook signature");
      throw new BadRequestException("invalid_signature");
    }
    if (result.error === "ticket_not_found") {
      // Ticket may have been deleted or belongs to another system — accept silently
      this.log.warn({ tenantId, result }, "ticket not found for zendesk webhook");
      return { received: true };
    }

    this.log.log({ tenantId, ticketId: result.ticketId, newStatus: result.newStatus }, "zendesk ticket status synced");
    return { received: true };
  }
}

/** Minimal shape of Zendesk ticket status webhook payload */
export interface ZendeskTicketStatusPayload {
  ticket?: {
    id?: number | string;
    status?: string;
    external_id?: string | null;
    subject?: string;
  };
}
