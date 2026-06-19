"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { useAuthSession } from "@/hooks/use-auth-session";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { token, user, loading } = useAuthSession();

  useEffect(() => {
    if (!loading && !token) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, pathname, router, token]);

  // Loading / not authenticated: show a minimal non-blocking screen.
  // Never a blank screen (HU-P3-017).
  if (loading || !token) {
    return (
      <main
        className="grid min-h-screen place-items-center bg-[var(--color-background)] px-4"
        aria-live="polite"
        aria-label="Validando sesion"
      >
        <div className="flex items-center gap-2.5 rounded-lg border border-[var(--color-border)] bg-white px-4 py-3 text-sm text-[var(--color-muted-foreground)] shadow-[var(--shadow-sm)]">
          <span
            className="inline-block size-4 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent"
            aria-hidden="true"
          />
          Validando sesion…
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--color-background)]">
      <Sidebar user={user} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={user} />
        <main
          id="main-content"
          className="flex-1 px-4 py-5 lg:px-6 lg:py-6"
          tabIndex={-1}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
