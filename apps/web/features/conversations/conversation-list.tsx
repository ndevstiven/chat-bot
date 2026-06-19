"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConversationListSkeleton } from "@/components/ui/loading-skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useApiResource } from "@/hooks/use-api-resource";
import { getBackofficeStreamUrl, listConversationsFiltered, type ConversationRecord } from "@/lib/api-client";

const CONVERSATION_STATUSES = [
  { value: "", label: "Todos" },
  { value: "NEW", label: "Nuevo" },
  { value: "OPEN", label: "Abierto" },
  { value: "WAITING_AGENT", label: "Esperando agente" },
  { value: "PENDING_CUSTOMER", label: "Pendiente cliente" },
  { value: "PENDING_EXTERNAL", label: "Pendiente externo" },
  { value: "RESOLVED", label: "Resuelto" },
  { value: "CLOSED", label: "Cerrado" },
];

const PRIORITIES = [
  { value: "", label: "Todas" },
  { value: "LOW", label: "Baja" },
  { value: "MEDIUM", label: "Media" },
  { value: "HIGH", label: "Alta" },
  { value: "CRITICAL", label: "Crítica" },
];

function formatRelative(dateStr: string) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  const now = Date.now();
  const diff = Math.floor((now - date.getTime()) / 1000);
  if (diff < 60) return "hace un momento";
  if (diff < 3600) return `hace ${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)}h`;
  return `hace ${Math.floor(diff / 86400)}d`;
}

function priorityVariant(priority: string): "destructive" | "warning" | "info" | "secondary" {
  switch (priority) {
    case "CRITICAL":
      return "destructive";
    case "HIGH":
      return "warning";
    case "MEDIUM":
      return "info";
    default:
      return "secondary";
  }
}

function priorityLabel(priority: string) {
  const map: Record<string, string> = {
    LOW: "Baja",
    MEDIUM: "Media",
    HIGH: "Alta",
    CRITICAL: "Crítica",
  };
  return map[priority] ?? priority;
}

interface ConversationListWithFiltersProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function ConversationListWithFilters({
  selectedId,
  onSelect,
}: ConversationListWithFiltersProps) {
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [search, setSearch] = useState("");

  const loader = useCallback(
    () =>
      listConversationsFiltered({
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        limit: 50,
      }),
    [statusFilter, priorityFilter]
  );

  const resource = useApiResource(loader);

  // SSE: listen to global backoffice channel for real-time list updates
  useEffect(() => {
    let es: EventSource | null = null;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const url = getBackofficeStreamUrl();
      if (!url.includes("token=") || url.endsWith("token=")) return; // no token yet
      es = new EventSource(url);
      es.addEventListener("conversation_updated", () => resource.refetch());
      es.addEventListener("conversation_escalated", () => resource.refetch());
      es.addEventListener("conversation_assigned", () => resource.refetch());
      es.addEventListener("conversation_status_changed", () => resource.refetch());
      es.onerror = () => {
        es?.close();
        retryTimeout = setTimeout(connect, 5000);
      };
    };

    connect();
    return () => {
      es?.close();
      if (retryTimeout) clearTimeout(retryTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Client-side search filter on top of API results
  const rows: ConversationRecord[] = useMemo(() => {
    const apiRows = resource.data?.data ?? null;

    // No fallback to mock data — return empty array when API has no data
    if (!apiRows) return [];

    if (!search) return apiRows;

    const q = search.toLowerCase();
    return apiRows.filter(
      (r) =>
        r.contact?.fullName?.toLowerCase().includes(q) ||
        r.contact?.primaryPhone?.includes(q)
    );
  }, [resource.data, search]);

  return (
    <Card className="flex min-h-[720px] flex-col">
      <CardHeader className="shrink-0 pb-3">
        <div className="flex items-center justify-between">
          <CardTitle>Cola de atención</CardTitle>
          <span className="text-xs text-slate-400">
            {resource.loading ? "..." : `${rows.length} conversaciones`}
          </span>
        </div>
      </CardHeader>

      <div className="shrink-0 space-y-2 border-b border-slate-100 px-4 pb-3">
        {/* Search */}
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre o teléfono..."
          className="block w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-sm placeholder:text-[var(--color-muted-foreground)] focus:border-[var(--color-ring)] focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)]"
          aria-label="Buscar conversación"
        />

        <div className="grid grid-cols-2 gap-2">
          {/* Status filter */}
          <div>
            <label htmlFor="conv-status-filter" className="sr-only">
              Filtrar por estado
            </label>
            <select
              id="conv-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="block w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-xs text-[var(--color-foreground)] focus:border-[var(--color-ring)] focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)]"
            >
              {CONVERSATION_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {/* Priority filter */}
          <div>
            <label htmlFor="conv-priority-filter" className="sr-only">
              Filtrar por prioridad
            </label>
            <select
              id="conv-priority-filter"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="block w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-xs text-[var(--color-foreground)] focus:border-[var(--color-ring)] focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)]"
            >
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {resource.error && (
          <div
            role="alert"
            className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
          >
            {resource.error}
          </div>
        )}
      </div>

      <CardContent className="flex-1 overflow-y-auto pt-3">
        {resource.loading ? (
          <ConversationListSkeleton rows={6} />
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Sin conversaciones para los filtros seleccionados.
          </p>
        ) : (
          <ul className="space-y-2" role="list">
            {rows.map((conv) => {
              const isSelected = selectedId === conv.id;
              const lastMsg = conv.messages?.[conv.messages.length - 1];
              const preview = lastMsg?.body
                ? lastMsg.body.length > 50
                  ? `${lastMsg.body.slice(0, 50)}…`
                  : lastMsg.body
                : "Sin mensajes recientes.";

              return (
                <li key={conv.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(conv.id)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      isSelected
                        ? "border-indigo-300 bg-indigo-50"
                        : "border-slate-100 bg-white hover:border-indigo-200 hover:bg-slate-50"
                    }`}
                    aria-pressed={isSelected}
                  >
                    <div className="mb-1.5 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {conv.contact?.fullName ?? "Contacto sin nombre"}
                        </p>
                        <p className="text-xs text-slate-400">
                          {conv.contact?.primaryPhone ?? "—"}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-slate-400">
                        {formatRelative(conv.lastMessageAt)}
                      </span>
                    </div>

                    <p className="mb-2 text-xs text-slate-500">{preview}</p>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={conv.status} />
                      <Badge variant={priorityVariant(conv.priority)}>
                        {priorityLabel(conv.priority)}
                      </Badge>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

// Keep the original ConversationList export for backward compatibility
export function ConversationList() {
  return (
    <ConversationListWithFilters
      selectedId={null}
      onSelect={() => {
        /* no-op in legacy context */
      }}
    />
  );
}
