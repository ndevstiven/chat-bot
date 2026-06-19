import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// HU-P1-008: Full permission catalog covering all modules
const PERMISSION_CATALOG: { code: string; module: string; action: string; description: string }[] = [
  // tenants
  { code: "tenants.view",              module: "tenants",        action: "view",     description: "Ver lista y detalle de tenants" },
  { code: "tenants.manage",            module: "tenants",        action: "manage",   description: "Crear, editar y suspender tenants" },
  // users
  { code: "users.view",                module: "users",          action: "view",     description: "Ver usuarios del tenant" },
  { code: "users.manage",              module: "users",          action: "manage",   description: "Crear, editar y cambiar estado de usuarios" },
  // roles
  { code: "roles.view",                module: "roles",          action: "view",     description: "Ver roles del tenant" },
  { code: "roles.manage",              module: "roles",          action: "manage",   description: "Crear, editar y desactivar roles" },
  // conversations
  { code: "conversations.read",        module: "conversations",  action: "read",     description: "Ver conversaciones" },
  { code: "conversations.reply",       module: "conversations",  action: "reply",    description: "Responder conversaciones" },
  { code: "conversations.manage",      module: "conversations",  action: "manage",   description: "Asignar, cerrar y gestionar conversaciones" },
  // tickets
  { code: "tickets.view",              module: "tickets",        action: "view",     description: "Ver tickets" },
  { code: "tickets.create",            module: "tickets",        action: "create",   description: "Crear tickets" },
  { code: "tickets.resolve",           module: "tickets",        action: "resolve",  description: "Resolver tickets" },
  { code: "tickets.manage",            module: "tickets",        action: "manage",   description: "Gestionar todos los tickets" },
  // flujos IA
  { code: "flows.view",                module: "flows",          action: "view",     description: "Ver flujos de IA" },
  { code: "flows.manage",              module: "flows",          action: "manage",   description: "Crear y editar flujos de IA" },
  // zendesk
  { code: "zendesk.view",              module: "zendesk",        action: "view",     description: "Ver tickets Zendesk escalados" },
  { code: "zendesk.manage",            module: "zendesk",        action: "manage",   description: "Configurar integración Zendesk" },
  // integraciones
  { code: "integrations.view",         module: "integrations",   action: "view",     description: "Ver estado de integraciones" },
  { code: "integrations.manage",       module: "integrations",   action: "manage",   description: "Configurar canales e integraciones" },
  // auditoria
  { code: "audit.read",                module: "audit",          action: "read",     description: "Ver logs de auditoría del tenant" },
  // reportes
  { code: "reports.view",              module: "reports",        action: "view",     description: "Ver reportes y métricas" },
  { code: "reports.export",            module: "reports",        action: "export",   description: "Exportar reportes" },
  // contacts
  { code: "contacts.read",             module: "contacts",       action: "read",     description: "Ver contactos" },
  { code: "contacts.manage",           module: "contacts",       action: "manage",   description: "Editar contactos" },
  // campaigns
  { code: "campaigns.manage",          module: "campaigns",      action: "manage",   description: "Gestionar campañas" },
  // templates
  { code: "templates.manage",          module: "templates",      action: "manage",   description: "Gestionar plantillas" },
  // business
  { code: "receipts.read",             module: "receipts",       action: "read",     description: "Ver recibos" },
  { code: "invoices.read",             module: "invoices",       action: "read",     description: "Ver facturas" },
  { code: "bets.read",                 module: "bets",           action: "read",     description: "Ver apuestas" },
  { code: "prizes.read",               module: "prizes",         action: "read",     description: "Ver premios" },
  // dashboard
  { code: "dashboard.read",            module: "dashboard",      action: "read",     description: "Ver el dashboard principal" },
  // agent config
  { code: "agent.config.read",         module: "agent-config",   action: "read",     description: "Ver configuración del agente IA" },
  { code: "agent.config.manage",       module: "agent-config",   action: "manage",   description: "Editar configuración del agente IA" },
  { code: "agent.runs.read",           module: "agent-runs",     action: "read",     description: "Ver ejecuciones del agente IA" },
  // metrics
  { code: "metrics.read",              module: "metrics",        action: "read",     description: "Ver métricas" }
];

const ALL_ADMIN_PERMS = PERMISSION_CATALOG.map((p) => p.code);

const AGENT_PERMS = [
  "dashboard.read",
  "conversations.read", "conversations.reply",
  "contacts.read",
  "tickets.view", "tickets.create",
  "bets.read", "prizes.read", "receipts.read", "invoices.read"
];

const SUPERVISOR_PERMS = [
  ...AGENT_PERMS,
  "conversations.manage",
  "tickets.resolve", "tickets.manage",
  "reports.view",
  "metrics.read",
  "audit.read"
];

