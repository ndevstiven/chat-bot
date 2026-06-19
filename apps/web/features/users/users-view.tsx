"use client";

import { useCallback, useMemo, useState } from "react";
import { Plus, UserCircle, UserX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { PageHeader } from "@/components/ui/shell-section";
import { useApiResource } from "@/hooks/use-api-resource";
import { listUsers, type UserRecord } from "@/lib/api-client";

// ── Status badge config ───────────────────────────────────────────────────────

type UserStatus = "ACTIVE" | "DISABLED" | "LOCKED" | "INVITED";

function userStatusVariant(status: string): NonNullable<BadgeProps["variant"]> {
  switch (status as UserStatus) {
    case "ACTIVE":   return "success";
    case "INVITED":  return "info";
    case "DISABLED": return "secondary";
    case "LOCKED":   return "destructive";
    default:         return "secondary";
  }
}

const USER_STATUS_LABELS: Record<string, string> = {
  ACTIVE:   "Activo",
  INVITED:  "Invitado",
  DISABLED: "Deshabilitado",
  LOCKED:   "Bloqueado",
};

const STATUS_FILTERS = [
  { value: "",         label: "Todos" },
  { value: "ACTIVE",   label: "Activos" },
  { value: "INVITED",  label: "Invitados" },
  { value: "DISABLED", label: "Deshabilitados" },
  { value: "LOCKED",   label: "Bloqueados" },
];

// ── Columns ───────────────────────────────────────────────────────────────────

const COLUMNS: ColumnDef<UserRecord>[] = [
  {
    key: "fullName",
    label: "Nombre",
    render: (row) => (
      <div className="flex items-center gap-2.5">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[10px] font-bold text-[var(--color-primary)]">
          {row.fullName.split(" ").slice(0, 2).map((p) => p[0] ?? "").join("").toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-medium text-slate-900">{row.fullName}</p>
          <p className="text-xs text-[var(--color-muted-foreground)]">{row.email}</p>
        </div>
      </div>
    ),
  },
  {
    key: "status",
    label: "Estado",
    render: (row) => (
      <Badge variant={userStatusVariant(row.status)}>
        {USER_STATUS_LABELS[row.status] ?? row.status}
      </Badge>
    ),
  },
  {
    key: "roles",
    label: "Roles",
    render: (row) => (
      <div className="flex flex-wrap gap-1">
        {row.roles?.map((r) => (
          <Badge key={r.id} variant="secondary">{r.name}</Badge>
        )) ?? <span className="text-xs text-[var(--color-muted-foreground)]">Sin rol</span>}
      </div>
    ),
  },
  {
    key: "mfaEnabled",
    label: "MFA",
    render: (row) => (
      <span className={row.mfaEnabled ? "text-xs font-medium text-emerald-600" : "text-xs text-slate-400"}>
        {row.mfaEnabled ? "Activo" : "Inactivo"}
      </span>
    ),
  },
  {
    key: "createdAt",
    label: "Creado",
    render: (row) => (
      <span className="text-xs text-[var(--color-muted-foreground)]">
        {new Intl.DateTimeFormat("es-PY", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(row.createdAt))}
      </span>
    ),
  },
];

// ── View ──────────────────────────────────────────────────────────────────────

export function UsersView() {
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const loader = useCallback(
    () => listUsers({ status: statusFilter || undefined }),
    [statusFilter]
  );

  const { data, loading, error, errorCode, refetch } = useApiResource(loader);

  const rows = useMemo<UserRecord[]>(() => {
    const base = Array.isArray(data) ? data : (data as { data?: UserRecord[] } | null)?.data ?? [];
    if (!search) return base;
    const q = search.toLowerCase();
    return base.filter(
      (u) => u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [data, search]);

  return (
    <>
      <PageHeader
        eyebrow="ADMINISTRACION"
        title="Usuarios"
        description="Agentes, supervisores y administradores del tenant"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <UserX className="size-3.5" aria-hidden="true" />
              Invitar usuario
            </Button>
            <Button size="sm">
              <Plus className="size-3.5" aria-hidden="true" />
              Crear usuario
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre o correo..."
          aria-label="Buscar usuario"
          className="h-9 w-60 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm placeholder:text-[var(--color-muted-foreground)] focus:border-[var(--color-ring)] focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)]"
        />
        <div>
          <label htmlFor="user-status" className="sr-only">Estado</label>
          <select
            id="user-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-foreground)] focus:border-[var(--color-ring)] focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)]"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s.value} value={s.value}>Estado: {s.label}</option>
            ))}
          </select>
        </div>
      </div>

      {error && !loading && (
        <ErrorState code={errorCode ?? "unknown"} description={error} onRetry={refetch} className="py-12" />
      )}

      {!error && (
        <DataTable
          columns={COLUMNS}
          data={rows}
          loading={loading}
          emptyState={
            <EmptyState
              icon={UserCircle}
              title="Sin usuarios"
              description="No hay usuarios que coincidan con los filtros. Invita o crea uno nuevo."
              action={{ label: "Invitar usuario", onClick: () => {} }}
            />
          }
        />
      )}
    </>
  );
}
