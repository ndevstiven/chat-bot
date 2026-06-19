"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useApiResource } from "@/hooks/use-api-resource";
import { getConversation, listTicketsFiltered, type ConversationRecord, type TicketRecord } from "@/lib/api-client";

const TICKET_STATUSES = [
  { value: "", label: "All" },
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "WAITING_CUSTOMER", label: "Pending" },
  { value: "WAITING_EXTERNAL", label: "Waiting External" },
  { value: "RESOLVED", label: "Solved" },
  { value: "CLOSED", label: "Closed" },
];

const PRIORITIES = [
  { value: "", label: "All" },
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "CRITICAL", label: "Urgent" },
];

const PRODUCTS = [
  { value: "", label: "All" },
  { value: "megaloto", label: "Megaloto" },
  { value: "quiniela", label: "Quiniela" },
];

const CHANNELS = [
  { value: "", label: "All" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
  { value: "chat", label: "Live Chat" },
];

function formatRelativeTime(str: string) {
  const date = new Date(str);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "short" }).format(date);
}

function getInitials(name: string | null | undefined): string {
  if (!name) return "??";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarBg(initials: string): string {
  const palettes = [
    "bg-blue-100 text-blue-800",
    "bg-purple-100 text-purple-800",
    "bg-green-100 text-green-800",
    "bg-orange-100 text-orange-800",
    "bg-pink-100 text-pink-800",
    "bg-teal-100 text-teal-800",
  ];
  const index = (initials.charCodeAt(0) + (initials.charCodeAt(1) || 0)) % palettes.length;
  return palettes[index];
}

function formatTicketId(id: string): string {
  const num = parseInt(id.replace(/\D/g, "").slice(0, 4) || "0", 10);
  return `#TK-${(num % 9000) + 1000}`;
}

function SlaCountdown({ slaDueAt, resolved }: { slaDueAt: string | null; resolved: boolean }) {
  if (resolved) {
    return <span className="text-green-600 font-bold text-xs">Met</span>;
  }
  if (!slaDueAt) {
    return <span className="text-[var(--color-outline)] text-xs">--</span>;
  }

  const due = new Date(slaDueAt);
  const now = new Date();
  const isPast = due < now;

  if (isPast) {
    return (
      <div className="flex flex-col gap-1">
        <span className="text-[var(--color-error)] font-bold text-xs">Vencido</span>
        <div className="w-20 h-1 bg-[var(--color-surface-container-high)] rounded-full overflow-hidden">
          <div className="h-full bg-[var(--color-error)] w-full" />
        </div>
      </div>
    );
  }

  const diffMs = due.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / 3600000);
  const diffMins = Math.floor((diffMs % 3600000) / 60000);
  const diffSecs = Math.floor((diffMs % 60000) / 1000);
  const totalSlaMs = 8 * 3600000;
  const elapsedMs = totalSlaMs - diffMs;
  const progressPct = Math.min(100, Math.max(0, (elapsedMs / totalSlaMs) * 100));
  const isWarning = progressPct > 70;
  const timeStr = `${String(diffHours).padStart(2, "0")}:${String(diffMins).padStart(2, "0")}:${String(diffSecs).padStart(2, "0")}`;

  return (
    <div className="flex flex-col gap-1">
      <span className={`font-bold text-xs ${isWarning ? "text-[var(--color-error)]" : "text-[var(--color-on-surface)]"}`}>
        {timeStr}
      </span>
      <div className="w-20 h-1 bg-[var(--color-surface-container-high)] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${isWarning ? "bg-[var(--color-error)]" : "bg-[var(--color-secondary)]"}`}
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
}

function PriorityCell({ priority }: { priority: string }) {
  if (priority === "CRITICAL") {
    return (
      <span className="flex items-center gap-1 text-[var(--color-error)] font-bold text-xs">
        <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: `'FILL' 1` }}>error</span>
        Urgent
      </span>
    );
  }
  if (priority === "HIGH") {
    return (
      <span className="flex items-center gap-1 text-orange-600 font-bold text-xs">
        <span className="material-symbols-outlined text-base">keyboard_arrow_up</span>
        High
      </span>
    );
  }
  if (priority === "MEDIUM") {
    return <span className="text-[var(--color-on-surface-variant)] font-medium text-xs">Medium</span>;
  }
  return <span className="text-[var(--color-on-surface-variant)] text-xs">Low</span>;
}

