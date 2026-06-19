"use client";

import { useState, useCallback, useEffect } from "react";
import {
  getTenantConfig,
  updateTenantConfig,
  type TenantConfigRecord,
} from "@/lib/api-client";
import { type StoredUser } from "@/hooks/use-auth-session";

// ── Constants ─────────────────────────────────────────────────────────────────

const TIMEZONES = [
  { value: "America/Asuncion", label: "America/Asuncion (PY, UTC-3/−4)" },
  { value: "America/Bogota",   label: "America/Bogota (CO, UTC-5)" },
  { value: "America/Lima",     label: "America/Lima (PE, UTC-5)" },
  { value: "UTC",              label: "UTC (Coordinated Universal Time)" },
];

const DEFAULT_PRODUCTS: TenantConfigRecord["products"] = [
  { key: "megaloto",    name: "Megaloto",    enabled: true,  phase: 1 },
  { key: "quiniela",   name: "Quiniela",    enabled: false, phase: 1 },
  { key: "deportivas", name: "Deportivas",  enabled: false, phase: 2 },
];

const DEFAULT_CONFIG: TenantConfigRecord = {
  id: "",
  tenantId: "",
  timezone: "America/Asuncion",
  country: "Paraguay",
  slaDefaultHours: 24,
  products: DEFAULT_PRODUCTS,
  activeChannels: [],
  notificationsEnabled: true,
  updatedAt: "",
};

// ── Types ─────────────────────────────────────────────────────────────────────

type ToastState = { visible: boolean; type: "success" | "error"; message: string };

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl p-6">
      {children}
    </div>
  );
}

function SectionTitle({ icon, title, description }: { icon: string; title: string; description?: string }) {
  return (
    <div className="flex items-start gap-3 mb-6">
      <div className="w-9 h-9 rounded-lg bg-[var(--color-secondary)]/10 flex items-center justify-center shrink-0 mt-0.5">
        <span className="material-symbols-outlined text-[var(--color-secondary)] text-[18px]">{icon}</span>
      </div>
      <div>
        <h2 className="text-sm font-semibold text-[var(--color-on-surface)]">{title}</h2>
        {description && (
          <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">{description}</p>
        )}
      </div>
    </div>
  );
}

function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: React.ReactNode }) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide mb-1.5"
    >
      {children}
    </label>
  );
}

function ReadOnlyField({ id, value, icon }: { id: string; value: string; icon?: string }) {
  return (
    <div
      id={id}
      className="flex items-center gap-2 h-10 px-3 bg-[var(--color-surface-container-low)] border border-[var(--color-outline-variant)] rounded-lg text-sm text-[var(--color-on-surface-variant)] select-none"
    >
      {icon && <span className="material-symbols-outlined text-[var(--color-on-surface-variant)] text-[16px]">{icon}</span>}
      <span>{value}</span>
      <span className="material-symbols-outlined text-[var(--color-on-surface-variant)] text-[14px] ml-auto opacity-50">lock</span>
    </div>
  );
}

function SaveButton({
  onClick,
  saving,
  disabled,
}: {
  onClick: () => void;
  saving: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saving || disabled}
      className="flex items-center gap-2 px-4 py-2 bg-[var(--color-secondary)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {saving ? (
        <>
          <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
          Guardando…
        </>
      ) : (
        <>
          <span className="material-symbols-outlined text-[16px]">save</span>
          Guardar cambios
        </>
      )}
    </button>
  );
}

