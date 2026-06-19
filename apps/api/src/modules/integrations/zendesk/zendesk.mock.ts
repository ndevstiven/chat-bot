/**
 * Mock Zendesk client for development and testing.
 * Activated when ZendeskIntegration.mockMode = true OR env ZENDESK_MOCK=true.
 * HU-P2-010
 */
import { Logger } from "@nestjs/common";
import type {
  CreateTicketPayload,
  ZendeskTicketResult,
  ZendeskUpdateResult
} from "./zendesk.types.js";

const log = new Logger("ZendeskMock");

let mockTicketCounter = 1000;

/** In-memory store for mock tickets (keyed by ticketId) */
const mockTickets = new Map<
  string,
  { id: string; title: string; tags: string[]; status: string; comments: string[] }
>();

export function mockCreateTicket(payload: CreateTicketPayload): ZendeskTicketResult {
  const id = String(++mockTicketCounter);
  mockTickets.set(id, {
    id,
    title: payload.title,
    tags: payload.tags,
    status: "open",
    comments: payload.internalComment ? [payload.internalComment] : []
  });
  log.debug({ ticketId: id, title: payload.title, tags: payload.tags }, "mock zendesk ticket created");
  return {
    ok: true,
    ticketId: id,
    externalId: `mock-${id}`,
    url: `https://mock.zendesk.example/tickets/${id}`,
    errorCode: null
  };
}

export function mockUpdateTicket(
  ticketId: string,
  comment?: string,
  addTags?: string[],
  status?: string
): ZendeskUpdateResult {
  const ticket = mockTickets.get(ticketId);
  if (!ticket) {
    log.warn({ ticketId }, "mock zendesk ticket not found for update");
    return { ok: false, ticketId, errorCode: "ticket_not_found" };
  }
  if (comment) ticket.comments.push(comment);
  if (addTags) ticket.tags = [...new Set([...ticket.tags, ...addTags])];
  if (status) ticket.status = status;
  log.debug({ ticketId, status, tagsAdded: addTags?.length ?? 0 }, "mock zendesk ticket updated");
  return { ok: true, ticketId, errorCode: null };
}

/** Expose stored tickets for test assertions */
export function getMockTickets() {
  return new Map(mockTickets);
}

export function resetMockTickets() {
  mockTickets.clear();
  mockTicketCounter = 1000;
}
