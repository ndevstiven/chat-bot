"use client";

import { useCallback, useState } from "react";
import { MessageSquare, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/shell-section";
import { ChatPanel } from "./chat-panel";
import { CustomerPanel } from "./customer-panel";
import { ConversationListWithFilters } from "./conversation-list";

export function ConversationsView() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="OPERACIÓN"
        title="Conversaciones"
        description="Inbox omnicanal — atiende WhatsApp en tiempo real con contexto transaccional."
        actions={
          <Button variant="outline" size="sm">
            <Plus className="size-3.5" aria-hidden="true" />
            Nueva conversacion
          </Button>
        }
      />
      <section
        className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)_360px]"
        aria-label="Bandeja de conversaciones"
      >
        {/* Left: Conversation list */}
        <ConversationListWithFilters selectedId={selectedId} onSelect={handleSelect} />

        {/* Middle: Chat panel or empty state */}
        {selectedId ? (
          <ChatPanel conversationId={selectedId} />
        ) : (
          <div className="flex min-h-[720px] flex-col items-center justify-center rounded-lg border border-dashed border-[var(--color-border)] bg-white">
            <EmptyState
              icon={MessageSquare}
              title="Sin conversacion seleccionada"
              description="Selecciona una conversacion de la lista para comenzar a atender"
            />
          </div>
        )}

        {/* Right: Customer panel */}
        <CustomerPanel conversationId={selectedId} />
      </section>
    </>
  );
}
