"use client";

import { useCallback, useRef, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, ExternalLink, Send, UserCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/shell-section";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useApiResource } from "@/hooks/use-api-resource";
import {
  escalateConversation,
  getConversation,
  getConversationStreamUrl,
  sendLiveMessage,
  takeConversation,
  updateConversationStatus,
  type ConversationRecord,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface ConversationDetailViewProps {
  conversationId: string;
}

const CONVERSATION_STATUSES = [
  "NEW",
  "OPEN",
  "WAITING_AGENT",
  "PENDING_CUSTOMER",
  "PENDING_EXTERNAL",
  "RESOLVED",
  "CLOSED",
];

const STATUS_LABELS: Record<string, string> = {
  NEW: "Nuevo",
  OPEN: "Abierto",
  WAITING_AGENT: "Esperando agente",
  PENDING_CUSTOMER: "Pendiente cliente",
  PENDING_EXTERNAL: "Pendiente externo",
  RESOLVED: "Resuelto",
  CLOSED: "Cerrado",
};

type LiveMessage = {
  id: string;
  body: string;
  senderType: string;
  senderName?: string;
  direction?: string;
  createdAt: string;
};

function formatDateTime(str: string) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(str));
}

function senderLabel(msg: { senderType: string; senderName?: string | null }) {
  if (msg.senderType === "human_agent") return msg.senderName ?? "Agente";
  if (msg.senderType === "ai" || msg.senderType === "AI") return "IA";
  return null;
}