function Toggle({
  id,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      id={id}
      role="switch"
      type="button"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={[
        "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-secondary)]",
        checked ? "bg-[var(--color-secondary)]" : "bg-[var(--color-outline-variant)]",
        disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
      ].join(" ")}
    >
      <span
        className={[
          "absolute h-4 w-4 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-6" : "translate-x-1",
        ].join(" ")}
      />
    </button>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function ConfigSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white border border-[var(--color-outline-variant)] rounded-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-lg bg-[var(--color-surface-container)]" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-36 bg-[var(--color-surface-container)] rounded" />
              <div className="h-3 w-52 bg-[var(--color-surface-container)] rounded" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-10 bg-[var(--color-surface-container)] rounded-lg" />
            <div className="h-10 bg-[var(--color-surface-container)] rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Product card ──────────────────────────────────────────────────────────────

function ProductCard({
  product,
  onToggle,
}: {
  product: TenantConfigRecord["products"][number];
  onToggle: (key: string, enabled: boolean) => void;
}) {
  const isLocked = (product.phase ?? 1) >= 2;
  const phaseLabel = product.phase === 1 ? "Fase 1" : `Fase ${product.phase ?? 2}`;
  const phaseActive = product.phase === 1;

  const PRODUCT_ICONS: Record<string, string> = {
    megaloto:    "casino",
    quiniela:    "receipt_long",
    deportivas:  "sports_soccer",
  };

  const icon = PRODUCT_ICONS[product.key] ?? "extension";

  return (
    <div
      className={[
        "relative border rounded-xl p-5 transition-all",
        isLocked
          ? "border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] opacity-60"
          : product.enabled
          ? "border-[var(--color-secondary)]/30 bg-[var(--color-secondary)]/5"
          : "border-[var(--color-outline-variant)] bg-white hover:border-[var(--color-secondary)]/20",
      ].join(" ")}
    >
      {/* Phase badge */}
      <span
        className={[
          "absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide",
          phaseActive
            ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
            : "bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] border border-[var(--color-outline-variant)]",
        ].join(" ")}
      >
        {phaseActive ? (
          <span className="material-symbols-outlined text-[11px]">check_circle</span>
        ) : (
          <span className="material-symbols-outlined text-[11px]">lock</span>
        )}
        {phaseLabel}
      </span>

      <div className="flex items-start gap-3 mb-4 pr-16">
        <div
          className={[
            "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
            product.enabled && !isLocked
              ? "bg-[var(--color-secondary)]/15"
              : "bg-[var(--color-surface-container)]",
          ].join(" ")}
        >
          <span
            className={[
              "material-symbols-outlined text-[20px]",
              product.enabled && !isLocked
                ? "text-[var(--color-secondary)]"
                : "text-[var(--color-on-surface-variant)]",
            ].join(" ")}
          >
            {icon}
          </span>
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--color-on-surface)]">{product.name}</p>
          <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">
            {isLocked
              ? "Disponible en la próxima fase"
              : product.enabled
              ? "Activo · integración habilitada"
              : "Inactivo · integración deshabilitada"}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-[var(--color-outline-variant)]">
        <span className="text-xs text-[var(--color-on-surface-variant)]">
          {isLocked ? "Próximamente" : "Habilitar producto"}
        </span>
        <Toggle
          id={`product-${product.key}`}
          checked={product.enabled}
          onChange={(v) => onToggle(product.key, v)}
          disabled={isLocked}
        />
      </div>
    </div>
  );
}

// ── Unsaved changes bar ───────────────────────────────────────────────────────

