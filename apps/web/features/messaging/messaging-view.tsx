import { Bot, ChevronRight, Info, Mail, MessageCircle, Send, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const audiences = ["Clientes VIP - Segmento Premium", "Nuevos Leads - Abril 2024", "Inactivos > 30 dias", "Checkout Abandonado"];
const templates = [
  { name: "Promocion Bienvenida", updated: "Hace 2 horas" },
  { name: "Recordatorio de Cita", updated: "Ayer" }
];

export function MessagingView() {
  return (
    <div className="relative -m-4 min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-[#1b1b24] lg:-m-8 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <section>
          <h1 className="text-3xl font-black tracking-[-0.03em] md:text-4xl">Mensajeria</h1>
          <p className="mt-2 text-sm text-[#464555]">Gestiona tus comunicaciones directas y automatizadas por multiples canales.</p>
        </section>

        <div className="flex gap-4 border-b border-[#c7c4d8]">
          <button className="border-b-2 border-[#3525cd] px-6 py-4 text-sm font-black text-[#3525cd]">Masivo</button>
          <button className="px-6 py-4 text-sm font-semibold text-[#464555] hover:text-[#3525cd]">Individual</button>
          <button className="px-6 py-4 text-sm font-semibold text-[#464555] hover:text-[#3525cd]">Programado</button>
        </div>

        <section className="grid grid-cols-12 items-start gap-6">
          <div className="col-span-12 space-y-6 xl:col-span-7">
            <Card className="space-y-8 rounded-xl border-[#c7c4d8] bg-white p-6 shadow-sm">
              <div className="space-y-3">
                <label className="text-sm font-semibold">Canal de Envio</label>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <button className="flex items-center justify-center gap-4 rounded-xl border-2 border-[#3525cd] bg-[#4f46e5]/5 p-6 text-[#3525cd] transition">
                    <MessageCircle className="size-6" />
                    <span className="text-lg font-bold">WhatsApp</span>
                  </button>
                  <button className="group flex items-center justify-center gap-4 rounded-xl border border-[#c7c4d8] p-6 transition hover:border-[#c3c0ff]">
                    <Mail className="size-6 text-[#777587] transition group-hover:text-[#3525cd]" />
                    <span className="text-lg font-bold text-[#464555] transition group-hover:text-[#3525cd]">Email</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-semibold">Seleccionar Audiencia</label>
                <select className="w-full rounded-lg border border-[#c7c4d8] bg-[#f5f2ff] p-4 text-sm outline-none focus:ring-2 focus:ring-[#3525cd]">
                  {audiences.map((audience) => (
                    <option key={audience}>{audience}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-semibold">Template</label>
                <div className="grid gap-3">
                  {templates.map((template) => (
                    <button className="flex items-center justify-between rounded-lg border border-[#c7c4d8] p-4 text-left transition hover:border-[#3525cd] hover:bg-[#fcf8ff]" key={template.name}>
                      <div className="flex items-center gap-4">
                        <div className="rounded-lg bg-[#e2dfff] p-2 text-[#3525cd]">
                          <MessageCircle className="size-5" />
                        </div>
                        <div>
                          <p className="font-black">{template.name}</p>
                          <p className="text-xs text-[#464555]">Ultima edicion: {template.updated}</p>
                        </div>
                      </div>
                      <ChevronRight className="size-5 text-[#777587]" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#c7c4d8] pt-6">
                <Button className="bg-transparent text-[#464555] hover:bg-[#eae6f4]" variant="ghost">Guardar borrador</Button>
                <Button className="bg-[#3525cd] text-white hover:bg-[#2b1fa8]">
                  <Send className="size-4" />
                  Enviar ahora
                </Button>
              </div>
            </Card>
          </div>

          <div className="col-span-12 space-y-6 xl:sticky xl:top-24 xl:col-span-5">
            <Card className="overflow-hidden rounded-xl border-[#c7c4d8] bg-white shadow-sm">
              <div className="flex items-center gap-4 bg-[#006a61] p-4 text-white">
                <div className="flex size-10 items-center justify-center rounded-full bg-white/20">
                  <User className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-black">Preview: WhatsApp</p>
                  <p className="text-[10px] opacity-80">visto por el cliente</p>
                </div>
              </div>

              <div className="flex min-h-[400px] flex-col justify-end bg-[#e5ddd5] p-6">
                <div className="relative max-w-[85%] self-start rounded-lg rounded-tl-none bg-white p-4 shadow-sm">
                  <div className="absolute -left-2 top-0 size-0 border-l-[10px] border-t-[10px] border-l-transparent border-t-white" />
                  <div className="mb-4 aspect-video w-full overflow-hidden rounded-lg bg-gradient-to-br from-[#dad7ff] via-white to-[#86f2e4]">
                    <div className="flex h-full items-center justify-center">
                      <Bot className="size-14 text-[#3525cd]" />
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed">
                    Hola <strong>{"{{nombre}}"}</strong>.
                    <br />
                    <br />
                    Tenemos una oferta especial para ti por ser parte de nuestra comunidad. Descubre nuestras nuevas colecciones y obten un 20% de descuento.
                    <br />
                    <br />
                    Usa el codigo: <strong>BIENVENIDA20</strong>
                  </p>
                  <div className="mt-3 flex justify-end">
                    <span className="text-[10px] text-[#464555]">12:45 PM enviado</span>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <button className="w-full rounded-lg bg-white py-2 text-sm font-black text-[#3525cd] shadow-sm">Ver Coleccion</button>
                  <button className="w-full rounded-lg bg-white py-2 text-sm font-black text-[#3525cd] shadow-sm">Darme de baja</button>
                </div>
              </div>

              <div className="border-t border-[#c7c4d8] bg-white p-4">
                <div className="flex items-center gap-4 text-[#464555]">
                  <Info className="size-5" />
                  <p className="text-xs">Este mensaje utiliza 1 de tus 1.000 creditos mensuales de WhatsApp Business.</p>
                </div>
              </div>
            </Card>

            <Card className="space-y-4 rounded-xl border-teal-100 bg-teal-50/70 p-6">
              <div className="flex items-center gap-4 text-teal-800">
                <Sparkles className="size-5" />
                <p className="text-sm font-black">Optimizacion por IA</p>
              </div>
              <p className="text-sm leading-6 text-teal-900/80">
                Basado en envios anteriores, este segmento responde un 24% mejor los martes entre las 10:00 y las 11:00 AM.
              </p>
              <button className="text-sm font-black text-teal-700 hover:underline">Programar para el mejor horario -&gt;</button>
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}
