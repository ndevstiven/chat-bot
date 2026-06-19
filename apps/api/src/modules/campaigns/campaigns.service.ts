import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateCampaignDto } from "./dto/create-campaign.dto";

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string) {
    return { data: await this.prisma.campaign.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } }) };
  }

  async create(tenantId: string, dto: CreateCampaignDto) {
    return { data: await this.prisma.campaign.create({ data: { tenantId, ...dto } }) };
  }
}