function StatusCell({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    NEW: { label: "New", cls: "bg-red-100 text-red-800" },
    OPEN: { label: "Open", cls: "bg-[var(--color-secondary-container)] text-[var(--color-on-secondary-container)]" },
    IN_PROGRESS: { label: "In Progress", cls: "bg-blue-100 text-blue-800" },
    WAITING_CUSTOMER: { label: "Pending", cls: "bg-orange-100 text-orange-800" },
    WAITING_EXTERNAL: { label: "Pending Ext.", cls: "bg-orange-100 text-orange-800" },
    RESOLVED: { label: "Solved", cls: "bg-green-100 text-green-800" },
    CLOSED: { label: "Closed", cls: "bg-[var(--color-surface-container-high)] text-[var(--color-on-surface-variant)]" },
    MANUAL_REVIEW: { label: "Manual Review", cls: "bg-red-100 text-red-800" },
  };
  const cfg = map[status] ?? { label: status, cls: "bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)]" };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

function ProductCell({ intent }: { intent?: string | null }) {
  const isQuiniela = intent?.toLowerCase().includes("quiniela");
  return (
    <span
      className={`px-2 py-0.5 rounded text-[11px] font-medium ${
        isQuiniela
          ? "bg-[var(--color-surface-container-high)] text-[var(--color-on-surface-variant)]"
          : "bg-amber-100 text-amber-900"
      }`}
    >
      {isQuiniela ? "Quiniela" : "Megaloto"}
    </span>
  );
}

export function TicketsView() {
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTicket, setSelectedTicket] = useState<TicketRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [transcript, setTranscript] = useState<ConversationRecord | null>(null);
  const [transcriptLoading, setTranscriptLoading] = useState(false);

  function openDrawer(ticket: TicketRecord) {
    setSelectedTicket(ticket);
    setTranscript(null);
    setDrawerOpen(true);
  }

  useEffect(() => {
    if (!drawerOpen || !selectedTicket?.conversationId) return;
    setTranscriptLoading(true);
    getConversation(selectedTicket.conversationId)
      .then(setTranscript)
      .catch(() => setTranscript(null))
      .finally(() => setTranscriptLoading(false));
  }, [drawerOpen, selectedTicket]);

  function closeDrawer() {
    setDrawerOpen(false);
  }

  const loader = useCallback(
    () =>
      listTicketsFiltered({
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        limit: 20,
        page: currentPage,
      }),
    [statusFilter, priorityFilter, currentPage]
  );

  const { data, loading, error, errorCode, refetch } = useApiResource(loader);

  const rows = useMemo<TicketRecord[]>(() => {
    if (data && "data" in data) return (data as { data: TicketRecord[] }).data;
    if (Array.isArray(data)) return data as unknown as TicketRecord[];
    return [];
  }, [data]);

  const total = useMemo<number>(() => {
    if (data && "total" in data) return (data as { total: number }).total;
    if (Array.isArray(data)) return (data as unknown[]).length;
    return 0;
  }, [data]);

  const totalPages = Math.max(1, Math.ceil(total / 20));
  const showingFrom = total > 0 ? (currentPage - 1) * 20 + 1 : 0;
  const showingTo = Math.min(currentPage * 20, total);

  const hasFilters = !!(statusFilter || priorityFilter || productFilter || channelFilter);
  const activeFilterCount = [statusFilter, priorityFilter, productFilter, channelFilter].filter(Boolean).length;

  function handleClearFilters() {
    setStatusFilter("");
    setPriorityFilter("");
    setProductFilter("");
    setChannelFilter("");
    setCurrentPage(1);
  }

  function toggleSelectAll(checked: boolean) {
    if (checked) setSelectedRows(new Set(rows.map((r) => r.id)));
    else setSelectedRows(new Set());
  }

  function toggleSelectRow(id: string) {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
    <div className="flex flex-col h-full">
      {/* Action bar */}
      <div className="flex items-center justify-between px-6 py-3 bg-[var(--color-surface)] border-b border-[var(--color-outline-variant)]">
        <div className="flex items-center gap-2">
          <span
            className="material-symbols-outlined text-[var(--color-secondary)] text-xl"
            style={{ fontVariationSettings: `'FILL' 1` }}
          >
            confirmation_number
          </span>
          <h1 className="text-base font-bold text-[var(--color-on-surface)]">Tickets</h1>
          {total > 0 && (
            <span className="bg-[var(--color-secondary-container)] text-[var(--color-on-secondary-container)] px-2 py-0.5 rounded text-[10px] font-bold">
              {total} Total
            </span>
          )}
        </div>
        <Button
          size="sm"
          className="bg-[var(--color-secondary)] text-white hover:bg-[var(--color-secondary-container)] gap-1.5 text-xs font-bold"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          New Ticket
        </Button>
      </div>

      {/* Filters Strip */}
      <section className="px-6 py-2 bg-[var(--color-surface)] flex items-center gap-4 border-b border-[var(--color-outline-variant)] overflow-x-auto">
        <div className="flex items-center gap-2 pr-4 border-r border-[var(--color-outline-variant)] shrink-0">
          <span className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-wider">
            Filters
          </span>
          {hasFilters ? (
            <span className="bg-[var(--color-secondary-container)] text-[var(--color-on-secondary-container)] px-2 py-0.5 rounded text-[10px] font-bold">
              {activeFilterCount} Active
            </span>
          ) : total > 0 ? (
            <span className="bg-[var(--color-secondary-container)] text-[var(--color-on-secondary-container)] px-2 py-0.5 rounded text-[10px] font-bold">
              {total} Total
            </span>
          ) : null}
        </div>

        <div className="flex gap-2 shrink-0">
          <label htmlFor="ticket-status" className="sr-only">Status</label>
          <select
            id="ticket-status"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="h-8 pl-2 pr-7 bg-[var(--color-surface-container-low)] border border-[var(--color-outline-variant)] rounded text-xs text-[var(--color-on-surface)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none appearance-none cursor-pointer"
          >
            {TICKET_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>Status: {s.label}</option>
            ))}
          </select>

          <label htmlFor="ticket-priority" className="sr-only">Priority</label>
          <select
            id="ticket-priority"
            value={priorityFilter}
            onChange={(e) => { setPriorityFilter(e.target.value); setCurrentPage(1); }}
            className="h-8 pl-2 pr-7 bg-[var(--color-surface-container-low)] border border-[var(--color-outline-variant)] rounded text-xs text-[var(--color-on-surface)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none appearance-none cursor-pointer"
          >
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>Priority: {p.label}</option>
            ))}
          </select>

          <label htmlFor="ticket-product" className="sr-only">Product</label>
          <select
            id="ticket-product"
            value={productFilter}
            onChange={(e) => { setProductFilter(e.target.value); setCurrentPage(1); }}
            className="h-8 pl-2 pr-7 bg-[var(--color-surface-container-low)] border border-[var(--color-outline-variant)] rounded text-xs text-[var(--color-on-surface)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none appearance-none cursor-pointer"
          >
            {PRODUCTS.map((p) => (
              <option key={p.value} value={p.value}>Product: {p.label}</option>
            ))}
          </select>

          <label htmlFor="ticket-channel" className="sr-only">Channel</label>
          <select
            id="ticket-channel"
            value={channelFilter}
            onChange={(e) => { setChannelFilter(e.target.value); setCurrentPage(1); }}
            className="h-8 pl-2 pr-7 bg-[var(--color-surface-container-low)] border border-[var(--color-outline-variant)] rounded text-xs text-[var(--color-on-surface)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none appearance-none cursor-pointer"
          >
            {CHANNELS.map((c) => (
              <option key={c.value} value={c.value}>Channel: {c.label}</option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <button
            onClick={handleClearFilters}
            className="flex items-center gap-1 text-[var(--color-secondary)] text-xs font-bold hover:underline px-2 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">filter_alt_off</span>
            Clear
          </button>
        )}

        <div className="ml-auto flex items-center gap-2 shrink-0">
          <button
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-[var(--color-surface-container-high)] text-[var(--color-outline)] transition-colors"
            title="Customize columns"
          >
            <span className="material-symbols-outlined text-[20px]">view_column</span>
          </button>
          <button
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-[var(--color-surface-container-high)] text-[var(--color-outline)] transition-colors"
            title="Export"
          >
            <span className="material-symbols-outlined text-[20px]">download</span>
          </button>
        </div>
      </section>

      {/* Error state */}
      {error && !loading && (
        <ErrorState
          code={errorCode ?? "unknown"}
          description={error}
          onRetry={refetch}
          className="py-12"
        />
      )}

      {/* Data Table */}
      {!error && (
        <section className="flex-1 overflow-auto bg-white">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 bg-[var(--color-surface-container-high)] z-10">
              <tr>
                <th className="px-4 py-3 text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase border-b border-[var(--color-outline-variant)] w-12">
                  <input
                    type="checkbox"
                    className="rounded border-[var(--color-outline-variant)] accent-[var(--color-secondary)]"
                    checked={rows.length > 0 && selectedRows.size === rows.length}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                  />
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase border-b border-[var(--color-outline-variant)] whitespace-nowrap">Ticket #</th>
                <th className="px-4 py-3 text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase border-b border-[var(--color-outline-variant)]">Customer</th>
                <th className="px-4 py-3 text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase border-b border-[var(--color-outline-variant)]">Product</th>
                <th className="px-4 py-3 text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase border-b border-[var(--color-outline-variant)]">Priority</th>
                <th className="px-4 py-3 text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase border-b border-[var(--color-outline-variant)]">Status</th>
                <th className="px-4 py-3 text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase border-b border-[var(--color-outline-variant)]">SLA</th>
                <th className="px-4 py-3 text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase border-b border-[var(--color-outline-variant)]">Agent</th>
                <th className="px-4 py-3 text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase border-b border-[var(--color-outline-variant)]">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-outline-variant)]">
              {loading &&
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-[var(--color-surface-container)] rounded w-full" />
                      </td>
                    ))}
                  </tr>
                ))}

              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-16">
                    <EmptyState
                      icon={Ticket}
                      title="No tickets found"
                      description="No hay tickets que coincidan con los filtros seleccionados."
                    />
                  </td>
                </tr>
              )}

              {!loading &&
                rows.map((row) => {
                  const initials = getInitials(row.contact?.fullName);
                  const avatarCls = getAvatarBg(initials);
                  const ticketId = formatTicketId(row.id);
                  const contactName = row.contact?.fullName ?? "Unknown";
                  const contactSub = row.contact?.primaryPhone ?? (row.contactId ? row.contactId.slice(0, 12) + "..." : "-");
                  const isResolved = row.status === "RESOLVED" || row.status === "CLOSED";

                  return (
                    <tr
                      key={row.id}
                      onClick={() => openDrawer(row)}
                      className="hover:bg-[var(--color-surface-container-low)] transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          className="rounded border-[var(--color-outline-variant)] accent-[var(--color-secondary)]"
                          checked={selectedRows.has(row.id)}
                          onChange={() => toggleSelectRow(row.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-[var(--color-secondary)] whitespace-nowrap">
                        {ticketId}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${avatarCls}`}>
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--color-on-surface)] truncate max-w-[140px]">
                              {contactName}
                            </p>
                            <p className="text-[11px] text-[var(--color-outline)] truncate max-w-[140px]">
                              {contactSub}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <ProductCell intent={row.intent ?? row.category} />
                      </td>
                      <td className="px-4 py-3">
                        <PriorityCell priority={row.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusCell status={row.status} />
                      </td>
                      <td className="px-4 py-3">
                        <SlaCountdown slaDueAt={row.slaDueAt} resolved={isResolved} />
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-[var(--color-on-surface-variant)] italic">
                          Unassigned
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--color-on-surface-variant)] whitespace-nowrap">
                        {formatRelativeTime(row.createdAt)}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </section>
      )}

      {/* Pagination Footer */}
      {!error && (
        <footer className="h-14 px-6 bg-[var(--color-surface)] border-t border-[var(--color-outline-variant)] flex items-center justify-between shrink-0">
          <p className="text-xs text-[var(--color-on-surface-variant)]">
            {total > 0
              ? `Showing ${showingFrom}-${showingTo} of ${total} tickets`
              : loading
              ? "Loading..."
              : "No tickets"}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="w-8 h-8 flex items-center justify-center rounded border border-[var(--color-outline-variant)] hover:bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>

            <div className="flex gap-1">
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let page: number;
                if (totalPages <= 5) {
                  page = i + 1;
                } else if (currentPage <= 3) {
                  page = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  page = totalPages - 4 + i;
                } else {
                  page = currentPage - 2 + i;
                }
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded text-xs font-bold transition-colors ${
                      page === currentPage
                        ? "bg-[var(--color-primary-container)] text-white"
                        : "hover:bg-[var(--color-surface-container-high)] text-[var(--color-on-surface)]"
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
              {totalPages > 5 && currentPage < totalPages - 2 && (
                <>
                  <span className="px-1 flex items-center text-[var(--color-on-surface-variant)] text-xs">...</span>
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    className="w-8 h-8 rounded text-xs font-bold hover:bg-[var(--color-surface-container-high)] text-[var(--color-on-surface)] transition-colors"
                  >
                    {totalPages}
                  </button>
                </>
              )}
            </div>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className="w-8 h-8 flex items-center justify-center rounded border border-[var(--color-outline-variant)] hover:bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>
        </footer>
      )}
    </div>

    {/* Backdrop */}
    {drawerOpen && (
      <div
        className="fixed inset-0 bg-black/30 z-40"
        onClick={closeDrawer}
        aria-hidden="true"
      />
    )}

    {/* Ticket Detail Drawer */}
    <aside
      className={`fixed right-0 top-0 h-full w-[600px] bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
        drawerOpen ? "translate-x-0" : "translate-x-full"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Ticket detail"
    >
      {selectedTicket && (
        <>
          {/* Drawer Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-outline-variant)] shrink-0">
            <div className="flex items-center gap-3">
              <span className="text-base font-bold text-[var(--color-secondary)]">
                {formatTicketId(selectedTicket.id)}
              </span>
              <StatusCell status={selectedTicket.status} />
              <span className="text-xs text-[var(--color-outline)]">
                {formatRelativeTime(selectedTicket.createdAt)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container-high)] transition-colors">
                Internal Note
              </button>
              <button className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[var(--color-secondary)] text-white hover:opacity-90 transition-opacity">
                Reply
              </button>
              <button
                onClick={closeDrawer}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] transition-colors ml-1"
                aria-label="Cerrar"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto">
            {/* Metadata 2×2 grid */}
            <div className="grid grid-cols-2 border-b border-[var(--color-outline-variant)]">
              <div className="px-6 py-4 border-r border-[var(--color-outline-variant)]">
                <p className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-wider mb-2">Customer</p>
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${getAvatarBg(getInitials(selectedTicket.contact?.fullName))}`}>
                    {getInitials(selectedTicket.contact?.fullName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--color-on-surface)] truncate">
                      {selectedTicket.contact?.fullName ?? "Unknown"}
                    </p>
                    <p className="text-xs text-[var(--color-outline)] truncate">
                      {selectedTicket.contact?.primaryPhone ?? "-"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4">
                <p className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-wider mb-2">Priority</p>
                <PriorityCell priority={selectedTicket.priority} />
              </div>

              <div className="px-6 py-4 border-r border-t border-[var(--color-outline-variant)]">
                <p className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-wider mb-2">Product</p>
                <ProductCell intent={selectedTicket.intent ?? selectedTicket.category} />
              </div>

              <div className="px-6 py-4 border-t border-[var(--color-outline-variant)]">
                <p className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-wider mb-2">SLA</p>
                <SlaCountdown
                  slaDueAt={selectedTicket.slaDueAt}
                  resolved={selectedTicket.status === "RESOLVED" || selectedTicket.status === "CLOSED"}
                />
              </div>
            </div>

            {/* Subject */}
            {(selectedTicket.subject ?? selectedTicket.title) && (
              <div className="px-6 py-4 border-b border-[var(--color-outline-variant)]">
                <p className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-wider mb-2">Subject</p>
                <p className="text-sm text-[var(--color-on-surface)]">
                  {selectedTicket.subject ?? selectedTicket.title}
                </p>
              </div>
            )}

            {/* Conversation Transcript */}
            <div className="px-6 py-4 border-b border-[var(--color-outline-variant)]">
              <p className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-wider mb-3">
                Conversation Transcript
              </p>
              {transcriptLoading && (
                <div className="flex items-center gap-2 py-6 justify-center">
                  <span className="material-symbols-outlined animate-spin text-[var(--color-secondary)]">progress_activity</span>
                  <span className="text-xs text-[var(--color-on-surface-variant)]">Cargando mensajes...</span>
                </div>
              )}
              {!transcriptLoading && transcript?.messages && transcript.messages.length > 0 && (
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {transcript.messages.map((msg) => {
                    const isOutbound = msg.direction === "outbound" || msg.senderType === "AI" || msg.senderType === "AGENT";
                    return (
                      <div key={msg.id} className={`flex flex-col gap-0.5 max-w-[85%] ${isOutbound ? "ml-auto items-end" : "items-start"}`}>
                        <span className="text-[10px] font-medium text-[var(--color-on-surface-variant)] px-1">
                          {msg.senderType === "AI" ? "IA" : msg.senderType === "AGENT" ? "Agente" : "Cliente"}
                        </span>
                        <div className={`px-3 py-2 rounded-xl text-sm ${isOutbound ? "bg-[var(--color-secondary)] text-white rounded-tr-sm" : "bg-[var(--color-surface-container-high)] text-[var(--color-on-surface)] rounded-tl-sm"}`}>
                          {msg.body}
                        </div>
                        <span className="text-[10px] text-[var(--color-outline-variant)] px-1">
                          {new Intl.DateTimeFormat("es-CO", { hour: "2-digit", minute: "2-digit" }).format(new Date(msg.createdAt))}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
              {!transcriptLoading && (!transcript?.messages || transcript.messages.length === 0) && (
                <>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--color-surface-container-low)] mb-3">
                    <span className="material-symbols-outlined text-[16px] text-[var(--color-secondary)]">smart_toy</span>
                    <span className="text-xs text-[var(--color-on-surface-variant)]">
                      {selectedTicket?.conversationId ? "Sin mensajes en la conversación" : "Sin conversación asociada"}
                    </span>
                  </div>
                  {!selectedTicket?.conversationId && (
                    <p className="text-xs text-[var(--color-outline-variant)] text-center py-4">
                      Este ticket no tiene una conversación vinculada
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Audit History */}
            <div className="px-6 py-4">
              <p className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-wider mb-3">Audit History</p>
              <div className="relative pl-5">
                <div className="absolute left-1.5 top-0 bottom-0 w-px bg-[var(--color-outline-variant)]" />

                <div className="relative mb-4">
                  <div className="absolute -left-[13px] top-1 w-2.5 h-2.5 rounded-full bg-[var(--color-secondary)] border-2 border-white" />
                  <p className="text-xs font-semibold text-[var(--color-on-surface)]">Ticket created</p>
                  <p className="text-[11px] text-[var(--color-outline)] mt-0.5">
                    {new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(selectedTicket.createdAt))}
                  </p>
                </div>

                <div className="relative mb-4">
                  <div className="absolute -left-[13px] top-1 w-2.5 h-2.5 rounded-full bg-[var(--color-outline-variant)] border-2 border-white" />
                  <p className="text-xs font-medium text-[var(--color-on-surface-variant)]">
                    Classified as{" "}
                    <span className="font-semibold text-[var(--color-on-surface)]">
                      {selectedTicket.intent ?? selectedTicket.category ?? "Unknown"}
                    </span>
                  </p>
                  <p className="text-[11px] text-[var(--color-outline)] mt-0.5">via AI classification</p>
                </div>

                <div className="relative">
                  <div className="absolute -left-[13px] top-1 w-2.5 h-2.5 rounded-full bg-[var(--color-outline-variant)] border-2 border-white" />
                  <p className="text-xs font-medium text-[var(--color-on-surface-variant)]">
                    Priority set to{" "}
                    <span className="font-semibold text-[var(--color-on-surface)]">{selectedTicket.priority}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Reply Footer */}
          <div className="border-t border-[var(--color-outline-variant)] px-6 py-4 shrink-0">
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <span className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-wider">Templates:</span>
              {["Greeting", "Resolve", "Escalate", "Follow-up"].map((t) => (
                <button
                  key={t}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-full border border-[var(--color-outline-variant)] text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container)] transition-colors"
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex gap-2 items-end">
              <textarea
                rows={2}
                placeholder="Write a reply..."
                className="flex-1 resize-none rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-3 py-2 text-sm text-[var(--color-on-surface)] placeholder-[var(--color-outline)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
              />
              <button className="px-4 py-2 bg-[var(--color-secondary)] text-white text-xs font-bold rounded-lg hover:opacity-90 transition-opacity">
                Send Reply
              </button>
            </div>
          </div>
        </>
      )}
    </aside>
    </>
  );
}