"use client";

import { useCallback, useEffect, useState } from "react";
import { Bot, CheckCircle2, Clock, Plus, Settings, Trash2, Zap } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricCard } from "@/components/ui/metric-card";
import { PageHeader } from "@/components/ui/shell-section";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiResource } from "@/hooks/use-api-resource";
import {
  createAgentConfig,
  deleteAgentConfig,
  getAgentStats,
  listAgentConfigs,
  listAvailableFlows,
  setDefaultAgentConfig,
  updateAgentConfig,
  type AgentConfigRecord,
  type CreateAgentConfigInput,
} from "@/lib/api-client";

// --- Constants ---------------------------------------------------------------

const TONE_OPTIONS = ["profesional", "amigable", "formal", "neutro"] as const;

const HANDLED_INTENT_OPTIONS = [
  { value: "account_status",  label: "Cuentas" },
  { value: "payment_issue",   label: "Pagos" },
  { value: "refund",          label: "Reembolsos" },
  { value: "ticket_status",   label: "Apuestas" },
  { value: "complaint",       label: "Quejas" },
  { value: "legal",           label: "Legal" },
  { value: "info_request",    label: "Información" },
  { value: "other",           label: "Otros" },
] as const;

const LANGUAGE_OPTIONS = [
  { value: "es", label: "Español" },
  { value: "en", label: "English" },
  { value: "pt", label: "Português" },
] as const;

// --- Helpers -----------------------------------------------------------------

function formatPct(value: number | null | undefined) {
  if (value == null) return "—";
  return `${Math.round(value * 100)}%`;
}