export function ConversationDetailView({ conversationId }: ConversationDetailViewProps) {
  const router = useRouter();
  const loader = useCallback(() => getConversation(conversationId), [conversationId]);
  const { data, loading, error, refetch } = useApiResource(loader);

  // Live messages received via SSE (appended on top of fetched messages)
  const [liveMessages, setLiveMessages] = useState<LiveMessage[]>([]);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  // Message send state
  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  // Status change state
  const [newStatus, setNewStatus] = useState("");
  const [changingStatus, setChangingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Escalate state
  const [escalating, setEscalating] = useState(false);
  const [escalateError, setEscalateError] = useState<string | null>(null);
  const [escalateSuccess, setEscalateSuccess] = useState(false);

  // Take conversation state
  const [taking, setTaking] = useState(false);
  const [takeError, setTakeError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages, liveMessages]);

  useEffect(() => {
    if (data && !newStatus) {
      setNewStatus(data.status);
    }
  }, [data, newStatus]);

  // SSE: real-time conversation stream for backoffice
  useEffect(() => {
    const url = getConversationStreamUrl(conversationId);
    const es = new EventSource(url);

    es.addEventListener("open", () => setConnected(true));

    const handleMsg = (raw: MessageEvent) => {
      try {
        const evt = JSON.parse(raw.data as string) as Record<string, unknown>;
        const id = evt["id"] as string | undefined;
        const body = evt["body"] as string | undefined;
        const senderType = (evt["senderType"] as string | undefined) ?? "ai";
        const createdAt = (evt["createdAt"] as string | undefined) ?? new Date().toISOString();

        if (!id || !body) return;
        if (seenIdsRef.current.has(id)) return;
        seenIdsRef.current.add(id);

        setLiveMessages((prev) => [
          ...prev,
          { id, body, senderType, senderName: evt["senderName"] as string | undefined, createdAt }
        ]);
      } catch { /* noop */ }
    };

    // AI response or human agent message published to stream
    es.addEventListener("message", handleMsg);

    // Customer message: appears in backoffice in real-time
    es.addEventListener("customer_message", handleMsg);

    es.addEventListener("escalated", () => {
      setLiveStatus("Esperando agente humano");
      setNewStatus("WAITING_AGENT");
    });

    es.addEventListener("agent_assigned", (e) => {
      try {
        const evt = JSON.parse((e as MessageEvent).data as string) as Record<string, unknown>;
        setLiveStatus(`Agente asignado: ${evt["agentName"] ?? "Agente"}`);
        setNewStatus("OPEN");
      } catch { /* noop */ }
    });

    es.addEventListener("status_changed", (e) => {
      try {
        const evt = JSON.parse((e as MessageEvent).data as string) as Record<string, unknown>;
        if (evt["status"]) setNewStatus(evt["status"] as string);
      } catch { /* noop */ }
    });

    es.onerror = () => setConnected(false);

    return () => es.close();
  }, [conversationId]);

  async function handleSendMessage(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!messageText.trim()) return;
    setSending(true);
    setSendError(null);
    try {
      await sendLiveMessage(conversationId, messageText.trim());
      setMessageText("");
      // Message will appear via SSE — no refetch needed
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "No fue posible enviar el mensaje.");
    } finally {
      setSending(false);
    }
  }

  async function handleStatusChange() {
    if (!newStatus || newStatus === data?.status) return;
    setChangingStatus(true);
    setStatusError(null);
    try {
      await updateConversationStatus(conversationId, { status: newStatus });
      refetch();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "No fue posible cambiar el estado.");
    } finally {
      setChangingStatus(false);
    }
  }

  async function handleEscalate() {
    const confirmed = window.confirm("¿Confirmas escalar esta conversación a revisión manual?");
    if (!confirmed) return;
    setEscalating(true);
    setEscalateError(null);
    setEscalateSuccess(false);
    try {
      await escalateConversation(conversationId, "Escalado manualmente desde el inbox");
      setEscalateSuccess(true);
      refetch();
    } catch (err) {
      setEscalateError(err instanceof Error ? err.message : "No fue posible escalar la conversación.");
    } finally {
      setEscalating(false);
    }
  }

  async function handleTake() {
    setTaking(true);
    setTakeError(null);
    try {
      await takeConversation(conversationId);
      refetch();
    } catch (err) {
      setTakeError(err instanceof Error ? err.message : "No fue posible tomar la conversación.");
    } finally {
      setTaking(false);
    }
  }

  if (loading) {
    return (
      <div>
        <div className="mb-6 space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-7 w-64" />
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-[600px] rounded-lg lg:col-span-8" />
          <Skeleton className="h-[600px] rounded-lg lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader eyebrow="OPERACIÓN" title="Detalle de conversación" />
        <Alert variant="error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!data) return null;

  const persistedMessages = data.messages ?? [];
  const persistedIds = new Set(persistedMessages.map((m) => m.id));

  // Merge persisted messages with live ones (deduplicate by id)
  const allMessages: Array<{
    id: string;
    body: string;
    senderType: string;
    senderName?: string | null;
    direction?: string;
    createdAt: string;
    isLive?: boolean;
  }> = [
    ...persistedMessages.map((m) => ({
      id: m.id,
      body: m.body,
      senderType: m.senderType,
      direction: m.direction,
      createdAt: m.createdAt,
    })),
    ...liveMessages.filter((m) => !persistedIds.has(m.id)).map((m) => ({ ...m, isLive: true })),
  ];

  const contactName =
    data.contact?.fullName ?? data.contact?.primaryPhone ?? "Conversación";

  const isWaitingAgent = (liveStatus?.includes("Esperando") ?? false) || data.status === "WAITING_AGENT";

  return (
    <div>
      <PageHeader
        eyebrow="OPERACIÓN"
        title={contactName}
        description={`Canal: ${data.channel} · Prioridad: ${data.priority}`}
      />

      {/* Live status banner */}
      {liveStatus && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
          {liveStatus}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: message timeline + input */}
        <div className="flex flex-col lg:col-span-8">
          <Card className="flex flex-1 flex-col">
            <CardHeader className="shrink-0">
              <div className="flex items-center justify-between">
                <CardTitle>Mensajes</CardTitle>
                <span className={cn("flex items-center gap-1.5 text-xs", connected ? "text-emerald-600" : "text-slate-400")}>
                  <span className={cn("inline-block h-1.5 w-1.5 rounded-full", connected ? "bg-emerald-500" : "bg-slate-300")} />
                  {connected ? "en tiempo real" : "desconectado"}
                </span>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col p-0">
              {/* Message list */}
              <div className="flex-1 overflow-y-auto px-4 py-3 max-h-[520px] space-y-3">
                {allMessages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-400">Sin mensajes aún.</p>
                ) : (
                  allMessages.map((msg) => {
                    const isSystem = msg.senderType === "system" || msg.senderType === "SYSTEM";
                    const isAi = msg.senderType === "ai" || msg.senderType === "AI";
                    const isHuman = msg.senderType === "human_agent";
                    const isCustomer = msg.senderType === "customer" || msg.direction === "inbound";
                    const isOutbound = msg.direction === "outbound" || isAi || isHuman;

                    if (isSystem) {
                      return (
                        <div key={msg.id} className="flex justify-center">
                          <p className="text-center text-xs italic text-slate-400">{msg.body}</p>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={msg.id}
                        className={cn("flex", isCustomer ? "justify-start" : "justify-end")}
                      >
                        <div
                          className={cn(
                            "relative max-w-[75%] rounded-lg border px-3 py-2 text-sm",
                            isCustomer
                              ? "border-slate-200 bg-white text-slate-800"
                              : isHuman
                              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                              : "border-indigo-200 bg-indigo-50 text-indigo-900"
                          )}
                        >
                          {isAi && (
                            <span className="mb-1 inline-block rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                              IA
                            </span>
                          )}
                          {isHuman && (
                            <span className="mb-1 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                              {senderLabel(msg) ?? "Agente"}
                            </span>
                          )}
                          <p className="leading-relaxed">{msg.body}</p>
                          <p className={cn("mt-1 text-[10px]", isCustomer ? "text-slate-400" : "text-indigo-400")}>
                            {new Date(msg.createdAt).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Send input bar */}
              <div className="shrink-0 border-t border-slate-100 p-3">
                {sendError && (
                  <Alert variant="error" className="mb-2">
                    <AlertDescription>{sendError}</AlertDescription>
                  </Alert>
                )}
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Escribe un mensaje como agente humano..."
                    disabled={sending}
                    className="block flex-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm placeholder-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 disabled:opacity-50"
                    aria-label="Texto del mensaje"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={sending || !messageText.trim()}
                    aria-label="Enviar mensaje"
                  >
                    <Send className="size-4" aria-hidden="true" />
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: contact + actions */}
        <div className="space-y-4 lg:col-span-4">
          {/* Contact card */}
          <Card>
            <CardHeader>
              <CardTitle>Contacto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {data.contact ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{data.contact.fullName ?? "Sin nombre"}</p>
                      <p className="text-slate-500">{data.contact.primaryPhone}</p>
                    </div>
                    {data.contact.status === "VERIFIED" ? (
                      <Badge variant="success">Verificado</Badge>
                    ) : (
                      <Badge variant="secondary">Sin verificar</Badge>
                    )}
                  </div>
                  {data.contact.email && (
                    <p className="text-xs text-slate-400">{data.contact.email}</p>
                  )}
                </>
              ) : (
                <p className="text-slate-400">Sin contacto asociado.</p>
              )}
            </CardContent>
          </Card>

          {/* Conversation info */}
          <Card>
            <CardHeader>
              <CardTitle>Información</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">Estado</p>
                <StatusBadge status={newStatus || data.status} />
              </div>
              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">Prioridad</p>
                <p className="font-medium text-slate-700">{data.priority}</p>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">Canal</p>
                <p className="font-medium text-slate-700">{data.channel}</p>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">Iniciada</p>
                <p className="font-medium text-slate-700">{formatDateTime(data.createdAt)}</p>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Acciones</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Take conversation */}
              {isWaitingAgent && (
                <div className="space-y-1">
                  <Button
                    variant="default"
                    size="sm"
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    disabled={taking}
                    onClick={handleTake}
                  >
                    <UserCheck className="size-3.5" aria-hidden="true" />
                    {taking ? "Tomando..." : "Tomar conversación"}
                  </Button>
                  {takeError && (
                    <p className="text-xs text-red-600" role="alert">{takeError}</p>
                  )}
                </div>
              )}

              {/* Change status */}
              <div className="space-y-2">
                <label
                  htmlFor="status-select"
                  className="block text-xs font-medium uppercase tracking-wide text-slate-400"
                >
                  Cambiar estado
                </label>
                <div className="flex gap-2">
                  <select
                    id="status-select"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="flex-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                  >
                    {CONVERSATION_STATUSES.map((s) => (
                      <option key={s} value={s}>{STATUS_LABELS[s] ?? s}</option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={changingStatus || newStatus === data.status}
                    onClick={handleStatusChange}
                  >
                    {changingStatus ? "..." : "Aplicar"}
                  </Button>
                </div>
                {statusError && (
                  <p className="text-xs text-red-600" role="alert">{statusError}</p>
                )}
              </div>

              {/* Escalate */}
              <div className="space-y-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={escalating}
                  onClick={handleEscalate}
                >
                  <AlertTriangle className="size-3.5" aria-hidden="true" />
                  {escalating ? "Escalando..." : "Escalar a revisión"}
                </Button>
                {escalateError && (
                  <p className="text-xs text-red-600" role="alert">{escalateError}</p>
                )}
                {escalateSuccess && (
                  <p className="flex items-center gap-1 text-xs text-emerald-600" role="status">
                    <CheckCircle2 className="size-3" />
                    Conversación escalada.
                  </p>
                )}
              </div>

              {/* AI run link */}
              <Link
                href={`/agent-runs?conversationId=${conversationId}`}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                Ver ejecución IA
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
