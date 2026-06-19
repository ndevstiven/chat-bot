"use client";

import { useCallback, useState } from "react";
import { Plus, RefreshCcw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiResource } from "@/hooks/use-api-resource";
import {
  createRole,
  listPermissions,
  listRoles,
  updateRole,
  type PermissionRecord,
  type RoleRecord,
} from "@/lib/api-client";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium" }).format(new Date(value));
}

// --- Permission action columns ------------------------------------------------

type PermAction = "view" | "create" | "edit" | "delete" | "admin";

const ACTION_LABELS: { key: PermAction; label: string }[] = [
  { key: "view", label: "View" },
  { key: "create", label: "Create" },
  { key: "edit", label: "Edit" },
  { key: "delete", label: "Delete" },
  { key: "admin", label: "Admin" },
];

// Modules that do not support certain actions (shown as N/A)
const NA_ACTIONS: Record<string, PermAction[]> = {
  "Audit Logs": ["create", "edit", "delete"],
};

const MODULE_ICONS: Record<string, string> = {
  dashboard: "dashboard",
  conversations: "forum",
  "ai agents": "smart_toy",
  ai: "smart_toy",
  "flow builder": "account_tree",
  flows: "account_tree",
  integrations: "extension",
  "users management": "group",
  users: "group",
  "audit logs": "history_edu",
  audit: "history_edu",
  tickets: "confirmation_number",
  contacts: "contacts",
  reports: "bar_chart",
  campaigns: "campaign",
  channels: "hub",
  roles: "security",
};

function getModuleIcon(moduleName: string): string {
  return MODULE_ICONS[moduleName.toLowerCase()] ?? "folder";
}

// Build a per-module, per-action lookup from role permission records
function buildPermMatrix(
  permissions: RoleRecord["permissions"],
): Record<string, Record<string, boolean>> {
  const matrix: Record<string, Record<string, boolean>> = {};
  if (!permissions) return matrix;
  for (const rp of permissions) {
    const mod = rp.permission.module;
    const act = rp.permission.action.toLowerCase();
    if (!matrix[mod]) matrix[mod] = {};
    matrix[mod][act] = true;
  }
  return matrix;
}

// --- Permissions matrix for a selected role -----------------------------------

