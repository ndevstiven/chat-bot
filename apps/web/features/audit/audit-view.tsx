"use client";

import { useCallback, useMemo, useState } from "react";
import { ClipboardList, Download, ChevronRight, ChevronLeft, X, Copy, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { useApiResource } from "@/hooks/use-api-resource";
import { listAuditLogs, type AuditLogRecord } from "@/lib/api-client";

function formatDateTime(str: string) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(str));
}

function formatDateTimeShort(str: string) {
  const d = new Date(str);
  const date = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
  return { date, time };
}

type ActionCategory = "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | "OTHER";

function getActionCategory(action: string): ActionCategory {
  const up = action.toUpperCase();
  if (up.includes("CREATE") || up.includes("CREATED") || up.includes("ADD") || up.includes("PUBLISH") || up.includes("INSERT")) return "CREATE";
  if (up.includes("UPDATE") || up.includes("UPDATED") || up.includes("EDIT") || up.includes("MODIFY") || up.includes("ROTAT")) return "UPDATE";
  if (up.includes("DELETE") || up.includes("DELETED") || up.includes("REMOVE") || up.includes("DESTROY")) return "DELETE";
  if (up.includes("LOGIN") || up.includes("LOGOUT") || up.includes("AUTH") || up.includes("SIGN")) return "LOGIN";
  return "OTHER";
}

