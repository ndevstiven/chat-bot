import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import ChatScreen, { type ChatMessage } from "@/components/ui/basic-chat";
import {
  clearStoredSession,
  loadStoredSession,
  openEventStream,
  sendMessage,
  startSession,
  storeSession,
  type WidgetSession
} from "@/api";

function readTenant(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get("tenant") ?? "00000000-0000-4000-8000-000000000001";
}

const ERROR_MESSAGES: Record<string, string> = {
  connection_lost: "Se perdió la conexión. Reconectando...",
  no_session: "No fue posible iniciar la sesión. Intenta recargar.",
  send_failed: "No fue posible enviar el mensaje. Intenta de nuevo.",
  session_expired: "Tu sesión expiró. Recarga para continuar.",
};

function friendlyError(raw: string): string {
  if (raw in ERROR_MESSAGES) return ERROR_MESSAGES[raw];
  if (raw.startsWith("session_failed:")) return "No fue posible conectar con el asistente. Intenta recargar.";
  if (raw.startsWith("send_failed:401")) return ERROR_MESSAGES.session_expired;
  if (raw.startsWith("send_failed:")) return ERROR_MESSAGES.send_failed;
  return "Ocurrió un error inesperado. Intenta de nuevo.";
}

export function App() {
  const tenantId = useMemo(readTenant, []);
  const [session, setSession] = useState<WidgetSession | null>(() => loadStoredSession());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [statusLabel, setStatusLabel] = useState<string>("en línea");
  const [displayName, setDisplayName] = useState<string>(() => loadStoredSession()?.agentName ?? "Soporte");
  const closeStreamRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (session) return;
    let cancelled = false;
    setBusy(true);
    startSession(tenantId)
      .then((s) => {
        if (cancelled) return;
        storeSession(s);
        setSession(s);
        setDisplayName(s.agentName ?? "Soporte");
        if (s.greeting) {
          setMessages([{ id: `g-${Date.now()}`, content: s.greeting, sender: "other" }]);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(friendlyError(err instanceof Error ? err.message : "no_session"));
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [session, tenantId]);

  useEffect(() => {
    if (!session) return;
    const close = openEventStream(session, {
      onTyping: () => { setIsTyping(true); setStatusLabel("escribiendo..."); },
      onIntent: () => { setIsTyping(true); setStatusLabel("procesando..."); },
      onTool: () => setStatusLabel("consultando datos..."),
      onEscalated: () => { setIsTyping(false); setStatusLabel("conectando con agente humano..."); },
      onAgentName: (e) => {
        setDisplayName(e.name);
      },
      onAgentAssigned: (e) => {
        const agentName = e.agentName ?? "Agente";
        setDisplayName(agentName);
        setStatusLabel(`${agentName} se unió`);
        setMessages((prev) => [
          ...prev,
          { id: `sys-joined-${Date.now()}`, content: `${agentName} se ha unido a la conversación`, sender: "system" }
        ]);
        setTimeout(() => setStatusLabel("agente humano"), 3000);
      },
      onMessage: (e) => {
        setIsTyping(false);
        setMessages((prev) => [
          ...prev.map((m) => (m.pending ? { ...m, pending: false } : m)),
          { id: e.id, content: e.body, sender: "other" }
        ]);
        setBusy(false);
        setError(null);
      },
      onError: (err) => {
        setIsTyping(false);
        if (err === "connection_lost") {
          setStatusLabel("reconectando...");
        } else {
          setError(friendlyError(err));
        }
      },
      onDone: () => {
        setIsTyping(false);
        setBusy(false);
        setStatusLabel("en línea");
      }
    });
    closeStreamRef.current = close;
    return () => {
      close();
      closeStreamRef.current = null;
    };
  }, [session]);

  const onEndConversation = () => {
    closeStreamRef.current?.();
    closeStreamRef.current = null;
    clearStoredSession();
    setSession(null);
    setMessages([]);
    setDraft("");
    setError(null);
    setBusy(false);
    setIsTyping(false);
    setDisplayName("Soporte");
    setStatusLabel("en línea");
  };

  const onSendMessage = async () => {
    if (!session) return;
    const text = draft.trim();
    if (!text) return;
    const pendingId = `local-${Date.now()}`;
    setMessages((prev) => [...prev, { id: pendingId, content: text, sender: "me", pending: true }]);
    setDraft("");
    setBusy(true);
    setError(null);
    try {
      await sendMessage(session, text);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "send_failed";
      setError(friendlyError(msg));
      setMessages((prev) => prev.filter((m) => m.id !== pendingId));
      setBusy(false);
      if (msg.startsWith("send_failed:401")) {
        clearStoredSession();
        closeStreamRef.current?.();
        setSession(null);
      }
    }
  };

  return (
    <div className="relative flex h-full w-full items-stretch justify-center bg-gray-100 dark:bg-gray-950">
      <ChatScreen
        userName={displayName}
        isTyping={isTyping}
        userOnline
        messages={messages}
        newMessage={draft}
        setNewMessage={setDraft}
        onSendMessage={onSendMessage}
        onEndConversation={onEndConversation}
        disabled={busy || !session}
      />
      <div className="pointer-events-none absolute bottom-16 right-3 max-w-[180px] truncate rounded-full bg-black/40 px-2 py-0.5 text-[10px] text-white">
        {statusLabel}
      </div>
      {error ? (
        <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-red-500/90 px-3 py-1 text-xs text-white shadow">
          {error}
        </div>
      ) : null}
    </div>
  );
}
