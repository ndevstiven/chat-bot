"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiClientError, NetworkError, getStoredAccessToken } from "@/lib/api-client";
import { type HttpErrorCode } from "@/components/ui/error-state";

type ResourceState<T> = {
  data: T | null;
  /** Human-readable error message */
  error: string | null;
  /** HTTP status code or error category for ErrorState component */
  errorCode: HttpErrorCode | null;
  loading: boolean;
  refetch: () => void;
  source: "api" | "fallback";
};

/**
 * Generic hook for loading API data with full state management:
 * loading, success, error (401/403/404/500/network) and empty.
 *
 * Passes errorCode through so callers can render the correct ErrorState variant.
 */
export function useApiResource<T>(
  loader: () => Promise<T>,
  enabled = true
): ResourceState<T> {
  const [version, setVersion] = useState(0);
  const refetch = useCallback(() => setVersion((n) => n + 1), []);

  const [state, setState] = useState<ResourceState<T>>({
    data: null,
    error: null,
    errorCode: null,
    loading: false,
    refetch,
    source: "fallback",
  });

  useEffect(() => {
    if (!enabled) return;

    const token = getStoredAccessToken();
    if (!token) {
      setState({
        data: null,
        error: "Inicia sesion para ver datos.",
        errorCode: 401,
        loading: false,
        refetch,
        source: "fallback",
      });
      return;
    }

    let active = true;
    setState((prev) => ({ ...prev, loading: true, error: null, errorCode: null }));

    loader()
      .then((data) => {
        if (!active) return;
        setState({ data, error: null, errorCode: null, loading: false, refetch, source: "api" });
      })
      .catch((err: unknown) => {
        if (!active) return;

        let message: string;
        let code: HttpErrorCode;

        if (err instanceof NetworkError) {
          message = "No es posible conectar con el servidor. Verifica tu conexion.";
          code    = "network";
        } else if (err instanceof ApiClientError) {
          if (err.status === 401) {
            message = "Sesion expirada. Vuelve a iniciar sesion.";
            code    = 401;
          } else if (err.status === 403) {
            message = "No tienes permisos para acceder a este contenido.";
            code    = 403;
          } else if (err.status === 404) {
            message = "El recurso solicitado no fue encontrado.";
            code    = 404;
          } else if (err.status >= 500) {
            message = "Error del servidor. El equipo fue notificado.";
            code    = 500;
          } else {
            message = err.message || "No fue posible cargar los datos.";
            code    = "unknown";
          }
        } else {
          message = "Error inesperado al cargar los datos.";
          code    = "unknown";
        }

        setState({
          data: null,
          error: message,
          errorCode: code,
          loading: false,
          refetch,
          source: "fallback",
        });
      });

    return () => {
      active = false;
    };
  }, [enabled, loader, refetch, version]);

  return state;
}
