import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateTemplateDto } from "./dto/create-template.dto";

@Injectable()
export class TemplatesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string) {
    return { data: await this.prisma.template.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } }) };
  }

  async create(tenantId: string, dto: CreateTemplateDto) {
    return { data: await this.prisma.template.create({ data: { tenantId, ...dto } }) };
  }
}
