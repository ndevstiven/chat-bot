import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { CreateRoleDto } from "./dto/create-role.dto";
import { UpdateRoleDto } from "./dto/update-role.dto";

// Permissions that cannot be removed from the last admin role
const CRITICAL_PERMS = ["users.manage", "roles.manage", "tenants.manage"];

@Injectable()
export class RbacService {
  private readonly logger = new Logger(RbacService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  // ------------------------------------------------------------------
  // HU-P1-008: Permission catalog
  // ------------------------------------------------------------------

  async permissions(): Promise<{ data: object[] }> {
    const perms = await this.prisma.permission.findMany({ orderBy: [{ module: "asc" }, { action: "asc" }] });
    return { data: perms };
  }

  // ------------------------------------------------------------------
  // HU-P1-009: Role CRUD
  // ------------------------------------------------------------------

  async roles(tenantId: string): Promise<{ data: object[] }> {
    const roles = await this.prisma.role.findMany({
      where: { tenantId },
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } }
      },
      orderBy: { createdAt: "asc" }
    });
    return { data: roles };
  }

  async findRoleById(tenantId: string, roleId: string): Promise<{ data: object }> {
    const role = await this.prisma.role.findFirst({
      where: { id: roleId, tenantId },
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } }
      }
    });
    if (!role) throw new NotFoundException("Rol no encontrado");
    return { data: role };
  }

  async createRole(tenantId: string, dto: CreateRoleDto, actorUserId: string): Promise<{ data: object }> {
    const existing = await this.prisma.role.findFirst({ where: { tenantId, name: dto.name } });
    if (existing) throw new ConflictException("Ya existe un rol con ese nombre en este tenant");

    if (dto.permissionIds?.length) {
      await this.validatePermissionsExist(dto.permissionIds);
    }

    const role = await this.prisma.$transaction(async (tx) => {
      const created = await tx.role.create({
        data: { tenantId, name: dto.name, description: dto.description, isSystem: false, isActive: true }
      });

      if (dto.permissionIds?.length) {
        await tx.rolePermission.createMany({
          data: dto.permissionIds.map((permissionId) => ({ roleId: created.id, permissionId }))
        });
      }

      return tx.role.findUnique({
        where: { id: created.id },
        include: { permissions: { include: { permission: true } } }
      });
    });

    await this.audit.log({
      tenantId,
      actorType: "user",
      actorUserId,
      action: "role.create",
      entityType: "Role",
      entityId: role!.id,
      metadata: { name: dto.name, permissionCount: dto.permissionIds?.length ?? 0 }
    });

    this.logger.log({ msg: "rol creado", tenantId, roleId: role!.id, actorUserId });
    return { data: role! };
  }

  async updateRole(
    tenantId: string,
    roleId: string,
    dto: UpdateRoleDto,
    actorUserId: string
  ): Promise<{ data: object }> {
    const role = await this.prisma.role.findFirst({ where: { id: roleId, tenantId } });
    if (!role) throw new NotFoundException("Rol no encontrado");

    if (role.isSystem && dto.name && dto.name !== role.name) {
      throw new ForbiddenException("No se puede renombrar un rol de sistema");
    }

    if (dto.isActive === false) {
      await this.assertCanDeactivateRole(tenantId, roleId);
    }

    if (dto.permissionIds !== undefined) {
      await this.validatePermissionsExist(dto.permissionIds);
      if (role.isSystem) {
        await this.assertCriticalPermsProtected(tenantId, roleId, dto.permissionIds);
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.role.update({
        where: { id: roleId },
        data: {
          ...(dto.name && !role.isSystem ? { name: dto.name } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {})
        }
      });

      if (dto.permissionIds !== undefined) {
        await tx.rolePermission.deleteMany({ where: { roleId } });
        if (dto.permissionIds.length) {
          await tx.rolePermission.createMany({
            data: dto.permissionIds.map((permissionId) => ({ roleId, permissionId }))
          });
        }
      }

      return tx.role.findUnique({
        where: { id: roleId },
        include: { permissions: { include: { permission: true } } }
      });
    });

    await this.audit.log({
      tenantId,
      actorType: "user",
      actorUserId,
      action: "role.update",
      entityType: "Role",
      entityId: roleId,
      metadata: { changes: { name: dto.name, isActive: dto.isActive, permissionCount: dto.permissionIds?.length } }
    });

    return { data: updated! };
  }

  async duplicateRole(tenantId: string, roleId: string, actorUserId: string): Promise<{ data: object }> {
    const source = await this.prisma.role.findFirst({
      where: { id: roleId, tenantId },
      include: { permissions: true }
    });
    if (!source) throw new NotFoundException("Rol no encontrado");

    const newName = `${source.name} (copia)`;
    const existing = await this.prisma.role.findFirst({ where: { tenantId, name: newName } });
    if (existing) throw new ConflictException(`Ya existe un rol llamado "${newName}"`);

    const duplicate = await this.prisma.$transaction(async (tx) => {
      const created = await tx.role.create({
        data: {
          tenantId,
          name: newName,
          description: source.description ?? undefined,
          isSystem: false,
          isActive: true
        }
      });
      if (source.permissions.length) {
        await tx.rolePermission.createMany({
          data: source.permissions.map((rp) => ({ roleId: created.id, permissionId: rp.permissionId }))
        });
      }
      return tx.role.findUnique({
        where: { id: created.id },
        include: { permissions: { include: { permission: true } } }
      });
    });

    await this.audit.log({
      tenantId,
      actorType: "user",
      actorUserId,
      action: "role.duplicate",
      entityType: "Role",
      entityId: duplicate!.id,
      metadata: { sourceRoleId: roleId, name: newName }
    });

    return { data: duplicate! };
  }

  // ------------------------------------------------------------------
  // Private helpers
  // ------------------------------------------------------------------

  private async validatePermissionsExist(permissionIds: string[]): Promise<void> {
    const found = await this.prisma.permission.findMany({ where: { id: { in: permissionIds } } });
    if (found.length !== permissionIds.length) {
      throw new BadRequestException("Uno o más permisos no existen en el catálogo");
    }
  }

  private async assertCanDeactivateRole(tenantId: string, roleId: string): Promise<void> {
    const adminRoles = await this.prisma.role.findMany({
      where: { tenantId, isSystem: true, isActive: true, id: { not: roleId } }
    });
    if (adminRoles.length === 0) {
      throw new ForbiddenException("No se puede desactivar el último rol de sistema del tenant");
    }
  }

  private async assertCriticalPermsProtected(
    tenantId: string,
    roleId: string,
    newPermissionIds: string[]
  ): Promise<void> {
    // Find other active admin roles in this tenant
    const otherAdminRoles = await this.prisma.role.findMany({
      where: { tenantId, isSystem: true, isActive: true, id: { not: roleId } },
      include: { permissions: { include: { permission: true } } }
    });

    const criticalPerms = await this.prisma.permission.findMany({
      where: { code: { in: CRITICAL_PERMS } }
    });
    const criticalIds = new Set(criticalPerms.map((p) => p.id));

    const newPermsSet = new Set(newPermissionIds);
    const removedCritical = [...criticalIds].filter((id) => !newPermsSet.has(id));

    if (removedCritical.length === 0) return;

    // Check if any other role covers these critical permissions
    const coveredElsewhere = removedCritical.every((critId) =>
      otherAdminRoles.some((role) => role.permissions.some((rp) => rp.permissionId === critId))
    );

    if (!coveredElsewhere) {
      throw new ForbiddenException(
        "No se pueden quitar permisos críticos del último rol administrador que los cubre"
      );
    }
  }
}
