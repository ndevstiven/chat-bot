/**
 * Mock implementations for Megaloto and Quiniela APIs.
 * Activated when ExternalApiConfig.mockMode = true.
 * Provides realistic but safe test data — no real customer data.
 * HU-P2-013
 */
import type {
  LotteryCustomerDto,
  LotteryIncidentDto,
  LotteryPaymentPolicyDto,
  LotteryProduct,
  LotteryTicketDto
} from "./lottery.types.js";

// ──────────────────────────────────────────────────────────────
// Mock customer data (phone/document keys)
// ──────────────────────────────────────────────────────────────
const MOCK_CUSTOMERS: Record<string, Omit<LotteryCustomerDto, "found" | "errorCode">> = {
  "0981000001": {
    externalId: "MEGA-CUST-001",
    fullName: "Juan Perez",
    phoneMasked: "0981***001",
    active: true,
    blocked: false
  },
  "0981000002": {
    externalId: "QUIN-CUST-002",
    fullName: "Maria Lopez",
    phoneMasked: "0981***002",
    active: true,
    blocked: false
  },
  "1234567": {
    externalId: "MEGA-CUST-003",
    fullName: "Carlos Gimenez",
    phoneMasked: "0971***100",
    active: false,
    blocked: true
  }
};

// ──────────────────────────────────────────────────────────────
// Mock ticket data (ticketId keys)
// ──────────────────────────────────────────────────────────────
const MOCK_TICKETS: Record<string, Omit<LotteryTicketDto, "found" | "errorCode">> = {
  "MEGA-2024-001": {
    ticketId: "MEGA-2024-001",
    product: "megaloto",
    status: "winner",
    drawDate: "2024-06-01T20:00:00Z",
    amountPyg: 1500000,
    paid: false,
    daysOverdue: 0
  },
  "MEGA-2024-002": {
    ticketId: "MEGA-2024-002",
    product: "megaloto",
    status: "paid",
    drawDate: "2024-05-15T20:00:00Z",
    amountPyg: 500000,
    paid: true,
    daysOverdue: 0
  },
  "QUIN-2024-001": {
    ticketId: "QUIN-2024-001",
    product: "quiniela",
    status: "winner",
    drawDate: "2024-06-10T18:00:00Z",
    amountPyg: 2000000,
    paid: false,
    daysOverdue: 6
  },
  "QUIN-2024-002": {
    ticketId: "QUIN-2024-002",
    product: "quiniela",
    status: "not_winner",
    drawDate: "2024-06-08T18:00:00Z",
    amountPyg: 0,
    paid: false,
    daysOverdue: 0
  }
};

// ──────────────────────────────────────────────────────────────
// Mock functions
// ──────────────────────────────────────────────────────────────

export function mockFindCustomer(
  product: LotteryProduct,
  identifier: string
): LotteryCustomerDto {
  const customer = MOCK_CUSTOMERS[identifier.trim()];
  if (!customer) {
    return { found: false, externalId: null, fullName: null, phoneMasked: null, active: null, blocked: null, errorCode: null };
  }
  return { ...customer, found: true, errorCode: null };
}

export function mockGetTicket(
  product: LotteryProduct,
  ticketId: string
): LotteryTicketDto {
  const ticket = MOCK_TICKETS[ticketId.trim().toUpperCase()];
  if (!ticket) {
    return {
      found: false, ticketId: null, product: null, status: null, drawDate: null,
      amountPyg: null, paid: null, daysOverdue: null, errorCode: null
    };
  }
  // Product isolation: don't return tickets from other products
  if (ticket.product !== product) {
    return {
      found: false, ticketId: null, product: null, status: null, drawDate: null,
      amountPyg: null, paid: null, daysOverdue: null, errorCode: null
    };
  }
  return { ...ticket, found: true, errorCode: null };
}

export function mockGetPaymentPolicy(product: LotteryProduct): LotteryPaymentPolicyDto {
  return {
    product,
    maxDaysToCollect: product === "megaloto" ? 90 : 60,
    businessDaysOnly: true,
    errorCode: null
  };
}

export function mockRegisterIncident(_product: LotteryProduct, _description: string): LotteryIncidentDto {
  return {
    ok: true,
    incidentId: `MOCK-INC-${Date.now()}`,
    errorCode: null
  };
}
