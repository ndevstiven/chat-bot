import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { AiAgentConfig, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { RequestUser } from "../../common/decorators/current-user.decorator";
import { CreateAgentConfigDto } from "./dto/create-agent-config.dto";
import { UpdateAgentConfigDto } from "./dto/update-agent-config.dto";
import { FLOW_MAP } from "../ai/config/flow-map";

@Injectable()
export class AgentConfigService {
  constructor(private readonly prisma: PrismaService) {}

  listAvailableFlows(): { data: { flows: Array<{ key: string; title: string; category: string }> } } {
    const flows = Object.entries(FLOW_MAP).map(([key, entry]) => ({
      key,
      title: entry.title,
      category: entry.category
    }));
    return { data: { flows } };
  }

  async stats(tenantId: string) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [aggregate, escalatedCount, successCount, last30DaysTotal, last30DaysEscalated] = await Promise.all([
      this.prisma.agentRun.aggregate({
        where: { tenantId },
        _count: { id: true },
        _avg: { confidence: true, totalLatencyMs: true },
        _sum: { totalCostUsd: true }
      }),
      this.prisma.agentRun.count({ where: { tenantId, escalated: true } }),
      this.prisma.agentRun.count({ where: { tenantId, status: "completed" } }),
      this.prisma.agentRun.count({ where: { tenantId, startedAt: { gte: thirtyDaysAgo } } }),
      this.prisma.agentRun.count({ where: { tenantId, escalated: true, startedAt: { gte: thirtyDaysAgo } } })
    ]);

    const totalRuns = aggregate._count.id;
    const successfulRuns = successCount;
    const escalatedRuns = escalatedCount;
    const resolutionRate = totalRuns > 0 ? successfulRuns / totalRuns : 0;
    const escalationRate = totalRuns > 0 ? escalatedRuns / totalRuns : 0;

    return {
      data: {
        totalRuns,
        successfulRuns,
        escalatedRuns,
        avgConfidence: aggregate._avg.confidence ?? null,
        avgLatencyMs: aggregate._avg.totalLatencyMs ?? null,
        totalCostUsd: aggregate._sum.totalCostUsd ?? 0,
        resolutionRate,
        escalationRate,
        last30Days: {
          totalRuns: last30DaysTotal,
          escalatedRuns: last30DaysEscalated
        }
      }
    };
  }

  async list(tenantId: string): Promise<{ data: AiAgentConfig[] }> {
    const configs = await this.prisma.aiAgentConfig.findMany({
      where: { tenantId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }]
    });
    return { data: configs };
  }

  async create(tenantId: string, actorId: string, dto: CreateAgentConfigDto): Promise<{ data: AiAgentConfig }> {
    const count = await this.prisma.aiAgentConfig.count({ where: { tenantId } });

    if ((dto.enabled ?? true) && (dto.allowedFlows ?? []).length === 0 && !dto.activeFlow) {
      throw new BadRequestException("agent_requires_flow");
    }

    const config = await this.prisma.aiAgentConfig.create({
      data: {
        tenantId,
        name: dto.name ?? "Nuevo Agente",
        agentType: dto.agentType ?? "custom",
        agentName: dto.agentName ?? "Soporte Avyro",
        language: dto.language ?? "es",
        isDefault: count === 0,
        tone: dto.tone ?? "profesional",
        systemPrompt: dto.systemPrompt ?? "Eres asistente de soporte. Responde en español, claro y conciso.",
        manualReviewThreshold: dto.manualReviewThreshold ?? 0.65,
        allowRag: dto.allowRag ?? false,
        allowDatabaseTools: dto.allowDatabaseTools ?? true,
        alwaysEscalate: dto.alwaysEscalate ?? ["legal", "refund", "payment_issue"],
        activeFlow: dto.activeFlow ?? null,
        allowedFlows: dto.allowedFlows ?? [],
        handledIntents: dto.handledIntents ?? [],
        enabled: dto.enabled ?? true
      }
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId,
        actorType: "user",
        actorUserId: actorId,
        action: "agent_config.created",
        entityType: "AiAgentConfig",
        entityId: config.id,
        metadata: { agentType: config.agentType } as unknown as Prisma.InputJsonValue
      }
    });

    return { data: config };
  }

  async get(tenantId: string, id: string): Promise<{ data: AiAgentConfig }> {
    const config = await this.prisma.aiAgentConfig.findFirst({ where: { id, tenantId } });
    if (!config) throw new NotFoundException("agent_config_not_found");
    return { data: config };
  }

  async update(actor: RequestUser, id: string, dto: UpdateAgentConfigDto): Promise<{ data: AiAgentConfig }> {
    const existing = await this.prisma.aiAgentConfig.findFirst({
      where: { id, tenantId: actor.tenantId }
    });
    if (!existing) throw new NotFoundException("agent_config_not_found");

    // Validar que al habilitar el agente tenga al menos un flujo asignado
    if (dto.enabled === true) {
      const flows = dto.allowedFlows ?? existing.allowedFlows;
      const flow = dto.activeFlow !== undefined ? dto.activeFlow : existing.activeFlow;
      if (flows.length === 0 && !flow) {
        throw new BadRequestException("agent_requires_flow");
      }
    }

    const config = await this.prisma.aiAgentConfig.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.agentType !== undefined && { agentType: dto.agentType }),
        ...(dto.agentName !== undefined && { agentName: dto.agentName }),
        ...(dto.language !== undefined && { language: dto.language }),
        ...(dto.tone !== undefined && { tone: dto.tone }),
        ...(dto.systemPrompt !== undefined && { systemPrompt: dto.systemPrompt }),
        ...(dto.manualReviewThreshold !== undefined && { manualReviewThreshold: dto.manualReviewThreshold }),
        ...(dto.allowRag !== undefined && { allowRag: dto.allowRag }),
        ...(dto.allowDatabaseTools !== undefined && { allowDatabaseTools: dto.allowDatabaseTools }),
        ...(dto.alwaysEscalate !== undefined && { alwaysEscalate: dto.alwaysEscalate }),
        ...(dto.activeFlow !== undefined && { activeFlow: dto.activeFlow }),
        ...(dto.allowedFlows !== undefined && { allowedFlows: dto.allowedFlows }),
        ...(dto.handledIntents !== undefined && { handledIntents: dto.handledIntents }),
        ...(dto.enabled !== undefined && { enabled: dto.enabled })
      }
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actorType: "user",
        actorUserId: actor.sub,
        action: "agent_config.updated",
        entityType: "AiAgentConfig",
        entityId: config.id,
        metadata: { changes: dto } as unknown as Prisma.InputJsonValue
      }
    });

    return { data: config };
  }

  async setDefault(tenantId: string, id: string): Promise<{ data: AiAgentConfig }> {
    const existing = await this.prisma.aiAgentConfig.findFirst({ where: { id, tenantId } });
    if (!existing) throw new NotFoundException("agent_config_not_found");

    await this.prisma.aiAgentConfig.updateMany({ where: { tenantId }, data: { isDefault: false } });
    const config = await this.prisma.aiAgentConfig.update({ where: { id }, data: { isDefault: true } });
    return { data: config };
  }

  async delete(tenantId: string, id: string): Promise<void> {
    const cfg = await this.prisma.aiAgentConfig.findFirst({ where: { id, tenantId } });
    if (!cfg) throw new NotFoundException("agent_config_not_found");
    if (cfg.isDefault) throw new BadRequestException("cannot_delete_default_agent");
    await this.prisma.aiAgentConfig.delete({ where: { id } });
  }

  // HU-P2-015: Crea los 5 agentes estandar del plan profesional para el tenant.
  // Es idempotente: si el agentType ya existe lo omite.
  async seedDefaults(tenantId: string, actorId: string): Promise<{ data: AiAgentConfig[] }> {
    const defaults: Array<Omit<CreateAgentConfigDto, never> & { agentType: string; isFirstAgent?: boolean }> = [
      {
        agentType: "soporte_general",
        name: "Soporte General",
        agentName: "Bheex",
        tone: "profesional",
        systemPrompt:
          "Sos el agente principal de soporte de Apostala Paraguay. Enrutás las consultas al flujo correcto y atendés consultas generales. Respondé en español paraguayo, de forma clara y amable.",
        allowedFlows: ["general_routing", "human_handoff"],
        handledIntents: ["saludo", "otro", "sin_clasificar", "asesor_humano"],
        activeFlow: "general_routing",
        enabled: true,
        isFirstAgent: true
      },
      {
        agentType: "cuentas",
        name: "Agente de Cuentas",
        agentName: "Bheex Cuentas",
        tone: "profesional",
        systemPrompt:
          "Sos el agente especializado en problemas de cuentas de Apostala Paraguay. Validás identidad, atendés bloqueos de cuenta y problemas de acceso. No realizás desbloqueos directamente; creás tickets para el equipo.",
        allowedFlows: ["identity_validation", "account_blocked", "login_problem", "phone_change"],
        handledIntents: ["cuenta_acceso", "cuenta_bloqueada"],
        activeFlow: "identity_validation",
        enabled: true
      },
      {
        agentType: "premios_tickets",
        name: "Agente Premios y Tickets",
        agentName: "Bheex Premios",
        tone: "profesional",
        systemPrompt:
          "Sos el agente especializado en consultas de premios y tickets de Megaloto y Quiniela de Apostala Paraguay. Consultás el estado de tickets, informás premios pagados y escalás premios no pagados fuera de plazo.",
        allowedFlows: ["prize_validation", "prize_not_paid", "prize_expired", "prize_history"],
        handledIntents: ["premio_ticket", "premio_no_pagado"],
        activeFlow: "prize_validation",
        enabled: true
      },
      {
        agentType: "punto_venta",
        name: "Agente Punto de Venta",
        agentName: "Bheex POS",
        tone: "profesional",
        systemPrompt:
          "Sos el agente de soporte para vendedores y puntos físicos de Apostala Paraguay. Atendés incidencias técnicas, consultas operativas y solicitudes de anulación de puntos de venta.",
        allowedFlows: ["pos_support", "cancellation_request"],
        handledIntents: ["punto_venta", "anulacion"],
        activeFlow: "pos_support",
        enabled: true
      },
      {
        agentType: "soporte_tecnico",
        name: "Soporte Técnico Interno",
        agentName: "Bheex Tech",
        tone: "tecnico",
        systemPrompt:
          "Sos el agente de soporte técnico interno de Apostala Paraguay. Atendés incidencias de sistema, problemas de terminal y fallas técnicas reportadas por el equipo de operaciones.",
        allowedFlows: ["pos_support", "create_ticket"],
        handledIntents: ["punto_venta"],
        activeFlow: "pos_support",
        enabled: true
      }
    ];

    const existing = await this.prisma.aiAgentConfig.findMany({
      where: { tenantId },
      select: { agentType: true }
    });
    const existingTypes = new Set(existing.map((e) => e.agentType));

    const toCreate = defaults.filter((d) => !existingTypes.has(d.agentType));
    const hasAny = existing.length > 0;

    const created: AiAgentConfig[] = [];
    for (const def of toCreate) {
      const isFirst = !hasAny && def.isFirstAgent;
      const cfg = await this.prisma.aiAgentConfig.create({
        data: {
          tenantId,
          name: def.name!,
          agentType: def.agentType,
          agentName: def.agentName!,
          tone: def.tone!,
          systemPrompt: def.systemPrompt!,
          allowedFlows: def.allowedFlows ?? [],
          handledIntents: def.handledIntents ?? [],
          activeFlow: def.activeFlow ?? null,
          isDefault: isFirst,
          enabled: def.enabled ?? true,
          allowDatabaseTools: true,
          allowRag: false,
          manualReviewThreshold: 0.65,
          alwaysEscalate: ["legal", "refund", "payment_issue"]
        }
      });
      created.push(cfg);
    }

    if (created.length > 0) {
      await this.prisma.auditLog.create({
        data: {
          tenantId,
          actorType: "user",
          actorUserId: actorId,
          action: "agent_config.seeded_defaults",
          entityType: "AiAgentConfig",
          entityId: tenantId,
          metadata: { created: created.map((c) => c.agentType) } as unknown as Prisma.InputJsonValue
        }
      });
    }

    const all = await this.prisma.aiAgentConfig.findMany({
      where: { tenantId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }]
    });
    return { data: all };
  }
}
