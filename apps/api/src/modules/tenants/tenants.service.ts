import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { CreateTenantDto } from "./dto/create-tenant.dto";
import { UpdateTenantDto } from "./dto/update-tenant.dto";
import { ListTenantsDto } from "./dto/list-tenants.dto";

@Injectable()
export class TenantsService {
  private readonly logger = new Logger(TenantsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async create(dto: CreateTenantDto, actorUserId: string): Promise<{ data: object }> {
    const existing = await this.prisma.tenant.findFirst({
      where: { name: dto.name, status: { not: "inactive" } }
    });
    if (existing) {
      throw new ConflictException("Ya existe un tenant activo con ese nombre");
    }

    const tenant = await this.prisma.tenant.create({
      data: {
        name: dto.name,
        timezone: dto.timezone ?? "America/Asuncion",
        country: dto.country ?? "PY",
        plan: dto.plan ?? "starter",
        status: dto.status ?? "active"
      }
    });

    await this.audit.log({
      tenantId: tenant.id,
      actorType: "user",
      actorUserId,
      action: "tenant.create",
      entityType: "Tenant",
      entityId: tenant.id,
      metadata: { name: tenant.name, status: tenant.status }
    });

    this.logger.log({ msg: "tenant creado", tenantId: tenant.id, name: tenant.name, actorUserId });
    return { data: tenant };
  }

  async list(dto: ListTenantsDto): Promise<{ data: object[]; meta: object }> {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = {
      ...(dto.status ? { status: dto.status as "active" | "suspended" | "inactive" } : {}),
      ...(dto.search ? { name: { contains: dto.search, mode: "insensitive" as const } } : {})
    };

    const [tenants, total] = await this.prisma.$transaction([
      this.prisma.tenant.findMany({
        where,
        select: { id: true, name: true, status: true, timezone: true, country: true, plan: true, createdAt: true, updatedAt: true },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" }
      }),
      this.prisma.tenant.count({ where })
    ]);

    return {
      data: tenants,
      meta: { total, page, limit, pages: Math.ceil(total / limit) }
    };
  }

  async findById(id: string): Promise<{ data: object }> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      select: { id: true, name: true, status: true, timezone: true, country: true, plan: true, createdAt: true, updatedAt: true }
    });
    if (!tenant) throw new NotFoundException("Tenant no encontrado");
    return { data: tenant };
  }

  async update(id: string, dto: UpdateTenantDto, actorUserId: string, actorTenantId: string): Promise<{ data: object }> {
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new NotFoundException("Tenant no encontrado");

    if (dto.name && dto.name !== tenant.name) {
      const nameConflict = await this.prisma.tenant.findFirst({
        where: { name: dto.name, id: { not: id }, status: { not: "inactive" } }
      });
      if (nameConflict) throw new ConflictException("Ya existe un tenant activo con ese nombre");
    }

    if (dto.status === "suspended") {
      const activeCount = await this.prisma.tenant.count({ where: { status: "active" } });
      if (tenant.status === "active" && activeCount <= 1) {
        throw new BadRequestException("No se puede suspender el único tenant activo");
      }
    }

    const updated = await this.prisma.tenant.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.timezone && { timezone: dto.timezone }),
        ...(dto.plan && { plan: dto.plan }),
        ...(dto.status && { status: dto.status })
      },
      select: { id: true, name: true, status: true, timezone: true, country: true, plan: true, createdAt: true, updatedAt: true }
    });

    await this.audit.log({
      tenantId: actorTenantId,
      actorType: "user",
      actorUserId,
      action: "tenant.update",
      entityType: "Tenant",
      entityId: id,
      metadata: { changes: dto }
    });

    this.logger.log({ msg: "tenant actualizado", tenantId: id, actorUserId });
    return { data: updated };
  }
}
