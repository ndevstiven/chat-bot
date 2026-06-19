import {
  Activity,
  BarChart2,
  Bell,
  Bot,
  BookOpen,
  Briefcase,
  Building2,
  ChevronDown,
  Cog,
  DatabaseZap,
  FileText,
  Globe,
  History,
  LayoutDashboard,
  MessageSquare,
  MessagesSquare,
  Megaphone,
  Puzzle,
  Shield,
  ShieldCheck,
  Ticket,
  TrendingUp,
  Users,
  UserCircle,
  WalletCards,
  Zap,
  type LucideIcon,
} from "lucide-react";

// Suppress unused import lint — re-exported for consumers
export type { LucideIcon };
void ChevronDown;
void Globe;

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Permission code required to see this item; omit = visible to all authenticated users */
  permission?: string;
  badge?: string;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

/**
 * Navigation groups — sidebar sections (HU-P3-001).
 *
 * Maps all ~25 existing routes into six operational sections:
 *   1. Operacion       — daily work
 *   2. Clientes        — contact & CRM data
 *   3. WhatsApp y marketing — campaigns, messaging, templates, channels
 *   4. Negocio         — bets, prizes, invoices, receipts, complaints
 *   5. IA y conocimiento — agents, flows, runs, tool-calls, knowledge base
 *   6. Administracion  — users, roles, tenants, integrations, audit, config
 */
export const navigationGroups: NavGroup[] = [
  {
    label: "Operacion",
    items: [
      { title: "Dashboard",        href: "/",                icon: LayoutDashboard },
      { title: "Conversaciones",   href: "/conversaciones",  icon: MessageSquare,   permission: "conversations.read" },
      { title: "Tickets",          href: "/tickets",         icon: Ticket,          permission: "tickets.view" },
      { title: "Revision manual",  href: "/manual-review",   icon: Activity,        permission: "conversations.read" },
    ],
  },
  {
    label: "Clientes",
    items: [
      { title: "Contactos",        href: "/contactos",       icon: Users,           permission: "contacts.read" },
      { title: "Reclamos",         href: "/reclamos",        icon: Bell,            permission: "tickets.view" },
      { title: "Consentimientos",  href: "/consentimientos", icon: FileText },
    ],
  },
  {
    label: "WhatsApp y marketing",
    items: [
      { title: "Mensajeria",       href: "/mensajeria",      icon: MessagesSquare,  permission: "campaigns.manage" },
      { title: "Campanias",        href: "/campanas",        icon: Megaphone,       permission: "campaigns.manage" },
      { title: "Plantillas",       href: "/plantillas",      icon: BookOpen,        permission: "templates.manage" },
      { title: "Canales",          href: "/canales",         icon: Puzzle,          permission: "integrations.view" },
      { title: "Fuentes trafico",  href: "/fuentes-trafico", icon: TrendingUp },
      { title: "Social",           href: "/social",          icon: Globe },
      { title: "Encuestas",        href: "/encuestas",       icon: FileText },
      { title: "Audiencias",       href: "/audiencias",      icon: UserCircle },
    ],
  },
  {
    label: "Negocio",
    items: [
      { title: "Apuestas y juegos",href: "/apuestas-y-juegos",icon: WalletCards },
      { title: "Pagos y premios",  href: "/pagos-y-premios",  icon: Briefcase },
      { title: "Comprobantes",     href: "/comprobantes",     icon: FileText },
      { title: "Facturacion",      href: "/facturacion",      icon: BarChart2 },
      { title: "Reportes CRM",     href: "/informes-crm",     icon: TrendingUp },
    ],
  },
  {
    label: "IA y conocimiento",
    items: [
      { title: "Agentes IA",       href: "/agentes",         icon: Bot,             permission: "agent.config.read" },
      { title: "Flujos IA",        href: "/flujos-ia",       icon: Zap,             permission: "flows.view" },
      { title: "Ejecuciones IA",   href: "/agent-runs",      icon: DatabaseZap,     permission: "agent.runs.read" },
      { title: "Tool calls",       href: "/tool-calls",      icon: Cog,             permission: "agent.runs.read" },
      { title: "Base conocimiento",href: "/base-conocimiento",icon: BookOpen },
    ],
  },
  {
    label: "Administracion",
    items: [
      { title: "Usuarios",         href: "/usuarios",        icon: UserCircle,      permission: "users.view" },
      { title: "Roles y permisos", href: "/roles-y-permisos",icon: ShieldCheck,     permission: "roles.view" },
      { title: "Integraciones",    href: "/integraciones",   icon: Puzzle,          permission: "integrations.view" },
      { title: "Auditoria",        href: "/auditoria",       icon: History,         permission: "audit.read" },
      { title: "Reportes",         href: "/reportes",        icon: BarChart2,       permission: "reports.view" },
      { title: "Configuracion",    href: "/configuracion",   icon: Cog,             permission: "tenants.manage" },
      { title: "Tenants",          href: "/tenants",         icon: Building2,       permission: "tenants.manage" },
      { title: "Seguridad",        href: "/seguridad",       icon: Shield,          permission: "roles.manage" },
    ],
  },
];

/**
 * Filter navigation groups by the user's permission list.
 * Items with no required permission are always shown.
 * The entire group is omitted when all its items are filtered out.
 */
export function filterNavigationByPermissions(
  groups: NavGroup[],
  permissions: string[]
): NavGroup[] {
  const permSet = new Set(permissions);
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.permission || permSet.has(item.permission)
      ),
    }))
    .filter((group) => group.items.length > 0);
}
