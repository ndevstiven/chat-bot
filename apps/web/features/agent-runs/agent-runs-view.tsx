"use client";

import { useCallback, useState } from "react";
import { X, Filter, Download, ChevronRight, ChevronLeft } from "lucide-react";
import { Select } from "@/components/ui/select";
import { useApiResource } from "@/hooks/use-api-resource";
import { listAgentRuns, type AgentRunRecord } from "@/lib/api-client";

function formatLatency(ms: number | null | undefined): string {
  if (ms == null) return "—";
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${ms.toLocaleString()}ms`;
}

function formatRelativeTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? "" : "s"} ago`;
  return new Date(dateStr).toLocaleDateString("es-CO");
}

function getIntentLabel(intent: string | null | undefined): string {
  if (!intent) return "Unknown";
  return intent
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function IntentBadge({ intent }: { intent: string | null | undefined }) {
  const label = getIntentLabel(intent);
  const colorMap: Record<string, string> = {
    "Inbound Customer Support": "bg-blue-50 text-blue-700 border-blue-200",
    "Knowledge Retrieval": "bg-purple-50 text-purple-700 border-purple-200",
    "Refund Authorization": "bg-orange-50 text-orange-700 border-orange-200",
    "Escalation": "bg-red-50 text-red-700 border-red-200",
  };
  const colorClass = colorMap[label] ?? "bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] border-[var(--color-outline-variant)]";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${colorClass}`}>
      {label}
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { dot: string; label: string; pill: string }> = {
    completed: { dot: "bg-green-500", label: "Success", pill: "bg-green-50 text-green-700 border-green-200" },
    failed: { dot: "bg-[var(--color-error)]", label: "Failed", pill: "bg-red-50 text-red-700 border-red-200" },
    escalated: { dot: "bg-orange-500", label: "Escalated", pill: "bg-orange-50 text-orange-700 border-orange-200" },
    running: { dot: "bg-blue-500", label: "Running", pill: "bg-blue-50 text-blue-700 border-blue-200" },
  };
  const cfg = map[status?.toLowerCase()] ?? { dot: "bg-gray-400", label: status ?? "Unknown", pill: "bg-gray-50 text-gray-600 border-gray-200" };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${cfg.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function KpiCard({
  icon,
  label,
  value,
  delta,
  deltaPositive,
}: {
  icon: string;
  label: string;
  value: string;
  delta?: string;
  deltaPositive?: boolean;
}) {
  return (
    <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[var(--color-on-surface-variant)]">{label}</span>
        <span
          className="material-symbols-outlined text-[var(--color-on-surface-variant)] opacity-60"
          style={{ fontSize: "20px" }}
        >
          {icon}
        </span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <span className="text-2xl font-semibold text-[var(--color-on-surface)] leading-none">{value}</span>
        {delta && (
          <span
            className={`text-xs font-medium rounded-full px-2 py-0.5 ${
              deltaPositive
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-[var(--color-error)]"
            }`}
          >
            {delta}
          </span>
        )}
      </div>
    </div>
  );
}

export function AgentRunsView() {
  const [statusFilter, setStatusFilter] = useState("");
  const [conversationIdFilter, setConversationIdFilter] = useState("");
  const [selectedRun, setSelectedRun] = useState<AgentRunRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loader = useCallback(
    () =>
      listAgentRuns({
        status: statusFilter || undefined,
        conversationId: conversationIdFilter || undefined,
      }),
    [statusFilter, conversationIdFilter]
  );

  const { data, loading, error } = useApiResource(loader);

  const rows: AgentRunRecord[] = data?.data ?? [];

  const totalRuns = rows.length;
  const successCount = rows.filter((r) => r.status?.toLowerCase() === "completed").length;
  const successRate = totalRuns > 0 ? ((successCount / totalRuns) * 100).toFixed(1) : "—";
  const latencies = rows.filter((r) => r.totalLatencyMs != null).map((r) => r.totalLatencyMs as number);
  const avgLatency =
    latencies.length > 0
      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
      : null;

  const closeDrawer = () => {
    setDrawerOpen(false);
    setTimeout(() => setSelectedRun(null), 300);
  };

  return (
    <>
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <nav className="flex items-center gap-1.5 text-xs text-[var(--color-on-surface-variant)] mb-1">
            <span>Workflows</span>
            <span className="material-symbols-outlined" style={{ fontSize: "14px" }}>chevron_right</span>
            <span className="text-[var(--color-on-surface)] font-medium">Execution Logs</span>
          </nav>
          <h1 className="text-2xl font-semibold text-[var(--color-on-surface)]">AI Execution Logs</h1>
          <p className="mt-0.5 text-sm text-[var(--color-on-surface-variant)]">
            Monitor AI agent runs, latency, and token usage across all conversations.
          </p>
        </div>
        <div className="flex items-center gap-2 mt-3 sm:mt-0">
          <button className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-outline-variant)] bg-white px-3 py-2 text-sm font-medium text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors">
            <Filter size={15} />
            Filter
          </button>
          <button className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-secondary)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--color-secondary-container)] transition-colors">
            <Download size={15} />
            Export
          </button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          icon="timer"
          label="Avg Latency"
          value={avgLatency != null ? formatLatency(avgLatency) : "—"}
          delta="+12%"
          deltaPositive={false}
        />
        <KpiCard
          icon="check_circle"
          label="Success Rate"
          value={totalRuns > 0 ? `${successRate}%` : "—"}
        />
        <KpiCard
          icon="bolt"
          label="Token Throughput"
          value="1.2M/hr"
        />
        <KpiCard
          icon="payments"
          label="Total Cost (24h)"
          value="$42.80"
          delta="-4%"
          deltaPositive={true}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-44"
          aria-label="Filtrar por estado"
        >
          <option value="">All statuses</option>
          <option value="running">Running</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="escalated">Escalated</option>
        </Select>
        <input
          type="text"
          placeholder="Search by conversation ID…"
          value={conversationIdFilter}
          onChange={(e) => setConversationIdFilter(e.target.value)}
          className="h-9 rounded-lg border border-[var(--color-outline-variant)] bg-white px-3 text-sm text-[var(--color-on-surface)] placeholder:text-[var(--color-on-surface-variant)] focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary)] focus:ring-offset-1 w-64"
          aria-label="Search by conversation ID"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[var(--color-error)]">
          <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>error</span>
          {error}
        </div>
      )}

      {/* Execution table */}
      <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--color-surface-container-low)] border-b border-[var(--color-outline-variant)]">
                <th className="px-4 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide whitespace-nowrap">
                  Run ID
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide whitespace-nowrap">
                  Conversation
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide whitespace-nowrap">
                  Intent / Flow
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide whitespace-nowrap text-right">
                  Latency
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide whitespace-nowrap text-right">
                  Tokens
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide whitespace-nowrap">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide whitespace-nowrap text-right">
                  Timestamp
                </th>
                <th className="px-4 py-3 w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-outline-variant)]">
              {loading && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-3 text-[var(--color-on-surface-variant)]">
                      <span
                        className="material-symbols-outlined animate-spin"
                        style={{ fontSize: "32px" }}
                      >
                        progress_activity
                      </span>
                      <span className="text-sm">Loading execution logs…</span>
                    </div>
                  </td>
                </tr>
              )}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-[var(--color-on-surface-variant)]">
                      <span
                        className="material-symbols-outlined opacity-40"
                        style={{ fontSize: "40px" }}
                      >
                        bolt
                      </span>
                      <div>
                        <p className="text-sm font-medium text-[var(--color-on-surface)]">
                          No execution logs found
                        </p>
                        <p className="text-xs mt-0.5">
                          AI agent runs will appear here once available.
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
              {!loading &&
                rows.map((row) => {
                  const isFailed = row.status?.toLowerCase() === "failed";
                  return (
                    <tr
                      key={row.id}
                      onClick={() => { setSelectedRun(row); setDrawerOpen(true); }}
                      className={`group cursor-pointer hover:bg-[var(--color-surface-container-low)] transition-colors ${
                        isFailed ? "border-l-4 border-l-[var(--color-error)]" : ""
                      }`}
                    >
                      {/* Run ID */}
                      <td className="px-4 py-3">
                        <span
                          className="font-mono text-xs text-[var(--color-on-surface-variant)] bg-[var(--color-surface-container)] rounded px-1.5 py-0.5"
                          title={row.id}
                        >
                          {row.id.slice(0, 8)}…
                        </span>
                      </td>
                      {/* Conversation */}
                      <td className="px-4 py-3">
                        <span
                          className="font-mono text-xs text-[var(--color-secondary)] font-medium"
                          title={row.conversationId}
                        >
                          conv_{row.conversationId.slice(0, 8)}
                        </span>
                      </td>
                      {/* Intent */}
                      <td className="px-4 py-3">
                        <IntentBadge intent={row.intent} />
                      </td>
                      {/* Latency */}
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`text-sm font-mono ${
                            row.totalLatencyMs != null && row.totalLatencyMs > 5000
                              ? "text-[var(--color-error)] font-semibold"
                              : "text-[var(--color-on-surface)]"
                          }`}
                        >
                          {formatLatency(row.totalLatencyMs)}
                        </span>
                      </td>
                      {/* Tokens */}
                      <td className="px-4 py-3 text-right">
                        <span className="text-sm text-[var(--color-on-surface)]">
                          {row.totalCostUsd != null
                            ? `${Math.round(row.totalCostUsd * 100000).toLocaleString()}`
                            : "—"}
                        </span>
                      </td>
                      {/* Status */}
                      <td className="px-4 py-3">
                        <StatusPill status={row.status} />
                      </td>
                      {/* Timestamp */}
                      <td className="px-4 py-3 text-right">
                        <span className="text-xs text-[var(--color-on-surface-variant)]">
                          {formatRelativeTime(row.startedAt)}
                        </span>
                      </td>
                      {/* Chevron */}
                      <td className="px-4 py-3">
                        <ChevronRight
                          size={16}
                          className="text-[var(--color-on-surface-variant)] opacity-0 group-hover:opacity-100 transition-opacity"
                        />
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {/* Table footer */}
        {!loading && rows.length > 0 && (
          <div className="flex items-center justify-between border-t border-[var(--color-outline-variant)] px-4 py-3">
            <span className="text-xs text-[var(--color-on-surface-variant)]">
              Showing 1–{rows.length} of {(data as { total?: number })?.total ?? rows.length} executions
            </span>
            <div className="flex items-center gap-1">
              <button
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-outline-variant)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                disabled
              >
                <ChevronLeft size={14} />
                Previous
              </button>
              <button
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-outline-variant)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                disabled={rows.length < 15}
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>

    {/* Backdrop */}
    {drawerOpen && (
      <div
        className="fixed inset-0 bg-black/30 z-40"
        onClick={closeDrawer}
      />
    )}

    {/* Debug Drawer */}
    <div
      className={`fixed top-0 right-0 h-full w-[600px] bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ${
        drawerOpen ? "translate-x-0" : "translate-x-full"
      }`}
    >
      {selectedRun && (
        <>
          {/* Drawer Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-outline-variant)] shrink-0">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-base font-semibold text-[var(--color-on-surface)]">Execution Debug</span>
              <span
                className="font-mono text-xs text-[var(--color-on-surface-variant)] truncate max-w-[380px]"
                title={selectedRun.id}
              >
                {selectedRun.id}
              </span>
            </div>
            <button
              onClick={closeDrawer}
              className="ml-4 shrink-0 rounded-lg p-1.5 text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container)] transition-colors"
              aria-label="Close drawer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

            {/* Section 1 — Execution Summary */}
            <div>
              <h3 className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide mb-3">
                Execution Summary
              </h3>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Model", value: "gemini-2.0-flash-lite" },
                  { label: "Cost", value: selectedRun.totalCostUsd != null ? `$${selectedRun.totalCostUsd.toFixed(4)}` : "$0.0042" },
                  { label: "Provider", value: "Google Gemini" },
                ].map(({ label, value }) => (
                  <div
                    key={label}
                    className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-3 py-2.5"
                  >
                    <p className="text-[10px] font-medium text-[var(--color-on-surface-variant)] uppercase tracking-wide mb-1">{label}</p>
                    <p className="text-sm font-medium text-[var(--color-on-surface)] break-all">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 2 — System Prompt */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide">
                  System Prompt
                </h3>
                <button
                  onClick={() =>
                    navigator.clipboard.writeText(
                      "You are a helpful customer support agent for Apostala...\nRespond in Spanish. Be concise and professional."
                    )
                  }
                  className="text-xs font-medium text-[var(--color-secondary)] hover:underline"
                >
                  Copy
                </button>
              </div>
              <div className="rounded-lg bg-[#0F172A] max-h-36 overflow-y-auto p-3">
                <pre className="font-mono text-xs text-emerald-400 whitespace-pre-wrap break-words leading-relaxed">
{`You are a helpful customer support agent for Apostala...
Respond in Spanish. Be concise and professional.`}
                </pre>
              </div>
            </div>

            {/* Section 3 — Tool Calls */}
            <div>
              <h3 className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide mb-3">
                Tool Calls
              </h3>
              {selectedRun.toolCalls && selectedRun.toolCalls.length > 0 ? (
                <div className="space-y-3">
                  {selectedRun.toolCalls.map((tc: { id?: string; toolName?: string; name?: string; input?: unknown; args?: unknown; output?: unknown; response?: unknown }, idx: number) => (
                    <div
                      key={tc.id ?? idx}
                      className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] p-3"
                    >
                      <p className="text-sm font-semibold text-[var(--color-on-surface)] mb-2">
                        {tc.toolName ?? tc.name ?? `Tool ${idx + 1}`}
                      </p>
                      {Boolean(tc.input ?? tc.args) && (
                        <div className="rounded bg-[#0F172A] max-h-24 overflow-y-auto p-2 mb-2">
                          <pre className="font-mono text-xs text-emerald-400 whitespace-pre-wrap break-words">
                            {JSON.stringify(tc.input ?? tc.args, null, 2)}
                          </pre>
                        </div>
                      )}
                      {Boolean(tc.output ?? tc.response) && (
                        <p className="text-xs text-[var(--color-on-surface-variant)] truncate">
                          {String(tc.output ?? tc.response).slice(0, 120)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[var(--color-outline-variant)] px-4 py-6 text-center">
                  <p className="text-sm text-[var(--color-on-surface-variant)]">No tool calls recorded</p>
                </div>
              )}
            </div>

            {/* Section 4 — Raw JSON Response */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide">
                  Raw JSON Response
                </h3>
                <button
                  onClick={() => {
                    const payload = JSON.stringify({
                      intent: selectedRun.intent ?? "consulta_saldo",
                      confidence: 0.94,
                      response: "...",
                      tokens_used: 342,
                    }, null, 2);
                    navigator.clipboard.writeText(payload);
                  }}
                  className="text-xs font-medium text-[var(--color-secondary)] hover:underline"
                >
                  Copy JSON
                </button>
              </div>
              <div className="rounded-lg bg-[#0F172A] p-3 overflow-x-auto">
                <pre className="font-mono text-xs text-[#38BDF8] whitespace-pre-wrap break-words leading-relaxed">
{JSON.stringify({
  intent: selectedRun.intent ?? "consulta_saldo",
  confidence: 0.94,
  response: "...",
  tokens_used: 342,
}, null, 2)}
                </pre>
              </div>
            </div>

          </div>

          {/* Drawer Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--color-outline-variant)] shrink-0">
            <button className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-outline-variant)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors">
              Re-run Workflow
            </button>
            <button className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-secondary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity">
              Open in Playground
            </button>
          </div>
        </>
      )}
    </div>
    </>
  );
}
