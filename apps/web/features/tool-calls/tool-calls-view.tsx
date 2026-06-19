"use client";

import { useCallback, useState } from "react";
import { Wrench } from "lucide-react";
import { PageHeader } from "@/components/ui/shell-section";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { useApiResource } from "@/hooks/use-api-resource";
import { listToolCalls, type ToolCallRecord } from "@/lib/api-client";

const columns: ColumnDef<ToolCallRecord>[] = [
  {
    key: "toolName",
    label: "Herramienta",
    render: (row) => (
      <span className="font-mono text-xs font-semibold text-slate-800">{row.toolName}</span>
    )
  },
  {
    key: "status",
    label: "Estado",
    render: (row) => <StatusBadge status={row.status} />
  },
  {
    key: "durationMs",
    label: "Duración (ms)",
    render: (row) => (
      <span>{row.durationMs != null ? row.durationMs.toLocaleString() : "—"}</span>
    )
  },
  {
    key: "runId",
    label: "Ejecución IA",
    render: (row) =>
      row.runId ? (
        <a
          href={`/agent-runs/${row.runId}`}
          className="font-mono text-xs text-indigo-600 hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {row.runId.slice(0, 8)}…
        </a>
      ) : (
        <span className="text-slate-400">—</span>
      )
  },
  {
    key: "conversationId",
    label: "Conversación",
    render: (row) =>
      row.conversationId ? (
        <a
          href={`/conversaciones/${row.conversationId}`}
          className="font-mono text-xs text-indigo-600 hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {row.conversationId.slice(0, 8)}…
        </a>
      ) : (
        <span className="text-slate-400">—</span>
      )
  },
  {
    key: "createdAt",
    label: "Fecha",
    render: (row) => (
      <span className="text-xs text-slate-500">
        {new Date(row.createdAt).toLocaleString("es-CO")}
      </span>
    )
  }
];

export function ToolCallsView() {
  const [toolNameFilter, setToolNameFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const loader = useCallback(
    () =>
      listToolCalls({
        toolName: toolNameFilter || undefined,
        status: statusFilter || undefined
      }),
    [toolNameFilter, statusFilter]
  );

  const { data, loading, error } = useApiResource(loader);
  const rows: ToolCallRecord[] = data?.data ?? [];

  return (
    <div>
      <PageHeader
        eyebrow="IA & Automatización"
        title="Tool Calls"
        description="Registro de todas las herramientas invocadas por el agente de IA."
      />

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-3">
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-44"
          aria-label="Filtrar por estado"
        >
          <option value="">Todos los estados</option>
          <option value="success">Exitoso</option>
          <option value="error">Error</option>
          <option value="pending">Pendiente</option>
        </Select>
        <input
          type="text"
          placeholder="Nombre de herramienta…"
          value={toolNameFilter}
          onChange={(e) => setToolNameFilter(e.target.value)}
          className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 w-52"
          aria-label="Buscar por nombre de herramienta"
        />
      </div>

      {error && (
        <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyState={
          <EmptyState
            icon={Wrench}
            title="No hay tool calls registrados"
            description="Las herramientas invocadas por el agente IA aparecerán aquí."
          />
        }
      />
    </div>
  );
}
