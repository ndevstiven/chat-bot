"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { LogOut } from "lucide-react";
import {
  filterNavigationByPermissions,
  navigationGroups,
} from "@/lib/navigation";
import { clearAuthSession, type StoredUser } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase();
}

function isActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function Sidebar({ user }: { user: StoredUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  const logout = useCallback(() => {
    clearAuthSession();
    router.replace("/login");
  }, [router]);

  const visibleGroups = useMemo(
    () => filterNavigationByPermissions(navigationGroups, user?.permissions ?? []),
    [user?.permissions]
  );

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col lg:flex",
        "transition-[width] duration-200 ease-in-out",
        "bg-[var(--color-sidebar-bg)] border-r border-[var(--color-sidebar-border)]",
        "overflow-hidden",
        collapsed ? "w-[52px]" : "w-[280px]"
      )}
    >
      {/* Branding */}
      <div
        className={cn(
          "flex h-[64px] shrink-0 items-center border-b border-[var(--color-sidebar-border)]",
          collapsed ? "justify-center px-2" : "px-4 gap-3"
        )}
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary-container)]">
          <span className="material-symbols-outlined text-[var(--color-on-primary-container)] text-[20px]">
            hexagon
          </span>
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--color-on-surface)] tracking-tight leading-none">
              BHEEX AI
            </p>
            <p className="text-[10px] text-[var(--color-on-surface-variant)] uppercase tracking-widest mt-0.5">
              Customer Ops Hub
            </p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav
        className="flex-1 overflow-y-auto overflow-x-hidden py-3"
        aria-label="Navegacion principal"
      >
        {visibleGroups.map((group) => (
          <div key={group.label} className="mb-4">
            {!collapsed && (
              <p className="mb-1 px-4 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-outline)]">
                {group.label}
              </p>
            )}
            {collapsed && (
              <div
                className="mb-1 mx-auto h-px w-6 bg-[var(--color-sidebar-border)]"
                aria-hidden="true"
              />
            )}
            <ul className="space-y-0.5 px-2" role="list">
              {group.items.map((item) => {
                const active = isActive(item.href, pathname);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-label={collapsed ? item.title : undefined}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.title : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                        "transition-colors duration-100 outline-none",
                        "focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-1",
                        collapsed ? "justify-center" : "",
                        active
                          ? "bg-[var(--color-sidebar-active-bg)] text-[var(--color-sidebar-active-text)] border-r-2 border-[var(--color-secondary)] font-bold"
                          : "text-[var(--color-sidebar-fg-muted)] hover:bg-[var(--color-sidebar-hover)] hover:text-[var(--color-on-surface)]"
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          active
                            ? "text-[var(--color-sidebar-active-text)]"
                            : "text-[var(--color-sidebar-fg-muted)]"
                        )}
                        aria-hidden="true"
                      />
                      {!collapsed && (
                        <span className="truncate leading-tight text-[13px]">{item.title}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User area */}
      <div className="shrink-0 border-t border-[var(--color-sidebar-border)] px-3 py-3">
        {collapsed ? (
          <button
            onClick={logout}
            title="Cerrar sesion"
            aria-label="Cerrar sesion"
            className="flex w-full items-center justify-center rounded-lg p-2 text-[var(--color-sidebar-fg-muted)] hover:bg-[var(--color-sidebar-hover)] hover:text-[var(--color-on-surface)] transition-colors"
          >
            <div className="flex size-7 items-center justify-center rounded-full bg-[var(--color-secondary)] text-[10px] font-bold text-white">
              {user ? getInitials(user.fullName) : "?"}
            </div>
          </button>
        ) : (
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-[var(--color-sidebar-hover)] transition-colors cursor-pointer">
            <div
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-secondary)] text-[11px] font-bold text-white"
              aria-hidden="true"
            >
              {user ? getInitials(user.fullName) : "?"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-[var(--color-on-surface)] leading-tight">
                {user?.fullName ?? "Usuario"}
              </p>
              <p className="truncate text-[10px] text-[var(--color-on-surface-variant)] leading-tight uppercase">
                Online
              </p>
            </div>
            <button
              onClick={logout}
              title="Cerrar sesion"
              aria-label="Cerrar sesion"
              className="shrink-0 rounded p-1 text-[var(--color-outline)] hover:text-[var(--color-on-surface)] transition-colors"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed((prev) => !prev)}
        className={cn(
          "absolute top-[3.5rem] z-10 -right-2.5",
          "flex size-5 items-center justify-center",
          "rounded-full border border-[var(--color-sidebar-border)] bg-[var(--color-sidebar-bg)] shadow-sm",
          "text-[var(--color-outline)] hover:text-[var(--color-on-surface)] transition-colors"
        )}
        aria-label={collapsed ? "Expandir sidebar" : "Colapsar sidebar"}
      >
        <span className="material-symbols-outlined text-[12px]">
          {collapsed ? "chevron_right" : "chevron_left"}
        </span>
      </button>
    </aside>
  );
}
