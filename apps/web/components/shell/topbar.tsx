"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ChevronDown,
  MessageSquare,
  Search,
  Ticket,
  User,
  Wifi,
  WifiOff,
} from "lucide-react";
import { navigationGroups } from "@/lib/navigation";
import { clearAuthSession, type StoredUser } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { searchGlobal, type SearchResultRecord } from "@/lib/api-client";

// ── helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase();
}

function getSectionLabel(pathname: string): string {
  for (const group of navigationGroups) {
    for (const item of group.items) {
      if (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)) {
        return item.title;
      }
    }
  }
  return "Dashboard";
}

// ── sub-components ────────────────────────────────────────────────────────────

const TYPE_META: Record<SearchResultRecord["type"], { label: string; Icon: React.ElementType }> = {
  contact: { label: "Contactos", Icon: User },
  conversation: { label: "Conversaciones", Icon: MessageSquare },
  ticket: { label: "Tickets", Icon: Ticket },
};

function GlobalSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [results, setResults] = useState<SearchResultRecord[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Keyboard shortcut: Cmd/Ctrl + K
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function onPointer(e: PointerEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setValue(q);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (q.trim().length < 2) { setResults([]); setOpen(false); return; }
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await searchGlobal(q.trim());
        setResults(Array.isArray(data) ? data : []);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
  }

  function handleSelect(href: string) {
    setOpen(false);
    setValue("");
    setResults([]);
    router.push(href);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") { setOpen(false); inputRef.current?.blur(); }
    if (e.key === "Enter" && results.length > 0) handleSelect(results[0].href);
  }

  // Group by type in display order
  const grouped: Record<SearchResultRecord["type"], SearchResultRecord[]> = {
    conversation: [], contact: [], ticket: [],
  };
  for (const r of results) grouped[r.type].push(r);

  return (
    <div ref={wrapperRef} className="relative hidden md:block">
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
        aria-hidden="true"
      />
      {loading && (
        <div className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 animate-spin rounded-full border-2 border-slate-300 border-t-[var(--color-primary)]" />
      )}
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => results.length > 0 && setOpen(true)}
        placeholder="Buscar... (Cmd K)"
        aria-label="Busqueda global"
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "h-8 w-56 rounded-md border border-[var(--color-border)] bg-[var(--color-muted)]",
          "pl-8 pr-3 text-xs text-[var(--color-foreground)]",
          "placeholder:text-[var(--color-muted-foreground)]",
          "outline-none transition-colors",
          "focus:w-72 focus:border-[var(--color-ring)] focus:bg-white focus:ring-1 focus:ring-[var(--color-ring)]",
          "duration-200"
        )}
      />
      {open && results.length > 0 && (
        <div
          role="listbox"
          aria-label="Resultados de busqueda"
          className={cn(
            "absolute left-0 top-full z-50 mt-1.5 w-80 rounded-lg border border-[var(--color-border)] bg-white py-1",
            "shadow-[var(--shadow-md)] max-h-80 overflow-y-auto"
          )}
        >
          {(["conversation", "contact", "ticket"] as const).map((type) => {
            const items = grouped[type];
            if (!items.length) return null;
            const { label, Icon } = TYPE_META[type];
            return (
              <div key={type}>
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">{label}</p>
                {items.map(r => (
                  <button
                    key={r.id}
                    role="option"
                    aria-selected={false}
                    onClick={() => handleSelect(r.href)}
                    className="flex w-full items-start gap-2.5 px-3 py-2 text-left hover:bg-[var(--color-muted)] transition-colors"
                  >
                    <Icon className="mt-0.5 size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{r.title}</p>
                      <p className="text-xs text-slate-500 truncate">{r.subtitle}</p>
                    </div>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}
      {open && value.trim().length >= 2 && results.length === 0 && !loading && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-72 rounded-lg border border-[var(--color-border)] bg-white py-4 text-center shadow-[var(--shadow-md)]">
          <p className="text-xs text-slate-500">Sin resultados para "{value}"</p>
        </div>
      )}
    </div>
  );
}

/** Channel health indicator */
function ChannelHealth({ online }: { online: boolean }) {
  return (
    <div
      className="flex items-center gap-1.5"
      title={online ? "Canales operativos" : "Canales con errores"}
      aria-label={online ? "Canales operativos" : "Canales con errores"}
    >
      {online ? (
        <Wifi className="size-4 text-emerald-500" aria-hidden="true" />
      ) : (
        <WifiOff className="size-4 text-red-400" aria-hidden="true" />
      )}
      <span className={cn("text-xs font-medium hidden lg:block", online ? "text-emerald-600" : "text-red-500")}>
        {online ? "Online" : "Degradado"}
      </span>
    </div>
  );
}

/** SLA / queue indicator */
function QueueIndicator({ waiting }: { waiting: number }) {
  const urgent = waiting > 10;
  return (
    <div
      className={cn(
        "hidden items-center gap-1.5 rounded-md px-2 py-1 lg:flex",
        urgent ? "bg-amber-50" : "bg-[var(--color-muted)]"
      )}
      title={`${waiting} conversaciones esperando`}
      aria-label={`${waiting} conversaciones esperando`}
    >
      <span
        className={cn(
          "text-xs font-semibold tabular-nums",
          urgent ? "text-amber-700" : "text-slate-600"
        )}
      >
        {waiting}
      </span>
      <span className={cn("text-xs", urgent ? "text-amber-600" : "text-slate-500")}>
        en cola
      </span>
    </div>
  );
}

/** Notification bell with badge */
function NotificationBell({ count }: { count: number }) {
  return (
    <button
      className="relative flex h-8 w-8 items-center justify-center rounded-md text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)] transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:outline-none"
      aria-label={`Notificaciones${count > 0 ? ` — ${count} sin leer` : ""}`}
      title="Notificaciones"
    >
      <Bell className="size-4" aria-hidden="true" />
      {count > 0 && (
        <span
          className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-[var(--color-primary)] text-[9px] font-bold text-white"
          aria-hidden="true"
        >
          {count > 9 ? "9+" : count}
        </span>
      )}
    </button>
  );
}

/** Tenant selector — single-tenant shows just a label, multi-tenant shows a dropdown */
function TenantSelector({
  tenantName,
  tenants,
}: {
  tenantName: string;
  tenants?: Array<{ id: string; name: string }>;
}) {
  const [open, setOpen] = useState(false);
  const hasMultiple = tenants && tenants.length > 1;

  if (!hasMultiple) {
    return (
      <div className="flex items-center gap-1.5">
        <Building2 className="size-3.5 text-slate-400" aria-hidden="true" />
        <span className="max-w-[120px] truncate text-xs font-medium text-slate-600">
          {tenantName}
        </span>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-[var(--color-muted)] transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:outline-none"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Seleccionar empresa"
      >
        <Building2 className="size-3.5 text-slate-400" aria-hidden="true" />
        <span className="max-w-[100px] truncate">{tenantName}</span>
        <ChevronDown className="size-3 text-slate-400" aria-hidden="true" />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Empresas disponibles"
          className={cn(
            "absolute left-0 top-full z-[var(--z-dropdown)] mt-1",
            "min-w-[160px] rounded-lg border border-[var(--color-border)] bg-white py-1",
            "shadow-[var(--shadow-md)]"
          )}
        >
          {tenants.map((t) => (
            <li
              key={t.id}
              role="option"
              aria-selected={t.name === tenantName}
              className="cursor-pointer px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-[var(--color-muted)] transition-colors"
              onClick={() => setOpen(false)}
            >
              {t.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface TopbarProps {
  user: StoredUser | null;
}

export function Topbar({ user }: TopbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const sectionLabel = getSectionLabel(pathname);

  const logout = useCallback(() => {
    clearAuthSession();
    router.replace("/login");
  }, [router]);

  // These values will be populated by real data once API endpoints exist (HU-P3-005).
  // Until then, degrade gracefully.
  const channelOnline = true; // placeholder
  const queueWaiting = 0;     // placeholder
  const notifCount = 0;       // placeholder

  return (
    <header
      className="sticky top-0 z-30 flex h-[52px] items-center gap-3 border-b border-[var(--color-topbar-border)] bg-[var(--color-topbar-bg)] px-4 lg:px-5"
      role="banner"
    >
      {/* Left: breadcrumb / section */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="hidden text-xs text-slate-400 lg:block" aria-hidden="true">
          Avyro
        </span>
        <span className="hidden text-xs text-slate-300 lg:block" aria-hidden="true">
          /
        </span>
        <h1 className="truncate text-sm font-semibold text-slate-800">
          {sectionLabel}
        </h1>
      </div>

      {/* Center: search */}
      <GlobalSearch />

      {/* Right: indicators + user */}
      <div className="flex items-center gap-2" role="group" aria-label="Acciones de topbar">
        {/* Tenant */}
        <TenantSelector
          tenantName={
            // Tenant name not yet in StoredUser; use email domain as fallback until HU-P1-002
            user?.email?.split("@")[1]?.split(".")[0] ?? "Empresa"
          }
        />

        <div className="h-4 w-px bg-slate-200" role="separator" aria-hidden="true" />

        {/* Channel health */}
        <ChannelHealth online={channelOnline} />

        {/* Queue */}
        <QueueIndicator waiting={queueWaiting} />

        <div className="h-4 w-px bg-slate-200" role="separator" aria-hidden="true" />

        {/* Notifications */}
        <NotificationBell count={notifCount} />

        <div className="h-4 w-px bg-slate-200" role="separator" aria-hidden="true" />

        {/* User chip */}
        <div className="flex items-center gap-2">
          <div
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-[10px] font-bold text-white"
            aria-hidden="true"
          >
            {user ? getInitials(user.fullName) : "?"}
          </div>
          <span className="hidden max-w-[120px] truncate text-sm font-medium text-slate-700 xl:block">
            {user?.fullName ?? "Usuario"}
          </span>
          <Button
            onClick={logout}
            variant="ghost"
            size="icon-sm"
            title="Cerrar sesion"
            aria-label="Cerrar sesion"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </Button>
        </div>
      </div>
    </header>
  );
}
