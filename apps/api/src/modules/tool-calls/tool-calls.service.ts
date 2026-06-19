import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export interface ToolCallsQuery {
  runId?: string;
  conversationId?: string;
  toolName?: string;
  status?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ToolCallsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, query: ToolCallsQuery) {
    const { runId, conversationId, toolName, status, page, limit } = query;
    const skip = (page - 1) * limit;

    const where = {
      tenantId,
      ...(runId && { runId }),
      ...(conversationId && { conversationId }),
      ...(toolName && { toolName }),
      ...(status && { status })
    };

    const [data, total] = await Promise.all([
      this.prisma.toolCall.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      this.prisma.toolCall.count({ where })
    ]);

    return { data: { data, total, page, limit } };
  }
}
