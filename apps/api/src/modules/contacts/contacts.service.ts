import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateContactDto } from "./dto/create-contact.dto";

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string) {
    return { data: await this.prisma.contact.findMany({ where: { tenantId, NOT: { primaryPhone: { startsWith: "widget:" } } }, orderBy: { createdAt: "desc" } }) };
  }

  async create(tenantId: string, dto: CreateContactDto) {
    const contact = await this.prisma.contact.upsert({
      where: { tenantId_primaryPhone: { tenantId, primaryPhone: dto.primaryPhone } },
      update: { fullName: dto.fullName, email: dto.email },
      create: { tenantId, ...dto }
    });
    return { data: contact };
  }

  async get(tenantId: string, id: string) {
    const contact = await this.prisma.contact.findFirst({ where: { tenantId, id } });
    if (!contact) throw new NotFoundException("Contact not found");
    return { data: contact };
  }
}
