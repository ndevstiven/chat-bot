"use client";

import { useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiResource } from "@/hooks/use-api-resource";
import { getConversation } from "@/lib/api-client";

interface CustomerPanelProps {
  conversationId: string | null;
}

function formatDate(dateStr: string) {
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(dateStr)
  );
}

function capitalizeFirst(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-secondary/45 px-3 py-2">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="text-right text-sm font-bold">{value}</span>
    </div>
  );
}

function CustomerPanelSkeleton() {
  return (
    <aside className="space-y-4">
      <Card>
        <CardHeader>
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-24" />
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-xl" />
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-28" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20 w-full rounded-lg" />
        </CardContent>
      </Card>
    </aside>
  );
}

function EmptyCustomerPanel({ message }: { message: string }) {
  return (
    <aside className="space-y-4">
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <p className="text-sm text-muted-foreground">{message}</p>
        </CardContent>
      </Card>
    </aside>
  );
}

export function CustomerPanel({ conversationId }: CustomerPanelProps) {
  const loader = useCallback(
    () => {
      if (!conversationId) return Promise.reject(new Error("Sin conversación seleccionada"));
      return getConversation(conversationId);
    },
    [conversationId]
  );

  const { data, loading, error } = useApiResource(loader, !!conversationId);

  if (!conversationId) {
    return (
      <aside className="space-y-4">
        <Card>
          <CardContent className="flex items-center justify-center py-16">
            <p className="text-sm text-muted-foreground">Selecciona una conversación</p>
          </CardContent>
        </Card>
      </aside>
    );
  }

  if (loading) return <CustomerPanelSkeleton />;

  if (error) return <EmptyCustomerPanel message={error} />;

  if (!data) return <EmptyCustomerPanel message="Sin datos de conversación." />;

  const contact = data.contact;

  return (
    <aside className="space-y-4">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{contact?.fullName ?? "Sin nombre"}</CardTitle>
            <p className="text-sm text-muted-foreground">{contact?.primaryPhone ?? "—"}</p>
          </div>
          {contact?.status === "VERIFIED" || contact?.status === "verified" ? (
            <Badge variant="default">Validado</Badge>
          ) : contact?.status ? (
            <Badge variant="secondary">{contact.status}</Badge>
          ) : null}
        </CardHeader>
        <CardContent className="grid gap-2 text-sm">
          {contact?.email && <InfoRow label="Email" value={contact.email} />}
          {contact?.status && (
            <InfoRow label="Estado contacto" value={capitalizeFirst(contact.status)} />
          )}
          <InfoRow label="Canal" value={capitalizeFirst(data.channel)} />
          <InfoRow label="Prioridad" value={capitalizeFirst(data.priority)} />
          <InfoRow label="Creado" value={formatDate(data.createdAt)} />
        </CardContent>
      </Card>

    </aside>
  );
}