async function main() {
  // HU-P1-001: Seed demo tenant with proper fields
  const tenant = await prisma.tenant.upsert({
    where: { id: "00000000-0000-4000-8000-000000000001" },
    update: { name: "Apostala Paraguay", timezone: "America/Asuncion", country: "PY", plan: "enterprise" },
    create: {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Apostala Paraguay",
      timezone: "America/Asuncion",
      country: "PY",
      plan: "enterprise",
      status: "active"
    }
  });

  // HU-P1-013: Seed TenantConfig
  await prisma.tenantConfig.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      products: {
        megaloto: { enabled: true },
        quiniela: { enabled: true },
        deportivas: { enabled: false, phase: 2 }
      },
      slaBaseMinutes: 240,
      activeChannels: ["webchat"]
    }
  });

  // HU-P1-014: Seed ChannelConfig
  await prisma.channelConfig.upsert({
    where: { tenantId_type: { tenantId: tenant.id, type: "webchat" } },
    update: {},
    create: {
      tenantId: tenant.id,
      type: "webchat",
      status: "active"
    }
  });

  // HU-P2-010/011: Seed integración Zendesk en modo mock para desarrollo.
  // Sin Zendesk real, los flujos de escalamiento crean tickets contra el mock
  // local (cola interna) en vez de degradar a solo revisión manual.
  await prisma.zendeskIntegration.upsert({
    where: { tenantId: tenant.id },
    update: { enabled: true, mockMode: true, degraded: false },
    create: {
      tenantId: tenant.id,
      baseUrl: "https://apostala.zendesk.com",
      // base64 de un token ficticio; decryptToken hace base64-decode en dev
      tokenEncrypted: Buffer.from("mock-zendesk-token").toString("base64"),
      defaultGroupId: null,
      baseTags: ["bheex-auto", "escalado-ia"],
      customFieldsMap: {
        canal_origen: "360000000001",
        producto: "360000000002",
        usuario_verificado: "360000000003",
        intencion_ia: "360000000004",
        nivel_urgencia: "360000000005"
      },
      enabled: true,
      mockMode: true,
      degraded: false
    }
  });

  // HU-P1-008: Seed full permission catalog
  for (const def of PERMISSION_CATALOG) {
    await prisma.permission.upsert({
      where: { code: def.code },
      update: { module: def.module, action: def.action, description: def.description },
      create: def
    });
  }

  const allPerms = await prisma.permission.findMany({ where: { code: { in: ALL_ADMIN_PERMS } } });
  const agentPermsRecords = await prisma.permission.findMany({ where: { code: { in: AGENT_PERMS } } });
  const supervisorPermsRecords = await prisma.permission.findMany({ where: { code: { in: SUPERVISOR_PERMS } } });

  // HU-P1-009: Seed system roles
  const adminRole = await prisma.role.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name: "tenant_admin" } },
    update: { isActive: true },
    create: {
      tenantId: tenant.id,
      name: "tenant_admin",
      description: "Administrador del tenant con acceso completo",
      isSystem: true,
      isActive: true
    }
  });

  const supervisorRole = await prisma.role.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name: "supervisor" } },
    update: { isActive: true },
    create: {
      tenantId: tenant.id,
      name: "supervisor",
      description: "Supervisor con acceso a reportes y gestión de conversaciones",
      isSystem: true,
      isActive: true
    }
  });

  const agentRole = await prisma.role.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name: "agent" } },
    update: { isActive: true },
    create: {
      tenantId: tenant.id,
      name: "agent",
      description: "Agente de soporte con acceso a conversaciones y tickets",
      isSystem: true,
      isActive: true
    }
  });

  // Assign permissions to roles
  for (const perm of allPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: adminRole.id, permissionId: perm.id }
    });
  }

  for (const perm of supervisorPermsRecords) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: supervisorRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: supervisorRole.id, permissionId: perm.id }
    });
  }

  for (const perm of agentPermsRecords) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: agentRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: agentRole.id, permissionId: perm.id }
    });
  }

  // Seed admin user
  const user = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: "admin@apostala.py" } },
    update: {},
    create: {
      tenantId: tenant.id,
      email: "admin@apostala.py",
      fullName: "Admin Apostala",
      passwordHash: await bcrypt.hash("Admin123!", 12),
      status: "ACTIVE",
      isSuperAdmin: false,
      passwordHistory: [await bcrypt.hash("Admin123!", 12)]
    }
  });

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: adminRole.id } },
    update: {},
    create: { userId: user.id, roleId: adminRole.id }
  });

  // Demo contact
  const contact = await prisma.contact.upsert({
    where: { tenantId_primaryPhone: { tenantId: tenant.id, primaryPhone: "+595981234567" } },
    update: {},
    create: {
      tenantId: tenant.id,
      primaryPhone: "+595981234567",
      fullName: "Juan Perez",
      email: "juan.perez@example.com",
      verified: false,
      status: "active"
    }
  });

  // Seed AI agents
  const agent1 = await prisma.aiAgentConfig.upsert({
    where: { id: "00000000-0000-4000-8000-000000000101" },
    update: {},
    create: {
      id: "00000000-0000-4000-8000-000000000101",
      tenantId: tenant.id,
      name: "Soporte Apostala",
      isDefault: true,
      agentName: "Bheex",
      tone: "profesional",
      systemPrompt: "Sos un asistente de soporte para Apostala Paraguay. Respondé en español paraguayo, de manera clara y concisa. Verificá los datos del cliente antes de responder.",
      manualReviewThreshold: 0.65,
      allowRag: false,
      allowDatabaseTools: true,
      alwaysEscalate: [],
      enabled: true
    }
  });

  await prisma.aiAgentConfig.updateMany({
    where: { tenantId: tenant.id, id: { not: agent1.id } },
    data: { isDefault: false }
  });

  console.log("Seed completo.");
  console.log(`  Tenant:  ${tenant.id} - ${tenant.name}`);
  console.log(`  Usuario: admin@apostala.py / Admin123!`);
  console.log(`  Roles:   tenant_admin (${adminRole.id}), supervisor (${supervisorRole.id}), agent (${agentRole.id})`);
  console.log(`  Permisos: ${PERMISSION_CATALOG.length} permisos en catálogo`);
  console.log(`  Contacto: Juan Perez (${contact.id})`);
}

main().finally(async () => {
  await prisma.$disconnect();
});
