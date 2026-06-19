/**
 * LotteryService — tenant-scoped service for Megaloto and Quiniela API clients.
 * Loads ExternalApiConfig per tenant+product, never mixes product data.
 * HU-P2-013
 */
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../../modules/prisma/prisma.service.js";
import { LotteryClient } from "./lottery.client.js";
import type {
  LotteryCustomerDto,
  LotteryIncidentDto,
  LotteryPaymentPolicyDto,
  LotteryProduct,
  LotteryTicketDto
} from "./lottery.types.js";

@Injectable()
export class LotteryService {
  private readonly log = new Logger("LotteryService");

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService
  ) {}

  async findCustomer(
    tenantId: string,
    product: LotteryProduct,
    identifier: string,
    type: "phone" | "document"
  ): Promise<LotteryCustomerDto> {
    const client = await this.buildClient(tenantId, product);
    if (!client) {
      return { found: false, externalId: null, fullName: null, phoneMasked: null, active: null, blocked: null, errorCode: "api_not_configured" };
    }
    return client.findCustomer(identifier, type);
  }

  async getTicket(tenantId: string, product: LotteryProduct, ticketId: string): Promise<LotteryTicketDto> {
    const client = await this.buildClient(tenantId, product);
    if (!client) {
      return { found: false, ticketId: null, product: null, status: null, drawDate: null, amountPyg: null, paid: null, daysOverdue: null, errorCode: "api_not_configured" };
    }
    return client.getTicket(ticketId);
  }

  async getPaymentPolicy(tenantId: string, product: LotteryProduct): Promise<LotteryPaymentPolicyDto> {
    const client = await this.buildClient(tenantId, product);
    if (!client) {
      return { product, maxDaysToCollect: 90, businessDaysOnly: true, errorCode: "api_not_configured" };
    }
    return client.getPaymentPolicy();
  }

  async registerIncident(tenantId: string, product: LotteryProduct, description: string): Promise<LotteryIncidentDto> {
    const client = await this.buildClient(tenantId, product);
    if (!client) {
      return { ok: false, incidentId: null, errorCode: "api_not_configured" };
    }
    return client.registerIncident(description);
  }

  // ──────────────────────────────────────────────────────────────

  private async buildClient(tenantId: string, product: LotteryProduct): Promise<LotteryClient | null> {
    const cfg = await this.prisma.externalApiConfig.findUnique({
      where: { tenantId_product: { tenantId, product } }
    });

    if (!cfg || !cfg.enabled) {
      this.log.warn({ tenantId, product }, "external api config not found or disabled");
      return null;
    }

    const globalMock = this.config.get("LOTTERY_MOCK") === "true";
    const isMock = cfg.mockMode || globalMock;

    const authHeader = cfg.authSecretRef
      ? `Bearer ${cfg.authSecretRef}` // In prod, resolve from secret manager
      : "Bearer mock";

    return new LotteryClient({
      product,
      baseUrl: cfg.baseUrl,
      authHeader,
      mockMode: isMock
    });
  }
}
