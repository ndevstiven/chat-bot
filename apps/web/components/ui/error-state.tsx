import type { LucideIcon } from "lucide-react";
import { AlertCircle, RefreshCw, WifiOff, ShieldX, Lock, ServerCrash } from "lucide-react";
import { Button } from "@/components/ui/button";

export type HttpErrorCode = 401 | 403 | 404 | 500 | "network" | "unknown";

interface ErrorStateProps {
  /** HTTP status code or "network" / "unknown" */
  code?: HttpErrorCode;
  /** Override the default title derived from code */
  title?: string;
  /** Override the default description derived from code */
  description?: string;
  /** Show a retry action */
  onRetry?: () => void;
  /** Custom icon override */
  icon?: LucideIcon;
  className?: string;
}

const ERROR_CONFIG: Record<
  HttpErrorCode,
  { title: string; description: string; icon: LucideIcon }
> = {
  401: {
    title: "Sesion expirada",
    description: "Tu sesion ha expirado. Vuelve a iniciar sesion para continuar.",
    icon: Lock,
  },
  403: {
    title: "Acceso denegado",
    description: "No tienes permisos para ver este contenido. Contacta a tu administrador.",
    icon: ShieldX,
  },
  404: {
    title: "No encontrado",
    description: "El recurso que buscas no existe o fue eliminado.",
    icon: AlertCircle,
  },
  500: {
    title: "Error del servidor",
    description: "Ocurrio un error en el servidor. El equipo fue notificado.",
    icon: ServerCrash,
  },
  network: {
    title: "Sin conexion",
    description: "No es posible conectar con el servidor. Verifica tu conexion a internet.",
    icon: WifiOff,
  },
  unknown: {
    title: "Algo salio mal",
    description: "Ocurrio un error inesperado. Intenta de nuevo.",
    icon: AlertCircle,
  },
};

function resolveCode(code?: HttpErrorCode): HttpErrorCode {
  if (code === undefined) return "unknown";
  return code;
}

export function ErrorState({
  code,
  title,
  description,
  onRetry,
  icon: IconProp,
  className,
}: ErrorStateProps) {
  const resolved = resolveCode(code);
  const config = ERROR_CONFIG[resolved];
  const Icon = IconProp ?? config.icon;
  const displayTitle = title ?? config.title;
  const displayDesc = description ?? config.description;

  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center py-16 text-center ${className ?? ""}`}
    >
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-red-50">
        <Icon className="size-7 text-red-400" aria-hidden="true" />
      </div>
      <h3 className="mb-1 text-base font-semibold text-slate-900">{displayTitle}</h3>
      <p className="mb-5 max-w-sm text-sm text-slate-500">{displayDesc}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Reintentar
        </Button>
      )}
    </div>
  );
}

/** Derive a user-friendly message from an unknown error */
export function resolveErrorCode(error: unknown): HttpErrorCode {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("network") || msg.includes("fetch") || msg.includes("failed to fetch")) {
      return "network";
    }
  }
  // Check if it's an ApiClientError-like object with status
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as { status: number }).status;
    if (status === 401) return 401;
    if (status === 403) return 403;
    if (status === 404) return 404;
    if (status >= 500) return 500;
  }
  return "unknown";
}
