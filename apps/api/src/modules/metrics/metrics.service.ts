import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { ConversationStatus, TicketStatus } from "@prisma/client";

export interface MetricsQuery {
  from?: Date;
  to?: Date;
}

@Injectable()
export class MetricsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(tenantId: string, query: MetricsQuery) {
    const { from, to } = query;

    const convDateFilter: Prisma.ConversationWhereInput = from || to
      ? { createdAt: { ...(from && { gte: from }), ...(to && { lte: to }) } }
      : {};

    const msgDateFilter: Prisma.MessageWhereInput = from || to
      ? { createdAt: { ...(from && { gte: from }), ...(to && { lte: to }) } }
      : {};

    const runDateFilter: Prisma.AgentRunWhereInput = from || to
      ? { startedAt: { ...(from && { gte: from }), ...(to && { lte: to }) } }
      : {};

    const toolDateFilter: Prisma.ToolCallWhereInput = from || to
      ? { createdAt: { ...(from && { gte: from }), ...(to && { lte: to }) } }
      : {};

    const ticketDateFilter: Prisma.TicketWhereInput = from || to
      ? { createdAt: { ...(from && { gte: from }), ...(to && { lte: to }) } }
      : {};

    const posDateFilter: Prisma.PosIncidentWhereInput = from || to
      ? { createdAt: { ...(from && { gte: from }), ...(to && { lte: to }) } }
      : {};

    const [
      conversationCount,
      conversationsByStatus,
      manualReviewCount,
      agentRunStats,
      escalatedRunCount,
      successRunCount,
      toolCallCount,
      toolSuccessCount,
      toolFailCount,
      toolCallsByName,
      ticketStats,
      agentRunsByIntent,
      posIncidentsByProduct
    ] = await Promise.all([
      this.prisma.conversation.count({
        where: { tenantId, ...convDateFilter }
      }),

      this.prisma.conversation.groupBy({
        by: ["status"],
        where: { tenantId, ...convDateFilter },
        _count: { id: true }
      }),

      this.prisma.message.count({
        where: { tenantId, escalated: true, ...msgDateFilter }
      }),

      this.prisma.agentRun.aggregate({
        where: { tenantId, ...runDateFilter },
        _count: { id: true },
        _avg: { totalLatencyMs: true, confidence: true },
        _sum: { totalCostUsd: true }
      }),

      this.prisma.agentRun.count({
        where: { tenantId, escalated: true, ...runDateFilter }
      }),

      this.prisma.agentRun.count({
        where: { tenantId, status: { in: ["done", "completed"] }, ...runDateFilter }
      }),

      this.prisma.toolCall.count({
        where: { tenantId, ...toolDateFilter }
      }),

      this.prisma.toolCall.count({
        where: { tenantId, status: "ok", ...toolDateFilter }
      }),

      this.prisma.toolCall.count({
        where: { tenantId, status: { in: ["error", "failed"] }, ...toolDateFilter }
      }),

      this.prisma.toolCall.groupBy({
        by: ["toolName"],
        where: { tenantId, ...toolDateFilter },
        _count: { id: true }
      }),

      this.prisma.ticket.groupBy({
        by: ["status"],
        where: { tenantId, ...ticketDateFilter },
        _count: { id: true }
      }),

      this.prisma.agentRun.groupBy({
        by: ["intent"],
        where: { tenantId, intent: { not: null }, ...runDateFilter },
        _count: { id: true }
      }),

      this.prisma.posIncident.groupBy({
        by: ["product"],
        where: { tenantId, ...posDateFilter },
        _count: { id: true }
      })
    ]);

