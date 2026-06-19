"use client";

import { useCallback } from "react";
import {
  CalendarDays,
  ChevronDown,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useApiResource } from "@/hooks/use-api-resource";
import { getDashboardMetrics, getAgentStats, listUsers } from "@/lib/api-client";

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(n: number): string {
  return n.toLocaleString("es-CO");
}

// ── Static data for demo sections ─────────────────────────────────────────────

const SLA_BARS = [
  { day: "Mon", height: 85 },
  { day: "Tue", height: 98 },
  { day: "Wed", height: 99 },
  { day: "Thu", height: 97 },
  { day: "Fri", height: 99.8 },
  { day: "Sat", height: 96 },
  { day: "Sun", height: 99.5 },
];

const SLA_TARGET = 99.5;
// max bar height is ~100%, target line position from bottom as percentage of container
// We map 0–100 (value) to 0–100% (visual height). Target at 99.5 → ~99.5% up from bottom.
// But containers have fixed px, so we use 60% as the "target" visual position from top
// (since 99.5/100 ≈ 99.5% from bottom = 0.5% from top — that's too high).
// Spec says: target line at "~60% from bottom (since max is ~100)".
// We'll use the spec's instruction directly: target line sits at 60% from bottom = 40% from top.
const SLA_TARGET_TOP_PCT = 40;

const VOLUME_BY_PRODUCT = [
  { name: "Megaloto", pct: 65, color: "var(--color-secondary)" },
  { name: "Quiniela", pct: 28, color: "#006a61" },
  { name: "Others",   pct: 7,  color: "var(--color-on-surface-variant)" },
];

const RESOLUTION_LOG = [
  {
    caseId: "AVY-00421",
    product: "Megaloto",
    channel: "Web Chat",
    aiHandling: true,
    slaStatus: "On Track" as const,
    timestamp: "2026-06-14 10:42:31",
  },
  {
    caseId: "AVY-00420",
    product: "Quiniela",
    channel: "WhatsApp",
    aiHandling: false,
    slaStatus: "Breached" as const,
    timestamp: "2026-06-14 10:38:17",
  },
  {
    caseId: "AVY-00419",
    product: "Megaloto",
    channel: "Web Chat",
    aiHandling: true,
    slaStatus: "On Track" as const,
    timestamp: "2026-06-14 10:31:05",
  },
  {
    caseId: "AVY-00418",
    product: "Others",
    channel: "API",
    aiHandling: true,
    slaStatus: "On Track" as const,
    timestamp: "2026-06-14 10:27:54",
  },
  {
    caseId: "AVY-00417",
    product: "Quiniela",
    channel: "Web Chat",
    aiHandling: false,
    slaStatus: "Breached" as const,
    timestamp: "2026-06-14 10:19:02",
  },
];

// ── Sub-components ────────────────────────────────────────────────────────────

function FilterBar() {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      {/* Channel dropdown */}
      <button className="flex items-center gap-2 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] px-3 py-2 text-sm text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors">
        Channel
        <ChevronDown className="size-3.5 text-[var(--color-on-surface-variant)]" />
      </button>

      {/* Product dropdown */}
      <button className="flex items-center gap-2 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] px-3 py-2 text-sm text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors">
        Product
        <ChevronDown className="size-3.5 text-[var(--color-on-surface-variant)]" />
      </button>

      {/* Tenant dropdown */}
      <button className="flex items-center gap-2 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] px-3 py-2 text-sm text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors">
        Tenant
        <ChevronDown className="size-3.5 text-[var(--color-on-surface-variant)]" />
      </button>

      {/* Live Updates indicator */}
      <div className="ml-auto flex items-center gap-2 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] px-3 py-2">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
        </span>
        <span className="text-xs font-medium text-[var(--color-on-surface-variant)]">
          Live Updates Active
        </span>
      </div>
    </div>
  );
}

function KpiAutomationRate({
  value,
  loading,
}: {
  value: number;
  loading: boolean;
}) {
  const display = loading ? "—" : `${value.toFixed(1)}%`;
  const barPct  = loading ? 0 : Math.min(100, value);

  return (
    <Card className="border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] p-6 shadow-sm">
      <p className="text-xs font-medium text-[var(--color-on-surface-variant)] uppercase tracking-wide">
        AI Automation Rate
      </p>
      {loading ? (
        <div className="mt-2 h-9 w-28 animate-pulse rounded bg-[var(--color-surface-container-low)]" />
      ) : (
        <p className="mt-1 text-3xl font-bold text-[var(--color-on-surface)]">{display}</p>
      )}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-container-low)]">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${barPct}%`, backgroundColor: "var(--color-secondary)" }}
        />
      </div>
    </Card>
  );
}

