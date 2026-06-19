import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpdateTenantConfigDto } from "./dto/update-tenant-config.dto";

@Injectable()
export class TenantConfigService {
  private readonly logger = new Logger(TenantConfigService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async getConfig(tenantId: string): Promise<{ data: object }> {
    const config = await this.prisma.tenantConfig.findUnique({ where: { tenantId } });
    if (!config) throw new NotFoundException("Configuración del tenant no encontrada");
    return { data: config };
  }

  async updateConfig(tenantId: string, dto: UpdateTenantConfigDto, actorUserId: string): Promise<{ data: object }> {
    const existing = await this.prisma.tenantConfig.findUnique({ where: { tenantId } });
    if (!existing) throw new NotFoundException("Configuración del tenant no encontrada");

    const updated = await this.prisma.tenantConfig.update({
      where: { tenantId },
      data: {
        ...(dto.products !== undefined ? { products: dto.products as Prisma.InputJsonValue } : {}),
        ...(dto.slaBaseMinutes !== undefined ? { slaBaseMinutes: dto.slaBaseMinutes } : {}),
        ...(dto.activeChannels !== undefined ? { activeChannels: dto.activeChannels as Prisma.InputJsonValue } : {}),
        ...(dto.metadata !== undefined ? { metadata: dto.metadata as Prisma.InputJsonValue } : {})
      }
    });

    await this.audit.log({
      tenantId,
      actorType: "user",
      actorUserId,
      action: "tenant_config.update",
      entityType: "TenantConfig",
      entityId: existing.id,
      metadata: { changes: dto }
    });

    this.logger.log({ msg: "tenant config actualizada", tenantId, actorUserId });
    return { data: updated };
  }
}
