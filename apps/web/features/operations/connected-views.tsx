"use client";

import { FormEvent, useMemo, useState } from "react";
import { FileText, Plus, RefreshCcw, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/shell-section";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useApiResource } from "@/hooks/use-api-resource";
import {
  createTemplate,
  listBets,
  listAuditLogs,
  listInvoices,
  listPrizes,
  listReceipts,
  listTemplates,
  type BusinessRecord,
  type AuditLogRecord,
  type TemplateRecord
} from "@/lib/api-client";

function DataNotice({ error, loading, source }: { error: string | null; loading: boolean; source: "api" | "fallback" }) {
  if (loading) return <Badge variant="info">Cargando API</Badge>;
  if (source === "api") return <Badge variant="default">Datos reales</Badge>;
  return <Badge variant="warning">{error ?? "Mostrando datos demo"}</Badge>;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function mapTemplate(record: TemplateRecord) {
  return {
    id: record.id,
    name: record.name,
    category: record.category,
    status: record.status === "draft" ? "Borrador" : record.status,
    language: record.language,
    body: record.body,
    createdAt: formatDate(record.createdAt)
  };
}

function emptyTemplateRows() {
  return [] as Array<{
    id: string;
    name: string;
    category: string;
    status: string;
    language: string;
    body: string;
    createdAt: string;
  }>;
}


export function TemplatesView() {
  const resource = useApiResource(listTemplates);
  const rows = useMemo(() => (resource.data ? resource.data.map(mapTemplate) : emptyTemplateRows()), [resource.data]);
  const [form, setForm] = useState({ name: "", category: "UTILITY", language: "es", body: "" });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      await createTemplate(form);
      setForm({ name: "", category: "UTILITY", language: "es", body: "" });
      setMessage("Plantilla creada correctamente.");
      resource.refetch();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No fue posible crear la plantilla.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="WhatsApp templates"
        title="Plantillas aprobadas, variables y vista previa mobile."
        description="Administra plantillas utility y marketing con sincronizacion de estado contra Meta."
        actions={<DataNotice error={resource.error} loading={resource.loading} source={resource.source} />}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Plantillas</CardTitle>
              <p className="text-sm text-muted-foreground">Categoria, idioma, estado y cuerpo del mensaje.</p>
            </div>
            <Button size="sm" variant="outline" onClick={resource.refetch}>
              <RefreshCcw className="size-4" />
              Actualizar
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-hidden rounded-2xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Idioma</TableHead>
                    <TableHead>Creada</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div>
                          <p className="font-bold">{row.name}</p>
                          <p className="line-clamp-1 max-w-md text-xs text-muted-foreground">{row.body}</p>
                        </div>
                      </TableCell>
                      <TableCell>{row.category}</TableCell>
                      <TableCell><Badge variant={row.status.includes("Aprobada") ? "default" : "secondary"}>{row.status}</Badge></TableCell>
                      <TableCell>{row.language}</TableCell>
                      <TableCell>{row.createdAt}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nueva plantilla</CardTitle>
            <p className="text-sm text-muted-foreground">Crea el borrador base para aprobacion y uso en campanas.</p>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={onSubmit}>
              <Input placeholder="Nombre interno" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              <Input placeholder="Categoria" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required />
              <Input placeholder="Idioma" value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })} required />
              <Textarea placeholder="Cuerpo del mensaje" value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} required />
              {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
              <Button className="w-full" disabled={saving} type="submit">
                <Plus className="size-4" />
                {saving ? "Guardando..." : "Crear plantilla"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export function AuditLogsView() {
  const resource = useApiResource(listAuditLogs);
  const rows: AuditLogRecord[] = resource.data ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Trazabilidad"
        title="Auditoria de acciones, consultas sensibles y cambios criticos."
        description="Consulta eventos por actor, entidad, fecha, IP y correlation ID."
        actions={
          <>
            <DataNotice error={resource.error} loading={resource.loading} source={resource.source} />
            <Button variant="outline" onClick={resource.refetch}>
              <RefreshCcw className="size-4" />
              Actualizar
            </Button>
          </>
        }
      />

      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <ShieldCheck className="size-9 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Eventos retenidos</p>
              <p className="text-2xl font-black">{rows.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <FileText className="size-9 text-sky-300" />
            <div>
              <p className="text-sm text-muted-foreground">Exportacion</p>
              <p className="text-2xl font-black">CSV / PDF</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Politica</p>
            <p className="text-2xl font-black">Append-only</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Eventos auditables</CardTitle>
            <p className="text-sm text-muted-foreground">Registros de cumplimiento ordenados por fecha.</p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-2xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Accion</TableHead>
                  <TableHead>Entidad</TableHead>
                  <TableHead>Correlation ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center text-sm text-muted-foreground">
                      {resource.error ? resource.error : "Sin eventos de auditoría disponibles."}
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>{formatDate(row.createdAt)}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-bold">{row.actorType}</p>
                          <p className="text-xs text-muted-foreground">{row.actorUserId ?? "sistema"}</p>
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="info">{row.action}</Badge></TableCell>
                      <TableCell>
                        <p>{row.entityType}</p>
                        <p className="text-xs text-muted-foreground">{row.entityId}</p>
                      </TableCell>
                      <TableCell>{row.correlationId ?? "-"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function businessFallbackRows() {
  return [] as Array<{
    id: string;
    externalId: string;
    contactId: string;
    amount: string;
    status: string;
    detail: string;
    date: string;
  }>;
}

function mapBusinessRecord(record: BusinessRecord, detailKey: "gameName" | "invoiceNumber" | "fileName" | "externalId") {
  return {
    id: record.id,
    externalId: record.externalId,
    contactId: record.contactId,
    amount: typeof record.amount === "number" ? `$${record.amount.toLocaleString("es-CO")}` : `$${record.amount}`,
    status: record.status,
    detail: record[detailKey] || record.externalId,
    date: formatDate(record.placedAt ?? record.awardedAt ?? record.issuedAt ?? record.createdAt)
  };
}

function BusinessDataView({
  eyebrow,
  title,
  description,
  tableTitle,
  detailLabel,
  detailKey,
  loader
}: {
  eyebrow: string;
  title: string;
  description: string;
  tableTitle: string;
  detailLabel: string;
  detailKey: "gameName" | "invoiceNumber" | "fileName" | "externalId";
  loader: () => Promise<BusinessRecord[]>;
}) {
  const resource = useApiResource(loader);
  const rows = useMemo(
    () => (resource.data ? resource.data.map((record) => mapBusinessRecord(record, detailKey)) : businessFallbackRows()),
    [detailKey, resource.data]
  );

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <>
            <DataNotice error={resource.error} loading={resource.loading} source={resource.source} />
            <Button variant="outline" onClick={resource.refetch}>
              <RefreshCcw className="size-4" />
              Actualizar
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{tableTitle}</CardTitle>
            <p className="text-sm text-muted-foreground">Datos operativos protegidos por permisos del tenant.</p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-2xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID externo</TableHead>
                  <TableHead>{detailLabel}</TableHead>
                  <TableHead>Monto</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.externalId}</TableCell>
                    <TableCell>{row.detail}</TableCell>
                    <TableCell className="font-bold">{row.amount}</TableCell>
                    <TableCell><Badge variant={row.status.includes("Pendiente") || row.status.includes("pending") ? "warning" : "secondary"}>{row.status}</Badge></TableCell>
                    <TableCell>{row.date}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

export function BetsView() {
  return (
    <BusinessDataView
      eyebrow="Core de juegos"
      title="Apuestas, juegos, resultados y consulta operacional."
      description="Consulta apuestas recientes del cliente validado y crea tickets ante inconsistencias."
      tableTitle="Apuestas recientes"
      detailLabel="Juego"
      detailKey="gameName"
      loader={listBets}
    />
  );
}

export function PrizesView() {
  return (
    <BusinessDataView
      eyebrow="Premios"
      title="Pagos y premios pendientes con trazabilidad operacional."
      description="Revisa premios emitidos, vencimientos y estados de pago desde el backend."
      tableTitle="Premios"
      detailLabel="Referencia"
      detailKey="externalId"
      loader={listPrizes}
    />
  );
}

export function InvoicesView() {
  return (
    <BusinessDataView
      eyebrow="Facturacion"
      title="Facturas emitidas, estados y reenvio operativo."
      description="Consulta facturas sincronizadas con el core financiero."
      tableTitle="Facturas"
      detailLabel="Factura"
      detailKey="invoiceNumber"
      loader={listInvoices}
    />
  );
}

export function ReceiptsView() {
  return (
    <BusinessDataView
      eyebrow="Comprobantes"
      title="Comprobantes disponibles para consulta y reenvio."
      description="Consulta comprobantes emitidos y su estado documental."
      tableTitle="Comprobantes"
      detailLabel="Archivo"
      detailKey="fileName"
      loader={listReceipts}
    />
  );
}

// ---------------------------------------------------------------------------
// IntegrationsView — BHEEX AI design
// ---------------------------------------------------------------------------

export function IntegrationsView() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-on-surface)] tracking-tight">Integrations Hub</h1>
          <p className="text-sm text-[var(--color-on-surface-variant)] mt-1">
            Manage your connected services, APIs, and data pipelines.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full bg-surface-container-low px-3 py-1.5 border border-[var(--color-outline-variant)]">
            <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs text-[var(--color-on-surface-variant)]">System Health: 99.8%</span>
          </div>
          <button className="flex items-center gap-2 rounded-lg bg-[var(--color-secondary)] text-white hover:bg-[var(--color-secondary-container)] px-4 py-2 text-sm font-semibold transition-colors">
            <span className="material-symbols-outlined text-[18px]">add</span>
            Connect New
          </button>
        </div>
      </div>

      {/* Quick stats row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="bg-white rounded-xl border border-[var(--color-outline-variant)] p-4 flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--color-outline)]">Active Links</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-[var(--color-on-surface)]">12</span>
            <span className="text-xs font-bold text-green-600">+2 this month</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[var(--color-outline-variant)] p-4 flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--color-outline)]">Sync Success Rate</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-[var(--color-secondary)]">99.4%</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[var(--color-outline-variant)] p-4 flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--color-outline)]">Total API Calls</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-[var(--color-on-surface)]">1.2M</span>
            <span className="text-xs text-[var(--color-outline)]">/24h</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[var(--color-outline-variant)] p-4 flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--color-outline)]">Critical Alerts</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-[var(--color-error)]">1</span>
          </div>
        </div>
      </div>

      {/* Integration cards bento grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">

        {/* Zendesk — Connected */}
        <IntegrationCard
          iconBg="bg-emerald-50"
          icon={<span className="material-symbols-outlined text-emerald-600 text-3xl">support_agent</span>}
          status="connected"
          title="Zendesk"
          description="Sync tickets, customer profiles, and support history directly into BHEEX AI."
          meta={[
            { label: "Last Sync", value: "2 mins ago" },
            { label: "Sync Mode", value: "Bi-directional" },
          ]}
          footerLabel="Key: *****...4920"
          footerAction={{ label: "Configure", variant: "outline" }}
        />

        {/* WhatsApp Business — Connected */}
        <IntegrationCard
          iconBg="bg-green-50"
          icon={<span className="material-symbols-outlined text-green-600 text-3xl">chat</span>}
          status="connected"
          title="WhatsApp Business"
          description="Handle incoming messages and automated notifications via WhatsApp Business API."
          meta={[
            { label: "Last Sync", value: "Real-time" },
            { label: "Active Sessions", value: "1,429" },
          ]}
          footerLabel="ID: WA_88201_LIVE"
          footerAction={{ label: "Configure", variant: "outline" }}
        />

        {/* Instagram Direct — Pending */}
        <IntegrationCard
          iconBg="bg-pink-50"
          icon={<span className="material-symbols-outlined text-pink-500 text-3xl">photo_camera</span>}
          status="pending"
          title="Instagram Direct"
          description="Manage comments and direct messages from your business Instagram profile."
          meta={[]}
          metaNote="Awaiting permission approval from Meta."
          footerLabel="ID: INSTA_AUTH_01"
          footerAction={{ label: "Authorize", variant: "primary" }}
        />

        {/* Web Chat Widget — Connected */}
        <IntegrationCard
          iconBg="bg-blue-50"
          icon={<span className="material-symbols-outlined text-blue-600 text-3xl">web</span>}
          status="connected"
          title="Web Chat Widget"
          description="Embeddable customer support widget for your website and landing pages."
          meta={[
            { label: "Active URL", value: "apostala.py/*" },
            { label: "Script Version", value: "v2.1.4" },
          ]}
          footerLabel="Script: v2.1.4"
          footerAction={{ label: "Configure", variant: "outline" }}
        />

        {/* Megaloto API — Error */}
        <IntegrationCard
          iconBg="bg-gray-50"
          icon={<span className="material-symbols-outlined text-[var(--color-on-surface)] text-3xl">api</span>}
          status="error"
          title="Megaloto API"
          description="Custom integration for real-time betting results and user wallet verification."
          meta={[
            { label: "Status Code", value: "503 Service Unavailable", valueError: true },
            { label: "Last Success", value: "14h ago" },
          ]}
          footerLabel="ERR_CONN_TIMEOUT"
          footerAction={{ label: "Retry Connection", variant: "error" }}
          accentError
        />

        {/* Quiniela API — Connected */}
        <IntegrationCard
          iconBg="bg-gray-50"
          icon={<span className="material-symbols-outlined text-[var(--color-on-surface)] text-3xl">dns</span>}
          status="connected"
          title="Quiniela API"
          description="Backend data bridge for regional lottery results and ticket verification flows."
          meta={[
            { label: "Latency", value: "42ms" },
            { label: "Rate Limit", value: "92% Remaining" },
          ]}
          footerLabel="Endpoint: /v3/production"
          footerAction={{ label: "Configure", variant: "outline" }}
        />
      </div>

      {/* Footer banner */}
      <div className="flex flex-col gap-4 rounded-xl border border-[var(--color-outline-variant)] bg-surface-container p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-container)]">
            <span className="material-symbols-outlined text-white">auto_awesome</span>
          </div>
          <div>
            <p className="text-sm font-bold text-[var(--color-on-surface)]">Looking for something else?</p>
            <p className="text-xs text-[var(--color-on-surface-variant)]">Our engineering team can build custom webhooks for your proprietary stack.</p>
          </div>
        </div>
        <button className="rounded-lg border border-[var(--color-outline)] bg-white px-5 py-2 text-sm font-bold text-[var(--color-on-surface)] hover:bg-surface-container-low transition-colors whitespace-nowrap">
          Request Custom Integration
        </button>
      </div>
    </div>
  );
}

type IntegrationStatus = "connected" | "pending" | "error";
type IntegrationActionVariant = "outline" | "primary" | "error";

function IntegrationCard({
  iconBg,
  icon,
  status,
  title,
  description,
  meta,
  metaNote,
  footerLabel,
  footerAction,
  accentError,
}: {
  iconBg: string;
  icon: React.ReactNode;
  status: IntegrationStatus;
  title: string;
  description: string;
  meta: Array<{ label: string; value: string; valueError?: boolean }>;
  metaNote?: string;
  footerLabel: string;
  footerAction: { label: string; variant: IntegrationActionVariant };
  accentError?: boolean;
}) {
  const statusConfig = {
    connected: { bg: "bg-green-100", text: "text-green-700", dot: "bg-green-500", label: "Connected", pulse: true },
    pending:   { bg: "bg-amber-100", text: "text-amber-700", dot: "bg-amber-500", label: "Pending", pulse: false },
    error:     { bg: "bg-red-100",   text: "text-red-700",   dot: "bg-red-500",   label: "Error",   pulse: false },
  }[status];

  const actionClass = {
    outline: "bg-white border border-[var(--color-outline-variant)] text-[var(--color-on-surface)] hover:bg-surface-container",
    primary: "bg-[var(--color-secondary)] text-white hover:bg-[var(--color-secondary-container)]",
    error:   "bg-white border border-[var(--color-error)] text-[var(--color-error)] hover:bg-red-50",
  }[footerAction.variant];

  const footerBg = accentError ? "bg-red-50" : "bg-surface-container-low";

  return (
    <div
      className={`group flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
        accentError
          ? "border-[var(--color-error)] border-l-4"
          : "border-[var(--color-outline-variant)]"
      }`}
    >
      <div className="flex-1 p-5">
        {/* Header */}
        <div className="mb-4 flex items-start justify-between">
          <div className={`flex h-12 w-12 items-center justify-center rounded-lg p-2 ${iconBg}`}>
            {icon}
          </div>
          <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${statusConfig.bg} ${statusConfig.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${statusConfig.dot} ${statusConfig.pulse ? "animate-pulse" : ""}`} />
            {statusConfig.label}
          </span>
        </div>

        {/* Title + description */}
        <h3 className="mb-1 font-bold text-[var(--color-on-surface)]">{title}</h3>
        <p className="mb-4 text-sm text-[var(--color-on-surface-variant)]">{description}</p>

        {/* Meta rows */}
        <div className="space-y-2">
          {meta.map(({ label, value, valueError }) => (
            <div key={label} className="flex justify-between text-sm">
              <span className="text-[var(--color-outline)]">{label}</span>
              <span className={`font-medium ${valueError ? "text-[var(--color-error)] font-bold" : "text-[var(--color-on-surface)]"}`}>{value}</span>
            </div>
          ))}
          {metaNote && (
            <p className="text-sm font-medium italic text-[var(--color-error)]">{metaNote}</p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className={`flex items-center justify-between border-t border-[var(--color-outline-variant)] px-5 py-3 ${footerBg}`}>
        <span className="text-[10px] font-bold uppercase tracking-tight text-[var(--color-outline)]">{footerLabel}</span>
        <button className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${actionClass}`}>
          {footerAction.label}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ChannelsView — BHEEX AI design
// ---------------------------------------------------------------------------

export function ChannelsView() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-on-surface)] tracking-tight">Channel Monitoring</h1>
        <p className="text-sm text-[var(--color-on-surface-variant)] mt-1">
          Real-time connectivity and performance metrics across communication infrastructure.
        </p>
      </div>

      {/* Channel status cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">

        {/* WhatsApp */}
        <div className="rounded-xl border border-[var(--color-outline-variant)] bg-white p-5 transition-all hover:shadow-sm">
          <div className="mb-5 flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-50">
                <span className="material-symbols-outlined text-green-600 text-[28px]">chat</span>
              </div>
              <div>
                <h3 className="font-bold text-[var(--color-on-surface)]">WhatsApp</h3>
                <p className="text-xs text-[var(--color-outline)]">API v2.4.0</p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-green-700">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              Connected
            </span>
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[var(--color-outline)]">Latency</p>
                <p className="text-2xl font-black text-[var(--color-on-surface)]">124<span className="ml-1 text-sm font-normal">ms</span></p>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[var(--color-outline)]">Uptime</p>
                <p className="text-2xl font-black text-[var(--color-on-surface)]">99.9<span className="ml-1 text-sm font-normal">%</span></p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--color-outline-variant)] pt-3">
              <span className="text-sm text-[var(--color-on-surface-variant)]">12.4k Msgs (24h)</span>
              <button className="text-sm font-bold text-[var(--color-secondary)] hover:underline">View Logs</button>
            </div>
          </div>
        </div>

        {/* Instagram — Error */}
        <div className="rounded-xl border border-[var(--color-outline-variant)] bg-white p-5 transition-all hover:shadow-sm">
          <div className="mb-5 flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-pink-50">
                <span className="material-symbols-outlined text-pink-500 text-[28px]">photo_camera</span>
              </div>
              <div>
                <h3 className="font-bold text-[var(--color-on-surface)]">Instagram</h3>
                <p className="text-xs text-[var(--color-outline)]">Direct Messaging API</p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-red-700">
              <span className="material-symbols-outlined text-[14px]">error</span>
              Error
            </span>
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[var(--color-outline)]">Latency</p>
                <p className="text-2xl font-black text-[var(--color-error)]">ERR</p>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[var(--color-outline)]">Uptime</p>
                <p className="text-2xl font-black text-[var(--color-on-surface)]">84.2<span className="ml-1 text-sm font-normal">%</span></p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--color-outline-variant)] pt-3">
              <span className="text-sm text-[var(--color-error)]">Auth Token Expired</span>
              <button className="rounded-lg bg-[var(--color-secondary)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--color-secondary-container)] transition-colors">
                Reconnect
              </button>
            </div>
          </div>
        </div>

        {/* Web Chat — Connected */}
        <div className="rounded-xl border border-[var(--color-outline-variant)] bg-white p-5 transition-all hover:shadow-sm">
          <div className="mb-5 flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50">
                <span className="material-symbols-outlined text-blue-600 text-[28px]">web</span>
              </div>
              <div>
                <h3 className="font-bold text-[var(--color-on-surface)]">Web Chat</h3>
                <p className="text-xs text-[var(--color-outline)]">SDK v4.12.0</p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-green-700">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Connected
            </span>
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[var(--color-outline)]">Latency</p>
                <p className="text-2xl font-black text-[var(--color-on-surface)]">42<span className="ml-1 text-sm font-normal">ms</span></p>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[var(--color-outline)]">Uptime</p>
                <p className="text-2xl font-black text-[var(--color-on-surface)]">100<span className="ml-1 text-sm font-normal">%</span></p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--color-outline-variant)] pt-3">
              <span className="text-sm text-[var(--color-on-surface-variant)]">Active users: 842</span>
              <button className="text-sm font-bold text-[var(--color-secondary)] hover:underline">Config</button>
            </div>
          </div>
        </div>
      </div>

      {/* Lower row: throughput chart + error log */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">

        {/* Message Throughput chart */}
        <div className="xl:col-span-8 rounded-xl border border-[var(--color-outline-variant)] bg-white p-5">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-bold text-[var(--color-on-surface)]">Message Throughput</h3>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-xs">
                <span className="h-2 w-2 rounded-full bg-[var(--color-secondary)]" />
                <span className="text-[var(--color-on-surface-variant)]">Sent</span>
              </span>
              <span className="flex items-center gap-1.5 text-xs">
                <span className="h-2 w-2 rounded-full bg-[var(--color-primary-container)]" />
                <span className="text-[var(--color-on-surface-variant)]">Received</span>
              </span>
            </div>
          </div>
          <div className="relative h-[200px] w-full">
            {/* Y-axis labels */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none py-1">
              <div className="w-full border-t border-[var(--color-outline-variant)]/30 text-[10px] text-[var(--color-outline)]">50k</div>
              <div className="w-full border-t border-[var(--color-outline-variant)]/30 text-[10px] text-[var(--color-outline)]">25k</div>
              <div className="w-full border-t border-[var(--color-outline-variant)]/30 text-[10px] text-[var(--color-outline)]">0</div>
            </div>
            {/* Bar chart */}
            <div className="absolute inset-x-0 bottom-0 flex items-end gap-1 px-2" style={{ top: "0" }}>
              {[60, 45, 70, 85, 40, 55, 90, 65, 30, 80, 50, 75].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-sm bg-[var(--color-secondary)]/20 hover:bg-[var(--color-secondary)] transition-colors"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
          <div className="mt-3 flex justify-between px-2 text-[10px] text-[var(--color-outline)]">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>23:59</span>
          </div>
        </div>

        {/* Recent Errors */}
        <div className="xl:col-span-4 rounded-xl border border-[var(--color-outline-variant)] bg-white p-5">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-bold text-[var(--color-on-surface)]">Recent Errors</h3>
            <button className="rounded-md p-1.5 hover:bg-surface-container-low transition-colors">
              <span className="material-symbols-outlined text-[20px] text-[var(--color-on-surface-variant)]">filter_list</span>
            </button>
          </div>
          <div className="space-y-3">
            <ErrorLogEntry
              icon="report"
              iconColor="text-[var(--color-error)]"
              borderColor="border-[var(--color-error)]"
              title="Instagram Auth Failure"
              time="2m ago"
              detail="OAuth 2.0 token refresh failed with code 401."
            />
            <ErrorLogEntry
              icon="warning"
              iconColor="text-orange-400"
              borderColor="border-orange-400"
              title="WhatsApp High Latency"
              time="14m ago"
              detail="API response time exceeded 2000ms threshold."
            />
            <ErrorLogEntry
              icon="report"
              iconColor="text-[var(--color-error)]"
              borderColor="border-[var(--color-error)]"
              title="Webhook Endpoint 502"
              time="45m ago"
              detail="Bad Gateway error on customer-feedback endpoint."
            />
            <ErrorLogEntry
              icon="report"
              iconColor="text-[var(--color-error)]"
              borderColor="border-[var(--color-error)]"
              title="Rate Limit Exceeded"
              time="1h ago"
              detail="Messenger API rate limit 80% consumed."
            />
          </div>
          <button className="mt-4 w-full rounded-lg border border-[var(--color-outline-variant)] py-2 text-xs font-bold uppercase tracking-widest text-[var(--color-on-surface-variant)] hover:bg-surface-container-low transition-colors">
            View All Activity
          </button>
        </div>
      </div>
    </div>
  );
}

function ErrorLogEntry({
  icon,
  iconColor,
  borderColor,
  title,
  time,
  detail,
}: {
  icon: string;
  iconColor: string;
  borderColor: string;
  title: string;
  time: string;
  detail: string;
}) {
  return (
    <div className={`flex gap-3 rounded-lg border-l-4 p-3 hover:bg-surface-container-low transition-colors cursor-pointer ${borderColor}`}>
      <div className="flex-shrink-0">
        <span className={`material-symbols-outlined ${iconColor}`}>{icon}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <span className="truncate text-sm font-bold text-[var(--color-on-surface)]">{title}</span>
          <span className="whitespace-nowrap text-xs text-[var(--color-outline)]">{time}</span>
        </div>
        <p className="truncate text-xs text-[var(--color-on-surface-variant)]">{detail}</p>
      </div>
    </div>
  );
}

// RolesView has been moved to features/roles/roles-view.tsx
// It is re-exported here for backward compatibility only.
export { RolesView } from "@/features/roles/roles-view";
