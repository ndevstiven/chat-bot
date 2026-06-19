"use client";

import { useCallback, useEffect, useState } from "react";
import { listTenants, type TenantRecord } from "@/lib/api-client";

const STORAGE_KEY = "avyro.activeTenantId";

type TenantState = {
  activeTenant: TenantRecord | null;
  tenants: TenantRecord[];
  loading: boolean;
  error: string | null;
  switchTenant: (tenantId: string) => void;
};

/**
 * Hook for multi-tenant selection (HU-P3-004).
 *
 * Loads available tenants from the API. If the endpoint is not yet built
 * (Persona 1 builds HU-P1-001), the hook degrades gracefully:
 *   - API error → tenants = [] and activeTenant stays null.
 * The topbar only shows the selector when tenants.length > 1.
 *
 * Persists selected tenantId in localStorage across page refreshes.
 */
export function useTenant(userTenantId?: string): TenantState {
  const [tenants, setTenants]           = useState<TenantRecord[]>([]);
  const [activeTenant, setActiveTenant] = useState<TenantRecord | null>(null);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState<string | null>(null);

  useEffect(() => {
    if (!userTenantId) return;

    setLoading(true);
    setError(null);

    listTenants()
      .then((data) => {
        setTenants(data);
        const storedId  = window.localStorage.getItem(STORAGE_KEY);
        const preferred = data.find((t) => t.id === storedId) ?? data.find((t) => t.id === userTenantId);
        setActiveTenant(preferred ?? data[0] ?? null);
      })
      .catch(() => {
        // API not yet built — single-tenant mode from JWT claim
        setTenants([]);
        setActiveTenant(null);
        setError(null); // silent — this is expected until P1 builds the endpoint
      })
      .finally(() => setLoading(false));
  }, [userTenantId]);

  const switchTenant = useCallback(
    (tenantId: string) => {
      const found = tenants.find((t) => t.id === tenantId);
      if (!found) return;
      if (found.status === "suspended") {
        setError(`El tenant "${found.name}" esta suspendido y no puede ser seleccionado.`);
        return;
      }
      window.localStorage.setItem(STORAGE_KEY, tenantId);
      setActiveTenant(found);
      setError(null);
      // Reload the page so server components and data fetching are refreshed
      window.location.reload();
    },
    [tenants]
  );

  return { activeTenant, tenants, loading, error, switchTenant };
}
