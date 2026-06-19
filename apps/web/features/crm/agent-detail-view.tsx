"use client";

import { useCallback } from "react";
import { PageHeader } from "@/components/ui/shell-section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useApiResource } from "@/hooks/use-api-resource";
import { getAgentConfig, listAgentConfigs, type AgentConfigRecord } from "@/lib/api-client";

interface AgentDetailViewProps {
  agentId: string;
}

export function AgentDetailView({ agentId }: AgentDetailViewProps) {
  // If agentId is provided, load that specific agent; otherwise load the first/default
  const loader = useCallback(
    () =>
      agentId
        ? getAgentConfig(agentId)
        : listAgentConfigs().then((configs) => {
            const def = configs.find((c) => c.isDefault) ?? configs[0];
            if (!def) throw new Error("No hay agentes configurados.");
            return def;
          }),
    [agentId]
  );
  const { data, loading, error } = useApiResource(loader);

  if (loading) {
    return (
      <div>
        <div className="mb-6 space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-7 w-56" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader eyebrow="IA & Automatización" title="Detalle del Agente" />
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      </div>
    );
  }

  const config: AgentConfigRecord | null = data ?? null;

  return (
    <div>
      <PageHeader
        eyebrow="IA & Automatización"
        title={config?.agentName ?? "Agente IA"}
        description="Configuración y estado del agente de inteligencia artificial."
      />

      {config ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Información general</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Estado</span>
                <StatusBadge status={config.enabled ? "completed" : "failed"} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Idioma</span>
                <span className="font-medium text-slate-900">{config.language}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Tono</span>
                <span className="font-medium text-slate-900">{config.tone}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Parámetros IA</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Umbral revisión manual</span>
                <span className="font-medium text-slate-900">{(config.manualReviewThreshold * 100).toFixed(0)}%</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">RAG habilitado</span>
                <span className="font-medium text-slate-900">{config.allowRag ? "Sí" : "No"}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Herramientas BD</span>
                <span className="font-medium text-slate-900">{config.allowDatabaseTools ? "Sí" : "No"}</span>
              </div>
            </CardContent>
          </Card>

          {config.systemPrompt && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>System Prompt</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="overflow-x-auto rounded-md bg-slate-50 p-4 text-xs text-slate-700 whitespace-pre-wrap">
                  {config.systemPrompt}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>
      ) : null}
    </div>
  );
}