function KpiSimple({
  label,
  value,
  loading,
}: {
  label: string;
  value: string;
  loading: boolean;
}) {
  return (
    <Card className="border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] p-6 shadow-sm">
      <p className="text-xs font-medium text-[var(--color-on-surface-variant)] uppercase tracking-wide">
        {label}
      </p>
      {loading ? (
        <div className="mt-2 h-9 w-28 animate-pulse rounded bg-[var(--color-surface-container-low)]" />
      ) : (
        <p className="mt-1 text-3xl font-bold text-[var(--color-on-surface)]">{value}</p>
      )}
    </Card>
  );
}

function SlaChart() {
  const maxValue = 100;
  // target line: position from top = (1 - target/max) * 100
  const targetTopPct = SLA_TARGET_TOP_PCT; // 40% from top per spec

  return (
    <Card className="border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] p-6 shadow-sm">
      <div className="mb-1">
        <h2 className="text-base font-semibold text-[var(--color-on-surface)]">SLA Compliance</h2>
        <p className="text-xs text-[var(--color-on-surface-variant)]">7-Day Rolling Average</p>
      </div>

      {/* Chart area */}
      <div className="relative mt-4 h-48">
        {/* Target line */}
        <div
          className="pointer-events-none absolute left-0 right-0"
          style={{ top: `${targetTopPct}%` }}
        >
          <div
            className="w-full border-t-2"
            style={{
              borderColor: "var(--color-error)",
              borderStyle: "dashed",
            }}
          />
          <span
            className="absolute right-0 -top-4 text-[10px] font-semibold"
            style={{ color: "var(--color-error)" }}
          >
            {SLA_TARGET}% Target
          </span>
        </div>

        {/* Bars */}
        <div className="flex h-full items-end justify-between gap-2 px-1">
          {SLA_BARS.map(({ day, height }) => {
            const barHeightPct = (height / maxValue) * 100;
            const isAboveTarget = height >= SLA_TARGET;
            return (
              <div key={day} className="flex flex-1 flex-col items-center gap-2">
                <div className="relative w-full flex-1 flex items-end">
                  <div
                    className="w-full rounded-t transition-all duration-500 hover:opacity-80"
                    style={{
                      height: `${barHeightPct}%`,
                      backgroundColor: isAboveTarget
                        ? "var(--color-secondary)"
                        : "var(--color-error)",
                    }}
                  />
                </div>
                <span className="text-xs text-[var(--color-on-surface-variant)]">{day}</span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

function VolumeByProduct() {
  return (
    <Card className="border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] p-6 shadow-sm">
      <h2 className="mb-4 text-base font-semibold text-[var(--color-on-surface)]">
        Volume by Product
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {VOLUME_BY_PRODUCT.map(({ name, pct, color }) => (
          <div
            key={name}
            className="rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] p-4"
          >
            <p className="text-sm font-medium text-[var(--color-on-surface)]">{name}</p>
            <p className="mt-1 text-2xl font-bold text-[var(--color-on-surface)]">{pct}%</p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-container-lowest)]">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function ResolutionLogTable() {
  return (
    <Card className="overflow-hidden border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] shadow-sm">
      <div className="border-b border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-6 py-4">
        <h2 className="text-base font-semibold text-[var(--color-on-surface)]">
          Live Resolution Log
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-outline-variant)]">
              {["Case ID", "Product", "Channel", "AI Handling", "SLA Status", "Timestamp"].map(
                (h) => (
                  <th
                    key={h}
                    className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]"
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-outline-variant)]/50">
            {RESOLUTION_LOG.map((row) => (
              <tr
                key={row.caseId}
                className="transition-colors hover:bg-[var(--color-surface-container-low)]"
              >
                {/* Case ID */}
                <td className="px-5 py-3">
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{ color: "var(--color-secondary)" }}
                  >
                    {row.caseId}
                  </span>
                </td>

                {/* Product */}
                <td className="px-5 py-3 text-[var(--color-on-surface)]">{row.product}</td>

                {/* Channel */}
                <td className="px-5 py-3 text-[var(--color-on-surface-variant)]">
                  {row.channel}
                </td>

                {/* AI Handling */}
                <td className="px-5 py-3">
                  {row.aiHandling ? (
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                      Yes
                    </span>
                  ) : (
                    <span className="rounded-full bg-[var(--color-surface-container-low)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-on-surface-variant)]">
                      No
                    </span>
                  )}
                </td>

                {/* SLA Status */}
                <td className="px-5 py-3">
                  {row.slaStatus === "On Track" ? (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      On Track
                    </span>
                  ) : (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      style={{
                        backgroundColor: "rgba(186,26,26,0.1)",
                        color: "var(--color-error)",
                      }}
                    >
                      Breached
                    </span>
                  )}
                </td>

                {/* Timestamp */}
                <td className="px-5 py-3 font-mono text-xs text-[var(--color-on-surface-variant)]">
                  {row.timestamp}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// ── Main view ─────────────────────────────────────────────────────────────────

export function ReportsView() {
  const dashLoader  = useCallback(() => getDashboardMetrics(), []);
  const statsLoader = useCallback(() => getAgentStats(), []);
  const usersLoader = useCallback(() => listUsers({ status: "ACTIVE" }), []);

  const dash  = useApiResource(dashLoader);
  const stats = useApiResource(statsLoader);
  // usersLoader kept for compatibility even though this view doesn't render the agents table
  useApiResource(usersLoader);

  // KPI values — use real data where available, fall back to display values
  const totalConvs     = dash.data?.conversations.total ?? 42801;
  const resolvedTickets = dash.data?.tickets?.resolved ?? 31540;
  const avgResponseMs  = dash.data?.conversations.avgResponseTimeMs ?? 1200;
  const avgResponseSec = (avgResponseMs / 1000).toFixed(1);

  // AI Automation Rate: successRuns / totalRuns * 100, or fall back to 84.2
  const aiRate = (() => {
    if (stats.data) {
      const { totalRuns, successfulRuns } = stats.data;
      if (totalRuns > 0) return (successfulRuns / totalRuns) * 100;
    }
    return 84.2;
  })();

  return (
    <div className="relative -m-4 min-h-[calc(100vh-4rem)] bg-[var(--color-surface)] p-4 text-[var(--color-on-surface)] lg:-m-8 lg:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <section className="mb-6 flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--color-on-surface)] md:text-3xl">
              Informes / Analytics Overview
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {/* Date range selector */}
            <button className="flex items-center gap-2 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] px-4 py-2 text-sm font-medium text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors">
              <CalendarDays className="size-4 text-[var(--color-on-surface-variant)]" />
              Jun 7 – Jun 14, 2026
              <ChevronDown className="size-4 text-[var(--color-on-surface-variant)]" />
            </button>

            {/* Export CSV */}
            <Button
              variant="outline"
              className="border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)] text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)]"
            >
              <FileSpreadsheet className="size-4" />
              Export CSV
            </Button>

            {/* Export PDF */}
            <button
              className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors hover:opacity-90"
              style={{ backgroundColor: "var(--color-secondary)" }}
            >
              <FileText className="size-4" />
              Export PDF
            </button>
          </div>
        </section>

        {/* Filters bar */}
        <FilterBar />

        {/* KPI Row — 4 cards */}
        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* 1. AI Automation Rate */}
          <KpiAutomationRate value={aiRate} loading={stats.loading} />

          {/* 2. Total Conversations */}
          <KpiSimple
            label="Total Conversations"
            value={fmt(totalConvs)}
            loading={dash.loading}
          />

          {/* 3. Resolved Tickets */}
          <KpiSimple
            label="Resolved Tickets"
            value={fmt(resolvedTickets)}
            loading={dash.loading}
          />

          {/* 4. Avg Response Time */}
          <KpiSimple
            label="Avg Response Time"
            value={dash.loading ? "—" : `${avgResponseSec}s`}
            loading={dash.loading}
          />
        </section>

        {/* SLA Compliance chart */}
        <section className="mb-6">
          <SlaChart />
        </section>

        {/* Volume by Product */}
        <section className="mb-6">
          <VolumeByProduct />
        </section>

        {/* Live Resolution Log */}
        <section>
          <ResolutionLogTable />
        </section>
      </div>
    </div>
  );
}