    // Approximate avg response time via raw SQL (field arithmetic not in Prisma aggregate)
    let avgResponseTimeMs = 0;
    try {
      type RawAvgRow = { avg_ms: bigint | null };
      let rows: RawAvgRow[];

      if (from && to) {
        rows = await this.prisma.$queryRaw<RawAvgRow[]>`
          SELECT AVG(EXTRACT(EPOCH FROM ("lastMessageAt" - "createdAt")) * 1000)::BIGINT AS avg_ms
          FROM "Conversation"
          WHERE "tenantId" = ${tenantId}
            AND "createdAt" >= ${from}
            AND "createdAt" <= ${to}
        `;
      } else if (from) {
        rows = await this.prisma.$queryRaw<RawAvgRow[]>`
          SELECT AVG(EXTRACT(EPOCH FROM ("lastMessageAt" - "createdAt")) * 1000)::BIGINT AS avg_ms
          FROM "Conversation"
          WHERE "tenantId" = ${tenantId}
            AND "createdAt" >= ${from}
        `;
      } else if (to) {
        rows = await this.prisma.$queryRaw<RawAvgRow[]>`
          SELECT AVG(EXTRACT(EPOCH FROM ("lastMessageAt" - "createdAt")) * 1000)::BIGINT AS avg_ms
          FROM "Conversation"
          WHERE "tenantId" = ${tenantId}
            AND "createdAt" <= ${to}
        `;
      } else {
        rows = await this.prisma.$queryRaw<RawAvgRow[]>`
          SELECT AVG(EXTRACT(EPOCH FROM ("lastMessageAt" - "createdAt")) * 1000)::BIGINT AS avg_ms
          FROM "Conversation"
          WHERE "tenantId" = ${tenantId}
        `;
      }

      avgResponseTimeMs = Number(rows[0]?.avg_ms ?? 0);
    } catch {
      avgResponseTimeMs = 0;
    }

    // Build byStatus map seeded with all statuses at 0
    const byStatus = Object.fromEntries(
      Object.values(ConversationStatus).map((s) => [s, 0])
    ) as Record<ConversationStatus, number>;
    for (const row of conversationsByStatus) {
      byStatus[row.status] = row._count.id;
    }

    // Build toolCall byName map
    const byName: Record<string, number> = {};
    for (const row of toolCallsByName) {
      byName[row.toolName] = row._count.id;
    }

    // Build intent distribution
    const byIntent: Record<string, number> = {};
    for (const row of agentRunsByIntent) {
      if (row.intent) byIntent[row.intent] = row._count.id;
    }

    // Build POS incidents by product
    const posIncidentsByProductMap: Record<string, number> = {};
    for (const row of posIncidentsByProduct) {
      posIncidentsByProductMap[row.product] = row._count.id;
    }

    // Build ticket counts
    const ticketByStatus = Object.fromEntries(
      Object.values(TicketStatus).map((s) => [s, 0])
    ) as Record<TicketStatus, number>;
    for (const row of ticketStats) {
      ticketByStatus[row.status] = row._count.id;
    }

    const totalTickets = Object.values(ticketByStatus).reduce((a, b) => a + b, 0);
    const openTickets =
      (ticketByStatus[TicketStatus.OPEN] ?? 0) +
      (ticketByStatus[TicketStatus.IN_PROGRESS] ?? 0) +
      (ticketByStatus[TicketStatus.WAITING_CUSTOMER] ?? 0) +
      (ticketByStatus[TicketStatus.WAITING_EXTERNAL] ?? 0);
    const resolvedTickets =
      (ticketByStatus[TicketStatus.RESOLVED] ?? 0) +
      (ticketByStatus[TicketStatus.CLOSED] ?? 0);

    return {
      conversations: {
        total: conversationCount,
        byStatus,
        manualReview: manualReviewCount,
        avgResponseTimeMs
      },
      ai: {
        totalRuns: agentRunStats._count.id,
        successRuns: successRunCount,
        escalatedRuns: escalatedRunCount,
        automationRate: agentRunStats._count.id > 0 ? successRunCount / agentRunStats._count.id : 0,
        escalationRate: agentRunStats._count.id > 0 ? escalatedRunCount / agentRunStats._count.id : 0,
        avgLatencyMs: Math.round(agentRunStats._avg.totalLatencyMs ?? 0),
        avgConfidence: agentRunStats._avg.confidence ?? 0,
        totalCostUsd: agentRunStats._sum.totalCostUsd ?? 0,
        byIntent
      },
      posIncidents: {
        byProduct: posIncidentsByProductMap
      },
      toolCalls: {
        total: toolCallCount,
        successful: toolSuccessCount,
        failed: toolFailCount,
        byName
      },
      tickets: {
        total: totalTickets,
        open: openTickets,
        resolved: resolvedTickets
      }
    };
  }
}
