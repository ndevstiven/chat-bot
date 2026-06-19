import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

export interface AuditLogEntry {
  tenantId: string;
  actorType: "user" | "system" | "superadmin";
  actorUserId?: string;
  action: string;
  entityType: string;
  entityId: string;
  correlationId?: string;
  metadata?: Record<string, unknown>;
}

export interface ListAuditLogsDto {
  tenantId: string;
  actorUserId?: string;
  entityType?: string;
  action?: string;
  from?: Date;
  to?: Date;
  page?: number;
  limit?: number;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditLogEntry): Promise<void> {
    try {
      // Strip any secret-looking keys from metadata before persisting
      const safeMetadata = this.stripSecrets(entry.metadata ?? {});
      await this.prisma.auditLog.create({
        data: {
          tenantId: entry.tenantId,
          actorType: entry.actorType,
          actorUserId: entry.actorUserId,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId,
          correlationId: entry.correlationId,
          metadata: safeMetadata as Prisma.InputJsonValue
        }
      });
    } catch (err) {
      // Audit failures must never crash the request flow
      this.logger.error({ msg: "audit log write failed", action: entry.action, err });
    }
  }

  async list(options: ListAuditLogsDto): Promise<{ data: object[]; meta: object }> {
    const page = options.page ?? 1;
    const limit = Math.min(options.limit ?? 50, 100);
    const skip = (page - 1) * limit;

    const where = {
      tenantId: options.tenantId,
      ...(options.actorUserId ? { actorUserId: options.actorUserId } : {}),
      ...(options.entityType ? { entityType: options.entityType } : {}),
      ...(options.action ? { action: { contains: options.action, mode: "insensitive" as const } } : {}),
      ...((options.from || options.to)
        ? {
            createdAt: {
              ...(options.from ? { gte: options.from } : {}),
              ...(options.to ? { lte: options.to } : {})
            }
          }
        : {})
    };

    const [logs, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      this.prisma.auditLog.count({ where })
    ]);

    return { data: logs, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
  }

  private stripSecrets(obj: Record<string, unknown>): Record<string, unknown> {
    const BLOCKED = ["password", "passwordHash", "token", "secret", "apiKey", "credential", "mfaSecret"];
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      const lower = key.toLowerCase();
      if (BLOCKED.some((b) => lower.includes(b.toLowerCase()))) {
        result[key] = "[REDACTED]";
      } else if (value !== null && typeof value === "object" && !Array.isArray(value)) {
        result[key] = this.stripSecrets(value as Record<string, unknown>);
      } else {
        result[key] = value;
      }
    }
    return result;
  }
}
