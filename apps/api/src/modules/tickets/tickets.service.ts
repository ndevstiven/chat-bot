import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateTicketDto } from "./dto/create-ticket.dto";

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string) {
    return { data: await this.prisma.ticket.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, include: { contact: { select: { fullName: true, primaryPhone: true } } } }) };
  }

  async create(tenantId: string, dto: CreateTicketDto) {
    const ticket = await this.prisma.ticket.create({
      data: { ...dto, tenantId, priority: dto.priority as never }
    });
    return { data: ticket };
  }

  async resolve(tenantId: string, id: string) {
    const ticket = await this.prisma.ticket.findFirst({ where: { tenantId, id } });
    if (!ticket) throw new NotFoundException("Ticket not found");
    return {
      data: await this.prisma.ticket.update({
        where: { id },
        data: { status: "RESOLVED", resolvedAt: new Date() }
      })
    };
  }
}
