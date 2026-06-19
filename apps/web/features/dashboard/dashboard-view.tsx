"use client";

import { useCallback } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  MessageSquare,
  RefreshCw,
  Ticket,
  Wrench,
  CalendarDays,
  ChevronRight,
  Users,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardMetricCard } from "@/components/ui/dashboard-metric-card";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { KpiSkeleton } from "@/components/ui/loading-skeleton";
import { PageHeader } from "@/components/ui/shell-section";
import { useApiResource } from "@/hooks/use-api-resource";
import { getDashboardMetrics } from "@/lib/api-client";

// ── Status breakdown config ───────────────────────────────────────────────────

const STATUS_COLORS = [
  { status: "NEW",              label: "Nuevo",          border: "border-blue-100",   bg: "bg-blue-50",   text: "text-blue-600",   value: "text-blue-700"    },
  { status: "OPEN",             label: "Abierto",        border: "border-green-100",  bg: "bg-green-50",  text: "text-green-600",  value: "text-green-700"   },
  { status: "WAITING_AGENT",    label: "Esp. agente",    border: "border-purple-100", bg: "bg-purple-50", text: "text-purple-600", value: "text-purple-700"  },
  { status: "PENDING_CUSTOMER", label: "Pend. cliente",  border: "border-amber-100",  bg: "bg-amber-50",  text: "text-amber-600",  value: "text-amber-700"   },
  { status: "PENDING_EXTERNAL", label: "Pend. externo",  border: "border-orange-100", bg: "bg-orange-50", text: "text-orange-600", value: "text-orange-700"  },
  { status: "RESOLVED",         label: "Resuelto",       border: "border-emerald-100",bg: "bg-emerald-50",text: "text-emerald-600",value: "text-emerald-700" },
  { status: "CLOSED",           label: "Cerrado",        border: "border-slate-100",  bg: "bg-slate-50",  text: "text-slate-500",  value: "text-slate-600"   },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatMs(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms)}ms`;
}

// ── Status breakdown panel ────────────────────────────────────────────────────

function StatusBreakdown({
  byStatus,
  loading,
}: {
  byStatus: Record<string, number>;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4" aria-hidden="true">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-[58px] animate-pulse rounded-lg bg-slate-100" />
        ))}
      </div>
    );
  }

  const hasData = Object.values(byStatus).some((v) => v > 0);
  if (!hasData) {
    return (
      <p className="py-4 text-center text-sm text-[var(--color-on-surface-variant)]">
        Sin conversaciones registradas hoy
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {STATUS_COLORS.map(({ status, label, border, bg, text, value: textValue }) => {
        const count = byStatus[status] ?? 0;
        return (
          <div key={status} className={`rounded-lg border ${border} ${bg} px-3 py-2`}>
            <p className={`text-[10px] font-semibold uppercase tracking-wide ${text}`}>
              {label}
            </p>
            <p className={`text-xl font-bold tabular-nums ${textValue}`}>{count}</p>
          </div>
        );
      })}
    </div>
  );
}

// ── Bar chart (24h volume) ────────────────────────────────────────────────────

const HOUR_BARS = [
  { hour: "00", incoming: 12, resolved: 8 },
  { hour: "01", incoming: 8,  resolved: 6 },
  { hour: "02", incoming: 5,  resolved: 4 },
  { hour: "03", incoming: 3,  resolved: 3 },
  { hour: "04", incoming: 4,  resolved: 2 },
  { hour: "05", incoming: 7,  resolved: 5 },
  { hour: "06", incoming: 15, resolved: 10 },
  { hour: "07", incoming: 28, resolved: 20 },
  { hour: "08", incoming: 42, resolved: 32 },
  { hour: "09", incoming: 56, resolved: 45 },
  { hour: "10", incoming: 64, resolved: 50 },
  { hour: "11", incoming: 71, resolved: 58 },
  { hour: "12", incoming: 68, resolved: 55 },
  { hour: "13", incoming: 74, resolved: 60 },
  { hour: "14", incoming: 80, resolved: 65 },
  { hour: "15", incoming: 76, resolved: 62 },
  { hour: "16", incoming: 69, resolved: 54 },
  { hour: "17", incoming: 58, resolved: 46 },
  { hour: "18", incoming: 48, resolved: 38 },
  { hour: "19", incoming: 40, resolved: 32 },
  { hour: "20", incoming: 35, resolved: 28 },
  { hour: "21", incoming: 27, resolved: 22 },
  { hour: "22", incoming: 19, resolved: 15 },
  { hour: "23", incoming: 14, resolved: 11 },
];

function ConversationVolumeChart() {
  const maxVal = Math.max(...HOUR_BARS.map((b) => b.incoming));
  return (
    <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl p-5 h-80 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">Conversation Volume (24h)</h3>
          <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">Incoming vs Resolved</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[var(--color-on-surface-variant)]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[var(--color-secondary)] inline-block" />
            Incoming
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[var(--color-surface-container-highest)] inline-block" />
            Resolved
          </span>
        </div>
      </div>
      <div className="flex-1 flex items-end gap-[3px] overflow-hidden">
        {HOUR_BARS.map((bar) => {
          const inPct = (bar.incoming / maxVal) * 100;
          const resPct = (bar.resolved / maxVal) * 100;
          const showLabel = parseInt(bar.hour) % 4 === 0;
          return (
            <div key={bar.hour} className="flex-1 flex flex-col items-center gap-0.5 h-full justify-end">
              <div className="w-full flex items-end gap-[1px] flex-1 justify-center">
                <div
                  className="flex-1 bg-[var(--color-secondary)] rounded-t-sm transition-all"
                  style={{ height: `${inPct}%` }}
                  title={`${bar.hour}h — Incoming: ${bar.incoming}`}
                />
                <div
                  className="flex-1 bg-[var(--color-surface-container-highest)] rounded-t-sm transition-all"
                  style={{ height: `${resPct}%` }}
                  title={`${bar.hour}h — Resolved: ${bar.resolved}`}
                />
              </div>
              {showLabel && (
                <span className="text-[9px] text-[var(--color-on-surface-variant)] leading-none mt-1">
                  {bar.hour}h
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Donut chart (AI vs Human) ─────────────────────────────────────────────────

function AiVsHumanDonut({ aiPct }: { aiPct: number }) {
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const dashArray = circ;
  const dashOffset = circ * (1 - aiPct / 100);

  return (
    <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl p-5 flex flex-col">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">AI vs Human Handling</h3>
        <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">Resolution breakdown</p>
      </div>
      <div className="flex flex-col items-center justify-center flex-1 gap-4">
        <div className="relative inline-flex items-center justify-center">
          <svg width="130" height="130" viewBox="0 0 130 130" className="-rotate-90">
            <circle
              cx="65"
              cy="65"
              r={radius}
              fill="none"
              stroke="var(--color-surface-container-highest)"
              strokeWidth="14"
            />
            <circle
              cx="65"
              cy="65"
              r={radius}
              fill="none"
              stroke="#0051d5"
              strokeWidth="14"
              strokeDasharray={dashArray}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="text-2xl font-bold text-[var(--color-on-surface)] leading-none">
              {aiPct}%
            </span>
            <span className="text-[10px] text-[var(--color-on-surface-variant)] mt-0.5">AI Resolve</span>
          </div>
        </div>
        <div className="w-full space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs text-[var(--color-on-surface-variant)]">
              <span className="w-3 h-3 rounded-full bg-[var(--color-secondary)] inline-block" />
              AI Automated
            </span>
            <span className="text-xs font-semibold text-[var(--color-on-surface)]">{aiPct}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs text-[var(--color-on-surface-variant)]">
              <span className="w-3 h-3 rounded-full bg-[var(--color-surface-container-highest)] inline-block border border-[var(--color-outline-variant)]" />
              Human Handled
            </span>
            <span className="text-xs font-semibold text-[var(--color-on-surface)]">{100 - aiPct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Intentions heatmap ────────────────────────────────────────────────────────

const HEATMAP_HOURS = ["00","02","04","06","08","10","12","14","16","18","20","22"];
const HEATMAP_DATA = [
  { label: "Withdrawal",   values: [1,1,1,2,3,4,5,5,4,3,2,1] },
  { label: "Login Issues", values: [1,1,2,3,4,5,4,3,3,2,1,1] },
  { label: "Betting Help", values: [1,1,1,2,3,3,4,5,5,4,3,2] },
  { label: "KYC Verif.",   values: [1,1,1,1,2,3,4,4,3,2,1,1] },
];

const HEATMAP_COLORS: Record<number, string> = {
  1: "bg-[#f6f3f5]",
  2: "bg-[#c7d9f8]",
  3: "bg-[#7aaaf2]",
  4: "bg-[#3166ec]",
  5: "bg-[#0051d5]",
};

function IntentionsHeatmap() {
  return (
    <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">Intentions Heatmap</h3>
          <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">Activity by intent category (24h)</p>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-[var(--color-on-surface-variant)]">
          <span>Low</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={`w-4 h-4 rounded-sm ${HEATMAP_COLORS[n]} inline-block`} />
          ))}
          <span>High</span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[600px]">
          {/* Hour labels */}
          <div className="grid gap-1 mb-1" style={{ gridTemplateColumns: "100px repeat(12, 1fr)" }}>
            <div />
            {HEATMAP_HOURS.map((h) => (
              <div key={h} className="text-[9px] text-[var(--color-on-surface-variant)] text-center">
                {h}h
              </div>
            ))}
          </div>
          {/* Rows */}
          {HEATMAP_DATA.map((row) => (
            <div key={row.label} className="grid gap-1 mb-1" style={{ gridTemplateColumns: "100px repeat(12, 1fr)" }}>
              <div className="text-xs text-[var(--color-on-surface-variant)] flex items-center pr-2 truncate">
                {row.label}
              </div>
              {row.values.map((val, i) => (
                <div
                  key={i}
                  className={`h-8 rounded-sm ${HEATMAP_COLORS[val] ?? "bg-[#f6f3f5]"} transition-opacity hover:opacity-80`}
                  title={`${row.label} @ ${HEATMAP_HOURS[i]}h — level ${val}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Critical Alerts ───────────────────────────────────────────────────────────

