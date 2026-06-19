"use client";

import { useEffect, useState } from "react";

export type StoredUser = {
  id: string;
  tenantId: string;
  email: string;
  fullName: string;
  permissions: string[];
};

type AuthSession = {
  token: string | null;
  user: StoredUser | null;
  loading: boolean;
};

export function useAuthSession(): AuthSession {
  const [session, setSession] = useState<AuthSession>({
    token: null,
    user: null,
    loading: true,
  });

  useEffect(() => {
    // Migrate old luckdesk.* keys → avyro.* on first load (one-time migration)
    const oldToken = window.localStorage.getItem("luckdesk.accessToken");
    const oldUser  = window.localStorage.getItem("luckdesk.user");
    if (oldToken) {
      window.localStorage.setItem("avyro.accessToken", oldToken);
      window.localStorage.removeItem("luckdesk.accessToken");
    }
    if (oldUser) {
      window.localStorage.setItem("avyro.user", oldUser);
      window.localStorage.removeItem("luckdesk.user");
    }

    const token  = window.localStorage.getItem("avyro.accessToken");
    const rawUser = window.localStorage.getItem("avyro.user");
    let user: StoredUser | null = null;

    if (rawUser) {
      try {
        user = JSON.parse(rawUser) as StoredUser;
      } catch {
        // Corrupted data — clear it
        window.localStorage.removeItem("avyro.user");
      }
    }

    setSession({ token, user, loading: false });
  }, []);

  return session;
}

/** Clear all auth data from storage and cookies */
export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("avyro.accessToken");
  window.localStorage.removeItem("avyro.user");
  document.cookie = "avyro.accessToken=; path=/; max-age=0";
}
