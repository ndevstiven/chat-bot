"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle, Clock } from "lucide-react";
import { PageHeader } from "@/components/ui/shell-section";
import { Alert, AlertIcon, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { listManualReview, type ConversationRecord } from "@/lib/api-client";

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function ManualReviewTable({ data, loading, error, onTakeCase }: {
  data: ConversationRecord[];
  loading: boolean;
  error: string | null;
  onTakeCase: (conversationId: string) => void;
}) {
  const columns: ColumnDef<ConversationRecord>[] = [
    {
      key: "contact",
      label: "Contacto",
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.contact?.fullName ?? "Sin nombre"}</p>
          <p className="text-xs text-slate-500">{row.contact?.primaryPhone ?? "—"}</p>
        </div>
      )
    },
    {
      key: "id",
      label: "Conversación",
      render: (row) => (
        <span className="font-mono text-xs text-slate-500">{row.id.slice(0, 8)}…</span>
      )
    },
    {
      key: "channel",
      label: "Canal",
      render: (row) => (
        <span className="capitalize text-slate-700">{row.channel.toLowerCase()}</span>
      )
    },
    {
      key: "status",
      label: "Estado",
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: "lastMessageAt",
      label: "Esperando",
      render: (row) => (
        <div className="flex items-center gap-1.5 text-amber-600">
          <Clock className="size-3" aria-hidden="true" />
          <span className="text-xs font-medium">{timeAgo(row.lastMessageAt)}</span>
        </div>
      )
    },
    {
      key: "actions",
      label: "Acción",
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            onTakeCase(row.id);
          }}
        >
          Tomar caso
        </Button>
      )
    }
  ];

  if (error) {
    return (
      <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
      </p>
    );
  }

  return (
    <DataTable
      columns={columns}
      data={data}
      loading={loading}
      emptyState={
        <EmptyState
          icon={CheckCircle}
          title="No hay casos pendientes de revisión"
          description="Todos los casos han sido atendidos. ¡Buen trabajo!"
        />
      }
    />
  );
}

export function ManualReviewView() {
  const router = useRouter();
  const loader = useCallback(() => listManualReview(), []);
  const { data, loading, error } = useApiResource(loader);

  const conversations: ConversationRecord[] = data ?? [];

  function handleTakeCase(conversationId: string) {
    router.push(`/conversaciones/${conversationId}`);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Operación"
        title="Revisión Manual"
        description="Casos que requieren intervención humana por escalado del agente IA."
      />

      <Alert variant="warning" className="mb-6">
        <AlertIcon>
          <AlertTriangle className="size-4 text-amber-600" aria-hidden="true" />
        </AlertIcon>
        <div>
          <AlertTitle>Intervención requerida</AlertTitle>
          <AlertDescription>
            Estos casos fueron escalados por el agente IA y necesitan atención de un agente humano.
          </AlertDescription>
        </div>
      </Alert>

      <ManualReviewTable
        data={conversations}
        loading={loading}
        error={error}
        onTakeCase={handleTakeCase}
      />
    </div>
  );
}
