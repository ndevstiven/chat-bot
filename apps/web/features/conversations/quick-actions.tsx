"use client";

import { FileText, Handshake, ReceiptText, ShieldCheck, Ticket, Trophy, WalletCards } from "lucide-react";
import { Button } from "@/components/ui/button";

const actions = [
  { label: "Validar identidad", icon: ShieldCheck },
  { label: "Crear ticket", icon: Ticket },
  { label: "Reenviar comprobante", icon: ReceiptText },
  { label: "Consultar factura", icon: FileText },
  { label: "Consultar saldo", icon: WalletCards },
  { label: "Premios pendientes", icon: Trophy },
  { label: "Escalar asesor", icon: Handshake }
];

export function QuickActions() {
  return (
    <div className="grid gap-2">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <Button className="justify-start" key={action.label} variant="outline">
            <Icon className="size-4" />
            {action.label}
          </Button>
        );
      })}
    </div>
  );
}
