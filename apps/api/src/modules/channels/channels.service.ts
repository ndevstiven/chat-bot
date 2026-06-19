import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertChannelDto } from "./dto/upsert-channel.dto";

@Injectable()
export class ChannelsService {
  private readonly logger = new Logger(ChannelsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async list(tenantId: string): Promise<{ data: object[] }> {
    const channels = await this.prisma.channelConfig.findMany({
      where: { tenantId },
      orderBy: { type: "asc" }
    });
    return { data: channels };
  }

  async upsert(tenantId: string, dto: UpsertChannelDto, actorUserId: string): Promise<{ data: object }> {
    if (dto.status === "active" && dto.type !== "webchat" && !dto.credentialRef) {
      throw new BadRequestException("Se requiere credentialRef para activar canales externos");
    }

    const channel = await this.prisma.channelConfig.upsert({
      where: { tenantId_type: { tenantId, type: dto.type } },
      update: {
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.credentialRef !== undefined ? { credentialRef: dto.credentialRef } : {})
      },
      create: {
        tenantId,
        type: dto.type,
        status: dto.status ?? "inactive",
        credentialRef: dto.credentialRef
      }
    });

    await this.audit.log({
      tenantId,
      actorType: "user",
      actorUserId,
      action: "channel.upsert",
      entityType: "ChannelConfig",
      entityId: channel.id,
      metadata: { type: dto.type, status: channel.status }
    });

    this.logger.log({ msg: "canal configurado", tenantId, type: dto.type, status: channel.status });
    return { data: channel };
  }

  async updateStatus(
    tenantId: string,
    type: string,
    status: "active" | "inactive" | "degraded",
    actorUserId: string
  ): Promise<{ data: object }> {
    const channel = await this.prisma.channelConfig.findUnique({
      where: { tenantId_type: { tenantId, type: type as "webchat" | "whatsapp" | "instagram" } }
    });
    if (!channel) throw new BadRequestException("Canal no encontrado");

    if (status === "active" && channel.type !== "webchat" && !channel.credentialRef) {
      throw new BadRequestException("No se puede activar un canal sin credenciales configuradas");
    }

    const updated = await this.prisma.channelConfig.update({
      where: { id: channel.id },
      data: { status: status as "active" | "inactive" | "degraded" }
    });

    await this.audit.log({
      tenantId,
      actorType: "user",
      actorUserId,
      action: "channel.status_change",
      entityType: "ChannelConfig",
      entityId: channel.id,
      metadata: { type, previousStatus: channel.status, newStatus: status }
    });

    return { data: updated };
  }
}