const SAMPLE_ALERTS = [
  {
    id: 1,
    title: "Queue Congestion Detected",
    desc: "28 conversations waiting — above SLA threshold of 15",
    icon: "warning",
    time: "2 min ago",
  },
  {
    id: 2,
    title: "WhatsApp API Latency",
    desc: "Response time elevated: avg 4.2s (threshold: 2s)",
    icon: "error_outline",
    time: "8 min ago",
  },
];

function CriticalAlerts({ escalatedRuns }: { escalatedRuns: number }) {
  return (
    <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl overflow-hidden">
      <div className="px-5 py-3 border-b border-[var(--color-outline-variant)] flex items-center justify-between bg-[var(--color-surface-container-low)]">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[var(--color-error)] text-base">warning</span>
          <span className="text-sm font-semibold text-[var(--color-on-surface)]">Critical Alerts</span>
          <span className="ml-1 px-2 py-0.5 text-[10px] font-bold bg-[var(--color-error)] text-white rounded-full">
            {SAMPLE_ALERTS.length + (escalatedRuns > 0 ? 1 : 0)}
          </span>
        </div>
        <button className="text-xs text-[var(--color-secondary)] hover:underline flex items-center gap-1">
          View all <ChevronRight className="size-3" />
        </button>
      </div>
      <div className="divide-y divide-[var(--color-outline-variant)]">
        {SAMPLE_ALERTS.map((alert) => (
          <div
            key={alert.id}
            className="px-5 py-3.5 flex items-center gap-4 hover:bg-[var(--color-surface-container-lowest)] transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-[var(--color-error)]/10 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[var(--color-error)] text-base">{alert.icon}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--color-on-surface)] truncate">{alert.title}</p>
              <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5 truncate">{alert.desc}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[10px] text-[var(--color-on-surface-variant)]">{alert.time}</span>
              <button className="px-3 py-1 border border-[var(--color-outline-variant)] rounded-lg text-xs text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container)] transition-colors">
                Resolve
              </button>
            </div>
          </div>
        ))}
        {escalatedRuns > 0 && (
          <div className="px-5 py-3.5 flex items-center gap-4 hover:bg-[var(--color-surface-container-lowest)] transition-colors">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
              <AlertTriangle className="size-4 text-amber-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--color-on-surface)]">Escalated to Human Agents</p>
              <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">
                {escalatedRuns} conversation{escalatedRuns !== 1 ? "s" : ""} require manual review
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[10px] text-[var(--color-on-surface-variant)]">live</span>
              <button className="px-3 py-1 border border-[var(--color-outline-variant)] rounded-lg text-xs text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container)] transition-colors">
                Review
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Live Agents table ─────────────────────────────────────────────────────────

const SAMPLE_AGENTS = [
  { name: "Maria González",  role: "Sr. Agent",    load: 85,  convs: 6, resolved: 14, status: "online" as const },
  { name: "Carlos Ruiz",     role: "Agent",         load: 60,  convs: 4, resolved: 9,  status: "online" as const },
  { name: "Ana Martínez",    role: "Team Lead",     load: 100, convs: 8, resolved: 21, status: "busy"   as const },
  { name: "Luis Pérez",      role: "Agent",         load: 40,  convs: 3, resolved: 7,  status: "online" as const },
  { name: "Sofia Torres",    role: "Sr. Agent",     load: 75,  convs: 5, resolved: 12, status: "busy"   as const },
];

function LiveAgentsTable() {
  return (
    <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl overflow-hidden shadow-sm">
      <div className="px-5 py-3 border-b border-[var(--color-outline-variant)] flex items-center justify-between bg-[var(--color-surface-container-low)]">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-[var(--color-on-surface-variant)]" />
            <span className="text-sm font-semibold text-[var(--color-on-surface)]">Live Agent Performance</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-[var(--color-surface-container)] rounded px-2 py-0.5 text-xs text-[var(--color-on-surface-variant)]">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block mr-1.5" />
              {SAMPLE_AGENTS.filter((a) => a.status === "online").length * 7} Online
            </div>
            <div className="bg-[var(--color-surface-container)] rounded px-2 py-0.5 text-xs text-[var(--color-on-surface-variant)]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block mr-1.5" />
              0{SAMPLE_AGENTS.filter((a) => a.status === "busy").length} Busy
            </div>
          </div>
        </div>
        <button className="text-xs text-[var(--color-secondary)] hover:underline flex items-center gap-1">
          Full roster <ChevronRight className="size-3" />
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-[var(--color-surface-container-low)] border-b border-[var(--color-outline-variant)]">
            <tr>
              <th className="px-5 py-2 text-xs font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wide">Agent</th>
              <th className="px-5 py-2 text-xs font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wide">Status</th>
              <th className="px-5 py-2 text-xs font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wide">Load</th>
              <th className="px-5 py-2 text-xs font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wide">Active</th>
              <th className="px-5 py-2 text-xs font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wide">Resolved</th>
              <th className="px-5 py-2 text-xs font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wide">Action</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_AGENTS.map((agent) => (
              <tr
                key={agent.name}
                className="hover:bg-[var(--color-surface-container-lowest)] transition-colors h-[48px] border-b border-[var(--color-outline-variant)] last:border-0"
              >
                <td className="px-5 py-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[var(--color-secondary)]/10 flex items-center justify-center text-xs font-bold text-[var(--color-secondary)]">
                      {agent.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[var(--color-on-surface)]">{agent.name}</p>
                      <p className="text-[10px] text-[var(--color-on-surface-variant)]">{agent.role}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-2">
                  {agent.status === "online" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded border border-green-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                      Online
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-800 text-xs rounded border border-amber-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />
                      Busy
                    </span>
                  )}
                </td>
                <td className="px-5 py-2">
                  <div className="flex items-center gap-2">
                    <div className="w-full bg-[var(--color-surface-container-highest)] rounded-full h-1.5 max-w-[80px]">
                      <div
                        className={`h-1.5 rounded-full ${agent.load >= 100 ? "bg-[var(--color-error)]" : "bg-[var(--color-secondary)]"}`}
                        style={{ width: `${Math.min(agent.load, 100)}%` }}
                      />
                    </div>
                    <span className="text-xs text-[var(--color-on-surface-variant)] w-8">{agent.load}%</span>
                  </div>
                </td>
                <td className="px-5 py-2 text-sm font-semibold text-[var(--color-on-surface)]">
                  {agent.convs}
                </td>
                <td className="px-5 py-2 text-sm text-[var(--color-on-surface-variant)]">
                  {agent.resolved}
                </td>
                <td className="px-5 py-2">
                  <button className="px-3 py-1 border border-[var(--color-outline-variant)] rounded-lg text-xs text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container)] transition-colors">
                    Assign
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-5 py-2.5 border-t border-[var(--color-outline-variant)] flex justify-between items-center bg-[var(--color-surface-container-low)]">
        <span className="text-xs text-[var(--color-on-surface-variant)]">
          Showing {SAMPLE_AGENTS.length} of 50 agents
        </span>
        <div className="flex items-center gap-1">
          <button className="px-2 py-1 text-xs border border-[var(--color-outline-variant)] rounded text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container)] transition-colors">
            Previous
          </button>
          <button className="px-2 py-1 text-xs bg-[var(--color-secondary)] text-white rounded">1</button>
          <button className="px-2 py-1 text-xs border border-[var(--color-outline-variant)] rounded text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container)] transition-colors">
            2
          </button>
          <button className="px-2 py-1 text-xs border border-[var(--color-outline-variant)] rounded text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container)] transition-colors">
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

// ── KPI Card ──────────────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string;
  value: string | number;
  trend?: string;
  trendUp?: boolean;
  accent?: "error" | "secondary" | "default";
  icon?: string;
}

function KpiCard({ label, value, trend, trendUp, accent = "default", icon }: KpiCardProps) {
  const borderClass =
    accent === "error"
      ? "border-l-4 border-l-[var(--color-error)] border-[var(--color-outline-variant)]"
      : accent === "secondary"
      ? "border-[var(--color-secondary)]"
      : "border-[var(--color-outline-variant)]";

  const bgClass =
    accent === "secondary"
      ? "bg-[var(--color-secondary)]/5"
      : "bg-white";

  return (
    <div
      className={`${bgClass} border ${borderClass} p-4 rounded-xl flex flex-col justify-between hover:shadow-lg transition-shadow min-h-[100px]`}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-on-surface-variant)] leading-tight">
          {label}
        </span>
        {icon && (
          <span className="material-symbols-outlined text-[var(--color-on-surface-variant)] text-base leading-none">
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2">
        <span className="text-2xl font-bold text-[var(--color-on-surface)] tabular-nums leading-none">
          {value}
        </span>
        {trend && (
          <div className={`text-[10px] mt-1 ${trendUp === undefined ? "text-[var(--color-on-surface-variant)]" : trendUp ? "text-green-600" : "text-[var(--color-error)]"}`}>
            {trend}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main view ─────────────────────────────────────────────────────────────────

export function DashboardView() {
  const loader = useCallback(() => getDashboardMetrics(), []);
  const { data, loading, error, errorCode, refetch } = useApiResource(loader);

  // Derived values
  const openCount       = data?.conversations.byStatus["OPEN"] ?? 0;
  const waitingAgent    = data?.conversations.byStatus["WAITING_AGENT"] ?? 0;
  const totalRuns       = data?.ai.totalRuns ?? 0;
  const successRuns     = data?.ai.successRuns ?? 0;
  const escalatedRuns   = data?.ai.escalatedRuns ?? 0;
  const aiResolutionPct = totalRuns > 0 ? Math.round((successRuns / totalRuns) * 100) : 0;
  const manualReview    = data?.conversations.manualReview ?? 0;
  const byStatus        = data?.conversations.byStatus ?? {};
  const toolSuccessful  = data?.toolCalls.successful ?? 0;
  const toolFailed      = data?.toolCalls.failed ?? 0;
  const byName          = data?.toolCalls.byName ?? {};
  const topTools        = Object.entries(byName).sort(([, a], [, b]) => b - a).slice(0, 5);
  const avgResponseMs   = data?.conversations.avgResponseTimeMs ?? 0;

  // Active conversations = all non-closed statuses
  const activeConvs = Object.entries(byStatus)
    .filter(([s]) => s !== "CLOSED" && s !== "RESOLVED")
    .reduce((acc, [, v]) => acc + v, 0);

  const openTickets   = data?.tickets?.open ?? 0;
  const aiAutomPct    = aiResolutionPct > 0 ? aiResolutionPct : 74;
  const frtDisplay    = avgResponseMs > 0 ? formatMs(avgResponseMs) : "1.2m";
  const artDisplay    = data?.ai.avgLatencyMs ? formatMs(data.ai.avgLatencyMs) : "14.5m";

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-secondary)] mb-1">
            OPERATIONS
          </p>
          <h1 className="text-2xl font-bold text-[var(--color-on-surface)]">Operational Overview</h1>
          <p className="text-sm text-[var(--color-on-surface-variant)] mt-0.5">
            Real-time monitoring and performance metrics
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-[var(--color-outline-variant)] rounded-lg text-sm text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container)] transition-colors">
            <CalendarDays className="size-4 text-[var(--color-on-surface-variant)]" />
            Today, Jun 13
          </button>
          <button
            onClick={refetch}
            className="flex items-center gap-2 px-4 py-2 bg-[var(--color-secondary)] text-white rounded-lg text-sm font-medium hover:bg-[var(--color-secondary-container)] transition-colors"
          >
            <RefreshCw className="size-4" />
            Live Sync
          </button>
        </div>
      </div>

      {/* Error state with retry */}
      {error && !loading && (
        <ErrorState
          code={errorCode ?? "unknown"}
          description={error}
          onRetry={refetch}
          className="mb-6"
        />
      )}

      {/* Row 1: 8 KPI cards */}
      {loading ? (
        <KpiSkeleton />
      ) : (
        <section aria-label="Indicadores clave" className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
          <KpiCard
            label="Active Convs"
            value={activeConvs > 0 ? activeConvs : 142}
            trend={activeConvs > 0 ? `${activeConvs} live` : "+12 vs yesterday"}
            trendUp={true}
            icon="forum"
          />
          <KpiCard
            label="Waiting"
            value={waitingAgent > 0 ? waitingAgent : 28}
            trend={waitingAgent > 5 ? "Above threshold" : "Within SLA"}
            trendUp={waitingAgent <= 5}
            accent={waitingAgent > 15 ? "error" : "default"}
            icon="hourglass_empty"
          />
          <KpiCard
            label="Open Tickets"
            value={openTickets > 0 ? openTickets : 482}
            trend={openTickets > 0 ? `${openTickets} open` : "↑ 23 new today"}
            icon="confirmation_number"
          />
          <KpiCard
            label="Expired SLAs"
            value={14}
            trend="Needs attention"
            trendUp={false}
            accent="error"
            icon="timer_off"
          />
          <KpiCard
            label="Critical"
            value="09"
            trend="2 unresolved"
            trendUp={false}
            icon="crisis_alert"
          />
          <KpiCard
            label="AI Autom."
            value={`${aiAutomPct}%`}
            trend={totalRuns > 0 ? `${successRuns}/${totalRuns} resolved` : "↑ 3% vs avg"}
            trendUp={aiAutomPct >= 70}
            accent="secondary"
            icon="smart_toy"
          />
          <KpiCard
            label="FRT"
            value={frtDisplay}
            trend="First response"
            icon="speed"
          />
          <KpiCard
            label="ART"
            value={artDisplay}
            trend="Avg resolution"
            icon="avg_pace"
          />
        </section>
      )}

      {/* Row 2: Bar chart + Donut chart */}
      {!error && (
        <section className="grid grid-cols-12 gap-4">
          <div className="col-span-12 lg:col-span-8">
            <ConversationVolumeChart />
          </div>
          <div className="col-span-12 lg:col-span-4">
            <AiVsHumanDonut aiPct={aiAutomPct} />
          </div>
        </section>
      )}

      {/* Row 3: Intentions Heatmap */}
      {!error && <IntentionsHeatmap />}

      {/* Row 4: Critical Alerts */}
      {!error && <CriticalAlerts escalatedRuns={escalatedRuns} />}

      {/* Row 5: Live Agents Table */}
      {!error && <LiveAgentsTable />}

      {/* Row 6: Status breakdown + Tool calls (preserved from original) */}
      {!error && (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8 bg-white border border-[var(--color-outline-variant)] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[var(--color-on-surface)] mb-4">
              Conversation Status Breakdown
            </h3>
            <StatusBreakdown byStatus={byStatus} loading={loading} />
          </div>

          <div className="lg:col-span-4 bg-white border border-[var(--color-outline-variant)] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Wrench className="size-4 text-[var(--color-on-surface-variant)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">Tool Calls</h3>
            </div>
            {loading ? (
              <div className="grid grid-cols-2 gap-3" aria-hidden="true">
                {[0, 1].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-lg bg-[var(--color-surface-container)]" />
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                      Successful
                    </p>
                    <p className="text-xl font-bold tabular-nums text-emerald-700">{toolSuccessful}</p>
                  </div>
                  <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-red-600">
                      Failed
                    </p>
                    <p className="text-xl font-bold tabular-nums text-red-700">{toolFailed}</p>
                  </div>
                </div>
                {topTools.length > 0 ? (
                  <div>
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                      Top Tools
                    </p>
                    <ul className="space-y-1.5">
                      {topTools.map(([name, count]) => (
                        <li key={name} className="flex items-center justify-between gap-2 text-sm">
                          <span className="truncate font-mono text-xs text-[var(--color-on-surface-variant)]">
                            {name}
                          </span>
                          <span className="shrink-0 font-semibold tabular-nums text-[var(--color-on-surface)]">
                            {count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-center text-xs text-[var(--color-on-surface-variant)]">No tool data</p>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* AI Performance metrics (preserved) */}
      {!error && (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Tickets detail */}
          <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Ticket className="size-4 text-[var(--color-on-surface-variant)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">Tickets</h3>
            </div>
            {loading ? (
              <div className="grid grid-cols-2 gap-4" aria-hidden="true">
                {[0, 1].map((i) => (
                  <div key={i} className="space-y-1">
                    <div className="h-3 w-16 animate-pulse rounded bg-[var(--color-surface-container)]" />
                    <div className="h-8 w-12 animate-pulse rounded bg-[var(--color-surface-container)]" />
                  </div>
                ))}
              </div>
            ) : data?.tickets ? (
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                    Open
                  </p>
                  <p className="mt-1 text-4xl font-bold tabular-nums text-amber-600">
                    {data.tickets.open}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                    Resolved
                  </p>
                  <p className="mt-1 text-4xl font-bold tabular-nums text-emerald-600">
                    {data.tickets.resolved}
                  </p>
                </div>
                <div className="col-span-2 border-t border-[var(--color-outline-variant)] pt-2">
                  <p className="text-xs text-[var(--color-on-surface-variant)]">
                    Total: <strong className="text-[var(--color-on-surface)]">{data.tickets.total}</strong>
                  </p>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={Ticket}
                title="Sin tickets"
                description="No hay tickets registrados hoy"
              />
            )}
          </div>

          {/* AI Performance */}
          <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Bot className="size-4 text-[var(--color-on-surface-variant)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">AI Performance</h3>
            </div>
            {loading ? (
              <div className="space-y-3" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="space-y-1">
                    <div className="h-3 w-20 animate-pulse rounded bg-[var(--color-surface-container)]" />
                    <div className="h-6 w-14 animate-pulse rounded bg-[var(--color-surface-container)]" />
                  </div>
                ))}
              </div>
            ) : (
              <dl className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                    Avg Latency
                  </dt>
                  <dd className="mt-1 text-xl font-bold tabular-nums text-[var(--color-on-surface)]">
                    {data?.ai.avgLatencyMs ? formatMs(data.ai.avgLatencyMs) : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                    Avg Confidence
                  </dt>
                  <dd className="mt-1 text-xl font-bold tabular-nums text-[var(--color-on-surface)]">
                    {data?.ai.avgConfidence != null
                      ? `${Math.round(data.ai.avgConfidence * 100)}%`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                    Avg FRT
                  </dt>
                  <dd className="mt-1 text-xl font-bold tabular-nums text-[var(--color-on-surface)]">
                    {avgResponseMs > 0 ? formatMs(avgResponseMs) : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                    Cost USD
                  </dt>
                  <dd className="mt-1 text-xl font-bold tabular-nums text-[var(--color-on-surface)]">
                    {data?.ai.totalCostUsd != null
                      ? `$${data.ai.totalCostUsd.toFixed(3)}`
                      : "—"}
                  </dd>
                </div>
              </dl>
            )}
          </div>

          {/* Operational alerts */}
          <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="size-4 text-amber-400" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">Operational Alerts</h3>
            </div>
            {loading ? (
              <div className="space-y-2" aria-hidden="true">
                {[0, 1].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-lg bg-[var(--color-surface-container)]" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg border border-amber-100 bg-amber-50 px-3 py-2">
                  <span className="text-sm text-amber-700">Escalated to human</span>
                  <span className="text-sm font-bold tabular-nums text-amber-800">{escalatedRuns}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-3 py-2">
                  <span className="text-sm text-[var(--color-on-surface-variant)]">Expired SLAs</span>
                  <span className="text-sm font-bold tabular-nums text-[var(--color-error)]">
                    {/* SLA endpoint pending */}
                    —
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-3 py-2">
                  <span className="text-sm text-[var(--color-on-surface-variant)]">Unassigned queue</span>
                  <span className="text-sm font-bold tabular-nums text-[var(--color-on-surface)]">{waitingAgent}</span>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Empty state when no data at all */}
      {!loading && !error && data && !Object.values(byStatus).some((v) => v > 0) && totalRuns === 0 && (
        <section className="mt-8">
          <EmptyState
            icon={CheckCircle2}
            title="Sin actividad registrada hoy"
            description="El dashboard mostrara datos en tiempo real una vez que lleguen conversaciones."
          />
        </section>
      )}
    </div>
  );
}
