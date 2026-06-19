const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4000/api/v1";

// ── Error classes ─────────────────────────────────────────────────────────────

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

export class NetworkError extends Error {
  constructor(message = "No fue posible conectar con el servidor") {
    super(message);
    this.name = "NetworkError";
  }
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export type LoginResponse = {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: {
    id: string;
    tenantId: string;
    email: string;
    fullName: string;
    permissions: string[];
  };
};

export async function login(input: { email: string; password: string }): Promise<LoginResponse> {
  let response: Response;
  try {
    response = await fetch(`${apiUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new NetworkError();
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    // 401 = credenciales invalidas; otros = error de servidor/plataforma
    if (response.status === 401) {
      throw new ApiClientError(
        "Credenciales incorrectas. Verifica tu correo y contrasena.",
        401
      );
    }
    throw new ApiClientError(
      payload.message ?? payload.error?.message ?? "Error al iniciar sesion",
      response.status
    );
  }

  const data = payload.data as LoginResponse;
  return data;
}

// ── Token storage ──────────────────────────────────────────────────────────────

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem("avyro.accessToken") ??
    window.localStorage.getItem("luckdesk.accessToken")
  );
}

export function saveAuthSession(data: LoginResponse): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("avyro.accessToken", data.accessToken);
  window.localStorage.setItem("avyro.user", JSON.stringify(data.user));
  document.cookie = `avyro.accessToken=${data.accessToken}; path=/; max-age=${data.expiresIn ?? 14400}; SameSite=Strict`;
}

export function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("avyro.accessToken");
  window.localStorage.removeItem("avyro.user");
  document.cookie = "avyro.accessToken=; path=/; max-age=0";
}

// ── Generic API request ────────────────────────────────────────────────────────

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredAccessToken();
  const headers = new Headers(init.headers);

  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${apiUrl}${path}`, { ...init, headers });
  } catch {
    throw new NetworkError();
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiClientError(
      payload.message ?? payload.error?.message ?? "No fue posible consultar la API",
      response.status
    );
  }

  return payload.data as T;
}

// ── API types ─────────────────────────────────────────────────────────────────

export type ContactRecord = {
  id: string;
  fullName: string;
  primaryPhone: string;
  email: string | null;
  status: string;
  verified?: boolean;
  createdAt: string;
};

export type TicketRecord = {
  id: string;
  title?: string;
  subject?: string;
  intent?: string;
  category?: string;
  priority: string;
  status: string;
  slaDueAt: string | null;
  createdAt: string;
  contactId?: string;
  conversationId?: string | null;
  externalId?: string | null;
  contact?: {
    fullName: string | null;
    primaryPhone: string;
  };
};

export type CampaignRecord = {
  id: string;
  name: string;
  channel: string;
  status: string;
  scheduledAt: string | null;
  sentCount: number;
  deliveredCount: number;
  clickCount: number;
  createdAt: string;
};

export type TemplateRecord = {
  id: string;
  name: string;
  category: string;
  language: string;
  status: string;
  body: string;
  createdAt: string;
};

export type AuditLogRecord = {
  id: string;
  actorType: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  correlationId: string | null;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
};

export type ConversationRecord = {
  id: string;
  channel: string;
  status: string;
  priority: string;
  lastMessageAt: string;
  createdAt: string;
  contact?: {
    fullName: string | null;
    primaryPhone: string;
    email: string | null;
    status?: string;
  };
  messages?: Array<{
    id: string;
    direction: string;
    senderType: string;
    type: string;
    body: string;
    status: string;
    createdAt: string;
  }>;
};

export type BusinessRecord = {
  id: string;
  contactId: string;
  externalId: string;
  amount: string | number;
  status: string;
  createdAt: string;
  gameName?: string;
  placedAt?: string;
  awardedAt?: string;
  expiresAt?: string | null;
  issuedAt?: string;
  invoiceNumber?: string | null;
  fileName?: string | null;
};

export type PermissionRecord = {
  id: string;
  code: string;
  module: string;
  action: string;
  description?: string;
};

export type RoleRecord = {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  createdAt: string;
  permissions?: Array<{
    permission: {
      code: string;
      module: string;
      action: string;
      description: string;
    };
  }>;
};

// ── API endpoint types not yet built (Persona 1 / 2) ─────────────────────────

/** Tenant record — matches HU-P1-001 expected contract */
export type TenantRecord = {
  id: string;
  name: string;
  status: "active" | "suspended" | "inactive";
  country: string;
  timezone: string;
  plan: string;
  createdAt: string;
};

/** User record — matches HU-P1-003 expected contract */
export type UserRecord = {
  id: string;
  tenantId: string;
  email: string;
  fullName: string;
  status: "ACTIVE" | "DISABLED" | "LOCKED" | "INVITED";
  mfaEnabled: boolean;
  createdAt: string;
  roles?: Array<{ id: string; name: string }>;
};

/** Integration record — matches HU-P2-010 expected contract */
export type IntegrationRecord = {
  id: string;
  tenantId: string;
  type: "zendesk" | "megaloto" | "quiniela" | "channel_web" | "channel_whatsapp";
  status: "active" | "degraded" | "inactive" | "error";
  lastError?: string | null;
  lastHealthCheck?: string | null;
};

// ── API functions ─────────────────────────────────────────────────────────────

export const listContacts   = () => apiRequest<ContactRecord[]>("/contacts");
export const listTickets    = () => apiRequest<TicketRecord[]>("/tickets");
export const listCampaigns  = () => apiRequest<CampaignRecord[]>("/campaigns");
export const listTemplates  = () => apiRequest<TemplateRecord[]>("/templates");
export const listAuditLogs  = () => apiRequest<AuditLogRecord[]>("/audit-logs");
export const listConversations = () => apiRequest<ConversationRecord[]>("/conversations");
export const listBets     = () => apiRequest<BusinessRecord[]>("/bets");
export const listPrizes   = () => apiRequest<BusinessRecord[]>("/prizes");
export const listInvoices = () => apiRequest<BusinessRecord[]>("/invoices");
export const listReceipts = () => apiRequest<BusinessRecord[]>("/receipts");
export const listRoles    = () => apiRequest<RoleRecord[]>("/roles");
export const listPermissions = () => apiRequest<PermissionRecord[]>("/permissions");

export function createContact(input: { primaryPhone: string; fullName?: string; email?: string }) {
  return apiRequest<ContactRecord>("/contacts", { method: "POST", body: JSON.stringify(input) });
}

export function createTicket(input: {
  contactId: string;
  title: string;
  description?: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
}) {
  return apiRequest<TicketRecord>("/tickets", { method: "POST", body: JSON.stringify(input) });
}

export function createCampaign(input: { name: string; templateId?: string }) {
  return apiRequest<CampaignRecord>("/campaigns", { method: "POST", body: JSON.stringify(input) });
}

export function createTemplate(input: { name: string; category: string; language: string; body: string }) {
  return apiRequest<TemplateRecord>("/templates", { method: "POST", body: JSON.stringify(input) });
}

export function createConversation(input: { contactId: string; channel: string }) {
  return apiRequest<ConversationRecord>("/conversations", { method: "POST", body: JSON.stringify(input) });
}

export function sendConversationMessage(
  conversationId: string,
  input: { type: "text" | "document" | "image" | "template"; body?: string }
) {
  return apiRequest(`/conversations/${conversationId}/messages`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// ── AI Agent types ─────────────────────────────────────────────────────────────

export type AgentRunRecord = {
  id: string;
  conversationId: string;
  status: string;
  intent?: string;
  confidence?: number;
  escalated: boolean;
  totalLatencyMs?: number;
  totalCostUsd?: number;
  totalTokensIn?: number;
  totalTokensOut?: number;
  error?: string;
  startedAt?: string;
  finishedAt?: string;
  tenantId: string;
  toolCalls?: Array<{
    id?: string;
    toolName?: string;
    name?: string;
    input?: unknown;
    args?: unknown;
    output?: unknown;
    response?: unknown;
  }>;
};

export type AgentTraceRecord = {
  id: string;
  runId: string;
  node: string;
  model?: string;
  tokensIn?: number;
  tokensOut?: number;
  latencyMs?: number;
  costUsd?: number;
  confidence?: number;
  decision: Record<string, unknown>;
  createdAt: string;
};

export type ToolCallRecord = {
  id: string;
  runId?: string;
  conversationId?: string;
  toolName: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  status: string;
  error?: string;
  durationMs?: number;
  createdAt: string;
};

export type AgentConfigRecord = {
  id: string;
  tenantId: string;
  name: string;
  isDefault: boolean;
  agentName: string;
  language: string;
  tone: string;
  systemPrompt: string;
  manualReviewThreshold: number;
  allowRag: boolean;
  allowDatabaseTools: boolean;
  alwaysEscalate: string[];
  activeFlow: string | null;
  handledIntents: string[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateAgentConfigInput = {
  name?: string;
  agentName?: string;
  language?: string;
  tone?: string;
  systemPrompt?: string;
  manualReviewThreshold?: number;
  allowRag?: boolean;
  allowDatabaseTools?: boolean;
  alwaysEscalate?: string[];
  activeFlow?: string | null;
  handledIntents?: string[];
  enabled?: boolean;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
};

// ── AI Agent functions ─────────────────────────────────────────────────────────

function buildQueryString(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams(
    Object.fromEntries(
      Object.entries(params)
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([k, v]) => [k, String(v)])
    )
  ).toString();
  return qs ? `?${qs}` : "";
}

export function listAgentRuns(params?: { conversationId?: string; status?: string; page?: number }) {
  return apiRequest<PaginatedResponse<AgentRunRecord>>(
    `/agent-runs${buildQueryString(params ?? {})}`
  );
}

export function getAgentRun(id: string) {
  return apiRequest<AgentRunRecord & { traces: AgentTraceRecord[]; tools: ToolCallRecord[] }>(
    `/agent-runs/${id}`
  );
}

export function listToolCalls(params?: { runId?: string; toolName?: string; status?: string; page?: number }) {
  return apiRequest<PaginatedResponse<ToolCallRecord>>(
    `/tool-calls${buildQueryString(params ?? {})}`
  );
}

export const listAgentConfigs = () => apiRequest<AgentConfigRecord[]>("/agent-config");
export const getAgentConfig   = (id: string) => apiRequest<AgentConfigRecord>(`/agent-config/${id}`);
export const createAgentConfig = (data: CreateAgentConfigInput) =>
  apiRequest<AgentConfigRecord>("/agent-config", { method: "POST", body: JSON.stringify(data) });
export const updateAgentConfig = (id: string, data: Partial<AgentConfigRecord>) =>
  apiRequest<AgentConfigRecord>(`/agent-config/${id}`, { method: "PATCH", body: JSON.stringify(data) });
export const setDefaultAgentConfig = (id: string) =>
  apiRequest<AgentConfigRecord>(`/agent-config/${id}/default`, { method: "POST", body: "{}" });
export const deleteAgentConfig = (id: string) =>
  apiRequest<void>(`/agent-config/${id}`, { method: "DELETE" });
export const listAvailableFlows = () =>
  apiRequest<{ flows: Array<{ key: string; title: string; category: string }> }>("/agent-config/flows");

export async function listManualReview() {
  const result = await apiRequest<PaginatedResponse<ConversationRecord>>(
    "/conversations?status=WAITING_AGENT&escalated=true"
  );
  return result.data;
}

// ── Dashboard metrics ──────────────────────────────────────────────────────────

export type DashboardMetrics = {
  conversations: {
    total: number;
    byStatus: Record<string, number>;
    manualReview: number;
    avgResponseTimeMs: number;
  };
  ai: {
    totalRuns: number;
    successRuns: number;
    escalatedRuns: number;
    avgLatencyMs: number;
    avgConfidence: number;
    totalCostUsd: number;
  };
  toolCalls: {
    total: number;
    successful: number;
    failed: number;
    byName: Record<string, number>;
  };
  tickets: {
    total: number;
    open: number;
    resolved: number;
  };
};

export const getDashboardMetrics = () => apiRequest<DashboardMetrics>("/metrics/dashboard");

// ── Agent stats ────────────────────────────────────────────────────────────────

export type AgentStatsRecord = {
  totalRuns: number;
  successfulRuns: number;
  escalatedRuns: number;
  avgConfidence: number | null;
  avgLatencyMs: number | null;
  totalCostUsd: number;
  resolutionRate: number;
  escalationRate: number;
  last30Days: { totalRuns: number; escalatedRuns: number };
};

export const getAgentStats = () => apiRequest<AgentStatsRecord>("/agent-config/stats");

// ── Conversation actions ───────────────────────────────────────────────────────

export const getConversation = (id: string) =>
  apiRequest<ConversationRecord>(`/conversations/${id}`);

export const updateConversationStatus = (
  id: string,
  data: { status?: string; priority?: string; assignedUserId?: string }
) => apiRequest<ConversationRecord>(`/conversations/${id}`, { method: "PATCH", body: JSON.stringify(data) });

export const escalateConversation = (id: string, reason?: string) =>
  apiRequest<ConversationRecord>(`/conversations/${id}/escalate`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });

export const takeConversation = (id: string) =>
  apiRequest<ConversationRecord>(`/conversations/${id}/take`, { method: "POST", body: "{}" });

export const sendLiveMessage = (conversationId: string, body: string) =>
  apiRequest(`/conversations/${conversationId}/live-message`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });

export function getConversationStreamUrl(conversationId: string): string {
  const token = getStoredAccessToken() ?? "";
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4000/api/v1";
  return `${base}/conversations/${conversationId}/stream?token=${encodeURIComponent(token)}`;
}

export function getBackofficeStreamUrl(): string {
  const token = getStoredAccessToken() ?? "";
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4000/api/v1";
  return `${base}/conversations/backoffice-stream?token=${encodeURIComponent(token)}`;
}

export function listConversationsFiltered(params?: {
  status?: string;
  priority?: string;
  page?: number;
  limit?: number;
}) {
  return apiRequest<PaginatedResponse<ConversationRecord>>(
    `/conversations${buildQueryString(params ?? {})}`
  );
}

export function listTicketsFiltered(params?: {
  status?: string;
  priority?: string;
  page?: number;
  limit?: number;
}) {
  return apiRequest<PaginatedResponse<TicketRecord>>(
    `/tickets${buildQueryString(params ?? {})}`
  );
}

// ── Tenant API (HU-P1-001 — endpoint built by Persona 1) ──────────────────────

export const listTenants = () => apiRequest<TenantRecord[]>("/tenants");
export const getTenant   = (id: string) => apiRequest<TenantRecord>(`/tenants/${id}`);

// ── User management (HU-P1-003 — endpoint built by Persona 1) ─────────────────

export const listUsers  = (params?: { status?: string; role?: string; q?: string }) =>
  apiRequest<PaginatedResponse<UserRecord>>(`/users${buildQueryString(params ?? {})}`);
export const createUser = (data: { email: string; fullName: string; roleIds?: string[] }) =>
  apiRequest<UserRecord>("/users", { method: "POST", body: JSON.stringify(data) });
export const updateUser = (id: string, data: Partial<UserRecord>) =>
  apiRequest<UserRecord>(`/users/${id}`, { method: "PATCH", body: JSON.stringify(data) });
export const inviteUser = (data: { email: string; fullName: string; roleIds?: string[] }) =>
  apiRequest<UserRecord>("/users/invite", { method: "POST", body: JSON.stringify(data) });

// ── Integration API (HU-P2-010 — endpoint built by Persona 2) ─────────────────

export const listIntegrations = () => apiRequest<IntegrationRecord[]>("/integrations");
export const testIntegration  = (id: string) =>
  apiRequest<{ ok: boolean; message?: string }>(`/integrations/${id}/test`, { method: "POST", body: "{}" });

// ── Role mutations (HU-P1-009) ────────────────────────────────────────────────

export function updateRole(
  id: string,
  data: { permissionIds?: string[]; name?: string; description?: string; isActive?: boolean }
) {
  return apiRequest<RoleRecord>(`/roles/${id}`, { method: "PATCH", body: JSON.stringify(data) });
}

export function createRole(data: { name: string; description?: string; permissionIds?: string[] }) {
  return apiRequest<RoleRecord>("/roles", { method: "POST", body: JSON.stringify(data) });
}

export function duplicateRole(id: string) {
  return apiRequest<RoleRecord>(`/roles/${id}/duplicate`, { method: "POST", body: "{}" });
}

// ── Tenant config (HU-P1-013 — built by Persona 1) ────────────────────────────

export type TenantConfigRecord = {
  id: string;
  tenantId: string;
  timezone: string;
  country: string;
  slaDefaultHours: number;
  products: Array<{ key: string; name: string; enabled: boolean; phase?: number }>;
  activeChannels: string[];
  notificationsEnabled: boolean;
  updatedAt: string;
};

export const getTenantConfig = () => apiRequest<TenantConfigRecord>("/tenant-config");
export const updateTenantConfig = (data: Partial<Omit<TenantConfigRecord, "id" | "tenantId" | "updatedAt">>) =>
  apiRequest<TenantConfigRecord>("/tenant-config", { method: "PATCH", body: JSON.stringify(data) });

// ── Channels (HU-P1-014 — built by Persona 1) ─────────────────────────────────

export type ChannelConfigRecord = {
  id: string;
  tenantId: string;
  type: "webchat" | "whatsapp" | "instagram";
  status: "active" | "inactive" | "degraded";
  lastError: string | null;
  lastHealthCheckAt: string | null;
  updatedAt: string;
};

export const listChannels = () => apiRequest<ChannelConfigRecord[]>("/channels");
export const updateChannelStatus = (type: string, status: "active" | "inactive") =>
  apiRequest<ChannelConfigRecord>(`/channels/${type}/status`, { method: "PATCH", body: JSON.stringify({ status }) });

// ── Integrations admin (HU-P3-012) ───────────────────────────────────────────

export type ZendeskConfigRecord = {
  id: string;
  tenantId: string;
  baseUrl: string;
  tokenConfigured: boolean;
  defaultGroupId: string | null;
  mockMode: boolean;
  enabled: boolean;
  degraded: boolean;
  lastError: string | null;
  lastErrorAt: string | null;
  webhookSigningSecret: string | null;
};

export type LotteryConfigRecord = {
  id: string;
  tenantId: string;
  product: string;
  baseUrl: string;
  mockMode: boolean;
  enabled: boolean;
  lastError: string | null;
  lastErrorAt: string | null;
};

export const getZendeskConfig   = () => apiRequest<ZendeskConfigRecord | null>("/integrations/zendesk");
export const upsertZendeskConfig = (data: Partial<ZendeskConfigRecord & { token: string }>) =>
  apiRequest<ZendeskConfigRecord>("/integrations/zendesk", { method: "PATCH", body: JSON.stringify(data) });
export const testZendeskConfig   = () =>
  apiRequest<{ ok: boolean; mock?: boolean; errorCode?: string }>("/integrations/zendesk/test", { method: "POST", body: "{}" });

export const getLotteryConfig    = () => apiRequest<LotteryConfigRecord[]>("/integrations/lottery");
export const upsertLotteryConfig = (product: string, data: Partial<LotteryConfigRecord>) =>
  apiRequest<LotteryConfigRecord>(`/integrations/lottery/${product}`, { method: "PATCH", body: JSON.stringify(data) });
export const testLotteryConfig   = (product: string) =>
  apiRequest<{ ok: boolean; mock?: boolean; errorCode?: string }>(`/integrations/lottery/${product}/test`, { method: "POST", body: "{}" });

// ── Flows admin (HU-P3-013) ──────────────────────────────────────────────────

export type FlowSummaryRecord = {
  key: string;
  title: string;
  category: string;
  source: "db" | "file";
  publishedVersion: { id: string; version: number; publishedAt: string } | null;
};

export type FlowVersionRecord = {
  id: string;
  tenantId: string;
  flowKey: string;
  version: number;
  status: "draft" | "published" | "archived";
  content: string;
  publishedAt: string | null;
  archivedAt: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export const listFlows = () => apiRequest<FlowSummaryRecord[]>("/ai/flows");
export const listFlowVersions = (key: string, status?: string) =>
  apiRequest<FlowVersionRecord[]>(`/ai/flows/${key}/versions${status ? `?status=${status}` : ""}`);
export const getFlowVersion = (key: string, id: string) =>
  apiRequest<FlowVersionRecord>(`/ai/flows/${key}/versions/${id}`);
export const createFlowVersion = (key: string, data: { content: string }) =>
  apiRequest<FlowVersionRecord>(`/ai/flows/${key}/versions`, { method: "POST", body: JSON.stringify(data) });
export const updateFlowVersion = (key: string, id: string, data: { content: string }) =>
  apiRequest<FlowVersionRecord>(`/ai/flows/${key}/versions/${id}`, { method: "PATCH", body: JSON.stringify(data) });
export const publishFlowVersion = (key: string, id: string) =>
  apiRequest<FlowVersionRecord>(`/ai/flows/${key}/versions/${id}/publish`, { method: "POST", body: "{}" });
export const archiveFlowVersion = (key: string, id: string) =>
  apiRequest<FlowVersionRecord>(`/ai/flows/${key}/versions/${id}/archive`, { method: "POST", body: "{}" });

// ── Global search (HU-P3-016) ────────────────────────────────────────────────

export type SearchResultRecord = {
  type: "conversation" | "contact" | "ticket";
  id: string;
  title: string;
  subtitle: string;
  href: string;
};

export const searchGlobal = (q: string) =>
  apiRequest<SearchResultRecord[]>(`/search?q=${encodeURIComponent(q)}`);