function UnsavedBar({
  onSave,
  onDiscard,
  saving,
}: {
  onSave: () => void;
  onDiscard: () => void;
  saving: boolean;
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-between gap-4 px-6 py-3 bg-[var(--color-on-surface)] text-white shadow-2xl">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-amber-400 text-[18px]">info</span>
        <span className="text-sm font-medium">Cambios sin guardar</span>
        <span className="text-xs text-white/60">Guarda para aplicar los cambios</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onDiscard}
          disabled={saving}
          className="px-4 py-1.5 text-sm rounded-lg border border-white/20 text-white hover:bg-white/10 transition-colors disabled:opacity-50"
        >
          Descartar
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-1.5 text-sm bg-[var(--color-secondary)] text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {saving ? (
            <>
              <span className="material-symbols-outlined text-[14px] animate-spin">progress_activity</span>
              Guardando…
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-[14px]">save</span>
              Guardar todo
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────

function Toast({ toast }: { toast: ToastState }) {
  if (!toast.visible) return null;
  const isSuccess = toast.type === "success";
  return (
    <div
      className={[
        "fixed top-5 right-5 z-[60] flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-medium transition-all animate-in fade-in slide-in-from-top-2",
        isSuccess
          ? "bg-emerald-600 text-white"
          : "bg-[var(--color-error)] text-white",
      ].join(" ")}
      role="status"
      aria-live="polite"
    >
      <span className="material-symbols-outlined text-[18px]">
        {isSuccess ? "check_circle" : "error"}
      </span>
      {toast.message}
    </div>
  );
}

// ── Main view ─────────────────────────────────────────────────────────────────

export function TenantConfigView() {
  const [loading,     setLoading]     = useState(true);
  const [apiWarning,  setApiWarning]  = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [saveError,   setSaveError]   = useState<string | null>(null);
  const [hasChanges,  setHasChanges]  = useState(false);
  const [toast,       setToast]       = useState<ToastState>({ visible: false, type: "success", message: "" });

  // Tenant name comes from local auth session (no extra API call needed)
  const [tenantName, setTenantName] = useState<string>("");

  // The "committed" config (what the server has)
  const [committed,  setCommitted]   = useState<TenantConfigRecord>(DEFAULT_CONFIG);

  // Working copy (what the user is editing)
  const [config,     setConfig]      = useState<TenantConfigRecord>(DEFAULT_CONFIG);

  // ── Load session user ───────────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("avyro.user");
      if (raw) {
        const user = JSON.parse(raw) as StoredUser;
        setTenantName(user.email?.split("@")[1]?.split(".")[0] ?? user.tenantId ?? "Tenant");
      }
    } catch {
      // ignore parse errors
    }
  }, []);

  // ── Fetch config ────────────────────────────────────────────────────────────
  const loadConfig = useCallback(async () => {
    setLoading(true);
    setApiWarning(false);
    try {
      const data = await getTenantConfig();
      // Merge default products for any keys not returned by API
      const mergedProducts = DEFAULT_PRODUCTS.map((def) => {
        const found = data.products?.find((p) => p.key === def.key);
        return found ?? def;
      });
      const merged: TenantConfigRecord = { ...DEFAULT_CONFIG, ...data, products: mergedProducts };
      setCommitted(merged);
      setConfig(merged);
    } catch {
      // 404 or network — degrade gracefully with defaults
      setApiWarning(true);
      setCommitted(DEFAULT_CONFIG);
      setConfig(DEFAULT_CONFIG);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  // ── Detect unsaved changes ──────────────────────────────────────────────────
  useEffect(() => {
    const changed = JSON.stringify(config) !== JSON.stringify(committed);
    setHasChanges(changed);
  }, [config, committed]);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  function showToast(type: ToastState["type"], message: string) {
    setToast({ visible: true, type, message });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2500);
  }

  function patchConfig(patch: Partial<TenantConfigRecord>) {
    setConfig((prev) => ({ ...prev, ...patch }));
    setSaveError(null);
  }

  function toggleProduct(key: string, enabled: boolean) {
    setConfig((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.key === key ? { ...p, enabled } : p)),
    }));
    setSaveError(null);
  }

  // ── Save ────────────────────────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await updateTenantConfig({
        timezone:             config.timezone,
        slaDefaultHours:      config.slaDefaultHours,
        products:             config.products,
        notificationsEnabled: config.notificationsEnabled,
      });
      const mergedProducts = DEFAULT_PRODUCTS.map((def) => {
        const found = saved.products?.find((p) => p.key === def.key);
        return found ?? def;
      });
      const merged: TenantConfigRecord = { ...DEFAULT_CONFIG, ...saved, products: mergedProducts };
      setCommitted(merged);
      setConfig(merged);
      setHasChanges(false);
      showToast("success", "Guardado correctamente");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No fue posible guardar la configuracion";
      setSaveError(msg);
      showToast("error", msg);
    } finally {
      setSaving(false);
    }
  }, [config]);

  function handleDiscard() {
    setConfig(committed);
    setSaveError(null);
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <>
      <Toast toast={toast} />

      <div className={["space-y-5", hasChanges ? "pb-20" : ""].join(" ")}>
        {/* Page header */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-secondary)] mb-1">
            ADMINISTRACION
          </p>
          <h1 className="text-2xl font-bold text-[var(--color-on-surface)]">
            Configuracion del Tenant
          </h1>
          <p className="text-sm text-[var(--color-on-surface-variant)] mt-0.5">
            Parametros generales, SLA, productos activos y preferencias de la plataforma.
          </p>
        </div>

        {/* API warning banner */}
        {apiWarning && (
          <div className="flex items-start gap-3 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800">
            <span className="material-symbols-outlined text-amber-500 text-[20px] mt-0.5 shrink-0">warning</span>
            <div>
              <p className="text-sm font-semibold">Datos de configuracion no disponibles</p>
              <p className="text-xs mt-0.5 text-amber-700">
                No fue posible conectar con la API. Se muestran valores por defecto. Los cambios que guardes se enviaran al servidor cuando este disponible.
              </p>
            </div>
          </div>
        )}

        {/* Save error banner */}
        {saveError && (
          <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-700">
            <span className="material-symbols-outlined text-[var(--color-error)] text-[18px] shrink-0">error</span>
            <p className="text-sm">{saveError}</p>
          </div>
        )}

        {loading ? (
          <ConfigSkeleton />
        ) : (
          <>
            {/* ── Section 1: General Settings ── */}
            <SectionCard>
              <SectionTitle
                icon="tune"
                title="Configuracion General"
                description="Datos basicos del tenant e idioma de operacion de la plataforma"
              />

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Tenant name – read only */}
                <div>
                  <FieldLabel htmlFor="field-tenant-name">Nombre del Tenant</FieldLabel>
                  <ReadOnlyField id="field-tenant-name" value={tenantName || "—"} icon="domain" />
                  <p className="text-[11px] text-[var(--color-on-surface-variant)] mt-1">
                    Gestionado por el administrador del sistema
                  </p>
                </div>

                {/* Country – read only */}
                <div>
                  <FieldLabel htmlFor="field-country">Pais</FieldLabel>
                  <ReadOnlyField id="field-country" value={config.country || "—"} icon="public" />
                  <p className="text-[11px] text-[var(--color-on-surface-variant)] mt-1">
                    Configurado durante el onboarding del tenant
                  </p>
                </div>

                {/* Timezone – editable select */}
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="field-timezone">Zona Horaria</FieldLabel>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-on-surface-variant)] text-[16px] pointer-events-none">
                      schedule
                    </span>
                    <select
                      id="field-timezone"
                      value={config.timezone}
                      onChange={(e) => patchConfig({ timezone: e.target.value })}
                      className="w-full h-10 pl-9 pr-10 bg-white border border-[var(--color-outline-variant)] rounded-lg text-sm text-[var(--color-on-surface)] appearance-none focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary)] cursor-pointer"
                    >
                      {TIMEZONES.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-on-surface-variant)] text-[16px] pointer-events-none">
                      expand_more
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--color-on-surface-variant)] mt-1">
                    Afecta el calculo de SLA y los horarios de atencion
                  </p>
                </div>
              </div>

              <div className="flex justify-end mt-6 pt-5 border-t border-[var(--color-outline-variant)]">
                <SaveButton onClick={handleSave} saving={saving} />
              </div>
            </SectionCard>

            {/* ── Section 2: Products ── */}
            <SectionCard>
              <SectionTitle
                icon="extension"
                title="Productos Activos"
                description="Habilita o deshabilita los productos de loteria integrados en la plataforma"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {config.products.map((product) => (
                  <ProductCard
                    key={product.key}
                    product={product}
                    onToggle={toggleProduct}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2 mt-5 pt-4 border-t border-[var(--color-outline-variant)]">
                <span className="material-symbols-outlined text-[var(--color-on-surface-variant)] text-[14px]">info</span>
                <p className="text-xs text-[var(--color-on-surface-variant)]">
                  Los productos en Fase 2 estaran disponibles en proximas versiones de la plataforma.
                  Guarda los cambios para aplicar la configuracion.
                </p>
              </div>
            </SectionCard>

            {/* ── Section 3: SLA Configuration ── */}
            <SectionCard>
              <SectionTitle
                icon="timer"
                title="Configuracion de SLA"
                description="Define los tiempos objetivo para la resolucion de escalamientos"
              />

              <div className="max-w-sm">
                <FieldLabel htmlFor="field-sla-hours">Horas SLA por defecto</FieldLabel>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-[var(--color-on-surface-variant)] text-[16px] pointer-events-none">
                    hourglass_empty
                  </span>
                  <input
                    id="field-sla-hours"
                    type="number"
                    min={1}
                    max={72}
                    value={config.slaDefaultHours}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!isNaN(v) && v >= 1 && v <= 72) {
                        patchConfig({ slaDefaultHours: v });
                      }
                    }}
                    className="w-full h-10 pl-9 pr-16 bg-white border border-[var(--color-outline-variant)] rounded-lg text-sm text-[var(--color-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary)] tabular-nums"
                  />
                  <span className="absolute right-3 text-xs text-[var(--color-on-surface-variant)] pointer-events-none font-medium">
                    horas
                  </span>
                </div>
                <p className="text-[11px] text-[var(--color-on-surface-variant)] mt-1.5">
                  Tiempo objetivo de resolucion para escalamientos urgentes. Min: 1h — Max: 72h.
                </p>

                {/* SLA preview */}
                <div className="mt-4 flex items-center gap-3 px-3 py-2.5 bg-[var(--color-secondary)]/5 border border-[var(--color-secondary)]/20 rounded-lg">
                  <span className="material-symbols-outlined text-[var(--color-secondary)] text-[18px]">schedule</span>
                  <div>
                    <p className="text-xs font-semibold text-[var(--color-on-surface)]">
                      Tiempo objetivo: {config.slaDefaultHours}h
                      {config.slaDefaultHours >= 24
                        ? ` (${(config.slaDefaultHours / 24).toFixed(1)} dias)`
                        : ""}
                    </p>
                    <p className="text-[11px] text-[var(--color-on-surface-variant)]">
                      Los tickets escalados deben resolverse antes de este limite
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-6 pt-5 border-t border-[var(--color-outline-variant)]">
                <SaveButton onClick={handleSave} saving={saving} />
              </div>
            </SectionCard>

            {/* ── Section 4: Notifications ── */}
            <SectionCard>
              <SectionTitle
                icon="notifications"
                title="Notificaciones"
                description="Configura las alertas del dashboard para el equipo de soporte"
              />

              <div className="flex items-start justify-between gap-4 p-4 bg-[var(--color-surface-container-low)] border border-[var(--color-outline-variant)] rounded-xl">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-amber-600 text-[18px]">
                      notification_important
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-on-surface)]">
                      Notificaciones habilitadas
                    </p>
                    <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5 max-w-md">
                      Activar alertas en el dashboard cuando un ticket supera el SLA. Los agentes
                      recibiran una notificacion visual cuando se exceda el tiempo objetivo configurado.
                    </p>
                  </div>
                </div>
                <Toggle
                  id="toggle-notifications"
                  checked={config.notificationsEnabled}
                  onChange={(v) => patchConfig({ notificationsEnabled: v })}
                />
              </div>

              {/* Status indicator */}
              <div className="mt-3 flex items-center gap-2">
                <span
                  className={[
                    "w-2 h-2 rounded-full",
                    config.notificationsEnabled ? "bg-emerald-500" : "bg-[var(--color-outline-variant)]",
                  ].join(" ")}
                />
                <span className="text-xs text-[var(--color-on-surface-variant)]">
                  {config.notificationsEnabled
                    ? "Las notificaciones de SLA estan activas para este tenant"
                    : "Las notificaciones estan desactivadas — no se enviaran alertas de SLA"}
                </span>
              </div>
            </SectionCard>
          </>
        )}
      </div>

      {/* Unsaved changes floating bar */}
      {hasChanges && !loading && (
        <UnsavedBar onSave={handleSave} onDiscard={handleDiscard} saving={saving} />
      )}
    </>
  );
}