function formatMs(ms: number | null | undefined) {
  if (ms == null) return "—";
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms)}ms`;
}

// --- Agent form state --------------------------------------------------------

type FlowEntry = { key: string; title: string; category: string };

type AgentFormState = {
  name: string;
  agentName: string;
  tone: string;
  language: string;
  systemPrompt: string;
  activeFlow: string;
  handledIntents: string[];
  manualReviewThreshold: number;
  allowRag: boolean;
  allowDatabaseTools: boolean;
  alwaysEscalate: string;
  enabled: boolean;
};

const DEFAULT_FORM: AgentFormState = {
  name: "",
  agentName: "",
  tone: "profesional",
  language: "es",
  systemPrompt: "",
  activeFlow: "",
  handledIntents: [],
  manualReviewThreshold: 0.7,
  allowRag: false,
  allowDatabaseTools: false,
  alwaysEscalate: "",
  enabled: true,
};

function configToForm(config: AgentConfigRecord): AgentFormState {
  return {
    name: config.name,
    agentName: config.agentName,
    tone: config.tone,
    language: config.language,
    systemPrompt: config.systemPrompt,
    activeFlow: config.activeFlow ?? "",
    handledIntents: (config as any).handledIntents ?? [],
    manualReviewThreshold: config.manualReviewThreshold,
    allowRag: config.allowRag,
    allowDatabaseTools: config.allowDatabaseTools,
    alwaysEscalate: config.alwaysEscalate.join(", "),
    enabled: config.enabled,
  };
}

// --- Toggle helper -----------------------------------------------------------

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
          checked ? "bg-[var(--color-secondary)]" : "bg-gray-300"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
      {label && (
        <span className="text-sm text-[var(--color-on-surface)]">{label}</span>
      )}
    </label>
  );
}

// --- AgentDrawer -------------------------------------------------------------

function AgentDrawer({
  open,
  editingConfig,
  form,
  setForm,
  flows,
  saving,
  saveError,
  onClose,
  onSave,
}: {
  open: boolean;
  editingConfig: AgentConfigRecord | null;
  form: AgentFormState;
  setForm: React.Dispatch<React.SetStateAction<AgentFormState>>;
  flows: FlowEntry[];
  saving: boolean;
  saveError: string | null;
  onClose: () => void;
  onSave: () => void;
}) {
  function field(key: keyof AgentFormState, value: AgentFormState[keyof AgentFormState]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleIntent(value: string) {
    setForm((prev) => {
      const has = prev.handledIntents.includes(value);
      return {
        ...prev,
        handledIntents: has
          ? prev.handledIntents.filter((v) => v !== value)
          : [...prev.handledIntents, value],
      };
    });
  }

  const inputClass =
    "w-full rounded-lg border border-[var(--color-outline-variant)] bg-white px-3 py-2 text-sm text-[var(--color-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary)]";

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/30"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <aside
        className={`fixed right-0 top-0 h-full w-[600px] z-50 bg-white border-l border-[var(--color-outline-variant)] shadow-2xl flex flex-col transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-outline-variant)]">
          <h2 className="text-lg font-semibold text-[var(--color-on-surface)]">
            {editingConfig ? `Editar: ${editingConfig.agentName}` : "Nuevo Agente"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[var(--color-on-surface-variant)] hover:bg-gray-100 transition-colors"
            aria-label="Cerrar"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 22 }}>
              close
            </span>
          </button>
        </div>

        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {saveError && (
            <Alert variant="error">
              <AlertDescription>{saveError}</AlertDescription>
            </Alert>
          )}

          {/* Name */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--color-on-surface)]">
              Nombre interno
            </label>
            <input
              className={inputClass}
              placeholder="ej: agente_apuestas"
              value={form.name}
              onChange={(e) => field("name", e.target.value)}
            />
          </div>

          {/* Agent Display Name */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--color-on-surface)]">
              Nombre del agente (visible al usuario)
            </label>
            <input
              className={inputClass}
              placeholder="ej: Soporte Apostala"
              value={form.agentName}
              onChange={(e) => field("agentName", e.target.value)}
            />
          </div>

          {/* Language + Tone */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[var(--color-on-surface)]">
                Idioma
              </label>
              <select
                className={inputClass}
                value={form.language}
                onChange={(e) => field("language", e.target.value)}
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[var(--color-on-surface)]">
                Tono
              </label>
              <select
                className={inputClass}
                value={form.tone}
                onChange={(e) => field("tone", e.target.value)}
              >
                {TONE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Flow */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--color-on-surface)]">
              Flujo activo
            </label>
            <select
              className={inputClass}
              value={form.activeFlow}
              onChange={(e) => field("activeFlow", e.target.value)}
            >
              <option value="">Sin flujo</option>
              {flows.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.title} ({f.category})
                </option>
              ))}
            </select>
          </div>

          {/* Handled Intents */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-[var(--color-on-surface)]">
              Intenciones manejadas
            </label>
            <div className="grid grid-cols-2 gap-2">
              {HANDLED_INTENT_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-2 text-sm text-[var(--color-on-surface)] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300 text-[var(--color-secondary)] focus:ring-[var(--color-secondary)]"
                    checked={form.handledIntents.includes(opt.value)}
                    onChange={() => toggleIntent(opt.value)}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          {/* System Prompt */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--color-on-surface)]">
              Prompt del sistema
            </label>
            <textarea
              className={`${inputClass} font-mono resize-y`}
              rows={6}
              placeholder="Eres un agente de soporte para..."
              value={form.systemPrompt}
              onChange={(e) => field("systemPrompt", e.target.value)}
            />
          </div>

          {/* Manual Review Threshold */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-[var(--color-on-surface)]">
                Umbral de revisión manual
              </label>
              <span className="text-sm font-semibold text-[var(--color-secondary)]">
                {Math.round(form.manualReviewThreshold * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={0.99}
              step={0.01}
              value={form.manualReviewThreshold}
              onChange={(e) => field("manualReviewThreshold", parseFloat(e.target.value))}
              className="w-full accent-[var(--color-secondary)]"
            />
            <div className="flex justify-between text-xs text-[var(--color-on-surface-variant)]">
              <span>50%</span>
              <span>99%</span>
            </div>
          </div>

          {/* Allow RAG */}
          <div className="flex items-center justify-between py-2 border-t border-[var(--color-outline-variant)]">
            <div>
              <p className="text-sm font-medium text-[var(--color-on-surface)]">Permitir RAG</p>
              <p className="text-xs text-[var(--color-on-surface-variant)]">
                Búsqueda en base de conocimiento vectorial
              </p>
            </div>
            <Toggle
              checked={form.allowRag}
              onChange={(v) => field("allowRag", v)}
            />
          </div>

          {/* Allow Database Tools */}
          <div className="flex items-center justify-between py-2 border-t border-[var(--color-outline-variant)]">
            <div>
              <p className="text-sm font-medium text-[var(--color-on-surface)]">
                Permitir herramientas de base de datos
              </p>
              <p className="text-xs text-[var(--color-on-surface-variant)]">
                Consultas a clientes, tickets y transacciones
              </p>
            </div>
            <Toggle
              checked={form.allowDatabaseTools}
              onChange={(v) => field("allowDatabaseTools", v)}
            />
          </div>

          {/* Always Escalate Keywords */}
          <div className="space-y-1.5 border-t border-[var(--color-outline-variant)] pt-4">
            <label className="block text-sm font-medium text-[var(--color-on-surface)]">
              Palabras clave de escalación automática
            </label>
            <input
              className={inputClass}
              placeholder="ej: legal, refund, urgent"
              value={form.alwaysEscalate}
              onChange={(e) => field("alwaysEscalate", e.target.value)}
            />
            <p className="text-xs text-[var(--color-on-surface-variant)]">
              ej: legal, refund, urgent — separadas por coma
            </p>
          </div>

          {/* Enabled */}
          <div className="flex items-center justify-between py-2 border-t border-[var(--color-outline-variant)]">
            <div>
              <p className="text-sm font-medium text-[var(--color-on-surface)]">Agente activo</p>
              <p className="text-xs text-[var(--color-on-surface-variant)]">
                Habilita o deshabilita este agente
              </p>
            </div>
            <Toggle
              checked={form.enabled}
              onChange={(v) => field("enabled", v)}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--color-outline-variant)] bg-gray-50">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button
            onClick={onSave}
            disabled={saving}
            style={{ backgroundColor: "var(--color-secondary)", color: "#fff" }}
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined animate-spin" style={{ fontSize: 18 }}>
                  progress_activity
                </span>
                Guardando…
              </span>
            ) : (
              "Guardar"
            )}
          </Button>
        </div>
      </aside>
    </>
  );
}

