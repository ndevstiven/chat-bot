"use client";

import { useCallback, useMemo, useState } from "react";
import { Users, Upload, Download, Plus, X, ChevronDown, MoreVertical, MessageCircle, Globe } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { useApiResource } from "@/hooks/use-api-resource";
import { createContact, listContacts, type ContactRecord } from "@/lib/api-client";

function formatDate(str: string) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(str));
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}

function getAvatarColor(id: string): string {
  const colors = [
    "bg-blue-100 text-blue-700",
    "bg-violet-100 text-violet-700",
    "bg-emerald-100 text-emerald-700",
    "bg-amber-100 text-amber-700",
    "bg-rose-100 text-rose-700",
    "bg-cyan-100 text-cyan-700",
  ];
  const idx = id.charCodeAt(0) % colors.length;
  return colors[idx];
}

function getAffinityLabel(status: string): { label: string; value: number } {
  const map: Record<string, { label: string; value: number }> = {
    active: { label: "High", value: 85 },
    inactive: { label: "Med", value: 45 },
    pending: { label: "Low", value: 20 },
  };
  return map[status?.toLowerCase()] ?? { label: "Med", value: 50 };
}

function AffinityBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 rounded-full bg-[var(--color-surface-container-high)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--color-secondary)]"
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-xs text-[var(--color-on-surface-variant)]">{label}</span>
    </div>
  );
}

type FilterChip = {
  id: string;
  label: string;
  hasDropdown?: boolean;
};