function ActionBadge({ action }: { action: string }) {
  const category = getActionCategory(action);
  const styles: Record<ActionCategory, string> = {
    CREATE: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    UPDATE: "bg-blue-50 text-[var(--color-secondary)] border border-blue-200",
    DELETE: "bg-red-50 text-red-700 border border-red-200",
    LOGIN: "bg-purple-50 text-purple-700 border border-purple-200",
    OTHER: "bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] border border-[var(--color-outline-variant)]",
  };
  const dots: Record<ActionCategory, string> = {
    CREATE: "bg-emerald-500",
    UPDATE: "bg-[var(--color-secondary)]",
    DELETE: "bg-red-500",
    LOGIN: "bg-purple-500",
    OTHER: "bg-[var(--color-on-surface-variant)]",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[category]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dots[category]}`} />
      {action}
    </span>
  );
}

function ActorAvatar({ actorType, actorUserId }: { actorType: string; actorUserId?: string | null }) {
  const isSystem = actorType === "SYSTEM" || actorType === "system";
  if (isSystem) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-container-high)] text-[var(--color-on-surface-variant)]">
        <span className="material-symbols-outlined text-base">smart_toy</span>
      </span>
    );
  }
  const initials = actorUserId ? actorUserId.slice(0, 2).toUpperCase() : actorType.slice(0, 2).toUpperCase();
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-[var(--color-secondary)]">
      {initials}
    </span>
  );
}

const PAGE_SIZE = 20;

export function AuditView() {
  const [entityTypeFilter, setEntityTypeFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [selectedRow, setSelectedRow] = useState<AuditLogRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const loader = useCallback(() => listAuditLogs(), []);
  const { data, loading, error } = useApiResource(loader);

  const rows = useMemo<AuditLogRecord[]>(() => {
    if (!Array.isArray(data)) return [];
    let result = data as AuditLogRecord[];

    if (entityTypeFilter) {
      result = result.filter((r) =>
        r.entityType.toLowerCase().includes(entityTypeFilter.toLowerCase())
      );
    }

    if (actionFilter) {
      result = result.filter((r) =>
        r.action.toLowerCase().includes(actionFilter.toLowerCase())
      );
    }

    if (dateFrom) {
      const from = new Date(dateFrom).getTime();
      result = result.filter((r) => new Date(r.createdAt).getTime() >= from);
    }

    if (dateTo) {
      const to = new Date(dateTo).getTime() + 86400000;
      result = result.filter((r) => new Date(r.createdAt).getTime() <= to);
    }

    return result;
  }, [data, entityTypeFilter, actionFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pagedRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hasFilters = entityTypeFilter || actionFilter || dateFrom || dateTo;

  function clearFilters() {
    setEntityTypeFilter("");
    setActionFilter("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  function openDrawer(row: AuditLogRecord) {
    setSelectedRow(row);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
  }

  function handleCopyPayload() {
    if (!selectedRow) return;
    const payload = JSON.stringify(
      {
        action: selectedRow.action,
        actor: { type: selectedRow.actorType, userId: selectedRow.actorUserId },
        entity: { type: selectedRow.entityType, id: selectedRow.entityId },
        correlationId: selectedRow.correlationId,
        timestamp: selectedRow.createdAt,
        metadata: selectedRow.metadata ?? {},
      },
      null,
      2
    );
    navigator.clipboard.writeText(payload).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const payloadJson = selectedRow
    ? JSON.stringify(
        {
          action: selectedRow.action,
          actor: { type: selectedRow.actorType, userId: selectedRow.actorUserId },
          entity: { type: selectedRow.entityType, id: selectedRow.entityId },
          correlationId: selectedRow.correlationId,
          timestamp: selectedRow.createdAt,
          metadata: selectedRow.metadata ?? {},
        },
        null,
        2
      )
    : "";

  return (
    <div className="relative">
      {/* Page Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
            ADMINISTRACION
          </p>
          <h1 className="text-2xl font-bold text-[var(--color-on-surface)]">System Audit Log</h1>
          <p className="mt-1 text-sm text-[var(--color-on-surface-variant)]">
            Immutable record of all system actions and user activities.
          </p>
        </div>
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg bg-[var(--color-secondary)] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[var(--color-secondary-container)]"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Filter Bar */}
      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-[var(--color-outline-variant)] bg-white p-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
            Date Range
          </label>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] px-3 py-1.5 text-sm text-[var(--color-on-surface)] focus:border-[var(--color-secondary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
            />
            <span className="text-xs text-[var(--color-on-surface-variant)]">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] px-3 py-1.5 text-sm text-[var(--color-on-surface)] focus:border-[var(--color-secondary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
            Module / Entity
          </label>
          <input
            type="text"
            value={entityTypeFilter}
            onChange={(e) => { setEntityTypeFilter(e.target.value); setPage(1); }}
            placeholder="Conversation, Ticket..."
            className="w-44 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] px-3 py-1.5 text-sm text-[var(--color-on-surface)] placeholder-[var(--color-on-surface-variant)] focus:border-[var(--color-secondary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
            Action
          </label>
          <input
            type="text"
            value={actionFilter}
            onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
            placeholder="CREATE, DELETE..."
            className="w-40 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] px-3 py-1.5 text-sm text-[var(--color-on-surface)] placeholder-[var(--color-on-surface-variant)] focus:border-[var(--color-secondary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
          />
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--color-outline-variant)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--color-on-surface-variant)] transition-colors hover:bg-[var(--color-surface-container-low)]"
          >
            <X className="h-3.5 w-3.5" />
            Clear all filters
          </button>
        )}
      </div>

      {error && (
        <Alert variant="warning" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Audit Table */}
      <section className="rounded-xl border border-[var(--color-outline-variant)] bg-white">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)]">
              <th className="rounded-tl-xl px-4 py-3 text-left text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                Timestamp
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                Actor
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                Action
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                Entity
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                Correlation ID
              </th>
              <th className="rounded-tr-xl px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <span className="material-symbols-outlined animate-spin text-3xl text-[var(--color-secondary)]">
                      progress_activity
                    </span>
                    <span className="text-sm text-[var(--color-on-surface-variant)]">Loading audit log...</span>
                  </div>
                </td>
              </tr>
            )}
            {!loading && pagedRows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12">
                  <EmptyState
                    icon={ClipboardList}
                    title="No audit records"
                    description="No events found for the selected filters."
                  />
                </td>
              </tr>
            )}
            {!loading &&
              pagedRows.map((row, idx) => {
                const { date, time } = formatDateTimeShort(row.createdAt);
                return (
                  <tr
                    key={row.id ?? idx}
                    onClick={() => openDrawer(row)}
                    className="group cursor-pointer border-b border-[var(--color-outline-variant)] transition-colors last:border-b-0 hover:bg-[var(--color-surface-container-low)]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-[var(--color-on-surface)]">{time}</span>
                        <span className="text-xs text-[var(--color-on-surface-variant)]">{date}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ActorAvatar actorType={row.actorType} actorUserId={row.actorUserId} />
                        <div className="flex flex-col">
                          <span className="text-xs font-medium text-[var(--color-on-surface)]">
                            {row.actorUserId ? row.actorUserId.slice(0, 12) + "..." : row.actorType}
                          </span>
                          <span className="text-xs text-[var(--color-on-surface-variant)]">
                            {row.actorType}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <ActionBadge action={row.action} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="text-xs font-semibold text-[var(--color-on-surface)]">{row.entityType}</span>
                        <span className="font-mono text-xs text-[var(--color-on-surface-variant)]">
                          {row.entityId.slice(0, 12)}...
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {row.correlationId ? (
                        <span className="font-mono text-xs text-[var(--color-on-surface-variant)]">
                          {row.correlationId.slice(0, 10)}...
                        </span>
                      ) : (
                        <span className="text-[var(--color-outline-variant)]">--</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ChevronRight className="h-4 w-4 text-[var(--color-on-surface-variant)] opacity-0 transition-opacity group-hover:opacity-100" />
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>

        {/* Table Footer / Pagination */}
        <div className="flex items-center justify-between rounded-b-xl border-t border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-4 py-3">
          <span className="text-xs text-[var(--color-on-surface-variant)]">
            {rows.length === 0
              ? "No entries"
              : `Showing ${(page - 1) * PAGE_SIZE + 1}-${Math.min(page * PAGE_SIZE, rows.length)} of ${rows.length} entries`}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-outline-variant)] bg-white text-[var(--color-on-surface-variant)] transition-colors hover:bg-[var(--color-surface-container)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum = i + 1;
              if (totalPages > 5 && page > 3) {
                pageNum = page - 2 + i;
                if (pageNum > totalPages) return null;
              }
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-medium transition-colors ${
                    page === pageNum
                      ? "border-[var(--color-secondary)] bg-[var(--color-secondary)] text-white"
                      : "border-[var(--color-outline-variant)] bg-white text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container)]"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-outline-variant)] bg-white text-[var(--color-on-surface-variant)] transition-colors hover:bg-[var(--color-surface-container)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Drawer Backdrop */}
      <div
        onClick={closeDrawer}
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-sm transition-opacity duration-300 ${
          drawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Side Drawer */}
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-[480px] flex-col border-l border-[var(--color-outline-variant)] bg-white shadow-2xl transition-transform duration-300 ${
          drawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[var(--color-outline-variant)] px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
              Event Metadata
            </p>
            {selectedRow && (
              <p className="mt-0.5 font-mono text-xs text-[var(--color-on-surface-variant)]">
                {selectedRow.correlationId?.slice(0, 16) ?? selectedRow.entityId.slice(0, 16)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-on-surface-variant)] transition-colors hover:bg-[var(--color-surface-container)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        {selectedRow && (
          <div className="flex-1 overflow-y-auto space-y-6 px-6 py-5">
            {/* Action Summary */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                Action Summary
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-4 py-3">
                  <p className="mb-1 text-xs text-[var(--color-on-surface-variant)]">Action</p>
                  <ActionBadge action={selectedRow.action} />
                </div>
                <div className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-4 py-3">
                  <p className="mb-1 text-xs text-[var(--color-on-surface-variant)]">Actor Type</p>
                  <span className="text-sm font-semibold text-[var(--color-on-surface)]">{selectedRow.actorType}</span>
                </div>
                <div className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-4 py-3">
                  <p className="mb-1 text-xs text-[var(--color-on-surface-variant)]">Entity Type</p>
                  <span className="text-sm font-semibold text-[var(--color-on-surface)]">{selectedRow.entityType}</span>
                </div>
                <div className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-4 py-3">
                  <p className="mb-1 text-xs text-[var(--color-on-surface-variant)]">Timestamp</p>
                  <span className="font-mono text-xs text-[var(--color-on-surface)]">
                    {formatDateTime(selectedRow.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Actor Details */}
            {selectedRow.actorUserId && (
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                  Actor Details
                </p>
                <div className="flex items-center gap-3 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-4 py-3">
                  <ActorAvatar actorType={selectedRow.actorType} actorUserId={selectedRow.actorUserId} />
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-on-surface)]">{selectedRow.actorUserId}</p>
                    <p className="text-xs text-[var(--color-on-surface-variant)]">{selectedRow.actorType}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Entity Details */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                Entity Details
              </p>
              <div className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-4 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-on-surface)]">{selectedRow.entityType}</p>
                    <p className="font-mono text-xs text-[var(--color-on-surface-variant)]">{selectedRow.entityId}</p>
                  </div>
                  <span className="material-symbols-outlined text-xl text-[var(--color-on-surface-variant)]">
                    inventory_2
                  </span>
                </div>
              </div>
            </div>

            {/* Change Payload */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                  Event Payload
                </p>
                <button
                  type="button"
                  onClick={handleCopyPayload}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--color-outline-variant)] px-2.5 py-1 text-xs font-medium text-[var(--color-on-surface-variant)] transition-colors hover:bg-[var(--color-surface-container)]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
              <div className="rounded-lg bg-[#0F172A] p-4">
                <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-emerald-400">
                  {payloadJson}
                </pre>
              </div>
            </div>

            {/* Correlation ID */}
            {selectedRow.correlationId && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                  Correlation ID
                </p>
                <div className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-4 py-2.5">
                  <span className="font-mono text-xs text-[var(--color-on-surface)]">{selectedRow.correlationId}</span>
                </div>
              </div>
            )}

            {/* Security Score */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--color-on-surface-variant)]">
                Security Score
              </p>
              <div className="rounded-lg border border-[var(--color-secondary)]/20 bg-[var(--color-secondary)]/5 px-4 py-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[var(--color-secondary)]">verified_user</span>
                    <span className="text-sm font-medium text-[var(--color-on-surface)]">Authenticated via SSO</span>
                  </div>
                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Verified
                  </span>
                </div>
                <div className="h-px bg-[var(--color-secondary)]/10" />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[var(--color-secondary)]">smartphone</span>
                    <span className="text-sm font-medium text-[var(--color-on-surface)]">2FA (TOTP)</span>
                  </div>
                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Active
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Drawer Footer */}
        <div className="border-t border-[var(--color-outline-variant)] px-6 py-4">
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-100"
          >
            <AlertTriangle className="h-4 w-4" />
            Report Suspicious Activity
          </button>
        </div>
      </aside>
    </div>
  );
}
