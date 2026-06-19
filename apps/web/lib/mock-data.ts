export type ConversationSummary = {
  id: string;
  customer: string;
  phone: string;
  channel: "WhatsApp" | "Webchat" | "Email";
  intent: string;
  status: "Nueva" | "Abierta" | "Esperando agente" | "Esperando cliente" | "Resuelta";
  priority: "Baja" | "Media" | "Alta" | "Critica";
  lastMessage: string;
  waiting: string;
  assignedTo: string;
  verified: boolean;
};

export type ChatMessage = {
  id: string;
  author: "customer" | "agent" | "ai" | "system";
  body: string;
  time: string;
  status?: "enviado" | "entregado" | "leido" | "fallido";
};

export const conversations: ConversationSummary[] = [
  {
    id: "CON-1048",
    customer: "Mariana Rios",
    phone: "+57 300 111 2233",
    channel: "WhatsApp",
    intent: "No llego comprobante",
    status: "Esperando agente",
    priority: "Alta",
    lastMessage: "No me llego el comprobante de la apuesta.",
    waiting: "04:18",
    assignedTo: "Sin asignar",
    verified: true
  },
  {
    id: "CON-1047",
    customer: "Cliente sin validar",
    phone: "+57 311 882 1000",
    channel: "WhatsApp",
    intent: "Consultar saldo",
    status: "Abierta",
    priority: "Media",
    lastMessage: "Quiero saber mi saldo.",
    waiting: "01:42",
    assignedTo: "D. Sanchez",
    verified: false
  },
  {
    id: "CON-1046",
    customer: "Carlos Mejia",
    phone: "+57 315 420 7788",
    channel: "WhatsApp",
    intent: "Premios pendientes",
    status: "Esperando cliente",
    priority: "Media",
    lastMessage: "Te envie mi documento.",
    waiting: "12:06",
    assignedTo: "L. Gomez",
    verified: true
  }
];

export const activeMessages: ChatMessage[] = [
  { id: "m1", author: "customer", body: "Hola, no me llego el comprobante de mi apuesta.", time: "10:24" },
  { id: "m2", author: "ai", body: "Detecte la solicitud de comprobante. La identidad del cliente esta validada.", time: "10:24" },
  { id: "m3", author: "system", body: "Consulta al core de apuestas finalizada. Hay 2 comprobantes recientes.", time: "10:25" },
  {
    id: "m4",
    author: "agent",
    body: "Estoy revisando el comprobante mas reciente y te lo reenvio en un momento.",
    time: "10:26",
    status: "leido"
  }
];

export const customerProfile = {
  name: "Mariana Rios",
  phone: "+57 300 111 2233",
  document: "CC **** 4821",
  segment: "Alta frecuencia",
  verified: true,
  risk: "Normal",
  balance: "$184.200",
  lastBet: "$20.000 - Chance Dorado",
  pendingPrize: "$52.000",
  openTickets: 1
};

export const metrics = [
  { label: "Conversaciones abiertas", value: "128", trend: "+12%", tone: "text-amber-300" },
  { label: "SLA vencidos", value: "7", trend: "-3", tone: "text-red-300" },
  { label: "Automatizacion IA", value: "64%", trend: "+8%", tone: "text-lime-300" },
  { label: "Reclamos criticos", value: "4", trend: "2 pagos", tone: "text-sky-300" }
];

export const campaigns = [
  {
    name: "Campana Verano 2024",
    date: "24/05/2024",
    channel: "WhatsApp",
    status: "En curso",
    sent: "1.240",
    deliveredCount: "1.198",
    clicks: "342"
  },
  {
    name: "test paula",
    date: "16/04/2026",
    channel: "WhatsApp",
    status: "Completada",
    sent: "1",
    deliveredCount: "0",
    clicks: "0"
  },
  {
    name: "test jonathan",
    date: "15/04/2026",
    channel: "WhatsApp",
    status: "Completada",
    sent: "1",
    deliveredCount: "0",
    clicks: "0"
  },
  {
    name: "test dia madre inprint",
    date: "14/04/2026",
    channel: "WhatsApp",
    status: "Fallida",
    sent: "3",
    deliveredCount: "0",
    clicks: "0"
  }
];

export const templates = [
  { name: "reenvio_comprobante", category: "Utility", status: "Aprobada", language: "es", quality: "Alta" },
  { name: "premio_pendiente", category: "Marketing", status: "En revision", language: "es", quality: "-" },
  { name: "reclamo_recibido", category: "Utility", status: "Aprobada", language: "es", quality: "Media" }
];

export const tickets = [
  { id: "TCK-901", customer: "Mariana Rios", category: "Comprobante", priority: "Alta", status: "Abierto", sla: "22 min" },
  { id: "TCK-900", customer: "Carlos Mejia", category: "Premio", priority: "Media", status: "En progreso", sla: "2 h" },
  { id: "TCK-899", customer: "Ana Torres", category: "Pago", priority: "Critica", status: "Esperando externo", sla: "Vencido" }
];

export const businessRows = [
  { id: "CMP-7781", customer: "Mariana Rios", amount: "$20.000", status: "Emitido", date: "Hoy 10:20" },
  { id: "FAC-5510", customer: "Carlos Mejia", amount: "$14.500", status: "Pendiente", date: "Ayer 16:02" },
  { id: "PRZ-2040", customer: "Ana Torres", amount: "$210.000", status: "Por pagar", date: "13 May" }
];
