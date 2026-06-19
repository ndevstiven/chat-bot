/**
 * Zendesk integration types for Apostala Paraguay.
 * HU-P2-010 / HU-P2-011
 */

/** Zendesk ticket priorities mapped to our internal Priority enum */
export const PRIORITY_MAP: Record<string, ZendeskPriority> = {
  LOW: "low",
  MEDIUM: "normal",
  HIGH: "high",
  CRITICAL: "urgent"
} as const;

export type ZendeskPriority = "low" | "normal" | "high" | "urgent";

/** Zendesk ticket status values */
export type ZendeskStatus = "new" | "open" | "pending" | "hold" | "solved" | "closed";

/** Custom field IDs configured per tenant (stored in ZendeskIntegration.customFieldsMap) */
export interface ZendeskCustomFields {
  canal_origen?: number;
  producto?: number;
  usuario_verificado?: number;
  intencion_ia?: number;
  nivel_urgencia?: number;
}

/** Payload to create a Zendesk ticket */
export interface CreateTicketPayload {
  title: string;
  description: string;
  priority: ZendeskPriority;
  tags: string[];
  customFields?: Array<{ id: number; value: string | boolean | number }>;
  groupId?: number;
  internalComment?: string;
}

/** Result from Zendesk ticket creation */
export interface ZendeskTicketResult {
  ok: boolean;
  ticketId: string | null;
  externalId: string | null;
  url: string | null;
  errorCode: string | null;
}

/** Result from Zendesk ticket update */
export interface ZendeskUpdateResult {
  ok: boolean;
  ticketId: string | null;
  errorCode: string | null;
}

/** Configuration loaded for a specific tenant's Zendesk integration */
export interface ZendeskTenantConfig {
  baseUrl: string;
  /** Decrypted bearer token — NEVER log this value */
  token: string;
  defaultGroupId: string | undefined;
  customFieldsMap: ZendeskCustomFields;
  baseTags: string[];
  mockMode: boolean;
}
