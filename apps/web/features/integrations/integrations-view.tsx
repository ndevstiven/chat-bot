"use client";

import { useCallback, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, RefreshCw, XCircle } from "lucide-react";
import { useApiResource } from "@/hooks/use-api-resource";
import { PageHeader } from "@/components/ui/shell-section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import {
  getZendeskConfig,
  getLotteryConfig,
  testZendeskConfig,
  testLotteryConfig,
  upsertZendeskConfig,
  upsertLotteryConfig,
  type ZendeskConfigRecord,
  type LotteryConfigRecord,
} from "@/lib/api-client";

// ── helpers ──────────────────────────────────────────────────────────────────

function StatusBadge({ enabled, degraded }: { enabled: boolean; degraded?: boolean }) {
  if (!enabled) return <Badge variant="secondary">Deshabilitado</Badge>;
  if (degraded) return <Badge variant="destructive">Degradado</Badge>;
  return <Badge variant="success">Activo</Badge>;
}

function MockBadge({ mock }: { mock: boolean }) {
  return mock ? <Badge variant="warning">Mock</Badge> : null;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-[var(--color-muted-foreground)]">{label}</label>
      {children}
    </div>
  );
}

// ── Zendesk card ─────────────────────────────────────────────────────────────

function ZendeskCard() {
  const loader = useCallback(() => getZendeskConfig(), []);
  const { data: cfg, loading, error, errorCode, refetch } = useApiResource(loader);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; label: string } | null>(null);
  const [form, setForm] = useState({ baseUrl: "", token: "", defaultGroupId: "", mockMode: false, enabled: true });

  function openEdit() {
    setForm({
      baseUrl: cfg?.baseUrl ?? "",
      token: "",
      defaultGroupId: cfg?.defaultGroupId ?? "",
      mockMode: cfg?.mockMode ?? false,
      enabled: cfg?.enabled ?? true,
    });
    setEditing(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await upsertZendeskConfig({
        baseUrl: form.baseUrl || undefined,
        token: form.token || undefined,
        defaultGroupId: form.defaultGroupId || undefined,
        mockMode: form.mockMode,
        enabled: form.enabled,
      });
      setEditing(false);
      refetch();
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testZendeskConfig();
      setTestResult({ ok: res.ok, label: res.mock ? "Mock activo" : res.ok ? "Conexión exitosa" : (res.errorCode ?? "Error") });
    } catch {
      setTestResult({ ok: false, label: "Error de red" });
    } finally {
      setTesting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
        <div>
          <CardTitle className="text-base">Zendesk</CardTitle>
          <p className="text-xs text-[var(--color-muted-foreground)] mt-0.5">Ticketing y soporte externo</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {cfg && <MockBadge mock={cfg.mockMode} />}
          {cfg ? <StatusBadge enabled={cfg.enabled} degraded={cfg.degraded} /> : loading ? null : <Badge variant="secondary">No configurado</Badge>}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <ErrorState code={errorCode ?? "unknown"} description={error} onRetry={refetch} className="py-4" />}

        {!editing && cfg && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="URL base">
              <span className="flex items-center gap-1 text-sm">
                {cfg.baseUrl || "—"}
                {cfg.baseUrl && <a href={cfg.baseUrl} target="_blank" rel="noreferrer"><ExternalLink className="size-3 text-slate-400" /></a>}
              </span>
            </Field>
            <Field label="Token"><span className="text-sm">{cfg.tokenConfigured ? "••••••••••••" : "No configurado"}</span></Field>
            <Field label="Grupo por defecto"><span className="text-sm">{cfg.defaultGroupId ?? "—"}</span></Field>
            <Field label="Error reciente"><span className="text-sm text-red-500">{cfg.lastError ?? "—"}</span></Field>
          </div>
        )}

        {editing && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="URL base">
              <input className="h-8 rounded-md border border-[var(--color-border)] px-3 text-sm" value={form.baseUrl} onChange={e => setForm(p => ({ ...p, baseUrl: e.target.value }))} placeholder="https://empresa.zendesk.com" />
            </Field>
            <Field label="Token de acceso">
              <input type="password" className="h-8 rounded-md border border-[var(--color-border)] px-3 text-sm" value={form.token} onChange={e => setForm(p => ({ ...p, token: e.target.value }))} placeholder="Dejar vacío para no cambiar" />
            </Field>
            <Field label="ID de grupo por defecto">
              <input className="h-8 rounded-md border border-[var(--color-border)] px-3 text-sm" value={form.defaultGroupId} onChange={e => setForm(p => ({ ...p, defaultGroupId: e.target.value }))} placeholder="12345678" />
            </Field>
            <div className="flex items-center gap-4 pt-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.mockMode} onChange={e => setForm(p => ({ ...p, mockMode: e.target.checked }))} />
                Modo mock
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.enabled} onChange={e => setForm(p => ({ ...p, enabled: e.target.checked }))} />
                Habilitado
              </label>
            </div>
          </div>
        )}

        {testResult && (
          <div className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${testResult.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
            {testResult.ok ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
            {testResult.label}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          {!editing ? (
            <>
              <Button size="sm" variant="outline" onClick={openEdit}>Configurar</Button>
              <Button size="sm" variant="outline" onClick={handleTest} disabled={testing || !cfg}>
                {testing ? <Loader2 className="size-3.5 animate-spin" /> : "Probar conexión"}
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="size-3.5 animate-spin mr-1" /> : null}Guardar
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(false)} disabled={saving}>Cancelar</Button>
            </>
          )}
          <Button size="sm" variant="ghost" onClick={refetch} className="ml-auto" aria-label="Recargar"><RefreshCw className="size-3.5" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Lottery card ──────────────────────────────────────────────────────────────

function LotteryProductRow({ cfg, onRefetch }: { cfg: LotteryConfigRecord; onRefetch: () => void }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; label: string } | null>(null);
  const [form, setForm] = useState({ baseUrl: cfg.baseUrl, mockMode: cfg.mockMode, enabled: cfg.enabled });

  async function handleSave() {
    setSaving(true);
    try {
      await upsertLotteryConfig(cfg.product, form);
      setEditing(false);
      onRefetch();
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testLotteryConfig(cfg.product);
      setTestResult({ ok: res.ok, label: res.mock ? "Mock activo" : res.ok ? "Conexión exitosa" : (res.errorCode ?? "Error") });
    } catch {
      setTestResult({ ok: false, label: "Error de red" });
    } finally {
      setTesting(false);
    }
  }

  const label = cfg.product === "megaloto" ? "Megaloto" : cfg.product === "quiniela" ? "Quiniela" : cfg.product;

  return (
    <div className="rounded-lg border border-[var(--color-border)] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">{label}</span>
          <MockBadge mock={cfg.mockMode} />
        </div>
        <StatusBadge enabled={cfg.enabled} />
      </div>

      {!editing ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="URL base"><span className="text-sm">{cfg.baseUrl || "—"}</span></Field>
          <Field label="Error reciente"><span className="text-sm text-red-500">{cfg.lastError ?? "—"}</span></Field>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="URL base">
            <input className="h-8 rounded-md border border-[var(--color-border)] px-3 text-sm" value={form.baseUrl} onChange={e => setForm(p => ({ ...p, baseUrl: e.target.value }))} />
          </Field>
          <div className="flex items-center gap-4 pt-4">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.mockMode} onChange={e => setForm(p => ({ ...p, mockMode: e.target.checked }))} />
              Modo mock
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.enabled} onChange={e => setForm(p => ({ ...p, enabled: e.target.checked }))} />
              Habilitado
            </label>
          </div>
        </div>
      )}

      {testResult && (
        <div className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${testResult.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
          {testResult.ok ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
          {testResult.label}
        </div>
      )}

      <div className="flex gap-2">
        {!editing ? (
          <>
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Configurar</Button>
            <Button size="sm" variant="outline" onClick={handleTest} disabled={testing}>
              {testing ? <Loader2 className="size-3.5 animate-spin" /> : "Probar"}
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="size-3.5 animate-spin mr-1" /> : null}Guardar
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditing(false)} disabled={saving}>Cancelar</Button>
          </>
        )}
      </div>
    </div>
  );
}

