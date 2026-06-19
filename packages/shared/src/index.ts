export type UUID = string;

export type ConversationStatus =
  | "new"
  | "open"
  | "waiting_agent"
  | "pending_customer"
  | "resolved"
  | "closed";

export type TicketStatus = "open" | "in_progress" | "waiting_external" | "resolved" | "closed";

export type TicketPriority = "low" | "medium" | "high" | "critical";

export type MessageDirection = "inbound" | "outbound";

export type MessageType = "text" | "image" | "document" | "audio" | "template" | "system";

export type IntentCode =
  | "missing_receipt"
  | "missing_invoice"
  | "balance_query"
  | "recent_bets"
  | "pending_prizes"
  | "payment_claim"
  | "recover_access"
  | "human_handoff"
  | "unknown";

export interface Contact {
  id: UUID;
  tenantId: UUID;
  phone: string;
  documentNumber?: string;
  fullName?: string;
  verified: boolean;
  createdAt: string;
}

export interface Conversation {
  id: UUID;
  tenantId: UUID;
  contactId: UUID;
  status: ConversationStatus;
  assignedUserId?: UUID;
  lastMessageAt: string;
  createdAt: string;
}

export interface Message {
  id: UUID;
  tenantId: UUID;
  conversationId: UUID;
  direction: MessageDirection;
  type: MessageType;
  body: string;
  providerMessageId?: string;
  status: "queued" | "sent" | "delivered" | "read" | "failed" | "received";
  createdAt: string;
}

export interface Ticket {
  id: UUID;
  tenantId: UUID;
  contactId: UUID;
  conversationId: UUID;
  intent: IntentCode;
  title: string;
  priority: TicketPriority;
  status: TicketStatus;
  slaDueAt?: string;
  createdAt: string;
}

export interface IntentDetection {
  intent: IntentCode;
  confidence: number;
  requiresHuman: boolean;
  requiredIdentity: "none" | "phone" | "document" | "strong";
}

export interface ApiEnvelope<T> {
  data: T;
  meta?: Record<string, unknown>;
}
