import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ZendeskService } from "./zendesk/zendesk.service";
import { LotteryService } from "./lottery/lottery.service";

export class UpsertZendeskDto {
  baseUrl?: string;
  token?: string;
  defaultGroupId?: string;
  webhookSigningSecret?: string;
  mockMode?: boolean;
  enabled?: boolean;
}

export class UpsertLotteryDto {
  baseUrl?: string;
  authSecretRef?: string;
  mockMode?: boolean;
  enabled?: boolean;
}

@Injectable()
export class IntegrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly zendesk: ZendeskService,
    private readonly lottery: LotteryService
  ) {}

  // ── Zendesk ──────────────────────────────────────────────────────

  async getZendesk(tenantId: string) {
    const row = await this.prisma.zendeskIntegration.findUnique({ where: { tenantId } });
    if (!row) return { data: null };
    const { tokenEncrypted: _token, ...safe } = row;
    return { data: { ...safe, tokenConfigured: Boolean(_token) } };
  }

  async upsertZendesk(tenantId: string, dto: UpsertZendeskDto) {
    const encrypted = dto.token ? Buffer.from(dto.token).toString("base64") : undefined;

    const existing = await this.prisma.zendeskIntegration.findUnique({ where: { tenantId } });

    const row = existing
      ? await this.prisma.zendeskIntegration.update({
          where: { tenantId },
          data: {
            ...(dto.baseUrl !== undefined && { baseUrl: dto.baseUrl }),
            ...(encrypted !== undefined && { tokenEncrypted: encrypted }),
            ...(dto.defaultGroupId !== undefined && { defaultGroupId: dto.defaultGroupId }),
            ...(dto.webhookSigningSecret !== undefined && { webhookSigningSecret: dto.webhookSigningSecret }),
            ...(dto.mockMode !== undefined && { mockMode: dto.mockMode }),
            ...(dto.enabled !== undefined && { enabled: dto.enabled }),
            degraded: false,
            lastError: null,
            lastErrorAt: null
          }
        })
      : await this.prisma.zendeskIntegration.create({
          data: {
            tenantId,
            baseUrl: dto.baseUrl ?? "",
            tokenEncrypted: encrypted ?? "",
            defaultGroupId: dto.defaultGroupId,
            webhookSigningSecret: dto.webhookSigningSecret,
            mockMode: dto.mockMode ?? false,
            enabled: dto.enabled ?? true
          }
        });

    const { tokenEncrypted: _t, ...safe } = row;
    return { data: { ...safe, tokenConfigured: Boolean(_t) } };
  }

  async testZendesk(tenantId: string) {
    const row = await this.prisma.zendeskIntegration.findUnique({ where: { tenantId } });
    if (!row) return { data: { ok: false, errorCode: "zendesk_not_configured" } };
    if (!row.enabled) return { data: { ok: false, errorCode: "zendesk_disabled" } };

    if (row.mockMode) {
      return { data: { ok: true, mock: true, message: "mock_mode_active" } };
    }

    // Lightweight auth check: create and immediately discard a Zendesk client ping
    const testConversationId = "00000000-0000-4000-8000-000000000000";
    const result = await this.zendesk.createTicket(tenantId, {
      conversationId: testConversationId,
      title: "[Avyro test connection]",
      description: "Prueba de conexión automática — ignorar",
      priority: "LOW",
      tags: ["avyro-test"],
      product: "general",
      channelOrigin: "test",
      userVerified: false,
      intentIa: "test",
      urgencyLevel: "bajo",
      transcript: ""
    });

    if (result.ok && result.ticketId) {
      // Clean up the test ticket
      await this.zendesk.updateTicket(tenantId, {
        ticketId: result.ticketId,
        conversationId: testConversationId,
        comment: "Ticket de prueba — cerrando automáticamente",
        status: "solved"
      });
    }

    return { data: { ok: result.ok, errorCode: result.ok ? null : result.errorCode } };
  }

  // ── Lottery ───────────────────────────────────────────────────────

  async getLottery(tenantId: string) {
    const rows = await this.prisma.externalApiConfig.findMany({
      where: { tenantId },
      orderBy: { product: "asc" }
    });
    return { data: rows.map(({ authSecretRef: _s, ...safe }) => safe) };
  }

  async upsertLottery(tenantId: string, product: string, dto: UpsertLotteryDto) {
    const existing = await this.prisma.externalApiConfig.findUnique({
      where: { tenantId_product: { tenantId, product } }
    });

    const row = existing
      ? await this.prisma.externalApiConfig.update({
          where: { tenantId_product: { tenantId, product } },
          data: {
            ...(dto.baseUrl !== undefined && { baseUrl: dto.baseUrl }),
            ...(dto.authSecretRef !== undefined && { authSecretRef: dto.authSecretRef }),
            ...(dto.mockMode !== undefined && { mockMode: dto.mockMode }),
            ...(dto.enabled !== undefined && { enabled: dto.enabled }),
            lastError: null,
            lastErrorAt: null
          }
        })
      : await this.prisma.externalApiConfig.create({
          data: {
            tenantId,
            product,
            baseUrl: dto.baseUrl ?? "",
            authSecretRef: dto.authSecretRef,
            mockMode: dto.mockMode ?? true,
            enabled: dto.enabled ?? true
          }
        });

    const { authSecretRef: _s, ...safe } = row;
    return { data: safe };
  }

  async testLottery(tenantId: string, product: string) {
    const cfg = await this.prisma.externalApiConfig.findUnique({
      where: { tenantId_product: { tenantId, product } }
    });
    if (!cfg) return { data: { ok: false, errorCode: "api_not_configured" } };
    if (!cfg.enabled) return { data: { ok: false, errorCode: "api_disabled" } };
    if (cfg.mockMode) return { data: { ok: true, mock: true, message: "mock_mode_active" } };

    const result = await this.lottery.getPaymentPolicy(
      tenantId,
      product as "megaloto" | "quiniela"
    );
    const ok = !result.errorCode;
    return { data: { ok, errorCode: ok ? null : result.errorCode } };
  }
}
