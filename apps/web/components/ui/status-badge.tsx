import { Badge } from "@/components/ui/badge";
import type { BadgeProps } from "@/components/ui/badge";

type StatusConfig = {
  label: string;
  variant: NonNullable<BadgeProps["variant"]>;
};

const STATUS_MAP: Record<string, StatusConfig> = {
  // Conversation statuses
  NEW: { label: "Nuevo", variant: "info" },
  OPEN: { label: "Abierto", variant: "success" },
  WAITING_AGENT: { label: "Esperando agente", variant: "default" },
  PENDING_CUSTOMER: { label: "Pendiente cliente", variant: "warning" },
  PENDING_EXTERNAL: { label: "Pendiente externo", variant: "warning" },
  RESOLVED: { label: "Resuelto", variant: "success" },
  CLOSED: { label: "Cerrado", variant: "secondary" },

  // Ticket-only statuses (conversation OPEN/RESOLVED already covered above)
  IN_PROGRESS: { label: "En progreso", variant: "info" },
  WAITING_CUSTOMER: { label: "Esperando cliente", variant: "warning" },
  WAITING_EXTERNAL: { label: "Pendiente externo", variant: "warning" },

  // Manual review
  manual_review: { label: "Revisión manual", variant: "destructive" },
  MANUAL_REVIEW: { label: "Revisión manual", variant: "destructive" },

  // AgentRun statuses
  running: { label: "Ejecutando", variant: "info" },
  RUNNING: { label: "Ejecutando", variant: "info" },
  completed: { label: "Completado", variant: "success" },
  COMPLETED: { label: "Completado", variant: "success" },
  failed: { label: "Error", variant: "destructive" },
  FAILED: { label: "Error", variant: "destructive" },
  escalated: { label: "Escalado", variant: "warning" },
  ESCALATED: { label: "Escalado", variant: "warning" },

  // Tool call statuses
  success: { label: "Exitoso", variant: "success" },
  SUCCESS: { label: "Exitoso", variant: "success" },
  error: { label: "Error", variant: "destructive" },
  ERROR: { label: "Error", variant: "destructive" },
  pending: { label: "Pendiente", variant: "secondary" },
  PENDING: { label: "Pendiente", variant: "secondary" }
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_MAP[status] ?? { label: status, variant: "secondary" as const };
  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}
