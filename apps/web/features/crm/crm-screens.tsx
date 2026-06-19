"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bot,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  FileText,
  Filter,
  History,
  KeyRound,
  Megaphone,
  MessageCircle,
  MoreVertical,
  Plus,
  Search,
  Send,
  Shield,
  Sparkles,
  Star,
  Timer,
  Trash2,
  Upload,
  UserPlus,
  Users,
  WalletCards
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createCampaign, createContact, createTicket, listCampaigns, listContacts, listTickets, type CampaignRecord, type ContactRecord, type TicketRecord } from "@/lib/api-client";
import { useApiResource } from "@/hooks/use-api-resource";

const contacts = [
  { initials: "PN", name: "Paula Neven", id: "#88219", phone: "+34 600 000 000", email: "pneven@example.com", status: "Activo", tags: ["VIP", "Whale"], balance: "$12,450.00", prizes: "12" },
  { initials: "JT", name: "Jonathan Test", id: "#88344", phone: "+34 611 111 111", email: "j.test@service.com", status: "Bloqueado", tags: ["Fraude"], balance: "$0.00", prizes: "0" },
  { initials: "DM", name: "Diana Madre", id: "#88502", phone: "+34 622 222 222", email: "dmadre@inprint.es", status: "Pendiente", tags: ["Inprint", "New"], balance: "$245.50", prizes: "2" }
];

const consentRows = [
  { initials: "AC", name: "Alejandro Castro", email: "a.castro@empresa.com", type: "WhatsApp", date: "15 Oct 2023", ip: "192.168.1.45", status: "Activo" },
  { initials: "ML", name: "Mariana Lopez", email: "mariana.l@gmail.com", type: "Email Marketing", date: "12 Oct 2023", ip: "186.124.55.2", status: "Revocado" },
  { initials: "JV", name: "Julian Valencia", email: "j.valencia@outlook.com", type: "SMS Transaccional", date: "11 Oct 2023", ip: "201.21.98.110", status: "Activo" },
  { initials: "EP", name: "Elena Pineda", email: "elena.p@corp.net", type: "WhatsApp", date: "09 Oct 2023", ip: "190.10.22.44", status: "Activo" }
];

const audiences = [
  { name: "Apostadores VIP activos 7d", size: "12,402", filters: ["Status: VIP", "Activity: < 7d"], conversion: "8.5%", width: "85%" },
  { name: "Reactivos - 30 dias sin juego", size: "8,210", filters: ["Inactive: > 30d", "Last Balance: > 0"], conversion: "4.2%", width: "42%" },
  { name: "Nuevos Registros - Sin Deposito", size: "2,450", filters: ["Reg: < 48h", "FTD: False"], conversion: "1.5%", width: "15%" }
];

const agents = [
  { initials: "JD", name: "Javier Dominguez", role: "Soporte Nivel 2", status: "Online", conversations: "8", frt: "42s", csat: "4.9", load: "80%" },
  { initials: "MR", name: "Martin Ruiz", role: "Moderador Senior", status: "Break", conversations: "0", frt: "1m 12s", csat: "4.7", load: "0%" },
  { initials: "LC", name: "Lucia Costa", role: "Soporte Especializado", status: "Online", conversations: "12", frt: "2m 05s", csat: "4.5", load: "100%" },
  { initials: "CS", name: "Carla Soto", role: "Agente de Retencion", status: "Offline", conversations: "0", frt: "58s", csat: "4.8", load: "0%" }
];

