/**
 * Lottery API client for Megaloto and Quiniela.
 * Each product has its own HTTP client instance, configured per tenant.
 * Products are strictly isolated — never mix data between them.
 * HU-P2-013
 */
import { Logger } from "@nestjs/common";
import type {
  LotteryCustomerDto,
  LotteryIncidentDto,
  LotteryPaymentPolicyDto,
  LotteryProduct,
  LotteryTicketDto
} from "./lottery.types.js";
import {
  mockFindCustomer,
  mockGetPaymentPolicy,
  mockGetTicket,
  mockRegisterIncident
} from "./lottery.mock.js";

const API_TIMEOUT_MS = 8_000;

interface LotteryClientConfig {
  product: LotteryProduct;
  baseUrl: string;
  authHeader: string;
  mockMode: boolean;
}

export class LotteryClient {
  private readonly log: Logger;

  constructor(private readonly config: LotteryClientConfig) {
    this.log = new Logger(`LotteryClient:${config.product}`);
  }

  // ──────────────────────────────────────────────────────────────
  // Public API — all results normalized to internal DTOs
  // ──────────────────────────────────────────────────────────────

  async findCustomer(identifier: string, type: "phone" | "document"): Promise<LotteryCustomerDto> {
    if (this.config.mockMode) {
      return mockFindCustomer(this.config.product, identifier);
    }

    try {
      const url = `${this.config.baseUrl}/customers/search?${type}=${encodeURIComponent(identifier)}`;
      const res = await this.fetch(url, "GET");

      if (!res.ok) {
        return this.notFoundDto(`api_${res.status}`);
      }

      const json = await res.json().catch(() => ({})) as Record<string, unknown>;
      return this.normalizeCustomer(json);
    } catch (err) {
      this.log.error({ err, product: this.config.product }, "lottery findCustomer failed");
      return this.notFoundDto("network_error");
    }
  }

  async getTicket(ticketId: string): Promise<LotteryTicketDto> {
    if (this.config.mockMode) {
      return mockGetTicket(this.config.product, ticketId);
    }

    try {
      const url = `${this.config.baseUrl}/tickets/${encodeURIComponent(ticketId)}`;
      const res = await this.fetch(url, "GET");

      if (res.status === 404) {
        return this.notFoundTicket(null);
      }

      if (!res.ok) {
        return this.notFoundTicket(`api_${res.status}`);
      }

      const json = await res.json().catch(() => ({})) as Record<string, unknown>;
      return this.normalizeTicket(json);
    } catch (err) {
      this.log.error({ err, product: this.config.product, ticketId }, "lottery getTicket failed");
      return this.notFoundTicket("network_error");
    }
  }

  async getPaymentPolicy(): Promise<LotteryPaymentPolicyDto> {
    if (this.config.mockMode) {
      return mockGetPaymentPolicy(this.config.product);
    }

    try {
      const url = `${this.config.baseUrl}/policies/payment`;
      const res = await this.fetch(url, "GET");

      if (!res.ok) {
        return { product: this.config.product, maxDaysToCollect: 90, businessDaysOnly: true, errorCode: `api_${res.status}` };
      }

      const json = await res.json().catch(() => ({})) as Record<string, unknown>;
      return {
        product: this.config.product,
        maxDaysToCollect: typeof json["maxDaysToCollect"] === "number" ? json["maxDaysToCollect"] : 90,
        businessDaysOnly: json["businessDaysOnly"] !== false,
        errorCode: null
      };
    } catch {
      return { product: this.config.product, maxDaysToCollect: 90, businessDaysOnly: true, errorCode: "network_error" };
    }
  }

  async registerIncident(description: string): Promise<LotteryIncidentDto> {
    if (this.config.mockMode) {
      return mockRegisterIncident(this.config.product, description);
    }

    try {
      const url = `${this.config.baseUrl}/incidents`;
      const res = await this.fetch(url, "POST", { description, product: this.config.product });

      if (!res.ok) {
        return { ok: false, incidentId: null, errorCode: `api_${res.status}` };
      }

      const json = await res.json().catch(() => ({})) as Record<string, unknown>;
      return {
        ok: true,
        incidentId: typeof json["id"] === "string" ? json["id"] : null,
        errorCode: null
      };
    } catch {
      return { ok: false, incidentId: null, errorCode: "network_error" };
    }
  }

  // ──────────────────────────────────────────────────────────────
  // HTTP helpers
  // ──────────────────────────────────────────────────────────────

  private async fetch(url: string, method: string, body?: unknown): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
      const opts: RequestInit = {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": this.config.authHeader
        },
        signal: controller.signal
      };
      if (body) opts.body = JSON.stringify(body);
      return await globalThis.fetch(url, opts);
    } finally {
      clearTimeout(timer);
    }
  }

  // ──────────────────────────────────────────────────────────────
  // Normalizers — external API response → internal DTO
  // ──────────────────────────────────────────────────────────────

  private normalizeCustomer(raw: Record<string, unknown>): LotteryCustomerDto {
    const phone = typeof raw["phone"] === "string" ? raw["phone"] : null;
    return {
      found: Boolean(raw["id"] || raw["customerId"]),
      externalId: String(raw["id"] ?? raw["customerId"] ?? ""),
      fullName: typeof raw["name"] === "string" ? raw["name"] : null,
      phoneMasked: phone ? this.maskPhone(phone) : null,
      active: raw["status"] === "active",
      blocked: raw["status"] === "blocked",
      errorCode: null
    };
  }

  private normalizeTicket(raw: Record<string, unknown>): LotteryTicketDto {
    const rawStatus = String(raw["status"] ?? "");
    const status = this.normalizeStatus(rawStatus);
    const drawDate = typeof raw["drawDate"] === "string" ? raw["drawDate"] : null;
    const amount = typeof raw["amount"] === "number" ? raw["amount"] : null;
    const paid = raw["paid"] === true || rawStatus === "paid";
    const daysOverdue = typeof raw["daysOverdue"] === "number" ? raw["daysOverdue"] : 0;

    return {
      found: true,
      ticketId: String(raw["id"] ?? ""),
      product: this.config.product,
      status,
      drawDate,
      amountPyg: amount,
      paid,
      daysOverdue,
      errorCode: null
    };
  }

  private normalizeStatus(raw: string): LotteryTicketDto["status"] {
    const map: Record<string, LotteryTicketDto["status"]> = {
      pending: "pending",
      winner: "winner",
      ganador: "winner",
      not_winner: "not_winner",
      no_ganador: "not_winner",
      paid: "paid",
      pagado: "paid",
      cancelled: "cancelled",
      anulado: "cancelled",
      expired: "expired",
      vencido: "expired"
    };
    return map[raw.toLowerCase()] ?? "pending";
  }

  private maskPhone(phone: string): string {
    if (phone.length < 7) return "***";
    return phone.slice(0, 4) + "***" + phone.slice(-3);
  }

  private notFoundDto(errorCode: string | null): LotteryCustomerDto {
    return { found: false, externalId: null, fullName: null, phoneMasked: null, active: null, blocked: null, errorCode };
  }

  private notFoundTicket(errorCode: string | null): LotteryTicketDto {
    return { found: false, ticketId: null, product: null, status: null, drawDate: null, amountPyg: null, paid: null, daysOverdue: null, errorCode };
  }
}
