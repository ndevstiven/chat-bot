"use client";

import { useCallback, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/ui/shell-section";
import { StatusBadge } from "@/components/ui/status-badge";
import { TabsContainer, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiResource } from "@/hooks/use-api-resource";
import { getAgentRun, type AgentTraceRecord, type ToolCallRecord } from "@/lib/api-client";

function JsonCollapsible({ data, label }: { data: Record<string, unknown>; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
      >
        {open ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
        {label}
      </button>
      {open && (
        <pre className="mt-2 overflow-x-auto rounded-md bg-slate-100 p-3 text-xs text-slate-700">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}

function TraceTimeline({ traces }: { traces: AgentTraceRecord[] }) {
  if (traces.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-400">Sin trazas registradas.</p>;
  }

  return (
    <div className="space-y-3">
      {traces.map((trace) => (
        <Card key={trace.id} className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-slate-900">{trace.node}</span>
                {trace.model && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{trace.model}</span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-4 text-xs text-slate-500">
                {trace.latencyMs != null && <span>Latencia: {trace.latencyMs}ms</span>}
                {trace.tokensIn != null && <span>Tokens entrada: {trace.tokensIn}</span>}
                {trace.tokensOut != null && <span>Tokens salida: {trace.tokensOut}</span>}
                {trace.costUsd != null && <span>Costo: ${trace.costUsd.toFixed(6)}</span>}
                {trace.confidence != null && <span>Confianza: {(trace.confidence * 100).toFixed(0)}%</span>}
              </div>
              <div className="mt-2">
                <JsonCollapsible data={trace.decision} label="Ver decisión" />
              </div>
            </div>
            <span className="shrink-0 text-xs text-slate-400">
              {new Date(trace.createdAt).toLocaleTimeString("es-CO")}
            </span>
          </div>
        </Card>
      ))}
    </div>
  );
}

function ToolCallsList({ tools }: { tools: ToolCallRecord[] }) {
  if (tools.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-400">Sin tool calls registrados.</p>;
  }

  return (
    <div className="space-y-3">
      {tools.map((tool) => (
        <Card key={tool.id} className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-slate-900">{tool.toolName}</span>
                <StatusBadge status={tool.status} />
              </div>
              {tool.error && (
                <p className="mt-1 text-xs text-red-600">{tool.error}</p>
              )}
              <div className="mt-1.5 flex gap-4 text-xs text-slate-500">
                {tool.durationMs != null && <span>Duración: {tool.durationMs}ms</span>}
              </div>
              <div className="mt-2 space-y-1">
                <JsonCollapsible data={tool.input} label="Ver input" />
                <JsonCollapsible data={tool.output} label="Ver output" />
              </div>
            </div>
            <span className="shrink-0 text-xs text-slate-400">
              {new Date(tool.createdAt).toLocaleTimeString("es-CO")}
            </span>
          </div>
        </Card>
      ))}
    </div>
  );
}

interface AgentRunDetailViewProps {
  runId: string;
}

export function AgentRunDetailView({ runId }: AgentRunDetailViewProps) {
  const loader = useCallback(() => getAgentRun(runId), [runId]);
  const { data, loading, error } = useApiResource(loader);

  if (loading) {
    return (
      <div>
        <div className="mb-6 space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-7 w-64" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader eyebrow="IA & Automatización" title="Detalle de Ejecución" />
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div>
      <PageHeader
        eyebrow="IA & Automatización"
        title={`Ejecución ${data.id.slice(0, 8)}…`}
        description={data.intent ?? undefined}
      />

      {/* Metadata */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500 uppercase tracking-wide">Estado</CardTitle>
          </CardHeader>
          <CardContent>
            <StatusBadge status={data.status} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500 uppercase tracking-wide">Confianza</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-slate-900">
              {data.confidence != null ? `${(data.confidence * 100).toFixed(0)}%` : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500 uppercase tracking-wide">Latencia</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-slate-900">
              {data.totalLatencyMs != null ? `${data.totalLatencyMs}ms` : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500 uppercase tracking-wide">Costo</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-slate-900">
              {data.totalCostUsd != null ? `$${data.totalCostUsd.toFixed(4)}` : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      <TabsContainer defaultTab="traces">
        <TabsList>
          <TabsTrigger value="traces">Trazas ({data.traces.length})</TabsTrigger>
          <TabsTrigger value="tools">Tool Calls ({data.tools.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="traces">
          <TraceTimeline traces={data.traces} />
        </TabsContent>
        <TabsContent value="tools">
          <ToolCallsList tools={data.tools} />
        </TabsContent>
      </TabsContainer>
    </div>
  );
}
