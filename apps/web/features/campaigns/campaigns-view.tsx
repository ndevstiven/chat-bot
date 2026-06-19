import { BarChart3, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Filter, MessageCircle, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { campaigns } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const statCards = [
  { label: "Total Campanas", value: "124", meta: "12%", tone: "text-emerald-600", icon: "arrow" },
  { label: "Tasa Entrega", value: "98.2%", meta: "ok", tone: "text-emerald-600", icon: "check" },
  { label: "Clicks Totales", value: "12.5k", meta: "ads", tone: "text-indigo-700", icon: "click" },
  { label: "Leads Generados", value: "452", meta: "up", tone: "text-orange-700", icon: "trend" }
];

export function CampaignsView() {
  return (
    <div className="relative -m-4 min-h-[calc(100vh-4rem)] bg-[#fcf8ff] p-4 text-[#1b1b24] lg:-m-8 lg:p-8">
      <div className="mx-auto max-w-[1440px]">
        <section className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="font-sans text-3xl font-black tracking-[-0.03em] text-[#1b1b24] md:text-4xl">Campanas</h1>
            <div className="mt-2 flex items-center gap-2 text-sm text-[#464555]">
              <span className="font-black text-[#3525cd]">DEMO</span>
              <span className="text-[#777587]">•</span>
              <span>Motor de campanas proactivas</span>
            </div>
          </div>
          <Button className="rounded-lg bg-[#3525cd] px-5 text-white hover:bg-[#2b1fa8]">
            <Plus className="size-4" />
            Nueva Campana
          </Button>
        </section>

        <section className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-4">
          {statCards.map((stat) => (
            <Card className="border-[#c7c4d8] bg-white p-4 shadow-sm" key={stat.label}>
              <span className="text-xs font-black uppercase tracking-wide text-[#777587]">{stat.label}</span>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-black text-[#1b1b24]">{stat.value}</span>
                <span className={cn("flex items-center text-xs font-black", stat.tone)}>
                  {stat.icon === "check" ? <CheckCircle2 className="size-4" /> : null}
                  {stat.icon !== "check" ? stat.meta : null}
                </span>
              </div>
            </Card>
          ))}
        </section>

        <Card className="overflow-hidden rounded-xl border-[#c7c4d8] bg-[#fcf8ff] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#c7c4d8] bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button className="rounded-full bg-[#4f46e5] px-4 py-1.5 text-sm font-black text-[#dad7ff]">Todos</button>
              <button className="rounded-full px-4 py-1.5 text-sm font-semibold text-[#464555] transition hover:bg-[#eae6f4]">En curso</button>
              <button className="rounded-full px-4 py-1.5 text-sm font-semibold text-[#464555] transition hover:bg-[#eae6f4]">Completadas</button>
              <button className="rounded-full px-4 py-1.5 text-sm font-semibold text-[#464555] transition hover:bg-[#eae6f4]">Fallidas</button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button className="flex items-center gap-2 rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm hover:bg-[#f5f2ff]">
                <Filter className="size-4 text-[#464555]" />
                Canal: WhatsApp
              </button>
              <button className="flex items-center gap-2 rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm hover:bg-[#f5f2ff]">
                <CalendarDays className="size-4 text-[#464555]" />
                Ultimos 30 dias
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#f5f2ff]">
                  {["Nombre", "Canal", "Estado", "Enviados", "Entregados", "Clics", "Acciones"].map((heading) => (
                    <th className={cn("px-6 py-4 text-xs font-black uppercase tracking-wide text-[#777587]", heading === "Acciones" && "text-right")} key={heading}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c7c4d8]">
                {campaigns.map((campaign) => (
                  <tr className="group transition hover:bg-[#f5f2ff]" key={campaign.name}>
                    <td className="px-6 py-5">
                      <p className="text-lg font-bold text-[#1b1b24]">{campaign.name}</p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-[#777587]">
                        <CalendarDays className="size-3" />
                        {campaign.date}
                      </p>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex w-fit items-center gap-2 rounded-full bg-[#eae6f4] px-3 py-1">
                        <MessageCircle className="size-4 text-[#006a61]" />
                        <span className="text-xs font-black uppercase">{campaign.channel}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <CampaignStatus status={campaign.status} />
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 text-[#006a61]" />
                        <span className="font-bold">{campaign.sent}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5 font-semibold">{campaign.deliveredCount}</td>
                    <td className="px-6 py-5 font-semibold">{campaign.clicks}</td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button className="rounded-lg p-2 text-[#777587] transition hover:text-[#3525cd]">
                          <BarChart3 className="size-5" />
                        </button>
                        <button className="rounded-lg p-2 text-[#777587] transition hover:text-[#ba1a1a]">
                          <Trash2 className="size-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-[#c7c4d8] bg-white p-4">
            <span className="text-sm text-[#464555]">Mostrando 1 a 4 de 124 campanas</span>
            <div className="flex items-center gap-1">
              <button className="rounded-lg p-2 opacity-50" disabled>
                <ChevronLeft className="size-5" />
              </button>
              <button className="size-8 rounded-lg bg-[#3525cd] text-sm font-black text-white">1</button>
              <button className="size-8 rounded-lg text-sm font-semibold hover:bg-[#eae6f4]">2</button>
              <button className="size-8 rounded-lg text-sm font-semibold hover:bg-[#eae6f4]">3</button>
              <button className="rounded-lg p-2 hover:bg-[#eae6f4]">
                <ChevronRight className="size-5" />
              </button>
            </div>
          </div>
        </Card>
      </div>

      <button className="fixed bottom-6 right-6 z-30 flex size-14 items-center justify-center rounded-full bg-[#3525cd] text-white shadow-xl transition hover:scale-105 active:scale-95">
        <BarChart3 className="size-7" />
      </button>
    </div>
  );
}

function CampaignStatus({ status }: { status: string }) {
  if (status === "En curso") {
    return <Badge className="border-[#006a61]/20 bg-[#86f2e4]/30 text-[#006a61]">En curso</Badge>;
  }

  if (status === "Fallida") {
    return <Badge className="border-[#ba1a1a]/20 bg-[#ffdad6] text-[#ba1a1a]">Fallida</Badge>;
  }

  return <Badge className="border-[#c7c4d8] bg-[#eae6f4] text-[#777587]">Completada</Badge>;
}
