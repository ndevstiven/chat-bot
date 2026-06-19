/**
 * Internal DTOs for lottery product APIs (Megaloto / Quiniela).
 * External responses from both products are normalized to these types.
 * HU-P2-013
 */

export type LotteryProduct = "megaloto" | "quiniela";

/** Normalized customer DTO returned by both Megaloto and Quiniela APIs */
export interface LotteryCustomerDto {
  found: boolean;
  externalId: string | null;
  fullName: string | null;
  /** Masked phone — never expose full number */
  phoneMasked: string | null;
  /** Whether the account is active in the product */
  active: boolean | null;
  /** Account blocked status */
  blocked: boolean | null;
  errorCode: string | null;
}

/** Normalized ticket/radicado status DTO */
export interface LotteryTicketDto {
  found: boolean;
  ticketId: string | null;
  product: LotteryProduct | null;
  status: LotteryTicketStatus | null;
  /** Draw date ISO string */
  drawDate: string | null;
  /** Amount in PYG (Paraguayan Guarani) */
  amountPyg: number | null;
  /** Whether the prize was already paid */
  paid: boolean | null;
  /** Days since payment was due (positive = overdue) */
  daysOverdue: number | null;
  errorCode: string | null;
}

export type LotteryTicketStatus =
  | "pending"
  | "winner"
  | "not_winner"
  | "paid"
  | "cancelled"
  | "expired";

/** Normalized payment policy DTO */
export interface LotteryPaymentPolicyDto {
  product: LotteryProduct;
  /** Maximum days to collect a prize */
  maxDaysToCollect: number;
  /** Business days only */
  businessDaysOnly: boolean;
  errorCode: string | null;
}

/** Incident registration result */
export interface LotteryIncidentDto {
  ok: boolean;
  incidentId: string | null;
  errorCode: string | null;
}
