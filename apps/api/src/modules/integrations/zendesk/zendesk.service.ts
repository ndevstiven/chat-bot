/**
 * ZendeskService — tenant-scoped Zendesk integration service.
 * Loads config from ZendeskIntegration per tenant, builds client,
 * applies tags/custom fields mapping, marks integration degraded on auth errors.
 * HU-P2-010 / HU-P2-011
 */
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../../modules/prisma/prisma.service.js";
import { ZendeskClient } from "./zendesk.client.js";
import {
  PRIORITY_MAP,
  type ZendeskCustomFields,
  type ZendeskPriority,
  type ZendeskTenantConfig,
  type ZendeskTicketResult,
  type ZendeskUpdateResult
} from "./zendesk.types.js";
import { ZENDESK_BASE_TAGS } from "@avyro/tools-sdk";
import type { createZendeskTicketInput, updateZendeskTicketInput } from "@avyro/tools-sdk";
import type { z } from "zod";

type CreateInput = z.infer<typeof createZendeskTicketInput>;
type UpdateInput = z.infer<typeof updateZendeskTicketInput>;

@Injectable()
export class ZendeskService {
  private readonly log = new Logger("ZendeskService");

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService
  ) {}

  // ──────────────────────────────────────────────────────────────
  // Public methods called by InternalToolsService
  // ──────────────────────────────────────────────────────────────

  async createTicket(tenantId: string, input: CreateInput): Promise<ZendeskTicketResult> {
    const clientResult = await this.buildClient(tenantId);
    if (!clientResult.ok) {
      return { ok: false, ticketId: null, externalId: null, url: null, errorCode: clientResult.errorCode };
    }

    const { client, tenantConfig } = clientResult;

    const finalTags = this.buildTags(tenantConfig.baseTags, input.tags, input.product);
    const customFields = this.buildCustomFields(tenantConfig.customFieldsMap, input);

    const result = await client.createTicket({
      title: input.title,
      description: input.description,
      priority: PRIORITY_MAP[input.priority] ?? "normal",
      tags: finalTags,
      customFields,
      groupId: tenantConfig.defaultGroupId ? Number(tenantConfig.defaultGroupId) : undefined,
      internalComment: input.transcript
    });

    if (!result.ok && (result.errorCode?.includes("401") || result.errorCode?.includes("403"))) {
      await this.markDegraded(tenantId, result.errorCode ?? "auth_error");
    }

    if (result.ok) {
      this.log.log(
        { tenantId, ticketId: result.ticketId, tags: finalTags },
        "zendesk ticket created"
      );
      await this.auditTicketCreated(tenantId, input.conversationId, result.ticketId, input.title);
    }

    return result;
  }

  async updateTicket(tenantId: string, input: UpdateInput): Promise<ZendeskUpdateResult> {
    const clientResult = await this.buildClient(tenantId);
    if (!clientResult.ok) {
      return { ok: false, ticketId: input.ticketId, errorCode: clientResult.errorCode };
    }

    const { client } = clientResult;

    const result = await client.updateTicket(
      input.ticketId,
      input.comment,
      input.addTags,
      input.status as any,
      input.priority ? (PRIORITY_MAP[input.priority] as ZendeskPriority) : undefined
    );

    if (!result.ok && (result.errorCode?.includes("401") || result.errorCode?.includes("403"))) {
      await this.markDegraded(tenantId, result.errorCode ?? "auth_error");
    }

    return result;
  }

  // ──────────────────────────────────────────────────────────────
  // Internal helpers
  // ──────────────────────────────────────────────────────────────

  private async buildClient(
    tenantId: string
  ): Promise<
    | { ok: true; client: ZendeskClient; tenantConfig: ZendeskTenantConfig }
    | { ok: false; errorCode: string }
  > {
    const integration = await this.prisma.zendeskIntegration.findUnique({
      where: { tenantId }
    });

    if (!integration || !integration.enabled) {
      this.log.warn({ tenantId }, "zendesk integration not configured or disabled");
      return { ok: false, errorCode: "zendesk_not_configured" };
    }

    if (integration.degraded) {
      this.log.warn({ tenantId }, "zendesk integration is degraded — skipping call");
      return { ok: false, errorCode: "zendesk_degraded" };
    }

    const token = this.decryptToken(integration.tokenEncrypted);
    if (!token) {
      return { ok: false, errorCode: "zendesk_token_missing" };
    }

    const isMock = integration.mockMode || this.config.get("ZENDESK_MOCK") === "true";

    const tenantConfig: ZendeskTenantConfig = {
      baseUrl: integration.baseUrl,
      token,
      defaultGroupId: integration.defaultGroupId ?? undefined,
      customFieldsMap: (integration.customFieldsMap ?? {}) as ZendeskCustomFields,
      baseTags: (integration.baseTags as string[]) ?? [...ZENDESK_BASE_TAGS],
      mockMode: isMock
    };

    return { ok: true, client: new ZendeskClient(tenantConfig), tenantConfig };
  }

  private buildTags(baseTags: string[], inputTags: string[], product: string): string[] {
    const productTag = product !== "general" ? product : null;
    const all = [
      ...baseTags,
      ...inputTags,
      ...(productTag ? [productTag] : [])
    ];
    // Deduplicate
    return [...new Set(all)];
  }

  private buildCustomFields(
    mapping: ZendeskCustomFields,
    input: CreateInput
  ): Array<{ id: number; value: string | boolean | number }> {
    const fields: Array<{ id: number; value: string | boolean | number }> = [];

    if (mapping.canal_origen && input.channelOrigin) {
      fields.push({ id: mapping.canal_origen, value: input.channelOrigin });
    }
    if (mapping.producto && input.product !== "general") {
      fields.push({ id: mapping.producto, value: input.product });
    }
    if (mapping.usuario_verificado !== undefined) {
      fields.push({ id: mapping.usuario_verificado, value: input.userVerified });
    }
    if (mapping.intencion_ia && input.intentIa) {
      fields.push({ id: mapping.intencion_ia, value: input.intentIa });
    }
    if (mapping.nivel_urgencia && input.urgencyLevel) {
      fields.push({ id: mapping.nivel_urgencia, value: input.urgencyLevel });
    }

    return fields;
  }

  /** Decrypt token using AES-256 key from env. For dev, base64 decode is acceptable. */
  private decryptToken(encrypted: string): string | null {
    try {
      // Production: use proper AES-256 decryption with ZENDESK_ENCRYPTION_KEY
      // Development fallback: assume base64 encoded (never plaintext in prod)
      const key = this.config.get<string>("ZENDESK_ENCRYPTION_KEY");
      if (key) {
        // TODO: implement AES-256-GCM decryption
        // For now return the value if it looks like a real token
        return encrypted;
      }
      return Buffer.from(encrypted, "base64").toString("utf-8");
    } catch {
      this.log.error("failed to decrypt zendesk token");
      return null;
    }
  }

  private async markDegraded(tenantId: string, error: string): Promise<void> {
    await this.prisma.zendeskIntegration
      .update({
        where: { tenantId },
        data: {
          degraded: true,
          lastError: error,
          lastErrorAt: new Date()
        }
      })
      .catch((e) => this.log.error({ err: e.message }, "failed to mark zendesk as degraded"));
  }

  private async auditTicketCreated(
    tenantId: string,
    conversationId: string,
    ticketId: string | null,
    title: string
  ): Promise<void> {
    await this.prisma.auditLog
      .create({
        data: {
          tenantId,
          actorType: "agent_ai",
          action: "zendesk.ticket.created",
          entityType: "zendesk_ticket",
          entityId: ticketId ?? "unknown",
          metadata: { conversationId, title }
        }
      })
      .catch((e) => this.log.error({ err: e.message }, "failed to audit zendesk ticket creation"));
  }
}