function LotteryCard() {
  const loader = useCallback(() => getLotteryConfig(), []);
  const { data, loading, error, errorCode, refetch } = useApiResource(loader);
  const rows: LotteryConfigRecord[] = Array.isArray(data) ? data : [];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">APIs de Lotería</CardTitle>
        <p className="text-xs text-[var(--color-muted-foreground)]">Megaloto y Quiniela — consulta de tickets y premios</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <ErrorState code={errorCode ?? "unknown"} description={error} onRetry={refetch} className="py-4" />}
        {loading && <div className="h-20 animate-pulse rounded-lg bg-slate-100" />}
        {!loading && rows.length === 0 && !error && (
          <p className="text-sm text-[var(--color-muted-foreground)] py-4 text-center">Sin configuración. Ejecuta el seed para inicializar.</p>
        )}
        {rows.map(cfg => <LotteryProductRow key={cfg.product} cfg={cfg} onRefetch={refetch} />)}
      </CardContent>
    </Card>
  );
}

// ── Main view ─────────────────────────────────────────────────────────────────

export function IntegrationsView() {
  return (
    <>
      <PageHeader
        eyebrow="MIDDLEWARE"
        title="Integraciones"
        description="Credenciales, conectividad y salud de servicios externos"
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <ZendeskCard />
        <LotteryCard />
      </div>
    </>
  );
}
