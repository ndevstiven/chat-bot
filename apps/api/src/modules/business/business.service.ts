import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class BusinessService {
  constructor(private readonly prisma: PrismaService) {}

  bets(tenantId: string) {
    return this.prisma.bet.findMany({ where: { tenantId }, orderBy: { placedAt: "desc" } });
  }

  receipts(tenantId: string) {
    return this.prisma.receipt.findMany({ where: { tenantId }, orderBy: { issuedAt: "desc" } });
  }

  invoices(tenantId: string) {
    return this.prisma.invoice.findMany({ where: { tenantId }, orderBy: { issuedAt: "desc" } });
  }

  prizes(tenantId: string) {
    return this.prisma.prize.findMany({ where: { tenantId }, orderBy: { awardedAt: "desc" } });
  }
}
