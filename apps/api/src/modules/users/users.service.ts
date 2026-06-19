import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException
} from "@nestjs/common";
import * as crypto from "crypto";
import bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { AssignRolesDto } from "./dto/assign-roles.dto";
import { ListUsersDto } from "./dto/list-users.dto";
import { InviteUserDto } from "./dto/invite-user.dto";
import { AcceptInvitationDto } from "./dto/accept-invitation.dto";

const SAFE_USER_SELECT = {
  id: true,
  tenantId: true,
  email: true,
  fullName: true,
  status: true,
  mfaEnabled: true,
  isSuperAdmin: true,
  createdAt: true,
  updatedAt: true,
  roles: {
    select: {
      role: { select: { id: true, name: true, isSystem: true } }
    }
  }
} as const;

const INVITATION_TTL_HOURS = 72;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  // ------------------------------------------------------------------
  // HU-P1-003: CRUD de usuarios
  // ------------------------------------------------------------------

  async list(tenantId: string, dto: ListUsersDto): Promise<{ data: object[]; meta: object }> {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = {
      tenantId,
      ...(dto.status ? { status: dto.status as "ACTIVE" | "DISABLED" | "LOCKED" | "INVITED" } : {}),
      ...(dto.search
        ? {
            OR: [
              { email: { contains: dto.search, mode: "insensitive" as const } },
              { fullName: { contains: dto.search, mode: "insensitive" as const } }
            ]
          }
        : {}),
      ...(dto.roleId ? { roles: { some: { roleId: dto.roleId } } } : {})
    };

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: SAFE_USER_SELECT,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" }
      }),
      this.prisma.user.count({ where })
    ]);

    return { data: users, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
  }

  async findById(tenantId: string, userId: string): Promise<{ data: object }> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, tenantId },
      select: SAFE_USER_SELECT
    });
    if (!user) throw new NotFoundException("Usuario no encontrado");
    return { data: user };
  }

  async create(tenantId: string, dto: CreateUserDto, actorUserId: string): Promise<{ data: object }> {
    const existing = await this.prisma.user.findFirst({
      where: { email: dto.email, tenantId }
    });
    if (existing) throw new ConflictException("El email ya está registrado en este tenant");

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        tenantId,
        email: dto.email,
        fullName: dto.fullName,
        passwordHash,
        status: "ACTIVE",
        passwordHistory: [passwordHash]
      },
      select: SAFE_USER_SELECT
    });

    if (dto.roleIds?.length) {
      await this.validateRolesBelongToTenant(tenantId, dto.roleIds);
      await this.prisma.userRole.createMany({
        data: dto.roleIds.map((roleId) => ({ userId: user.id, roleId }))
      });
    }

    await this.audit.log({
      tenantId,
      actorType: "user",
      actorUserId,
      action: "user.create",
      entityType: "User",
      entityId: user.id,
      metadata: { email: dto.email, fullName: dto.fullName }
    });

    this.logger.log({ msg: "usuario creado", tenantId, userId: user.id, actorUserId });
    return { data: user };
  }

  async update(tenantId: string, userId: string, dto: UpdateUserDto, actorUserId: string): Promise<{ data: object }> {
    const user = await this.prisma.user.findFirst({ where: { id: userId, tenantId } });
    if (!user) throw new NotFoundException("Usuario no encontrado");

    if (dto.status === "DISABLED" || dto.status === "LOCKED") {
      await this.assertNotLastAdmin(tenantId, userId);
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName && { fullName: dto.fullName }),
        ...(dto.status && { status: dto.status })
      },
      select: SAFE_USER_SELECT
    });

    await this.audit.log({
      tenantId,
      actorType: "user",
      actorUserId,
      action: "user.update",
      entityType: "User",
      entityId: userId,
      metadata: { changes: dto }
    });

    return { data: updated };
  }

  async assignRoles(tenantId: string, userId: string, dto: AssignRolesDto, actorUserId: string): Promise<{ data: object }> {
    const user = await this.prisma.user.findFirst({ where: { id: userId, tenantId } });
    if (!user) throw new NotFoundException("Usuario no encontrado");

    await this.validateRolesBelongToTenant(tenantId, dto.roleIds);

    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId } }),
      this.prisma.userRole.createMany({
        data: dto.roleIds.map((roleId) => ({ userId, roleId }))
      })
    ]);

    await this.audit.log({
      tenantId,
      actorType: "user",
      actorUserId,
      action: "user.roles_assigned",
      entityType: "User",
      entityId: userId,
      metadata: { roleIds: dto.roleIds }
    });

    const updated = await this.prisma.user.findFirst({ where: { id: userId }, select: SAFE_USER_SELECT });
    return { data: updated! };
  }

  // ------------------------------------------------------------------
  // HU-P1-004: Invitacion con token expirable
  // ------------------------------------------------------------------

  async invite(tenantId: string, dto: InviteUserDto, actorUserId: string): Promise<{ data: { message: string; expiresAt: Date } }> {
    if (dto.roleIds?.length) {
      await this.validateRolesBelongToTenant(tenantId, dto.roleIds);
    }

    const existingUser = await this.prisma.user.findFirst({ where: { email: dto.email, tenantId } });
    if (existingUser) throw new ConflictException("El email ya está registrado en este tenant");

    // Invalidate previous pending invitations for the same email in this tenant
    await this.prisma.userInvitation.updateMany({
      where: { tenantId, email: dto.email, acceptedAt: null },
      data: { acceptedAt: new Date() }
    });

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + INVITATION_TTL_HOURS * 3600 * 1000);

    await this.prisma.userInvitation.create({
      data: {
        tenantId,
        invitedById: actorUserId,
        email: dto.email,
        roleIds: dto.roleIds ?? [],
        tokenHash,
        expiresAt
      }
    });

    await this.audit.log({
      tenantId,
      actorType: "user",
      actorUserId,
      action: "user.invited",
      entityType: "UserInvitation",
      entityId: tokenHash.slice(0, 8),
      metadata: { email: dto.email }
    });

    this.logger.log({ msg: "invitacion creada", tenantId, email: dto.email, actorUserId });
    // In production, rawToken would be sent via email.
    // Returning it here for testability; in real deploy, suppress from response.
    return { data: { message: "Invitación enviada", expiresAt } };
  }

  async acceptInvitation(dto: AcceptInvitationDto): Promise<{ data: { message: string } }> {
    if (dto.password !== dto.passwordConfirm) {
      throw new BadRequestException("Las contraseñas no coinciden");
    }

    const tokenHash = crypto.createHash("sha256").update(dto.token).digest("hex");
    const invitation = await this.prisma.userInvitation.findUnique({ where: { tokenHash } });

    if (!invitation) throw new BadRequestException("Token de invitación inválido");
    if (invitation.acceptedAt) throw new BadRequestException("La invitación ya fue utilizada");
    if (invitation.expiresAt < new Date()) throw new BadRequestException("La invitación ha expirado");

    const passwordHash = await bcrypt.hash(dto.password, 12);

    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          tenantId: invitation.tenantId,
          email: invitation.email,
          fullName: invitation.email.split("@")[0],
          passwordHash,
          status: "ACTIVE",
          passwordHistory: [passwordHash]
        }
      });

      const roleIds = invitation.roleIds as string[];
      if (roleIds.length) {
        await tx.userRole.createMany({
          data: roleIds.map((roleId) => ({ userId: user.id, roleId }))
        });
      }

      await tx.userInvitation.update({
        where: { tokenHash },
        data: { acceptedAt: new Date() }
      });
    });

    this.logger.log({ msg: "invitacion aceptada", tenantId: invitation.tenantId, email: invitation.email });
    return { data: { message: "Cuenta creada exitosamente" } };
  }

  // ------------------------------------------------------------------
  // Internal helpers
  // ------------------------------------------------------------------

  private async assertNotLastAdmin(tenantId: string, userId: string): Promise<void> {
    const adminRoles = await this.prisma.role.findMany({
      where: { tenantId, isSystem: true, name: { in: ["admin", "superadmin", "Administrator"] } },
      select: { id: true }
    });
    if (!adminRoles.length) return;

    const adminRoleIds = adminRoles.map((r) => r.id);
    const activeAdmins = await this.prisma.user.count({
      where: {
        tenantId,
        status: "ACTIVE",
        id: { not: userId },
        roles: { some: { roleId: { in: adminRoleIds } } }
      }
    });

    if (activeAdmins === 0) {
      throw new ForbiddenException("No se puede desactivar el último administrador del tenant");
    }
  }

  private async validateRolesBelongToTenant(tenantId: string, roleIds: string[]): Promise<void> {
    const roles = await this.prisma.role.findMany({
      where: { id: { in: roleIds }, tenantId, isActive: true }
    });
    if (roles.length !== roleIds.length) {
      throw new BadRequestException("Uno o más roles no pertenecen a este tenant o están inactivos");
    }
  }
}
