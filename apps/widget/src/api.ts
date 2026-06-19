const API_BASE = (() => {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("apiBase");
  if (fromQuery) return fromQuery.replace(/\/$/, "");
  if (typeof window !== "undefined" && ((window as any).__AVYRO_API_BASE__ || (window as any).__LUCKDESK_API_BASE__)) {
    return String((window as any).__AVYRO_API_BASE__ ?? (window as any).__LUCKDESK_API_BASE__).replace(/\/$/, "");
  }
  return "http://127.0.0.1:4000/api/v1";
})();

export type WidgetSession = {
  sessionToken: string;
  conversationId: string;
  contactId: string;
  greeting?: string;
  agentName?: string;
};

export type SendMessageResult = {
  inboundId: string;
  accepted: boolean;
};

const STORAGE_KEY = "avyro.widget.session.v2";

export function loadStoredSession(): WidgetSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as WidgetSession) : null;
  } catch {
    return null;
  }
}

export function storeSession(session: WidgetSession) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* noop */
  }
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* noop */
  }
}

export async function startSession(tenantId: string): Promise<WidgetSession> {
  const res = await fetch(`${API_BASE}/widget/session`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tenantId, locale: navigator.language })
  });
  if (!res.ok) throw new Error(`session_failed:${res.status}`);
  const data = await res.json();
  return data.data as WidgetSession;
}

export async function sendMessage(
  session: WidgetSession,
  content: string
): Promise<SendMessageResult> {
  const res = await fetch(`${API_BASE}/widget/messages`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${session.sessionToken}`
    },
    body: JSON.stringify({ conversationId: session.conversationId, content })
  });
  if (!res.ok) throw new Error(`send_failed:${res.status}`);
  const data = await res.json();
  return data.data as SendMessageResult;
}

export function openEventStream(
  session: WidgetSession,
  handlers: {
    onIntent?: (e: { intent: string; confidence: number; route: string }) => void;
    onTool?: (e: { tool: string; ok: boolean; durationMs?: number }) => void;
    onMessage?: (e: { id: string; body: string; senderType?: string; senderName?: string }) => void;
    onEscalated?: (e: { reason: string; status?: string }) => void;
    onAgentAssigned?: (e: { agentName: string; status?: string }) => void;
    onAgentName?: (e: { name: string }) => void;
    onTyping?: () => void;
    onError?: (err: string) => void;
    onDone?: () => void;
  }
): () => void {
  const url = `${API_BASE}/widget/stream/${session.conversationId}?token=${encodeURIComponent(session.sessionToken)}`;
  const es = new EventSource(url);

  const safeHandle = (raw: MessageEvent, handler?: (data: any) => void) => {
    try {
      const parsed = JSON.parse(raw.data);
      handler?.(parsed);
    } catch {
      /* ignore */
    }
  };

  es.addEventListener("typing", () => handlers.onTyping?.());
  es.addEventListener("intent", (e) => safeHandle(e as MessageEvent, handlers.onIntent));
  es.addEventListener("tool_used", (e) => safeHandle(e as MessageEvent, handlers.onTool));
  es.addEventListener("message", (e) => safeHandle(e as MessageEvent, handlers.onMessage));
  es.addEventListener("escalated", (e) => safeHandle(e as MessageEvent, handlers.onEscalated));
  es.addEventListener("agent_assigned", (e) => safeHandle(e as MessageEvent, handlers.onAgentAssigned));
  es.addEventListener("agent_name", (e) => safeHandle(e as MessageEvent, handlers.onAgentName));
  es.addEventListener("error", (e) => {
    // EventSource auto-reconnects; only surface error if readyState is CLOSED (not reconnecting)
    if (es.readyState === EventSource.CLOSED) {
      handlers.onError?.("connection_lost");
    }
  });
  es.addEventListener("done", () => handlers.onDone?.());

  return () => es.close();
}

export const apiBase = API_BASE;
