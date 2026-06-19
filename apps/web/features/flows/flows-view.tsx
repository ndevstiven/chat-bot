"use client";

import { useCallback, useState } from "react";
import { ChevronRight, FileText, Loader2, Plus } from "lucide-react";
import { useApiResource } from "@/hooks/use-api-resource";
import { PageHeader } from "@/components/ui/shell-section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import {
  listFlows,
  listFlowVersions,
  createFlowVersion,
  updateFlowVersion,
  publishFlowVersion,
  archiveFlowVersion,
  type FlowSummaryRecord,
  type FlowVersionRecord,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

// ── helpers ──────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  payments: "Pagos", betting: "Apuestas", prizes: "Premios",
  account: "Cuentas", pos: "Punto de venta", cancellations: "Anulaciones", support: "Soporte",
};

function StatusBadge({ status }: { status: FlowVersionRecord["status"] }) {
  if (status === "published") return <Badge variant="success">Publicado</Badge>;
  if (status === "archived") return <Badge variant="secondary">Archivado</Badge>;
  return <Badge variant="warning">Borrador</Badge>;
}

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-PY", { day: "2-digit", month: "short", year: "numeric" });
}

// ── Version list panel ───────────────────────────────────────────────────────

function VersionPanel({
  flow,
  onClose,
}: {
  flow: FlowSummaryRecord;
  onClose: () => void;
}) {
  const loader = useCallback(() => listFlowVersions(flow.key), [flow.key]);
  const { data, loading, error, errorCode, refetch } = useApiResource(loader);
  const versions: FlowVersionRecord[] = Array.isArray(data) ? data : [];

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [creatingNew, setCreatingNew] = useState(false);
  const [newContent, setNewContent] = useState("");

  async function handlePublish(id: string) {
    setSaving(true);
    try { await publishFlowVersion(flow.key, id); refetch(); } finally { setSaving(false); }
  }

  async function handleArchive(id: string) {
    setSaving(true);
    try { await archiveFlowVersion(flow.key, id); refetch(); } finally { setSaving(false); }
  }

  async function handleSaveEdit(id: string) {
    setSaving(true);
    try { await updateFlowVersion(flow.key, id, { content: editContent }); setEditingId(null); refetch(); } finally { setSaving(false); }
  }

  async function handleCreate() {
    if (!newContent.trim()) return;
    setSaving(true);
    try { await createFlowVersion(flow.key, { content: newContent }); setCreatingNew(false); setNewContent(""); refetch(); } finally { setSaving(false); }
  }

  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="text-sm font-semibold">{flow.title}</CardTitle>
          <p className="text-xs text-[var(--color-muted-foreground)]">{CATEGORY_LABELS[flow.category] ?? flow.category} · {flow.key}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button size="sm" variant="outline" onClick={() => { setCreatingNew(true); setNewContent(""); }}>
            <Plus className="size-3.5 mr-1" />Nuevo borrador
          </Button>
          <Button size="sm" variant="ghost" onClick={onClose}>✕</Button>
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-3 overflow-y-auto">
        {error && <ErrorState code={errorCode ?? "unknown"} description={error} onRetry={refetch} className="py-4" />}
        {loading && <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 animate-pulse rounded-lg bg-slate-100" />)}</div>}

        {creatingNew && (
          <div className="rounded-lg border-2 border-dashed border-[var(--color-primary)] p-3 space-y-2">
            <p className="text-xs font-medium text-[var(--color-primary)]">Nuevo borrador</p>
            <textarea
              className="w-full h-40 rounded-md border border-[var(--color-border)] p-2 text-xs font-mono resize-none focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)]"
              value={newContent}
              onChange={e => setNewContent(e.target.value)}
              placeholder="# Nombre del flujo&#10;&#10;Instrucciones para el agente..."
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleCreate} disabled={saving || !newContent.trim()}>
                {saving && <Loader2 className="size-3.5 animate-spin mr-1" />}Crear
              </Button>
              <Button size="sm" variant="outline" onClick={() => setCreatingNew(false)}>Cancelar</Button>
            </div>
          </div>
        )}

        {!loading && !error && versions.length === 0 && !creatingNew && (
          <EmptyState icon={FileText} title="Sin versiones" description="Crea un borrador para comenzar a editar este flujo." />
        )}

        {versions.map(v => (
          <div key={v.id} className={cn("rounded-lg border p-3 space-y-2", v.status === "published" && "border-emerald-200 bg-emerald-50/30")}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">v{v.version}</span>
                <StatusBadge status={v.status} />
              </div>
              <span className="text-xs text-[var(--color-muted-foreground)]">{formatDate(v.publishedAt ?? v.createdAt)}</span>
            </div>

            {editingId === v.id ? (
              <div className="space-y-2">
                <textarea
                  className="w-full h-48 rounded-md border border-[var(--color-border)] p-2 text-xs font-mono resize-none focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)]"
                  value={editContent}
                  onChange={e => setEditContent(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleSaveEdit(v.id)} disabled={saving}>
                    {saving && <Loader2 className="size-3.5 animate-spin mr-1" />}Guardar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancelar</Button>
                </div>
              </div>
            ) : (
              <pre className="text-xs text-slate-600 whitespace-pre-wrap line-clamp-3 font-mono">{v.content}</pre>
            )}

            {editingId !== v.id && (
              <div className="flex gap-2 flex-wrap">
                {v.status === "draft" && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => { setEditingId(v.id); setEditContent(v.content); }}>Editar</Button>
                    <Button size="sm" variant="outline" onClick={() => handlePublish(v.id)} disabled={saving}>Publicar</Button>
                  </>
                )}
                {v.status === "published" && (
                  <Button size="sm" variant="outline" onClick={() => handleArchive(v.id)} disabled={saving}>Archivar</Button>
                )}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

// ── Flow list ─────────────────────────────────────────────────────────────────

function FlowRow({ flow, selected, onClick }: { flow: FlowSummaryRecord; selected: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full rounded-lg border p-3 text-left transition-colors",
        "hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)]/5",
        selected && "border-[var(--color-primary)] bg-[var(--color-primary)]/10"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{flow.title}</p>
          <p className="text-xs text-[var(--color-muted-foreground)] mt-0.5">{CATEGORY_LABELS[flow.category] ?? flow.category}</p>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {flow.publishedVersion
            ? <Badge variant="success">v{flow.publishedVersion.version}</Badge>
            : <Badge variant="secondary">Sin versión</Badge>}
          <ChevronRight className={cn("size-3.5 text-slate-400 transition-transform", selected && "rotate-90")} />
        </div>
      </div>
    </button>
  );
}

// ── Main view ─────────────────────────────────────────────────────────────────

export function FlowsView() {
  const loader = useCallback(() => listFlows(), []);
  const { data, loading, error, errorCode, refetch } = useApiResource(loader);
  const flows: FlowSummaryRecord[] = Array.isArray(data) ? data : [];

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selectedFlow = flows.find(f => f.key === selectedKey) ?? null;

  // Group by category
  const byCategory: Record<string, FlowSummaryRecord[]> = {};
  for (const f of flows) {
    (byCategory[f.category] ??= []).push(f);
  }

  return (
    <>
      <PageHeader
        eyebrow="IA Y CONOCIMIENTO"
        title="Flujos IA"
        description="Gestiona y publica las instrucciones de cada flujo de atención"
      />

      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        {/* Left: flow list */}
        <div className="space-y-4">
          {error && <ErrorState code={errorCode ?? "unknown"} description={error} onRetry={refetch} />}
          {loading && (
            <div className="space-y-2">
              {[1,2,3,4,5].map(i => <div key={i} className="h-16 animate-pulse rounded-lg bg-slate-100" />)}
            </div>
          )}
          {!loading && !error && Object.entries(byCategory).map(([cat, catFlows]) => (
            <div key={cat}>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)] px-1">
                {CATEGORY_LABELS[cat] ?? cat}
              </p>
              <div className="space-y-1.5">
                {catFlows.map(f => (
                  <FlowRow
                    key={f.key}
                    flow={f}
                    selected={selectedKey === f.key}
                    onClick={() => setSelectedKey(f.key === selectedKey ? null : f.key)}
                  />
                ))}
              </div>
            </div>
          ))}
          {!loading && !error && flows.length === 0 && (
            <EmptyState icon={FileText} title="Sin flujos" description="No hay flujos definidos en el sistema." />
          )}
        </div>

        {/* Right: version panel */}
        <div>
          {selectedFlow ? (
            <VersionPanel flow={selectedFlow} onClose={() => setSelectedKey(null)} />
          ) : (
            <Card className="flex items-center justify-center h-64">
              <p className="text-sm text-[var(--color-muted-foreground)]">Selecciona un flujo para ver sus versiones</p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