export function ContactsView() {
  const [search, setSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState<FilterChip[]>([
    { id: "verified", label: "Status: Verified" },
    { id: "affinity", label: "Affinity: High", hasDropdown: true },
    { id: "channel", label: "Channel: WhatsApp", hasDropdown: true },
  ]);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ primaryPhone: "", fullName: "", email: "" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const loader = useCallback(() => listContacts(), []);
  const { data, loading, error, refetch: reload } = useApiResource(loader);

  const rows = useMemo<ContactRecord[]>(() => {
    const source = Array.isArray(data) ? (data as ContactRecord[]) : [];
    if (!search) return source;
    const q = search.toLowerCase();
    return source.filter(
      (c) =>
        c.fullName?.toLowerCase().includes(q) || c.primaryPhone.includes(q)
    );
  }, [data, search]);

  function removeFilter(id: string) {
    setActiveFilters((prev) => prev.filter((f) => f.id !== id));
  }

  function clearAllFilters() {
    setActiveFilters([]);
  }

  function toggleRow(id: string) {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selectedRows.size === rows.length && rows.length > 0) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(rows.map((r) => r.id)));
    }
  }

  const allSelected = rows.length > 0 && selectedRows.size === rows.length;
  const someSelected = selectedRows.size > 0 && !allSelected;

  async function handleCreateContact() {
    if (!createForm.primaryPhone.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      await createContact({
        primaryPhone: createForm.primaryPhone.trim(),
        fullName: createForm.fullName.trim() || undefined,
        email: createForm.email.trim() || undefined,
      });
      setCreateOpen(false);
      setCreateForm({ primaryPhone: "", fullName: "", email: "" });
      reload();
    } catch (e: any) {
      setCreateError(e.message ?? "Error al crear el contacto");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--color-on-surface)] leading-tight">
            Contacts Directory
          </h2>
          <p className="mt-1 text-sm text-[var(--color-on-surface-variant)]">
            Manage and monitor customer identities and product interactions.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-outline-variant)] bg-white px-3 py-2 text-sm font-medium text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors">
            <Upload size={15} />
            Import CSV
          </button>
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-outline-variant)] bg-white px-3 py-2 text-sm font-medium text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors">
            <Download size={15} />
            Export
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-secondary)] px-3 py-2 text-sm font-medium text-white hover:opacity-90 transition-colors"
          >
            <Plus size={15} />
            Create Contact
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
          Quick Filters
        </span>
        <div className="w-px h-4 bg-[var(--color-outline-variant)]" />
        <div className="flex items-center gap-2 flex-wrap flex-1">
          {activeFilters.map((filter) => (
            <span
              key={filter.id}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-3 py-1 text-xs font-medium text-[var(--color-on-surface)]"
            >
              {filter.label}
              {filter.hasDropdown && (
                <ChevronDown size={12} className="text-[var(--color-on-surface-variant)] ml-0.5" />
              )}
              <button
                onClick={() => removeFilter(filter.id)}
                className="ml-1 rounded-full hover:bg-[var(--color-surface-container-high)] p-0.5 transition-colors"
                aria-label={`Remove ${filter.label} filter`}
              >
                <X size={11} />
              </button>
            </span>
          ))}
          <button className="text-xs font-medium text-[var(--color-secondary)] hover:underline px-1">
            + Add Filter
          </button>
        </div>
        {activeFilters.length > 0 && (
          <button
            onClick={clearAllFilters}
            className="text-xs text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] ml-auto transition-colors"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Search */}
      <div className="-mt-2">
        <label htmlFor="contacts-search" className="sr-only">
          Search contact
        </label>
        <input
          id="contacts-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or phone..."
          className="block w-full max-w-sm rounded-lg border border-[var(--color-outline-variant)] bg-white px-3 py-2 text-sm text-[var(--color-on-surface)] placeholder:text-[var(--color-on-surface-variant)] focus:border-[var(--color-secondary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-secondary)]"
        />
      </div>

      {error && (
        <Alert variant="warning">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Data Table */}
      <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)]">
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected;
                  }}
                  onChange={toggleAll}
                  className="rounded border-[var(--color-outline-variant)] accent-[var(--color-secondary)]"
                  aria-label="Select all rows"
                />
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                Name & ID
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                ID Document
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                Phone
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                Channel
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--color-on-surface-variant)]">
                Affinity
              </th>
              <th className="w-10 px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-sm text-[var(--color-on-surface-variant)]">
                  <div className="flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined animate-spin text-[var(--color-secondary)] text-lg">
                      progress_activity
                    </span>
                    Loading contacts...
                  </div>
                </td>
              </tr>
            )}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12">
                  <div className="flex flex-col items-center gap-3 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-container)]">
                      <Users size={22} className="text-[var(--color-on-surface-variant)]" />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--color-on-surface)]">No contacts found</p>
                      <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">
                        No contacts matched your search or filter criteria.
                      </p>
                    </div>
                  </div>
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((row) => {
                const initials = getInitials(row.fullName || "?");
                const avatarColor = getAvatarColor(row.id);
                const affinity = getAffinityLabel(row.status);
                const shortId = `USR-${row.id.slice(0, 5).toUpperCase()}-LX`;
                const docId = `DNI-${row.id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
                const isWhatsApp = row.primaryPhone.startsWith("+");
                const isSelected = selectedRows.has(row.id);

                return (
                  <tr
                    key={row.id}
                    className={`border-b border-[var(--color-outline-variant)] last:border-0 transition-colors hover:bg-[var(--color-surface-container-lowest)] ${
                      isSelected ? "bg-blue-50/60" : ""
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleRow(row.id)}
                        className="rounded border-[var(--color-outline-variant)] accent-[var(--color-secondary)]"
                        aria-label={`Select ${row.fullName}`}
                      />
                    </td>

                    {/* Name & ID */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatarColor}`}
                        >
                          {initials}
                        </div>
                        <div>
                          <p className="font-medium text-[var(--color-on-surface)] leading-tight">
                            {row.fullName || "—"}
                          </p>
                          <p className="text-xs text-[var(--color-on-surface-variant)] font-mono mt-0.5">
                            {shortId}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* ID Document */}
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-[var(--color-on-surface-variant)] bg-[var(--color-surface-container)] px-2 py-0.5 rounded">
                        {docId}
                      </span>
                    </td>

                    {/* Phone */}
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm text-[var(--color-on-surface)]">
                        {row.primaryPhone}
                      </span>
                    </td>

                    {/* Channel */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {isWhatsApp ? (
                          <>
                            <MessageCircle size={14} className="text-emerald-600" />
                            <span className="text-xs text-[var(--color-on-surface-variant)]">WhatsApp</span>
                          </>
                        ) : (
                          <>
                            <Globe size={14} className="text-[var(--color-secondary)]" />
                            <span className="text-xs text-[var(--color-on-surface-variant)]">Web</span>
                          </>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      {row.verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-surface-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-on-surface-variant)] border border-[var(--color-outline-variant)]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-outline)]" />
                          Unverified
                        </span>
                      )}
                    </td>

                    {/* Affinity */}
                    <td className="px-4 py-3">
                      <AffinityBar value={affinity.value} label={affinity.label} />
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right">
                      <button
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container)] transition-colors"
                        aria-label="More actions"
                      >
                        <MoreVertical size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>

        {/* Table footer */}
        {!loading && rows.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--color-outline-variant)] bg-[var(--color-surface-container-lowest)]">
            <p className="text-xs text-[var(--color-on-surface-variant)]">
              {selectedRows.size > 0
                ? `${selectedRows.size} of ${rows.length} selected`
                : `${rows.length} contact${rows.length !== 1 ? "s" : ""}`}
            </p>
            <div className="flex items-center gap-1 text-xs text-[var(--color-on-surface-variant)]">
              <span>Showing</span>
              <span className="font-medium text-[var(--color-on-surface)]">{rows.length}</span>
              <span>results</span>
            </div>
          </div>
        )}
      </div>

      {/* Create Contact Modal */}
      {createOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setCreateOpen(false)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[var(--color-outline-variant)] overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-outline-variant)]">
                <h2 className="text-base font-semibold text-[var(--color-on-surface)]">Nuevo Contacto</h2>
                <button
                  onClick={() => setCreateOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="px-6 py-5 space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide">
                    Teléfono <span className="text-[var(--color-error)]">*</span>
                  </label>
                  <input
                    type="tel"
                    value={createForm.primaryPhone}
                    onChange={(e) => setCreateForm((f) => ({ ...f, primaryPhone: e.target.value }))}
                    placeholder="+595 981 000 000"
                    className="h-9 rounded-lg border border-[var(--color-outline-variant)] px-3 text-sm focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide">
                    Nombre completo
                  </label>
                  <input
                    type="text"
                    value={createForm.fullName}
                    onChange={(e) => setCreateForm((f) => ({ ...f, fullName: e.target.value }))}
                    placeholder="Juan Pérez"
                    className="h-9 rounded-lg border border-[var(--color-outline-variant)] px-3 text-sm focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide">
                    Email
                  </label>
                  <input
                    type="email"
                    value={createForm.email}
                    onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="juan@ejemplo.com"
                    className="h-9 rounded-lg border border-[var(--color-outline-variant)] px-3 text-sm focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none"
                  />
                </div>
                {createError && (
                  <p className="text-xs text-[var(--color-error)] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {createError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)]">
                <button
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container)] rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateContact}
                  disabled={creating || !createForm.primaryPhone.trim()}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[var(--color-secondary)] text-white rounded-lg hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {creating && <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>}
                  {creating ? "Creando..." : "Crear contacto"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