export function ContactsView() {
  const contactsResource = useApiResource(listContacts);
  const rows = contactsResource.data?.length ? contactsResource.data.map(mapContactRecord) : contacts;
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onCreateContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    const form = new FormData(event.currentTarget);

    try {
      await createContact({
        primaryPhone: String(form.get("primaryPhone") ?? ""),
        fullName: String(form.get("fullName") ?? ""),
        email: String(form.get("email") ?? "")
      });
      event.currentTarget.reset();
      setFormOpen(false);
      contactsResource.refetch();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No fue posible crear el contacto.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <LightCanvas>
      <PageHeading title="Contactos" description="Gestiona tu base de datos de usuarios, segmentos y estados en tiempo real." actions={<><Button variant="outline"><Upload className="size-4" />Importar CSV</Button><Button onClick={() => setFormOpen((value) => !value)}><UserPlus className="size-4" />Nuevo contacto</Button></>} />
      <DataNotice loading={contactsResource.loading} error={contactsResource.error} source={contactsResource.source} fallbackLabel="contactos demo" />
      {formOpen ? <CreatePanel error={formError} onSubmit={onCreateContact} saving={saving} submitLabel="Crear contacto"><Field label="Nombre"><input className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" name="fullName" placeholder="Nombre completo" /></Field><Field label="Telefono"><input className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" name="primaryPhone" placeholder="+573001112233" required minLength={8} /></Field><Field label="Email"><input className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" name="email" placeholder="cliente@empresa.com" type="email" /></Field></CreatePanel> : null}
      <Card className="mb-6 grid gap-4 border-[#c7c4d8] bg-white p-4 shadow-sm md:grid-cols-[1fr_150px_150px_150px_auto]">
        <Field label="Buscador"><div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#777587]" /><input className="w-full rounded-lg border border-[#c7c4d8] py-2 pl-10 pr-3 text-sm" placeholder="Nombre o email..." /></div></Field>
        <SelectField label="Estado" values={["Todos", "Activo", "Bloqueado", "Pendiente"]} />
        <SelectField label="Segmento" values={["Cualquiera", "VIP", "Nuevos", "Inactivos"]} />
        <SelectField label="KYC" values={["Verificado", "No verificado", "En revision"]} />
        <div className="flex items-end"><button className="rounded-lg border border-[#c7c4d8] p-2 text-[#464555]"><Filter className="size-5" /></button></div>
      </Card>
      <DataCard>
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f5f2ff] text-xs uppercase tracking-wide text-[#777587]"><tr>{["Nombre", "Contacto", "Estado", "Etiquetas", "Saldo (USD)", "Premios", "Acciones"].map((h) => <th className="px-6 py-4" key={h}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-[#c7c4d8]/40">{rows.map((contact) => <tr className="hover:bg-[#f5f2ff]" key={contact.id}><td className="px-6 py-5"><Person initials={contact.initials} name={contact.name} meta={`ID: ${contact.id}`} /></td><td className="px-6 py-5"><p>{contact.phone}</p><p className="text-[#464555]">{contact.email}</p></td><td className="px-6 py-5"><Status status={contact.status} /></td><td className="px-6 py-5"><Tags tags={contact.tags} /></td><td className="px-6 py-5 font-black">{contact.balance}</td><td className="px-6 py-5 font-semibold text-[#7e3000]">{contact.prizes}</td><td className="px-6 py-5"><div className="flex justify-end gap-2 text-[#464555]"><MessageCircle className="size-4" /><Trash2 className="size-4 text-[#ba1a1a]" /></div></td></tr>)}</tbody>
        </table>
        <Pagination label="Mostrando 1-10 de 2,482 contactos" />
      </DataCard>
      <div className="mt-8 grid gap-4 md:grid-cols-4">
        <Metric label="Total Contactos" value="24.8k" note="+12% vs mes anterior" icon={Users} />
        <Metric label="Usuarios Activos" value="18.2k" note="73% de la base" icon={CheckCircle2} />
        <Metric label="Saldo Total (AUM)" value="$2.4M" note="Average $132 / user" icon={WalletCards} />
        <Metric label="Ratio Conversion" value="4.8%" note="Sincronizado hace 2m" icon={BarChart3} />
      </div>
    </LightCanvas>
  );
}

export function KnowledgeBaseView() {
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const KB_STATS = [
    { icon: "menu_book", label: "Total Articles", value: "1,284", delta: "+12%", deltaPositive: true },
    { icon: "public", label: "Live Documentation", value: "842", badge: "STABLE", badgeColor: "#16a34a" },
    { icon: "rate_review", label: "Pending Reviews", value: "43", badge: "URGENT", badgeColor: "#dc2626" },
    { icon: "smart_toy", label: "AI Agent Queries", value: "45.2k", delta: "+18%", deltaPositive: true },
  ];

  const ARTICLES = [
    {
      title: "Conditional Flow Setup for Retention Agents",
      category: "Agents / Flows",
      status: "Published",
      agents: ["JD", "MR", "LC"],
      modified: "2 hours ago",
    },
    {
      title: "Maximizing ROI: Predictive Segmentation in Gaming Leads",
      category: "CRM / Audiences",
      status: "Published",
      agents: ["CS", "JD"],
      modified: "1 day ago",
    },
    {
      title: "Zendesk Integration — Advanced Webhook Configuration",
      category: "Integrations / Zendesk",
      status: "Review",
      agents: ["MR"],
      modified: "3 days ago",
    },
    {
      title: "KYC Document Verification Escalation Playbook",
      category: "Support / Compliance",
      status: "Draft",
      agents: [],
      modified: "1 week ago",
    },
  ];

  const GAPS = [
    {
      icon: "warning",
      title: "Webhook API — No Coverage",
      description: "12 unresolved agent queries in the last 7 days with no matching article.",
    },
    {
      icon: "lightbulb",
      title: "Crypto Withdrawal FAQs",
      description: "High volume topic detected. Suggested article can be auto-drafted from chat logs.",
    },
  ];

  function statusPill(status: string) {
    const cfg: Record<string, { bg: string; color: string }> = {
      Published: { bg: "#dcfce7", color: "#15803d" },
      Review: { bg: "#fef9c3", color: "#92400e" },
      Draft: { bg: "#f3f4f6", color: "#374151" },
    };
    const s = cfg[status] ?? cfg["Draft"];
    return (
      <span
        style={{
          background: s.bg,
          color: s.color,
          borderRadius: "999px",
          padding: "0.2rem 0.65rem",
          fontSize: "0.7rem",
          fontWeight: 800,
        }}
      >
        {status}
      </span>
    );
  }

  return (
    <div
      style={{
        background: "var(--color-surface-container-low)",
        minHeight: "100vh",
        padding: "2rem",
        color: "var(--color-on-surface)",
        fontFamily: "inherit",
      }}
    >
      {/* Breadcrumb */}
      <p
        style={{
          fontSize: "0.75rem",
          fontWeight: 600,
          opacity: 0.5,
          marginBottom: "0.75rem",
          display: "flex",
          alignItems: "center",
          gap: "0.3rem",
        }}
      >
        Knowledge Base
        <span className="material-symbols-outlined" style={{ fontSize: "0.875rem" }}>chevron_right</span>
        Technical Specs
      </p>

      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <h1 style={{ fontSize: "2rem", fontWeight: 900, letterSpacing: "-0.03em", margin: 0 }}>
          Article Repository
        </h1>
        <div style={{ display: "flex", gap: "0.625rem", alignItems: "center", flexWrap: "wrap" }}>
          {/* View toggle */}
          <div
            style={{
              display: "inline-flex",
              border: "1px solid var(--color-outline-variant)",
              borderRadius: "0.5rem",
              overflow: "hidden",
            }}
          >
            {(["list", "grid"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                style={{
                  padding: "0.45rem 0.75rem",
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  border: "none",
                  background:
                    viewMode === mode
                      ? "var(--color-secondary)"
                      : "transparent",
                  color: viewMode === mode ? "#fff" : "var(--color-on-surface)",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>
                  {mode === "list" ? "view_list" : "grid_view"}
                </span>
                {mode === "list" ? "List View" : "Grid View"}
              </button>
            ))}
          </div>
          <button
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
              padding: "0.5rem 0.875rem",
              borderRadius: "0.5rem",
              fontSize: "0.8125rem",
              fontWeight: 700,
              cursor: "pointer",
              border: "1px solid var(--color-outline-variant)",
              background: "transparent",
              color: "var(--color-on-surface)",
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>filter_list</span>
            Filters
          </button>
          <button
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
              padding: "0.5rem 0.875rem",
              borderRadius: "0.5rem",
              fontSize: "0.8125rem",
              fontWeight: 700,
              cursor: "pointer",
              border: "1px solid var(--color-secondary)",
              background: "var(--color-secondary)",
              color: "#fff",
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>add</span>
            New Article
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        {KB_STATS.map((stat) => (
          <div
            key={stat.label}
            style={{
              background: "var(--color-surface-container-lowest)",
              border: "1px solid var(--color-outline-variant)",
              borderRadius: "1rem",
              padding: "1.25rem",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "0.75rem",
              }}
            >
              <span
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                  opacity: 0.5,
                }}
              >
                {stat.label}
              </span>
              <span
                className="material-symbols-outlined"
                style={{ fontSize: "1.25rem", color: "var(--color-secondary)" }}
              >
                {stat.icon}
              </span>
            </div>
            <p
              style={{
                fontSize: "1.875rem",
                fontWeight: 900,
                letterSpacing: "-0.03em",
                margin: "0 0 0.4rem",
              }}
            >
              {stat.value}
            </p>
            {stat.delta && (
              <p
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: stat.deltaPositive ? "#16a34a" : "var(--color-error)",
                  margin: 0,
                }}
              >
                {stat.delta} vs last month
              </p>
            )}
            {stat.badge && (
              <span
                style={{
                  background: stat.badgeColor + "20",
                  color: stat.badgeColor,
                  border: "1px solid " + stat.badgeColor + "40",
                  borderRadius: "0.375rem",
                  fontSize: "0.65rem",
                  fontWeight: 800,
                  padding: "0.15rem 0.45rem",
                  letterSpacing: "0.06em",
                }}
              >
                {stat.badge}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Article Table */}
      <div
        style={{
          background: "var(--color-surface-container-lowest)",
          border: "1px solid var(--color-outline-variant)",
          borderRadius: "1rem",
          overflow: "hidden",
          marginBottom: "1.5rem",
          boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        }}
      >
        <div
          style={{
            padding: "1.125rem 1.5rem",
            borderBottom: "1px solid var(--color-outline-variant)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span style={{ fontWeight: 900, fontSize: "1rem" }}>Articles</span>
          <span style={{ fontSize: "0.8rem", opacity: 0.5 }}>{ARTICLES.length} entries</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" }}>
            <thead>
              <tr
                style={{
                  background: "var(--color-surface-container-low)",
                  borderBottom: "1px solid var(--color-outline-variant)",
                }}
              >
                {["Title", "Status", "Agent Access", "Last Modified", "Actions"].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "0.75rem 1.25rem",
                      textAlign: "left",
                      fontWeight: 800,
                      fontSize: "0.7rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.07em",
                      opacity: 0.55,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ARTICLES.map((article, idx) => (
                <tr
                  key={article.title}
                  style={{
                    borderBottom:
                      idx < ARTICLES.length - 1
                        ? "1px solid var(--color-outline-variant)"
                        : "none",
                  }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLElement).style.background =
                      "var(--color-surface-container-low)")
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLElement).style.background = "transparent")
                  }
                >
                  {/* Title */}
                  <td style={{ padding: "1rem 1.25rem", maxWidth: "360px" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.65rem" }}>
                      <span
                        className="material-symbols-outlined"
                        style={{
                          fontSize: "1.25rem",
                          color: "var(--color-secondary)",
                          flexShrink: 0,
                          marginTop: "0.05rem",
                        }}
                      >
                        article
                      </span>
                      <div>
                        <p style={{ fontWeight: 700, margin: "0 0 0.2rem" }}>{article.title}</p>
                        <p style={{ margin: 0, fontSize: "0.7rem", opacity: 0.5 }}>
                          {article.category}
                        </p>
                      </div>
                    </div>
                  </td>
                  {/* Status */}
                  <td style={{ padding: "1rem 1.25rem" }}>{statusPill(article.status)}</td>
                  {/* Agent Access */}
                  <td style={{ padding: "1rem 1.25rem" }}>
                    {article.agents.length === 0 ? (
                      <span style={{ opacity: 0.35, fontSize: "0.75rem" }}>—</span>
                    ) : (
                      <div style={{ display: "flex" }}>
                        {article.agents.map((abbr, i) => (
                          <div
                            key={abbr}
                            style={{
                              width: "1.75rem",
                              height: "1.75rem",
                              borderRadius: "50%",
                              background: "var(--color-secondary)",
                              color: "#fff",
                              border: "2px solid var(--color-surface-container-lowest)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "0.6rem",
                              fontWeight: 800,
                              marginLeft: i > 0 ? "-0.5rem" : "0",
                              zIndex: article.agents.length - i,
                            }}
                          >
                            {abbr}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  {/* Last Modified */}
                  <td style={{ padding: "1rem 1.25rem", opacity: 0.6 }}>{article.modified}</td>
                  {/* Actions */}
                  <td style={{ padding: "1rem 1.25rem" }}>
                    <button
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        padding: "0.3rem",
                        borderRadius: "0.375rem",
                        display: "flex",
                        alignItems: "center",
                        opacity: 0.5,
                        color: "var(--color-on-surface)",
                      }}
                      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.opacity = "1")}
                      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.opacity = "0.5")}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: "1.125rem" }}>
                        more_vert
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom 2-col section */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.25rem",
        }}
      >
        {/* Agent Optimization Tool — dark banner */}
        <div
          style={{
            background: "#0f172a",
            borderRadius: "1rem",
            padding: "1.75rem",
            color: "#fff",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
            boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem" }}>
            <span
              className="material-symbols-outlined"
              style={{ fontSize: "1.5rem", color: "#818cf8" }}
            >
              psychology
            </span>
            <span style={{ fontWeight: 900, fontSize: "1.125rem" }}>Agent Optimization Tool</span>
          </div>
          <p style={{ fontSize: "0.875rem", opacity: 0.7, margin: 0, lineHeight: 1.6 }}>
            Analyze your knowledge base against recent agent queries to surface coverage gaps,
            redundant articles, and optimization opportunities.
          </p>
          <div style={{ marginTop: "0.5rem" }}>
            <button
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                padding: "0.6rem 1.1rem",
                borderRadius: "0.5rem",
                fontSize: "0.8125rem",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                background: "var(--color-secondary)",
                color: "#fff",
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>
                play_arrow
              </span>
              Run Analysis
            </button>
          </div>
        </div>

        {/* Content Gaps */}
        <div
          style={{
            background: "var(--color-surface-container-lowest)",
            border: "1px solid var(--color-outline-variant)",
            borderRadius: "1rem",
            padding: "1.5rem",
            boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
          }}
        >
          <h2 style={{ fontWeight: 900, fontSize: "0.9375rem", margin: "0 0 1.125rem" }}>
            Content Gaps
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
            {GAPS.map((gap) => (
              <div
                key={gap.title}
                style={{
                  display: "flex",
                  gap: "0.875rem",
                  alignItems: "flex-start",
                  padding: "0.875rem",
                  background: "var(--color-surface-container-low)",
                  borderRadius: "0.625rem",
                  border: "1px solid var(--color-outline-variant)",
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{
                    fontSize: "1.375rem",
                    color: gap.icon === "warning" ? "#f59e0b" : "var(--color-secondary)",
                    flexShrink: 0,
                  }}
                >
                  {gap.icon}
                </span>
                <div>
                  <p style={{ fontWeight: 800, fontSize: "0.8125rem", margin: "0 0 0.25rem" }}>
                    {gap.title}
                  </p>
                  <p style={{ fontSize: "0.75rem", opacity: 0.65, margin: 0, lineHeight: 1.5 }}>
                    {gap.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ConsentManagementView() {
  return (
    <LightCanvas>
      <PageHeading title="Gestion de Consentimientos" description="Monitoreo centralizado de politicas GDPR y Habeas Data." actions={<><Button variant="outline"><History className="size-4" />Audit Log</Button><Button><Download className="size-4" />Exportar Auditoria</Button></>} />
      <div className="mb-6 grid gap-4 md:grid-cols-4"><SelectField label="Canal" values={["Todos los canales", "WhatsApp", "Email Marketing", "SMS Transaccional"]} /><SelectField label="Estado" values={["Todos los estados", "Activo", "Revocado", "Pendiente"]} /><Field label="Rango de Fecha"><input className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" defaultValue="Ultimos 30 dias" /></Field><div className="flex items-end"><Button className="w-full" variant="outline">Limpiar Filtros</Button></div></div>
      <DataCard>
        <table className="w-full text-left text-sm"><thead className="bg-[#f5f2ff] text-xs uppercase text-[#464555]"><tr>{["Usuario / Contacto", "Tipo", "Fecha", "IP de Registro", "Estado", "Acciones"].map((h) => <th className="px-5 py-4" key={h}>{h}</th>)}</tr></thead><tbody className="divide-y divide-[#c7c4d8]/50">{consentRows.map((row) => <tr className="hover:bg-[#f5f2ff]" key={row.email}><td className="px-5 py-4"><Person initials={row.initials} name={row.name} meta={row.email} /></td><td className="px-5 py-4"><span className="inline-flex items-center gap-2 rounded-lg border border-[#c7c4d8] bg-[#f0ecf9] px-3 py-1"><MessageCircle className="size-4 text-[#3525cd]" />{row.type}</span></td><td className="px-5 py-4"><p>{row.date}</p><p className="text-xs text-[#777587]">14:22:10 UTC</p></td><td className="px-5 py-4 font-mono text-[#464555]">{row.ip}</td><td className="px-5 py-4"><Status status={row.status} /></td><td className="px-5 py-4"><MoreVertical className="size-5 text-[#777587]" /></td></tr>)}</tbody></table>
        <Pagination label="Mostrando 1 a 4 de 1,280 consentimientos" />
      </DataCard>
      <Card className="mt-6 flex gap-4 border-[#c7c4d8] bg-[#f5f2ff] p-6 shadow-sm"><Shield className="size-8 text-[#3525cd]" /><div><h3 className="font-black">Recordatorio de Cumplimiento</h3><p className="mt-1 text-sm leading-6 text-[#464555]">Todos los registros de consentimiento estan encriptados y sellados por tiempo bajo estandares internacionales de proteccion de datos.</p></div></Card>
    </LightCanvas>
  );
}

export function AudiencesView() {
  return (
    <LightCanvas>
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="border-[#c7c4d8] bg-white p-6 shadow-sm xl:col-span-8">
          <div className="mb-6 flex items-center justify-between"><h1 className="text-xl font-black">Generador de Segmentos Inteligentes</h1><span className="rounded bg-[#e2dfff] px-2 py-1 text-xs font-black text-[#3525cd]">IA ASISTIDA</span></div>
          <div className="rounded-lg border border-dashed border-[#c7c4d8] bg-[#f5f2ff] p-4"><p className="mb-4 text-sm"><span className="mr-2 rounded bg-[#3525cd] px-2 py-1 text-xs font-black text-white">SI</span>El usuario cumple las siguientes condiciones:</p>{["Nivel de Usuario es igual a Apostador VIP", "Ultima actividad es en los ultimos 7 dias"].map((rule) => <div className="mb-2 flex items-center justify-between rounded border border-[#c7c4d8] bg-white p-3 text-sm" key={rule}><span>{rule}</span><Trash2 className="size-4 text-[#ba1a1a]" /></div>)}<button className="mt-2 flex items-center gap-2 text-sm font-black text-[#3525cd]"><Plus className="size-4" />Anadir filtro de comportamiento</button></div>
          <Card className="mt-5 border-teal-100 bg-teal-50 p-4"><p className="font-black text-[#006a61]">Sugerencia del Sistema</p><p className="mt-1 text-sm text-[#464555]">Detectamos 1,240 usuarios con comportamiento similar que podrian estar en riesgo de abandono.</p></Card>
          <div className="mt-6 flex justify-end gap-3"><Button variant="outline">Guardar Borrador</Button><Button>Crear Audiencia</Button></div>
        </Card>
        <section className="grid gap-6 xl:col-span-4"><Metric label="Tamano Estimado" value="42,851" note="Representa el 18% de tu base total." icon={Users} /><Metric label="Conversion Proyectada" value="12.4%" note="Basado en campanas similares de Retention VIP." icon={BarChart3} /></section>
      </div>
      <DataCard className="mt-6">
        <div className="flex items-center justify-between border-b border-[#c7c4d8] bg-white p-5"><h2 className="font-black">Audiencias Guardadas</h2><div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#777587]" /><input className="rounded-lg border border-[#c7c4d8] py-2 pl-10 pr-3 text-sm" placeholder="Buscar audiencia..." /></div></div>
        <table className="w-full text-left text-sm"><thead className="bg-[#f5f2ff] text-xs uppercase text-[#464555]"><tr>{["Nombre", "Tamano", "Filtros Activos", "Hist. Conversion", "Acciones"].map((h) => <th className="px-6 py-4" key={h}>{h}</th>)}</tr></thead><tbody className="divide-y divide-[#c7c4d8]/40">{audiences.map((audience) => <tr className="hover:bg-[#f5f2ff]" key={audience.name}><td className="px-6 py-4"><p className="font-black">{audience.name}</p><p className="text-xs text-[#777587]">Actualizado hace 24 min</p></td><td className="px-6 py-4">{audience.size}</td><td className="px-6 py-4"><Tags tags={audience.filters} /></td><td className="px-6 py-4"><div className="flex items-center gap-2"><span className="h-1.5 w-20 rounded bg-[#e4e1ee]"><span className="block h-full rounded bg-[#006a61]" style={{ width: audience.width }} /></span><b className="text-[#006a61]">{audience.conversion}</b></div></td><td className="px-6 py-4 text-right"><Button size="sm"><Megaphone className="size-4" />Enviar Campana</Button></td></tr>)}</tbody></table>
      </DataCard>
    </LightCanvas>
  );
}

export function SocialInboxView() {
  const channels = [["Facebook", "12.4k", "4.2%"], ["Instagram", "45.8k", "12.5%"], ["Telegram", "8.1k", "-0.8%"]];
  return (
    <LightCanvas>
      <PageHeading title="Social Inbox" description="Gestiona tus interacciones a traves de multiples canales en tiempo real." actions={<><Button variant="outline"><CalendarDays className="size-4" />Ultimos 7 dias</Button><Button><Download className="size-4" />Exportar Reporte</Button></>} />
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="border-[#c7c4d8] bg-white p-6 shadow-sm xl:col-span-8"><div className="mb-8 flex justify-between"><h2 className="font-black">Evolucion de Interacciones</h2><Legend /></div><div className="relative flex h-64 items-end gap-4 overflow-hidden border-b border-l border-[#c7c4d8] px-4">{["40%", "65%", "50%", "85%", "70%", "95%", "60%", "45%", "75%", "60%"].map((h, i) => <div className="flex-1 rounded-t bg-[#3525cd]/40" style={{ height: h }} key={`${h}-${i}`} />)}</div></Card>
        <div className="grid gap-4 xl:col-span-4">{channels.map(([name, value, trend]) => <Card className="flex items-center gap-4 border-[#c7c4d8] bg-white p-5 shadow-sm" key={name}><div className="flex size-12 items-center justify-center rounded-lg bg-[#e2dfff] text-[#3525cd]"><Send className="size-5" /></div><div className="flex-1"><p className="text-xs font-black text-[#464555]">{name}</p><p className="text-2xl font-black">{value}</p></div><span className={trend.startsWith("-") ? "font-black text-[#ba1a1a]" : "font-black text-[#006a61]"}>{trend}</span></Card>)}</div>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-12"><SocialMessages /><SocialComments /></div>
    </LightCanvas>
  );
}

export function AgentsView() {
  return (
    <LightCanvas>
      <div className="mb-6 grid gap-4 md:grid-cols-4"><Metric label="Ocupacion del Equipo" value="84%" note="21 de 25 agentes activos" icon={Users} /><Metric label="Conversaciones Activas" value="142" note="12% vs ayer" icon={MessageCircle} /><Metric label="Promedio FRT" value="1m 45s" note="+8s de demora" icon={Timer} /><Metric label="CSAT Global" value="4.8/5" note="Nivel de excelencia" icon={Star} /></div>
      <div className="grid gap-6 xl:grid-cols-12">
        <DataCard className="xl:col-span-9"><div className="flex items-center justify-between border-b border-[#c7c4d8] bg-white p-5"><h1 className="font-black">Rendimiento de Agentes</h1><div className="flex gap-2"><Button variant="outline">Filtrar</Button><Button><Plus className="size-4" />Invitar Agente</Button></div></div><table className="w-full text-left text-sm"><thead className="bg-[#f5f2ff] text-xs uppercase text-[#464555]"><tr>{["Agente", "Estado", "Conv. Activas", "FRT", "CSAT", "Acciones"].map((h) => <th className="px-6 py-4" key={h}>{h}</th>)}</tr></thead><tbody className="divide-y divide-[#c7c4d8]/40">{agents.map((agent) => <tr className="hover:bg-[#f5f2ff]" key={agent.name}><td className="px-6 py-4"><Person initials={agent.initials} name={agent.name} meta={agent.role} /></td><td className="px-6 py-4"><Status status={agent.status} /></td><td className="px-6 py-4"><div className="flex items-center gap-2"><b>{agent.conversations}</b><span className="h-1.5 w-16 rounded bg-[#e4e1ee]"><span className="block h-full rounded bg-[#006a61]" style={{ width: agent.load }} /></span></div></td><td className="px-6 py-4">{agent.frt}</td><td className="px-6 py-4 font-black text-[#006a61]">{agent.csat}</td><td className="px-6 py-4"><div className="flex justify-end gap-2 text-[#464555]"><BarChart3 className="size-4" /><KeyRound className="size-4" /></div></td></tr>)}</tbody></table></DataCard>
        <aside className="space-y-4 xl:col-span-3"><Card className="relative overflow-hidden border-[#4f46e5] bg-[#4f46e5] p-6 text-white shadow-lg"><h2 className="font-black">Recomendacion AI</h2><p className="mt-2 text-sm opacity-90">Alta carga en Soporte Nivel 2. Reasigna 2 agentes de General a Especializado para normalizar FRT.</p><Button className="mt-4 bg-white text-[#3525cd]">Optimizar Ahora</Button><Sparkles className="absolute -bottom-5 -right-5 size-28 opacity-15" /></Card><Card className="border-[#c7c4d8] bg-white p-6 shadow-sm"><h2 className="mb-4 text-xs font-black uppercase text-[#464555]">Top Agentes del Mes</h2>{["Javier D.", "Carla S.", "Martin R."].map((name, index) => <div className="flex justify-between py-2" key={name}><span><b className="mr-3 text-[#777587]">0{index + 1}</b>{name}</span><b className="text-[#006a61]">{98 - index * 2}% CSAT</b></div>)}</Card></aside>
      </div>
    </LightCanvas>
  );
}

export function TrafficSourcesView() {
  const sources = [
    ["Meta Ads (Retargeting)", "840", "2.4%", "$8.40", "5.2%", "5.2x", "Optimo", "#1877F2"],
    ["Google Search (Branded)", "1,120", "12.8%", "$15.20", "8.1%", "3.8x", "Estable", "#EA4335"],
    ["Google Organic", "452", "1.1%", "$0.00", "2.5%", "--", "En crecimiento", "#34A853"],
    ["Twitter (X) Ads", "148", "0.8%", "$32.10", "0.4%", "0.8x", "Critico", "#111827"]
  ];

  return (
    <LightCanvas>
      <PageHeading title="Fuentes de Trafico" description="Analitica por canal, origen y retorno de inversion." actions={<><Button variant="outline"><CalendarDays className="size-4" />Ultimos 30 dias</Button><Button variant="outline"><Download className="size-4" />Exportar reporte</Button></>} />
      <div className="mb-6 grid gap-4 md:grid-cols-4"><Metric label="Leads Totales" value="2,841" note="+12.4%" icon={Users} /><Metric label="Avg. CPL" value="$12.45" note="+2.1%" icon={WalletCards} /><Metric label="ROI Promedio" value="4.2x" note="+5.8%" icon={BarChart3} /><Metric label="Conversion Web" value="3.8%" note="+0.4%" icon={CheckCircle2} /></div>
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="border-[#c7c4d8] bg-white shadow-sm xl:col-span-8">
          <div className="grid md:grid-cols-[1fr_260px]">
            <div className="p-6">
              <div className="mb-6 flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-lg bg-[#1877F2] text-white"><Megaphone className="size-5" /></div><div><h2 className="font-black">Meta Ads (Instagram & FB)</h2><p className="text-sm text-[#464555]">Campana de retargeting activa</p></div></div>
              <div className="relative h-56 overflow-hidden rounded-xl bg-[#f5f2ff] p-4">
                <svg className="h-full w-full text-[#3525cd]" preserveAspectRatio="none" viewBox="0 0 400 120"><path d="M0,92 L42,70 L84,98 L126,45 L168,58 L210,22 L252,52 L294,36 L336,72 L378,18 L400,34" fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" /><path d="M0,92 L42,70 L84,98 L126,45 L168,58 L210,22 L252,52 L294,36 L336,72 L378,18 L400,34 L400,120 L0,120 Z" fill="currentColor" opacity="0.08" /></svg>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-4 border-t border-[#c7c4d8] pt-5">{[["CPL", "$8.40"], ["ROI", "5.2x"], ["Gasto", "$12,400"]].map(([label, value]) => <div key={label}><p className="text-xs font-bold text-[#777587]">{label}</p><p className="text-xl font-black text-[#3525cd]">{value}</p></div>)}</div>
            </div>
            <div className="border-l border-[#c7c4d8] bg-[#f5f2ff] p-6"><h3 className="mb-5 font-black">Distribucion de Leads</h3>{[["Formulario FB", "65%"], ["Sitio Web", "25%"], ["WhatsApp Directo", "10%"]].map(([label, width]) => <div className="mb-5" key={label}><div className="mb-2 flex justify-between text-sm font-bold"><span>{label}</span><span>{width}</span></div><div className="h-2 rounded-full bg-[#e4e1ee]"><span className="block h-full rounded-full bg-[#3525cd]" style={{ width }} /></div></div>)}</div>
          </div>
        </Card>
        <Card className="border-[#c7c4d8] bg-white p-6 shadow-sm xl:col-span-4"><div className="mb-6 flex items-center justify-between"><div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-lg bg-[#e4e1ee] font-black text-[#3525cd]">G</div><h2 className="font-black">Google Search</h2></div><MoreVertical className="size-5 text-[#777587]" /></div>{[["Leads", "1,120"], ["CPL", "$15.20"], ["ROI", "3.8x"]].map(([label, value]) => <div className="flex justify-between border-b border-[#c7c4d8]/40 py-4" key={label}><span className="text-[#464555]">{label}</span><b>{value}</b></div>)}<p className="mt-5 text-sm italic text-[#464555]">Altamente eficiente en keywords de intencion de compra.</p></Card>
        <Card className="border-[#c7c4d8] bg-white p-6 shadow-sm xl:col-span-7"><div className="mb-6 flex items-center justify-between"><h2 className="text-xl font-black">Embudo de Conversion</h2><div className="rounded-lg bg-[#f5f2ff] p-1 text-sm font-bold"><span className="rounded bg-white px-3 py-1 shadow-sm">Todos</span><span className="px-3 text-[#777587]">Comparativo</span></div></div>{[["Sesiones", "75,000", "100%", "100%"], ["Leads", "2,841", "45%", "3.8%"], ["Calificados", "852", "24%", "30.1%"], ["Ventas", "142", "12%", "16.7%"]].map(([label, count, width, pct]) => <div className="mb-4 grid grid-cols-[140px_1fr_64px] items-center gap-4" key={label}><div className="text-right"><b>{label}</b><p className="text-xs text-[#777587]">{count}</p></div><div className="h-12 rounded-l-full bg-[#e4e1ee]"><span className="block h-full rounded-l-full bg-[#3525cd]" style={{ width }} /></div><b className="text-sm">{pct}</b></div>)}</Card>
        <div className="grid gap-4 xl:col-span-5"><SourceMini title="Trafico Organico" subtitle="CPL: $0.00 (inversion fija)" value="452 Leads" icon={BarChart3} /><SourceMini title="Referidos / Alianzas" subtitle="ROI: 8.5x (el mas alto)" value="281 Leads" icon={MessageCircle} /><Card className="border-[#4f46e5]/20 bg-[#f5f2ff] p-6 shadow-sm"><h3 className="mb-2 flex items-center gap-2 font-black text-[#3525cd]"><Sparkles className="size-4" />Sugerencia de Optimizacion</h3><p className="text-sm leading-6 text-[#464555]">Meta Ads tiene 15% mas tasa de cierre los fines de semana. Aumenta presupuesto 20% sabados y domingos.</p></Card></div>
        <DataCard className="xl:col-span-12"><div className="flex items-center justify-between border-b border-[#c7c4d8] p-5"><h2 className="font-black">Desglose Detallado por Origen</h2><Filter className="size-5 text-[#464555]" /></div><table className="w-full text-left text-sm"><thead className="bg-[#f5f2ff] text-xs uppercase text-[#464555]"><tr>{["Fuente", "Leads", "CTR", "CPL", "Conversion", "ROI", "Status"].map((h) => <th className="px-6 py-4" key={h}>{h}</th>)}</tr></thead><tbody className="divide-y divide-[#c7c4d8]/40">{sources.map(([name, leads, ctr, cpl, conv, roi, status, color]) => <tr className="hover:bg-[#f5f2ff]" key={name}><td className="px-6 py-4"><span className="mr-2 inline-block size-2 rounded-full" style={{ background: color }} />{name}</td><td className="px-6 py-4">{leads}</td><td className="px-6 py-4">{ctr}</td><td className="px-6 py-4 font-bold">{cpl}</td><td className="px-6 py-4">{conv}</td><td className="px-6 py-4 font-black text-[#006a61]">{roi}</td><td className="px-6 py-4"><Status status={status} /></td></tr>)}</tbody></table></DataCard>
      </div>
    </LightCanvas>
  );
}

export function TicketingView() {
  const ticketsResource = useApiResource(listTickets);
  const contactsResource = useApiResource(listContacts);
  const fallbackTickets = [
    ["#TKT-4921", "Payment failure on crypto withdrawal", "Open", "Critical", "00:12:45", "Alex M.", "2 mins ago"],
    ["#TKT-4918", "Verification documents review pending", "In Progress", "High", "04:45:12", "Jordan S.", "15 mins ago"],
    ["#TKT-4915", "Game disconnect during high-stakes round", "Waiting", "Critical", "-01:05:22", "Elena V.", "45 mins ago"],
    ["#TKT-4902", "Account locked due to suspicious login", "Resolved", "Medium", "--:--:--", "Unassigned", "2 hours ago"]
  ];
  const tickets = ticketsResource.data?.length ? ticketsResource.data.map(mapTicketRecord) : fallbackTickets;
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onCreateTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    const form = new FormData(event.currentTarget);

    try {
      await createTicket({
        contactId: String(form.get("contactId") ?? ""),
        title: String(form.get("title") ?? ""),
        description: String(form.get("description") ?? ""),
        priority: String(form.get("priority") ?? "MEDIUM") as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
      });
      event.currentTarget.reset();
      setFormOpen(false);
      ticketsResource.refetch();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No fue posible crear el ticket.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <LightCanvas>
      <PageHeading title="Tickets" description="Gestion operativa de SLA, prioridades y evidencias." actions={<Button onClick={() => setFormOpen((value) => !value)}><Plus className="size-4" />Nuevo ticket</Button>} />
      <DataNotice loading={ticketsResource.loading} error={ticketsResource.error} source={ticketsResource.source} fallbackLabel="tickets demo" />
      {formOpen ? <CreatePanel error={formError} onSubmit={onCreateTicket} saving={saving} submitLabel="Crear ticket"><Field label="Contacto"><select className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" name="contactId" required>{contactsResource.data?.map((contact) => <option key={contact.id} value={contact.id}>{contact.fullName ?? contact.primaryPhone}</option>) ?? <option value="">Inicia sesion y carga contactos</option>}</select></Field><Field label="Titulo"><input className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" name="title" placeholder="Motivo del ticket" required minLength={3} /></Field><Field label="Prioridad"><select className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" name="priority"><option value="MEDIUM">Media</option><option value="LOW">Baja</option><option value="HIGH">Alta</option><option value="CRITICAL">Critica</option></select></Field><Field label="Descripcion"><textarea className="h-24 w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" name="description" placeholder="Detalle del caso" /></Field></CreatePanel> : null}
      <Card className="mb-6 flex flex-wrap items-center gap-3 border-[#c7c4d8] bg-white p-4 shadow-sm"><Filter className="size-5 text-[#464555]" /><b>Filtros:</b>{["Estado", "Prioridad", "SLA", "Equipo"].map((label) => <select className="rounded-lg border border-[#c7c4d8] bg-white px-3 py-2 text-sm" key={label}><option>{label}: Todos</option></select>)}<Button className="ml-auto" variant="outline">Guardar vista</Button></Card>
      <div className="grid min-h-[680px] gap-6 xl:grid-cols-[1fr_400px]">
        <DataCard><table className="w-full text-left text-sm"><thead className="bg-[#f5f2ff] text-xs uppercase text-[#464555]"><tr>{["ID", "Asunto", "Estado", "Prioridad", "SLA", "Asignado", "Ultima interaccion", ""].map((h) => <th className="px-5 py-4" key={h}>{h}</th>)}</tr></thead><tbody className="divide-y divide-[#c7c4d8]/40">{tickets.map(([id, subject, status, priority, sla, assignee, last], index) => <tr className={index === 1 ? "border-l-4 border-[#3525cd] bg-[#f5f2ff]" : "hover:bg-[#f5f2ff]"} key={id}><td className="px-5 py-5 font-black text-[#3525cd]">{id}</td><td className="px-5 py-5"><b>{subject}</b><p className="text-xs text-[#777587]">Usuario: @{assignee?.toLowerCase()?.replace(" ", "") ?? ""}</p></td><td className="px-5 py-5"><Status status={status} /></td><td className="px-5 py-5 font-black text-[#ba1a1a]">{priority}</td><td className="px-5 py-5 font-mono font-black">{sla}</td><td className="px-5 py-5">{assignee ?? "—"}</td><td className="px-5 py-5 text-[#777587]">{last}</td><td className="px-5 py-5"><MoreVertical className="size-5" /></td></tr>)}</tbody></table></DataCard>
        <TicketDrawer />
      </div>
    </LightCanvas>
  );
}

export function OmniDashboardView() {
  return (
    <LightCanvas>
      <div className="mb-6 grid gap-4 md:grid-cols-4"><Metric label="Conversaciones Activas" value="1,284" note="+12%" icon={MessageCircle} /><Metric label="Casos Resueltos por IA" value="84.2%" note="+5.4%" icon={Sparkles} /><Metric label="Tickets Abiertos" value="42" note="-2%" icon={FileText} /><Metric label="Premios Pendientes" value="$14.2k" note="Estable" icon={WalletCards} /></div>
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="border-[#c7c4d8] bg-white shadow-sm xl:col-span-5"><div className="flex justify-between border-b border-[#c7c4d8] p-5"><h2 className="font-black">Actividad Reciente</h2><button className="text-sm font-black text-[#3525cd]">Ver todo</button></div><div className="space-y-5 p-6">{[["AI Autopilot resolvio Ticket #829", "Consulta general sobre limites de deposito."], ["Nuevo ticket asignado a Sarah Miller", "Jugador high-stakes solicita verificacion."], ["Alerta: Latencia en webhooks", "Demora detectada en Region-East."]].map(([title, text]) => <div className="flex gap-3" key={title}><div className="flex size-9 items-center justify-center rounded-full bg-[#e2dfff] text-[#3525cd]"><Sparkles className="size-4" /></div><div><b>{title}</b><p className="text-sm text-[#464555]">{text}</p><span className="text-xs text-[#777587]">Hace 15 min</span></div></div>)}</div></Card>
        <Card className="border-[#c7c4d8] bg-white p-6 shadow-sm xl:col-span-7"><div className="mb-8 flex items-center justify-between"><h2 className="font-black">Conversaciones por Canal</h2><select className="rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm"><option>Ultimos 7 dias</option></select></div><div className="flex h-72 items-end justify-around gap-6">{[["WhatsApp", "842", 180, "#3525cd"], ["Telegram", "612", 130, "#4f46e5"], ["Web", "490", 100, "#c7c4d8"]].map(([label, value, height, color]) => <div className="flex flex-1 flex-col items-center gap-2" key={label}><b>{value}</b><div className="w-full max-w-16 rounded-t-lg" style={{ height: Number(height), backgroundColor: String(color) }} /><span className="text-sm text-[#464555]">{label}</span></div>)}</div></Card>
        <DataCard className="xl:col-span-12"><div className="flex items-center justify-between border-b border-[#c7c4d8] p-5"><h2 className="font-black">Tickets Recientes</h2><Download className="size-5 text-[#464555]" /></div><table className="w-full text-left text-sm"><thead className="bg-[#f5f2ff] text-xs uppercase text-[#464555]"><tr>{["Ticket ID", "Cliente", "Estado", "Prioridad", "Asignado", "Actividad"].map((h) => <th className="px-6 py-4" key={h}>{h}</th>)}</tr></thead><tbody className="divide-y divide-[#c7c4d8]/40">{[["#TK-8942", "John Doe", "New", "High", "Sarah Miller", "Ahora"], ["#TK-8941", "Elena Rodriguez", "In Progress", "Medium", "Mike Chen", "12 min"], ["#TK-8939", "Alex Smith", "Escalated", "High", "David Wright", "1 hora"]].map((row) => <tr className="hover:bg-[#f5f2ff]" key={row[0]}>{row.map((cell, i) => <td className={i === 0 ? "px-6 py-4 font-black text-[#3525cd]" : "px-6 py-4"} key={`${row[0]}-${cell}`}>{i === 2 ? <Status status={cell} /> : cell}</td>)}</tr>)}</tbody></table></DataCard>
      </div>
      <Card className="fixed bottom-6 right-6 z-20 w-80 border-[#006a61]/20 bg-white/90 p-5 shadow-xl backdrop-blur"><h3 className="mb-2 flex items-center gap-2 font-black text-[#006a61]"><Sparkles className="size-4" />Sugerencia AI</h3><p className="text-sm text-[#464555]">Subio 15% el volumen en Telegram. Activa Auto-Verify para usuarios Tier 1.</p></Card>
    </LightCanvas>
  );
}

export function MarketingCampaignsView() {
  const campaignsResource = useApiResource(listCampaigns);
  const fallbackRows = [["Campana Verano 2024", "24/05/2024", "En curso", "1,240", "1,198", "342"], ["test paula", "16/04/2026", "Completada", "1", "0", "0"], ["test jonathan", "15/04/2026", "Completada", "1", "0", "0"], ["test dia madre inprint", "14/04/2026", "Fallida", "3", "0", "0"]];
  const rows = campaignsResource.data?.length ? campaignsResource.data.map(mapCampaignRecord) : fallbackRows;
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onCreateCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    const form = new FormData(event.currentTarget);

    try {
      await createCampaign({
        name: String(form.get("name") ?? ""),
        templateId: String(form.get("templateId") ?? "") || undefined
      });
      event.currentTarget.reset();
      setFormOpen(false);
      campaignsResource.refetch();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No fue posible crear la campana.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <LightCanvas>
      <PageHeading title="Campanas" description="Motor de campanas proactivas para WhatsApp y audiencias CRM." actions={<Button onClick={() => setFormOpen((value) => !value)}><Plus className="size-4" />Nueva campana</Button>} />
      <DataNotice loading={campaignsResource.loading} error={campaignsResource.error} source={campaignsResource.source} fallbackLabel="campanas demo" />
      {formOpen ? <CreatePanel error={formError} onSubmit={onCreateCampaign} saving={saving} submitLabel="Crear campana"><Field label="Nombre"><input className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" name="name" placeholder="Campana retencion VIP" required minLength={3} /></Field><Field label="Template ID opcional"><input className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" name="templateId" placeholder="UUID de plantilla aprobada" /></Field></CreatePanel> : null}
      <div className="mb-6 grid gap-4 md:grid-cols-4"><Metric label="Total Campanas" value="124" note="+12%" icon={Megaphone} /><Metric label="Tasa Entrega" value="98.2%" note="Saludable" icon={CheckCircle2} /><Metric label="Clicks Totales" value="12.5k" note="+9%" icon={BarChart3} /><Metric label="Leads Generados" value="452" note="+4.1%" icon={Users} /></div>
      <DataCard><div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c7c4d8] p-5"><div className="flex gap-2">{["Todos", "En curso", "Completadas", "Fallidas"].map((tab, index) => <button className={index === 0 ? "rounded-full bg-[#4f46e5] px-4 py-2 text-sm font-black text-white" : "rounded-full px-4 py-2 text-sm font-bold text-[#464555] hover:bg-[#f5f2ff]"} key={tab}>{tab}</button>)}</div><div className="flex gap-2"><Button variant="outline"><Filter className="size-4" />Canal: WhatsApp</Button><Button variant="outline"><CalendarDays className="size-4" />Ultimos 30 dias</Button></div></div><table className="w-full text-left text-sm"><thead className="bg-[#f5f2ff] text-xs uppercase text-[#777587]"><tr>{["Nombre", "Canal", "Estado", "Enviados", "Entregados", "Clics", "Acciones"].map((h) => <th className="px-6 py-4" key={h}>{h}</th>)}</tr></thead><tbody className="divide-y divide-[#c7c4d8]/40">{rows.map(([name, date, status, sent, delivered, clicks]) => <tr className="hover:bg-[#f5f2ff]" key={name}><td className="px-6 py-5"><b>{name}</b><p className="text-xs text-[#777587]">{date}</p></td><td className="px-6 py-5"><span className="inline-flex items-center gap-2 rounded-full bg-[#f0ecf9] px-3 py-1 text-xs font-black"><MessageCircle className="size-4 text-[#006a61]" />WhatsApp</span></td><td className="px-6 py-5"><Status status={status} /></td><td className="px-6 py-5">{sent}</td><td className="px-6 py-5">{delivered}</td><td className="px-6 py-5">{clicks}</td><td className="px-6 py-5"><div className="flex justify-end gap-3 text-[#464555]"><BarChart3 className="size-4" /><Trash2 className="size-4 text-[#ba1a1a]" /></div></td></tr>)}</tbody></table><Pagination label="Mostrando 1 a 4 de 124 campanas" /></DataCard>
    </LightCanvas>
  );
}

export function AiFlowBuilderView() {
  return (
    <LightCanvas>
      <div className="grid min-h-[calc(100vh-7rem)] overflow-hidden rounded-xl border border-[#c7c4d8] bg-white shadow-sm xl:grid-cols-[280px_1fr_340px]">
        <aside className="border-r border-[#c7c4d8] p-5"><NodePalette title="Triggers" nodes={[["Keyword Detected", KeyRound], ["API Webhook", Database]]} /><NodePalette title="Actions" nodes={[["Verify Balance", WalletCards], ["Wait for Input", Timer], ["Handoff to Human", Users]]} /></aside>
        <section className="relative overflow-hidden bg-[#f5f2ff]" style={{ backgroundImage: "radial-gradient(circle, #c7c4d8 1px, transparent 1px)", backgroundSize: "24px 24px" }}>
          <div className="absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#c7c4d8] bg-white px-2 py-1.5 shadow-md"><Button size="sm" variant="ghost">100%</Button><Button size="sm">Publish</Button></div>
          <svg className="absolute inset-0 h-full w-full"><path d="M220 250 L380 250 M600 250 L760 250" fill="none" stroke="#3525cd" strokeDasharray="6" strokeWidth="2" /></svg>
          <FlowNode className="left-16 top-48 border-[#3525cd]" icon={KeyRound} kind="Trigger" title="Keyword Detected" text={'If user says "Withdrawal" or "Payout"'} />
          <FlowNode className="left-[360px] top-48" icon={WalletCards} kind="Action" title="Verify Balance" text="Check wallet via Core API" />
          <FlowNode className="left-[660px] top-48 border-[#3525cd] ring-4 ring-[#3525cd]/10" icon={Sparkles} kind="AI Agent" title="Confirm Transaction" text="Ask for confirmation and PIN" />
        </section>
        <aside className="border-l border-[#c7c4d8] p-6"><h2 className="mb-4 text-xl font-black">Node Properties</h2><div className="mb-6 flex items-center gap-3 rounded-lg bg-[#e2dfff] p-3 text-[#3525cd]"><Sparkles className="size-5" /><div><b>Confirm Transaction</b><p className="text-xs">LLM-04 Model</p></div></div><Field label="Prompt Configuration"><textarea className="h-40 w-full rounded-lg border border-[#c7c4d8] bg-[#f5f2ff] p-3 text-sm" defaultValue="You are a support agent. Ask the user for the 4-digit security PIN sent to their registered device." /></Field><Field label="API Endpoint"><input className="w-full rounded-lg border border-[#c7c4d8] px-3 py-2 text-sm" defaultValue="POST https://api.omni.io/v1/auth" /></Field><div className="mt-6 rounded-lg border border-[#c7c4d8] bg-[#f5f2ff] p-4"><b>Enable Fallback</b><p className="mt-1 text-sm text-[#464555]">If PIN fails twice, trigger handoff to human.</p></div><Button className="mt-6 w-full" variant="outline">Test this Node</Button></aside>
      </div>
    </LightCanvas>
  );
}

function mapContactRecord(contact: ContactRecord) {
  const [first = "", second = ""] = contact.fullName.split(" ");
  return {
    initials: `${first[0] ?? "C"}${second[0] ?? ""}`.toUpperCase(),
    name: contact.fullName,
    id: contact.id.slice(0, 8),
    phone: contact.primaryPhone,
    email: contact.email ?? "sin-email@avyro.local",
    status: normalizeStatus(contact.status),
    tags: ["API", "CRM"],
    balance: "$0.00",
    prizes: "0"
  };
}

function mapTicketRecord(ticket: TicketRecord) {
  return [
    `#${ticket.id.slice(0, 8).toUpperCase()}`,
    ticket.title ?? ticket.subject ?? "—",
    normalizeStatus(ticket.status),
    normalizeStatus(ticket.priority),
    ticket.slaDueAt ? formatRelativeDate(ticket.slaDueAt) : "--:--:--",
    ticket.contact?.fullName ?? ticket.intent ?? ticket.category ?? "—",
    formatRelativeDate(ticket.createdAt)
  ] as string[];
}

function mapCampaignRecord(campaign: CampaignRecord) {
  return [
    campaign.name,
    campaign.scheduledAt ? formatDate(campaign.scheduledAt) : formatDate(campaign.createdAt),
    normalizeStatus(campaign.status),
    String(campaign.sentCount),
    String(campaign.deliveredCount),
    String(campaign.clickCount)
  ];
}

function normalizeStatus(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value));
}

function formatRelativeDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

function DataNotice({ loading, error, source, fallbackLabel }: { loading: boolean; error: string | null; source: "api" | "fallback"; fallbackLabel: string }) {
  if (loading) {
    return <div className="mb-4 rounded-lg border border-[#c7c4d8] bg-white px-4 py-3 text-sm font-bold text-[#464555]">Cargando datos reales desde la API...</div>;
  }

  if (source === "api") {
    return <div className="mb-4 rounded-lg border border-[#86f2e4] bg-[#86f2e4]/20 px-4 py-3 text-sm font-bold text-[#006f66]">Datos sincronizados con API.</div>;
  }

  return <div className="mb-4 rounded-lg border border-[#c7c4d8] bg-[#f5f2ff] px-4 py-3 text-sm text-[#464555]">{error ?? "API no disponible."} Se muestran {fallbackLabel}.</div>;
}

function CreatePanel({ children, error, onSubmit, saving, submitLabel }: { children: ReactNode; error: string | null; onSubmit: (event: FormEvent<HTMLFormElement>) => void; saving: boolean; submitLabel: string }) {
  return (
    <Card className="mb-6 border-[#c7c4d8] bg-white p-5 shadow-sm">
      <form className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" onSubmit={onSubmit}>
        {children}
        <div className="flex items-end">
          <Button className="w-full" disabled={saving} type="submit">
            {saving ? "Guardando..." : submitLabel}
          </Button>
        </div>
        {error ? <p className="md:col-span-2 xl:col-span-4 rounded-lg border border-[#ba1a1a]/20 bg-[#ffdad6] px-4 py-3 text-sm font-bold text-[#93000a]">{error}</p> : null}
      </form>
    </Card>
  );
}

function LightCanvas({ children }: { children: ReactNode }) {
  return <div className="relative -m-4 min-h-[calc(100vh-4rem)] bg-[#fcf8ff] p-4 text-[#1b1b24] lg:-m-8 lg:p-8">{children}</div>;
}

function PageHeading({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return <section className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><h1 className="text-3xl font-black tracking-[-0.03em] md:text-4xl">{title}</h1><p className="mt-2 text-sm text-[#464555]">{description}</p></div>{actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}</section>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1 block text-xs font-black uppercase tracking-wide text-[#777587]">{label}</span>{children}</label>;
}

function SelectField({ label, values }: { label: string; values: string[] }) {
  return <Field label={label}><select className="w-full rounded-lg border border-[#c7c4d8] bg-white px-3 py-2 text-sm">{values.map((value) => <option key={value}>{value}</option>)}</select></Field>;
}

function DataCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Card className={`overflow-hidden border-[#c7c4d8] bg-white shadow-sm ${className}`}>{children}</Card>;
}

function Person({ initials, name, meta }: { initials: string; name: string; meta: string }) {
  return <div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-full bg-[#e2dfff] text-sm font-black text-[#3525cd]">{initials}</div><div><p className="font-black">{name}</p><p className="text-xs text-[#777587]">{meta}</p></div></div>;
}

function Status({ status }: { status: string }) {
  const isBad = ["Bloqueado", "Revocado", "Offline"].includes(status);
  const isNeutral = ["Pendiente", "Break"].includes(status);
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black ${isBad ? "bg-[#ffdad6] text-[#93000a]" : isNeutral ? "bg-[#e4e1ee] text-[#464555]" : "bg-[#86f2e4] text-[#006f66]"}`}><span className="size-1.5 rounded-full bg-current" />{status}</span>;
}

function Tags({ tags }: { tags: string[] }) {
  return <div className="flex flex-wrap gap-1">{tags.map((tag) => <span className="rounded border border-[#c7c4d8] bg-[#e4e1ee] px-2 py-0.5 text-[11px] font-black uppercase text-[#464555]" key={tag}>{tag}</span>)}</div>;
}

function Pagination({ label }: { label: string }) {
  return <div className="flex items-center justify-between border-t border-[#c7c4d8] bg-white px-6 py-4 text-sm text-[#777587]"><span>{label}</span><div className="flex items-center gap-1"><ChevronLeft className="size-4" /><span className="rounded-lg bg-[#3525cd] px-3 py-1 font-black text-white">1</span><span className="px-3 py-1 font-black text-[#464555]">2</span><ChevronRight className="size-4" /></div></div>;
}

function Metric({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: LucideIcon }) {
  return <Card className="border-[#c7c4d8] bg-white p-6 shadow-sm"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-black uppercase text-[#777587]">{label}</span><Icon className="size-5 text-[#3525cd]" /></div><p className="text-3xl font-black">{value}</p><p className="mt-2 text-xs font-bold text-[#006a61]">{note}</p></Card>;
}

function SourceMini({ title, subtitle, value, icon: Icon }: { title: string; subtitle: string; value: string; icon: LucideIcon }) {
  return <Card className="flex items-center justify-between border-[#c7c4d8] bg-white p-5 shadow-sm"><div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-lg bg-[#f5f2ff] text-[#3525cd]"><Icon className="size-5" /></div><div><h3 className="font-black">{title}</h3><p className="text-xs font-bold text-[#006a61]">{subtitle}</p></div></div><b className="text-xl">{value}</b></Card>;
}

function TicketDrawer() {
  return <Card className="flex flex-col overflow-hidden border-[#c7c4d8] bg-white shadow-xl"><div className="flex items-center justify-between border-b border-[#c7c4d8] bg-[#f5f2ff] p-5"><div><h2 className="font-black">Ticket Details</h2><p className="text-sm font-black text-[#3525cd]">#TKT-4918</p></div><MoreVertical className="size-5 text-[#464555]" /></div><div className="flex-1 space-y-6 p-6"><section><h3 className="mb-3 text-xs font-black uppercase text-[#777587]">Evidence Attachments</h3><div className="grid grid-cols-2 gap-3"><div className="aspect-video rounded-lg border border-[#c7c4d8] bg-[#e4e1ee]" /><button className="flex aspect-video flex-col items-center justify-center rounded-lg border border-dashed border-[#c7c4d8] text-sm font-black"><Upload className="mb-1 size-5" />Add Evidence</button></div></section><section><h3 className="mb-3 text-xs font-black uppercase text-[#777587]">Internal Comments</h3>{["Auto-detected mismatch between KYC ID and account name.", "Requesting a clearer passport photo. Waiting on response."].map((comment, index) => <div className="mb-3 rounded-lg bg-[#f5f2ff] p-3 text-sm" key={comment}><b>{index === 0 ? "OmniGuard AI" : "Jordan S."}</b><p className="mt-1 text-[#464555]">{comment}</p></div>)}</section><section><h3 className="mb-3 text-xs font-black uppercase text-[#777587]">Escalation History</h3><div className="border-l border-[#c7c4d8] pl-4"><b>Escalated to Tier 2 Support</b><p className="text-sm text-[#777587]">Triggered by SLA Warning</p></div></section></div><div className="border-t border-[#c7c4d8] p-5"><textarea className="h-24 w-full rounded-lg border border-[#c7c4d8] p-3 text-sm" placeholder="Write internal note..." /><Button className="mt-3 w-full">Send</Button></div></Card>;
}

function NodePalette({ title, nodes }: { title: string; nodes: [string, LucideIcon][] }) {
  return <div className="mb-8"><h2 className="mb-4 text-xs font-black uppercase tracking-wide text-[#777587]">{title}</h2><div className="space-y-2">{nodes.map(([label, Icon]) => <div className="flex cursor-move items-center gap-3 rounded-lg border border-[#c7c4d8] bg-white p-3 hover:border-[#3525cd]" key={label}><div className="flex size-9 items-center justify-center rounded bg-[#f5f2ff] text-[#3525cd]"><Icon className="size-4" /></div><b className="text-sm">{label}</b></div>)}</div></div>;
}

function FlowNode({ className, icon: Icon, kind, title, text }: { className: string; icon: LucideIcon; kind: string; title: string; text: string }) {
  return <div className={`absolute z-10 w-64 rounded-xl border bg-white shadow-lg ${className}`}><div className="flex items-center justify-between border-b border-[#c7c4d8] p-3"><div className="flex items-center gap-2"><Icon className="size-4 text-[#3525cd]" /><b className="text-sm">{kind}</b></div><span className="rounded bg-green-100 px-2 py-0.5 text-[10px] font-black uppercase text-green-700">Active</span></div><div className="p-4"><b>{title}</b><p className="mt-1 text-sm text-[#464555]">{text}</p></div></div>;
}

function Legend() {
  return <div className="flex gap-4 text-xs font-black"><span className="flex items-center gap-1"><span className="size-3 rounded-full bg-[#3525cd]" />Interacciones</span><span className="flex items-center gap-1"><span className="size-3 rounded-full bg-[#006a61]" />Reach</span></div>;
}

function SocialMessages() {
  return <Card className="overflow-hidden border-[#c7c4d8] bg-white shadow-sm xl:col-span-7"><div className="flex justify-between border-b border-[#c7c4d8] p-5"><h2 className="font-black">Mensajes Pendientes</h2><span className="rounded-full bg-[#3525cd] px-2 text-sm font-black text-white">14</span></div>{["Alex Thompson", "Maria Garcia", "Robert Lewis"].map((name, index) => <div className="flex gap-4 border-b border-[#c7c4d8]/40 p-4 hover:bg-[#f5f2ff]" key={name}><div className="flex size-12 items-center justify-center rounded-full bg-[#e2dfff] font-black text-[#3525cd]">{name.split(" ").map((n) => n[0]).join("")}</div><div><div className="flex gap-3"><b>{name}</b><span className="text-xs text-[#777587]">{index === 0 ? "Hace 4m" : index === 1 ? "Hace 12m" : "Hace 1h"}</span></div><p className="mt-1 text-sm text-[#464555]">Tengo una duda sobre la promocion y los nuevos templates de CRM.</p><span className="mt-2 inline-flex rounded-full bg-[#e2dfff] px-2 py-1 text-xs font-black text-[#3525cd]">Social</span></div></div>)}<button className="w-full py-4 font-black text-[#3525cd]">Ver todos los mensajes</button></Card>;
}

function SocialComments() {
  return <Card className="border-[#c7c4d8] bg-white p-5 shadow-sm xl:col-span-5"><div className="mb-4 flex justify-between"><h2 className="font-black">Comentarios Recientes</h2><span className="text-xs font-black uppercase text-[#777587]">AI Analysis</span></div>{[["user_valeria", "Positivo"], ["Juan Perez", "Neutral"], ["marcos_99", "Critico"]].map(([name, tone]) => <div className="mb-3 rounded-lg border border-[#c7c4d8] p-4" key={name}><div className="mb-2 flex justify-between"><b>{name}</b><Status status={tone === "Critico" ? "Bloqueado" : tone === "Neutral" ? "Pendiente" : "Activo"} /></div><p className="text-sm text-[#464555]">Me interesa la plataforma, pero necesito mas detalle sobre soporte e integraciones.</p><button className="mt-3 text-sm font-black text-[#3525cd]">Responder</button></div>)}</Card>;
}