function PermissionsMatrix({
  role,
  allPermissions,
  loading,
  onRefetch,
}: {
  role: RoleRecord | null;
  allPermissions: PermissionRecord[] | null;
  loading: boolean;
  onRefetch: () => void;
}) {
  // Derive module list from the global permissions catalogue
  const modules: string[] = [];
  const seen = new Set<string>();
  if (allPermissions) {
    for (const p of allPermissions) {
      if (!seen.has(p.module)) {
        seen.add(p.module);
        modules.push(p.module);
      }
    }
  }
  modules.sort();

  const matrix = role ? buildPermMatrix(role.permissions) : {};

  // Local checkbox overrides: key = `module::action`
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function isChecked(mod: string, action: PermAction): boolean {
    const key = `${mod}::${action}`;
    if (key in overrides) return overrides[key];
    return !!(matrix[mod]?.[action]);
  }

  function handleToggle(mod: string, action: PermAction) {
    const key = `${mod}::${action}`;
    setOverrides((prev) => ({ ...prev, [key]: !isChecked(mod, action) }));
    setIsDirty(true);
    setSaveError(null);
  }

  function handleDiscard() {
    setOverrides({});
    setIsDirty(false);
    setSaveError(null);
  }

  async function handleSave() {
    if (!role || !allPermissions) return;
    setSaving(true);
    setSaveError(null);
    try {
      const permissionIds = allPermissions
        .filter((p) => isChecked(p.module, p.action.toLowerCase() as PermAction))
        .map((p) => p.id);
      await updateRole(role.id, { permissionIds });
      setOverrides({});
      setIsDirty(false);
      onRefetch();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Error al guardar los cambios");
    } finally {
      setSaving(false);
    }
  }

  const selectedRoleName = role?.name ?? "—";

  return (
    <>
      {/* Matrix card */}
      <div className="col-span-9 bg-white border border-[var(--color-outline-variant)] rounded-xl overflow-hidden shadow-sm">
        {/* Card header */}
        <div className="p-6 border-b border-[var(--color-outline-variant)] flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-on-surface)]">
              Editing: {selectedRoleName}
            </h2>
            <p className="text-sm text-[var(--color-on-surface-variant)] mt-0.5">
              Permissions for this role apply globally across all tenants.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[var(--color-secondary)]" />
              <span className="text-xs font-medium text-[var(--color-on-surface-variant)]">
                Enabled
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[var(--color-outline-variant)]" />
              <span className="text-xs font-medium text-[var(--color-on-surface-variant)]">
                Disabled
              </span>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : modules.length === 0 ? (
            <div className="py-16 text-center text-sm text-[var(--color-on-surface-variant)]">
              No permissions available.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--color-surface-container-low)]">
                  <th className="p-5 text-xs font-bold uppercase tracking-wider text-[var(--color-on-surface-variant)] w-1/3 border-b border-[var(--color-outline-variant)]">
                    Module / Resource
                  </th>
                  {ACTION_LABELS.map(({ key, label }) => (
                    <th
                      key={key}
                      className="p-5 text-xs font-bold uppercase tracking-wider text-[var(--color-on-surface-variant)] text-center border-b border-[var(--color-outline-variant)]"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {modules.map((mod) => {
                  const naActions = NA_ACTIONS[mod] ?? [];
                  return (
                    <tr
                      key={mod}
                      className="hover:bg-[var(--color-surface-container-lowest)] transition-colors border-b border-[var(--color-outline-variant)] last:border-b-0"
                    >
                      <td className="p-5">
                        <div className="flex items-center gap-3">
                          <span className="material-symbols-outlined text-[var(--color-outline)] text-xl">
                            {getModuleIcon(mod)}
                          </span>
                          <span className="font-semibold text-sm text-[var(--color-on-surface)]">
                            {mod}
                          </span>
                        </div>
                      </td>
                      {ACTION_LABELS.map(({ key }) => (
                        <td key={key} className="p-5 text-center">
                          {naActions.includes(key) ? (
                            <span className="text-[var(--color-outline)] italic text-xs">N/A</span>
                          ) : (
                            <input
                              type="checkbox"
                              checked={isChecked(mod, key)}
                              onChange={() => handleToggle(mod, key)}
                              className="rounded border-[var(--color-outline-variant)] text-[var(--color-secondary)] focus:ring-[var(--color-secondary)] w-4 h-4 cursor-pointer"
                            />
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Card footer */}
        <div className="p-5 bg-[var(--color-surface-container-low)] border-t border-[var(--color-outline-variant)] flex items-center justify-between">
          <p className="text-xs text-[var(--color-on-surface-variant)]">
            Last modified by admin@bheex.ai on{" "}
            {role ? formatDate(role.createdAt) : "—"}
          </p>
          <button
            onClick={onRefetch}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--color-on-surface-variant)] border border-[var(--color-outline-variant)] rounded-lg hover:bg-[var(--color-surface-container)] transition-colors"
          >
            <RefreshCcw className="size-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Floating save bar */}
      <div
        className={[
          "fixed bottom-8 left-1/2 -translate-x-1/2",
          "bg-[var(--color-primary-container)] text-white",
          "px-8 py-4 rounded-full shadow-2xl",
          "flex items-center gap-8 border border-[var(--color-outline)] z-[100]",
          "transition-transform duration-300",
          isDirty || saving ? "translate-y-0" : "translate-y-40",
        ].join(" ")}
      >
        <div className="flex items-center gap-3">
          {saving ? (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          ) : saveError ? (
            <span className="w-2 h-2 rounded-full bg-red-400" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-[var(--color-secondary)] animate-pulse" />
          )}
          <p className="text-xs font-bold">
            {saving ? "Guardando..." : saveError ? saveError : "Cambios sin guardar"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDiscard}
            disabled={saving}
            className="text-xs font-bold text-white/80 hover:text-white transition-colors disabled:opacity-40"
          >
            Descartar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-[var(--color-secondary)] text-white px-5 py-2 rounded-full font-bold text-xs hover:brightness-110 transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {saving && <span className="w-3 h-3 rounded-full border-2 border-white/30 border-t-white animate-spin inline-block" />}
            Guardar cambios
          </button>
        </div>
      </div>
    </>
  );
}

// --- Role selector list -------------------------------------------------------

function RoleSelectorPanel({
  roles,
  loading,
  error,
  selectedId,
  onSelect,
}: {
  roles: RoleRecord[] | null;
  loading: boolean;
  error: string | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="col-span-3 bg-white border border-[var(--color-outline-variant)] rounded-xl overflow-hidden">
      {/* Panel header */}
      <div className="p-4 border-b border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)]">
        <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">Platform Roles</h3>
      </div>

      {error && (
        <div className="p-4">
          <Alert variant="error">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}

      <div className="flex flex-col divide-y divide-[var(--color-outline-variant)]">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-5 flex items-center justify-between">
              <div className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-4 w-4" />
            </div>
          ))
        ) : !roles || roles.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--color-on-surface-variant)]">
            No roles configured.
          </div>
        ) : (
          roles.map((role) => {
            const isActive = role.id === selectedId;
            return (
              <button
                key={role.id}
                onClick={() => onSelect(role.id)}
                className={[
                  "flex items-center justify-between p-5 text-left border-l-4 transition-colors w-full",
                  isActive
                    ? "border-[var(--color-secondary)] bg-[var(--color-secondary)]/5"
                    : "border-transparent hover:bg-[var(--color-surface-container-low)]",
                ].join(" ")}
              >
                <div className="min-w-0">
                  <p
                    className={[
                      "text-sm font-bold truncate",
                      isActive
                        ? "text-[var(--color-secondary)]"
                        : "text-[var(--color-on-surface)]",
                    ].join(" ")}
                  >
                    {role.name}
                  </p>
                  {role.description && (
                    <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5 truncate">
                      {role.description}
                    </p>
                  )}
                  <div className="mt-1.5 flex items-center gap-2">
                    <Badge
                      variant={role.isSystem ? "info" : "secondary"}
                      className="text-[10px] px-1.5 py-0"
                    >
                      {role.isSystem ? "Sistema" : "Tenant"}
                    </Badge>
                    <span className="text-[10px] text-[var(--color-on-surface-variant)]">
                      {role.permissions?.length ?? 0} perms
                    </span>
                  </div>
                </div>
                <span
                  className={[
                    "material-symbols-outlined text-xl flex-shrink-0 ml-2",
                    isActive
                      ? "text-[var(--color-secondary)]"
                      : "text-[var(--color-outline)]",
                  ].join(" ")}
                >
                  chevron_right
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

// --- Create Role Modal --------------------------------------------------------

function CreateRoleModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleClose() {
    if (saving) return;
    setName("");
    setDescription("");
    setError(null);
    onClose();
  }

  async function handleSubmit() {
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createRole({ name: name.trim(), description: description.trim() || undefined });
      setName("");
      setDescription("");
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear el rol");
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-[480px] mx-4 overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--color-outline-variant)] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[var(--color-on-surface)]">Create New Role</h2>
            <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">
              Define a new access control role for platform users.
            </p>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] transition-colors"
            aria-label="Cerrar"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); void handleSubmit(); }}>
          <div className="px-6 py-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wider mb-1.5">
                Role Name <span className="text-[var(--color-error)]">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Support Agent, Billing Admin..."
                required
                autoFocus
                className="w-full h-10 px-3 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] text-sm text-[var(--color-on-surface)] placeholder-[var(--color-outline)] focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary)] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wider mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what this role can do..."
                className="w-full px-3 py-2.5 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] text-sm text-[var(--color-on-surface)] placeholder-[var(--color-outline)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary)] focus:border-transparent"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-red-50 border border-red-200">
                <span className="material-symbols-outlined text-[16px] text-red-600">error</span>
                <p className="text-xs text-red-700 font-medium">{error}</p>
              </div>
            )}

            <p className="text-xs text-[var(--color-on-surface-variant)]">
              You can assign permissions to this role after creating it.
            </p>
          </div>

          <div className="px-6 py-4 bg-[var(--color-surface-container-low)] border-t border-[var(--color-outline-variant)] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container)] rounded-lg transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="px-5 py-2 bg-[var(--color-secondary)] text-white text-sm font-bold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving && (
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin inline-block" />
              )}
              Create Role
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- Main view ----------------------------------------------------------------

export function RolesView() {
  const rolesLoader = useCallback(() => listRoles(), []);
  const permissionsLoader = useCallback(() => listPermissions(), []);

  const rolesResource = useApiResource(rolesLoader);
  const permissionsResource = useApiResource(permissionsLoader);

  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [createRoleOpen, setCreateRoleOpen] = useState(false);

  const roles = rolesResource.data;
  // Auto-select first role when none is explicitly chosen
  const effectiveSelectedId =
    selectedRoleId ?? (roles && roles.length > 0 ? roles[0].id : null);

  const selectedRole = roles?.find((r) => r.id === effectiveSelectedId) ?? null;

  return (
    <>
      {/* Page header */}
      <div className="mb-8 flex items-end justify-between">
        <div>
          <nav className="flex items-center text-xs text-[var(--color-on-surface-variant)] mb-1 gap-2">
            <span className="hover:text-[var(--color-secondary)] cursor-pointer transition-colors">
              Administration
            </span>
            <span>/</span>
            <span className="text-[var(--color-on-surface)] font-semibold">
              Roles &amp; Permissions
            </span>
          </nav>
          <h1 className="text-2xl font-bold text-[var(--color-on-surface)] tracking-tight">
            Roles &amp; Permissions
          </h1>
          <p className="text-sm text-[var(--color-on-surface-variant)] mt-1">
            Define access control and granular module visibility for platform users.
          </p>
        </div>
        <button
          onClick={() => setCreateRoleOpen(true)}
          className="flex items-center gap-2 bg-[var(--color-secondary)] text-white px-5 py-3 rounded-lg text-sm font-semibold shadow-sm hover:bg-[var(--color-secondary-container)] transition-colors"
        >
          <Plus className="size-4" />
          Create New Role
        </button>
      </div>

      {/* Two-column grid */}
      <div className="grid grid-cols-12 gap-6 items-start">
        <RoleSelectorPanel
          roles={rolesResource.data}
          loading={rolesResource.loading}
          error={rolesResource.error}
          selectedId={effectiveSelectedId}
          onSelect={setSelectedRoleId}
        />

        <PermissionsMatrix
          role={selectedRole}
          allPermissions={permissionsResource.data}
          loading={rolesResource.loading || permissionsResource.loading}
          onRefetch={rolesResource.refetch}
        />
      </div>

      <CreateRoleModal
        open={createRoleOpen}
        onClose={() => setCreateRoleOpen(false)}
        onCreated={rolesResource.refetch}
      />
    </>
  );
}