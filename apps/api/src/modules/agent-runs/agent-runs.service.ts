import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export interface AgentRunsQuery {
  conversationId?: string;
  status?: string;
  page: number;
  limit: number;
}

@Injectable()
export class AgentRunsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, query: AgentRunsQuery) {
    const { conversationId, status, page, limit } = query;
    const skip = (page - 1) * limit;

    const where = {
      tenantId,
      ...(conversationId && { conversationId }),
      ...(status && { status })
    };

    const [data, total] = await Promise.all([
      this.prisma.agentRun.findMany({
        where,
        orderBy: { startedAt: "desc" },
        skip,
        take: limit
      }),
      this.prisma.agentRun.count({ where })
    ]);

    return { data: { data, total, page, limit } };
  }

  async get(tenantId: string, id: string) {
    const run = await this.prisma.agentRun.findFirst({
      where: { tenantId, id },
      include: {
        traces: { orderBy: { createdAt: "asc" } },
        tools: { orderBy: { createdAt: "asc" } }
      }
    });

    if (!run) throw new NotFoundException("AgentRun not found");

    return { data: run };
  }
}
