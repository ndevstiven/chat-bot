"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Bot, Paperclip, Send, UserCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useApiResource } from "@/hooks/use-api-resource";
import {
  getConversation,
  getConversationStreamUrl,
  sendLiveMessage,
  takeConversation,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface ChatPanelProps {
  conversationId: string;
}

type LiveMessage = {
  id: string;
  body: string;
  senderType: string;
  senderName?: string;
  direction?: string;
  createdAt: string;
};

function formatTime(dateStr: string) {
  return new Intl.DateTimeFormat("es-CO", { hour: "2-digit", minute: "2-digit" }).format(
    new Date(dateStr)
  );
}

function authorKind(senderType: string, direction: string) {
  const st = senderType?.toLowerCase();
  if (st === "ai") return "ai";
  if (st === "system") return "system";
  if (st === "human_agent") return "agent";
  if (direction?.toUpperCase() === "OUTBOUND") return "agent";
  return "customer";
}

export function ChatPanel({ conversationId }: ChatPanelProps) {
  const loader = useCallback(() => getConversation(conversationId), [conversationId]);
  const { data, loading, error, refetch } = useApiResource(loader);

  const [liveMessages, setLiveMessages] = useState<LiveMessage[]>([]);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const seenIdsRef = useRef<Set<string>>(new Set());

  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const [taking, setTaking] = useState(false);
  const [takeError, setTakeError] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [data?.messages, liveMessages]);

  // Reset live state when conversation changes
  useEffect(() => {
    setLiveMessages([]);
    setLiveStatus(null);
    seenIdsRef.current = new Set();
  }, [conversationId]);

  // SSE real-time stream
  useEffect(() => {
    const url = getConversationStreamUrl(conversationId);
    const es = new EventSource(url);

    es.addEventListener("open", () => setConnected(true));

    const handleMsg = (raw: MessageEvent) => {
      try {
        const evt = JSON.parse(raw.data as string) as Record<string, unknown>;
        const id = evt["id"] as string | undefined;
        const msgBody = evt["body"] as string | undefined;
        if (!id || !msgBody) return;
        if (seenIdsRef.current.has(id)) return;
        seenIdsRef.current.add(id);
        setLiveMessages((prev) => [
          ...prev,
          {
            id,
            body: msgBody,
            senderType: (evt["senderType"] as string | undefined) ?? "ai",
            senderName: evt["senderName"] as string | undefined,
            createdAt: (evt["createdAt"] as string | undefined) ?? new Date().toISOString(),
          },
        ]);
      } catch { /* noop */ }
    };

    es.addEventListener("message", handleMsg);
    es.addEventListener("customer_message", handleMsg);

    es.addEventListener("escalated", () => {
      setLiveStatus("Esperando agente humano");
      refetch();
    });

    es.addEventListener("agent_assigned", (e) => {
      try {
        const evt = JSON.parse((e as MessageEvent).data as string) as Record<string, unknown>;
        setLiveStatus(`Agente asignado: ${evt["agentName"] ?? "Agente"}`);
        refetch();
      } catch { /* noop */ }
    });

    es.onerror = () => setConnected(false);

    return () => es.close();
  }, [conversationId, refetch]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setSendError(null);
    try {
      await sendLiveMessage(conversationId, body.trim());
      setBody("");
      // Message appears via SSE — no refetch needed
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "No fue posible enviar el mensaje.");
    } finally {
      setSending(false);
    }
  }

  async function onTake() {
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

  const persistedMessages = data?.messages ?? [];
  const persistedIds = new Set(persistedMessages.map((m) => m.id));

  const allMessages = [
    ...persistedMessages,
    ...liveMessages
      .filter((m) => !persistedIds.has(m.id))
      .map((m) => ({
        id: m.id,
        body: m.body,
        senderType: m.senderType,
        direction: m.senderType === "customer" ? "inbound" : "outbound",
        status: "delivered",
        createdAt: m.createdAt,
        type: "text",
      })),
  ];

  const contact = data?.contact;
  const isWaiting = liveStatus?.includes("Esperando") || data?.status === "WAITING_AGENT";

  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader className="border-b border-border">
        <div className="flex items-start justify-between gap-3">
          <div>
            {loading ? (
              <Skeleton className="h-5 w-48" />
            ) : (
              <CardTitle>
                {contact?.fullName ?? "Sin contacto"} / {data?.channel ?? "—"}
              </CardTitle>
            )}
            {data?.id && (
              <p className="text-sm text-muted-foreground">
                ID: {data.id.slice(0, 8).toUpperCase()}
              </p>
            )}
          </div>
          <span className={cn("flex items-center gap-1 text-xs pt-1", connected ? "text-emerald-600" : "text-slate-400")}>
            <span className={cn("inline-block h-1.5 w-1.5 rounded-full", connected ? "bg-emerald-500" : "bg-slate-300")} />
            {connected ? "en vivo" : "—"}
          </span>
        </div>
        {data && (
          <div className="flex flex-wrap gap-2">
            <Badge variant="info">{liveStatus ? (isWaiting ? "WAITING_AGENT" : data.status) : data.status}</Badge>
            <Badge variant="warning">{data.priority}</Badge>
          </div>
        )}
        {liveStatus && (
          <p className="text-xs text-amber-600 font-medium">{liveStatus}</p>
        )}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col p-0 min-h-0">
        {/* Take conversation button — always visible, amber when escalated */}
        <div className={cn(
          "border-b border-border px-4 py-2 flex items-center justify-between gap-3",
          isWaiting ? "bg-amber-50" : "bg-background"
        )}>
          <p className={cn("text-xs", isWaiting ? "text-amber-800 font-medium" : "text-muted-foreground")}>
            {isWaiting ? "Esta conversación necesita un agente humano." : "Tomar conversación manualmente"}
          </p>
          <Button
            size="sm"
            variant={isWaiting ? "default" : "outline"}
            className={cn("shrink-0", isWaiting && "bg-emerald-600 hover:bg-emerald-700 text-white")}
            disabled={taking}
            onClick={onTake}
          >
            <UserCheck className="size-3.5" />
            {taking ? "Tomando..." : "Tomar"}
          </Button>
        </div>
        {takeError && (
          <p className="px-4 py-1 text-xs text-red-600">{takeError}</p>
        )}

        {/* Message list */}
        <div ref={scrollContainerRef} className="flex-1 space-y-4 overflow-y-auto p-5">
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={cn("flex", i % 2 === 0 ? "justify-start" : "justify-end")}>
                  <Skeleton className="h-14 w-2/3 rounded-2xl" />
                </div>
              ))}
            </div>
          ) : error ? (
            <Alert variant="error">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : allMessages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center">
              <p className="text-sm text-muted-foreground">Sin mensajes en esta conversación.</p>
            </div>
          ) : (
            allMessages.map((message) => {
              const kind = authorKind(message.senderType, message.direction ?? "");
              const isSystem = kind === "system";

              if (isSystem) {
                return (
                  <div key={message.id} className="flex justify-center">
                    <p className="text-center text-xs italic text-slate-400">{message.body}</p>
                  </div>
                );
              }

              return (
                <div key={message.id} className={cn("flex", kind === "customer" ? "justify-start" : "justify-end")}>
                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl border px-4 py-3 text-sm shadow-lg",
                      kind === "agent" && "border-primary/25 bg-primary text-primary-foreground",
                      kind === "customer" && "border-border bg-secondary text-slate-900",
                      kind === "ai" && "border-sky-400/25 bg-sky-400/10 text-slate-900",
                    )}
                  >
                    {kind === "ai" && (
                      <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide opacity-70">
                        <Bot className="size-3" />
                        Agente IA
                      </p>
                    )}
                    {kind === "agent" && message.senderType === "human_agent" && (
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-70">
                        Agente humano
                      </p>
                    )}
                    <p>{message.body}</p>
                    <p className="mt-2 text-[11px] opacity-70">
                      {formatTime(message.createdAt)} / {message.status}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Compose form */}
        <form className="border-t border-border bg-background/60 p-4" onSubmit={onSubmit}>
          {sendError && (
            <div
              role="alert"
              className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {sendError}
            </div>
          )}
          <Textarea
            placeholder="Escribe respuesta al cliente o nota interna..."
            value={body}
            onChange={(event) => setBody(event.target.value)}
            disabled={sending || loading}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <div className="mt-3 flex flex-wrap justify-between gap-2">
            <div className="flex gap-2">
              <Button type="button" variant="outline" disabled>
                <Paperclip className="size-4" />
                Adjuntar
              </Button>
              <Button type="button" variant="outline" disabled>
                Nota interna
              </Button>
            </div>
            <Button type="submit" disabled={sending || !body.trim() || loading}>
              <Send className="size-4" />
              {sending ? "Enviando..." : "Enviar"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