// --- AgentsView (main export) ------------------------------------------------

export function AgentsView() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<AgentConfigRecord | null>(null);
  const [form, setForm] = useState<AgentFormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [flows, setFlows] = useState<FlowEntry[]>([]);

  // Data loading
  const loader = useCallback(() => listAgentConfigs(), []);
  const { data: rawConfigs, loading, error, refetch: reload } = useApiResource(loader);

  const statsLoader = useCallback(() => getAgentStats(), []);
  const { data: stats } = useApiResource(statsLoader);

  useEffect(() => {
    listAvailableFlows()
      .then((r) => setFlows(r.flows))
      .catch(() => {});
  }, []);

  // Drawer open helpers
  function openNew() {
    setEditingConfig(null);
    setForm(DEFAULT_FORM);
    setSaveError(null);
    setDrawerOpen(true);
  }

  function openEdit(config: AgentConfigRecord) {
    setEditingConfig(config);
    setForm(configToForm(config));
    setSaveError(null);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    if (!saving) setDrawerOpen(false);
  }

  // Save
  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    try {
      const payload: CreateAgentConfigInput = {
        name: form.name,
        agentName: form.agentName,
        tone: form.tone,
        language: form.language,
        systemPrompt: form.systemPrompt,
        activeFlow: form.activeFlow || null,
        handledIntents: form.handledIntents,
        manualReviewThreshold: form.manualReviewThreshold,
        allowRag: form.allowRag,
        allowDatabaseTools: form.allowDatabaseTools,
        alwaysEscalate: form.alwaysEscalate
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        enabled: form.enabled,
      };
      if (editingConfig) {
        await updateAgentConfig(editingConfig.id, payload);
      } else {
        await createAgentConfig(payload);
      }
      setDrawerOpen(false);
      reload();
    } catch (e: any) {
      setSaveError(e.message ?? "Error al guardar");
    } finally {
      setSaving(false);
    }
  }

  // Delete
  async function handleDelete(config: AgentConfigRecord) {
    if (!confirm(`¿Eliminar el agente "${config.agentName}"? Esta acción no se puede deshacer.`))
      return;
    try {
      await deleteAgentConfig(config.id);
      reload();
    } catch {
      // silently ignore — could add toast here
    }
  }

  // Set default
  async function handleSetDefault(config: AgentConfigRecord) {
    try {
      await setDefaultAgentConfig(config.id);
      reload();
    } catch {
      // silently ignore
    }
  }

  const configs: AgentConfigRecord[] = rawConfigs ?? [];

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Page header */}
      <PageHeader
        eyebrow="IA Y CONOCIMIENTO"
        title="Gestión de Agentes IA"
        description="Configura los agentes inteligentes que atienden conversaciones por producto."
      />

      {/* KPI metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total de Ejecuciones"
          value={stats?.totalRuns != null ? String(stats.totalRuns) : "—"}
          icon={Bot}
        />
        <MetricCard
          title="Tasa de Resolución"
          value={formatPct(stats?.resolutionRate)}
          icon={CheckCircle2}
        />
        <MetricCard
          title="Tasa de Escalación"
          value={formatPct(stats?.escalationRate)}
          icon={Zap}
        />
        <MetricCard
          title="Latencia Promedio"
          value={formatMs(stats?.avgLatencyMs)}
          icon={Clock}
        />
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-end">
        <Button
          onClick={openNew}
          style={{ backgroundColor: "var(--color-secondary)", color: "#fff" }}
        >
          <Plus className="h-4 w-4 mr-2" />
          Nuevo Agente
        </Button>
      </div>

      {/* Error state */}
      {error && (
        <Alert variant="error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && configs.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
          <span
            className="material-symbols-outlined text-[var(--color-on-surface-variant)]"
            style={{ fontSize: 56 }}
          >
            smart_toy
          </span>
          <p className="text-lg font-semibold text-[var(--color-on-surface)]">
            No hay agentes configurados
          </p>
          <p className="text-sm text-[var(--color-on-surface-variant)] max-w-sm">
            Crea tu primer agente IA para comenzar a atender conversaciones automáticamente.
          </p>
          <Button
            onClick={openNew}
            style={{ backgroundColor: "var(--color-secondary)", color: "#fff" }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Crear primer agente
          </Button>
        </div>
      )}

      {/* Agent cards grid */}
      {!loading && configs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {configs.map((config) => {
            const isDefault = (config as any).isDefault ?? false;
            const flowLabel =
              config.activeFlow
                ? flows.find((f) => f.key === config.activeFlow)?.title ?? config.activeFlow
                : "Sin flujo";
            const intents: string[] = (config as any).handledIntents ?? [];

            return (
              <Card
                key={config.id}
                className="flex flex-col border border-[var(--color-outline-variant)] rounded-xl shadow-sm hover:shadow-md transition-shadow"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <CardTitle className="text-base font-semibold text-[var(--color-on-surface)] flex items-center gap-2">
                      <Bot className="h-4 w-4 text-[var(--color-secondary)]" />
                      {config.agentName}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      {isDefault && (
                        <Badge
                          className="text-xs px-2 py-0.5"
                          style={{
                            backgroundColor: "var(--color-secondary)",
                            color: "#fff",
                          }}
                        >
                          Por defecto
                        </Badge>
                      )}
                      <Badge
                        variant={config.enabled ? "default" : "secondary"}
                        className="text-xs px-2 py-0.5"
                      >
                        {config.enabled ? "Activo" : "Inactivo"}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--color-on-surface-variant)] mt-1">
                    {config.name}
                  </p>
                </CardHeader>

                <CardContent className="flex flex-col gap-3 flex-1">
                  {/* Tone, Language, Flow */}
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[var(--color-on-surface-variant)]">
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                        record_voice_over
                      </span>
                      {config.tone}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[var(--color-on-surface-variant)]">
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                        language
                      </span>
                      {LANGUAGE_OPTIONS.find((l) => l.value === config.language)?.label ??
                        config.language}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[var(--color-on-surface-variant)]">
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                        account_tree
                      </span>
                      {flowLabel}
                    </span>
                  </div>

                  {/* Handled intents chips */}
                  {intents.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {intents.map((intent) => {
                        const label =
                          HANDLED_INTENT_OPTIONS.find((o) => o.value === intent)?.label ?? intent;
                        return (
                          <span
                            key={intent}
                            className="rounded-full px-2 py-0.5 text-xs font-medium border border-[var(--color-outline-variant)] text-[var(--color-on-surface-variant)]"
                          >
                            {label}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Thresholds row */}
                  <div className="flex items-center gap-4 text-xs text-[var(--color-on-surface-variant)]">
                    <span className="flex items-center gap-1">
                      <Settings className="h-3.5 w-3.5" />
                      Umbral: {Math.round(config.manualReviewThreshold * 100)}%
                    </span>
                    {config.allowRag && (
                      <span className="flex items-center gap-1">
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: 14 }}
                        >
                          database
                        </span>
                        RAG
                      </span>
                    )}
                    {config.allowDatabaseTools && (
                      <span className="flex items-center gap-1">
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: 14 }}
                        >
                          manage_search
                        </span>
                        DB Tools
                      </span>
                    )}
                  </div>

                  {/* Card footer actions */}
                  <div className="mt-auto pt-3 border-t border-[var(--color-outline-variant)] flex items-center justify-between gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(config)}
                      className="flex items-center gap-1.5"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 16 }}
                      >
                        edit
                      </span>
                      Editar
                    </Button>
                    <div className="flex items-center gap-2">
                      {!isDefault && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSetDefault(config)}
                          className="text-xs"
                        >
                          Establecer como predeterminado
                        </Button>
                      )}
                      {!isDefault && (
                        <button
                          type="button"
                          onClick={() => handleDelete(config)}
                          className="p-1.5 rounded-md text-[var(--color-error)] hover:bg-red-50 transition-colors"
                          aria-label="Eliminar agente"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Right drawer */}
      <AgentDrawer
        open={drawerOpen}
        editingConfig={editingConfig}
        form={form}
        setForm={setForm}
        flows={flows}
        saving={saving}
        saveError={saveError}
        onClose={closeDrawer}
        onSave={handleSave}
      />
    </div>
  );
}
