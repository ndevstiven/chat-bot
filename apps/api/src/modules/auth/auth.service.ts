import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as crypto from "crypto";
import bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { SwitchTenantDto } from "./dto/switch-tenant.dto";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { VerifyMfaDto } from "./dto/verify-mfa.dto";

const ACCESS_TOKEN_TTL = "15m";
const ACCESS_TOKEN_SECONDS = 900;
const REFRESH_TOKEN_TTL_DAYS = 30;
const RESET_TOKEN_TTL_MINUTES = 60;

type UserWithRoles = {
  id: string;
  tenantId: string | null;
  email: string;
  fullName: string;
  passwordHash: string;
  status: string;
  mfaEnabled: boolean;
  mfaSecret: string | null;
  passwordHistory: unknown;
  roles: Array<{
    role: {
      permissions: Array<{ permission: { code: string } }>;
    };
  }>;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService
  ) {}

  // ------------------------------------------------------------------
  // HU-P1-002: Login con tenant en JWT
  // ------------------------------------------------------------------

  async login(dto: LoginDto): Promise<object> {
    const user = await this.findActiveUser(dto.email);

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      this.logger.warn({ msg: "login fallido", email: dto.email });
      await this.audit.log({
        tenantId: user?.tenantId ?? "system",
        actorType: "user",
        action: "auth.login_failed",
        entityType: "User",
        entityId: user?.id ?? "unknown",
        metadata: { email: dto.email }
      });
      throw new UnauthorizedException("Credenciales inválidas");
    }

    if (user.status === "LOCKED") {
      throw new ForbiddenException("Cuenta bloqueada. Contacte al administrador");
    }
    if (user.status === "DISABLED") {
      throw new ForbiddenException("Cuenta desactivada");
    }

    // HU-P1-007: MFA - if enabled, return partial session
    if (user.mfaEnabled) {
      const partialToken = this.jwt.sign(
        { sub: user.id, mfaPending: true },
        { secret: this.jwtSecret(), expiresIn: "5m" }
      );
      return {
        data: {
          mfaRequired: true,
          partialToken
        }
      };
    }

    return this.buildFullSession(user);
  }

  // ------------------------------------------------------------------
  // HU-P1-007: MFA - verify OTP
  // ------------------------------------------------------------------

  async verifyMfa(dto: VerifyMfaDto): Promise<object> {
    let payload: { sub: string; mfaPending?: boolean };
    try {
      payload = this.jwt.verify(dto.partialToken, { secret: this.jwtSecret() }) as typeof payload;
    } catch {
      throw new UnauthorizedException("Token parcial inválido o expirado");
    }

    if (!payload.mfaPending) throw new UnauthorizedException("Token no corresponde a sesión MFA pendiente");

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } }
    });
    if (!user || user.status !== "ACTIVE") throw new UnauthorizedException("Usuario no encontrado o inactivo");

    // Minimal TOTP validation adapter – real implementation would use an authenticator library.
    // The mfaSecret would hold the TOTP base32 seed. For now we validate a static code for tests.
    // In production, replace with: import { authenticator } from 'otplib'; authenticator.verify(...)
    if (!user.mfaSecret) throw new BadRequestException("MFA no configurado correctamente");
    const expectedCode = this.generateDemoOtp(user.mfaSecret);
    if (dto.code !== expectedCode) {
      throw new UnauthorizedException("Código OTP inválido");
    }

    return this.buildFullSession(user as UserWithRoles);
  }

  // ------------------------------------------------------------------
  // HU-P1-005: Refresh token rotativo
  // ------------------------------------------------------------------

  async refresh(dto: RefreshTokenDto): Promise<object> {
    const tokenHash = crypto.createHash("sha256").update(dto.refreshToken).digest("hex");
    const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });

    if (!stored) {
      this.logger.warn({ msg: "refresh token desconocido" });
      throw new UnauthorizedException("Sesión inválida");
    }

    if (stored.revokedAt || stored.expiresAt < new Date()) {
      // Token reuse detection: revoke entire family
      await this.prisma.refreshToken.updateMany({
        where: { familyId: stored.familyId },
        data: { revokedAt: new Date() }
      });
      this.logger.warn({ msg: "refresh token reusado - familia revocada", familyId: stored.familyId });
      throw new UnauthorizedException("Sesión comprometida. Por favor inicie sesión nuevamente");
    }

    // Revoke current token
    await this.prisma.refreshToken.update({
      where: { tokenHash },
      data: { revokedAt: new Date() }
    });

    const user = await this.prisma.user.findUnique({
      where: { id: stored.userId },
      include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } }
    });
    if (!user || user.status !== "ACTIVE") throw new UnauthorizedException("Usuario inactivo");

    const { newRefreshToken, newTokenHash } = this.generateRefreshTokenRaw();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 86400 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        tenantId: stored.tenantId,
        userId: stored.userId,
        tokenHash: newTokenHash,
        familyId: stored.familyId,
        expiresAt
      }
    });

    const permissions = this.extractPermissions(user as UserWithRoles);
    const accessToken = this.signAccessToken(user.id, user.tenantId ?? "", user.email, user.fullName, permissions);

    return {
      data: {
        accessToken,
        refreshToken: newRefreshToken,
        tokenType: "Bearer",
        expiresIn: ACCESS_TOKEN_SECONDS
      }
    };
  }

  async logout(userId: string, refreshToken?: string): Promise<{ data: { message: string } }> {
    if (refreshToken) {
      const tokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash, userId },
        data: { revokedAt: new Date() }
      });
    }
    await this.audit.log({
      tenantId: "system",
      actorType: "user",
      actorUserId: userId,
      action: "auth.logout",
      entityType: "User",
      entityId: userId,
      metadata: {}
    });
    return { data: { message: "Sesión cerrada exitosamente" } };
  }

  // ------------------------------------------------------------------
  // HU-P1-002: Switch tenant
  // ------------------------------------------------------------------

  async switchTenant(userId: string, dto: SwitchTenantDto): Promise<object> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, tenantId: dto.tenantId, status: "ACTIVE" },
      include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } }
    });
    if (!user) throw new ForbiddenException("No tienes acceso a este tenant");

    const tenant = await this.prisma.tenant.findUnique({ where: { id: dto.tenantId } });
    if (!tenant || tenant.status === "inactive") throw new ForbiddenException("Tenant inactivo");
    if (tenant.status === "suspended") throw new ForbiddenException("Tenant suspendido");

    const permissions = this.extractPermissions(user as UserWithRoles);
    const accessToken = this.signAccessToken(user.id, dto.tenantId, user.email, user.fullName, permissions);

    return {
      data: {
        accessToken,
        tokenType: "Bearer",
        expiresIn: ACCESS_TOKEN_SECONDS,
        tenantId: dto.tenantId
      }
    };
  }

  // ------------------------------------------------------------------
  // HU-P1-006: Password recovery
  // ------------------------------------------------------------------

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ data: { message: string } }> {
    // Never reveal whether email exists
    const user = await this.prisma.user.findFirst({ where: { email: dto.email } });
    if (!user) {
      return { data: { message: "Si el email está registrado, recibirás instrucciones de recuperación" } };
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

    await this.prisma.passwordReset.create({
      data: {
        tenantId: user.tenantId ?? "system",
        userId: user.id,
        tokenHash,
        expiresAt
      }
    });

    await this.audit.log({
      tenantId: user.tenantId ?? "system",
      actorType: "user",
      actorUserId: user.id,
      action: "auth.password_reset_requested",
      entityType: "User",
      entityId: user.id,
      metadata: {}
    });

    this.logger.log({ msg: "reset password solicitado", userId: user.id });
    // In production: send email with rawToken
    return { data: { message: "Si el email está registrado, recibirás instrucciones de recuperación" } };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ data: { message: string } }> {
    if (dto.password !== dto.passwordConfirm) {
      throw new BadRequestException("Las contraseñas no coinciden");
    }

    const tokenHash = crypto.createHash("sha256").update(dto.token).digest("hex");
    const reset = await this.prisma.passwordReset.findUnique({ where: { tokenHash } });

    if (!reset) throw new BadRequestException("Token inválido");
    if (reset.usedAt) throw new BadRequestException("Este token ya fue utilizado");
    if (reset.expiresAt < new Date()) throw new BadRequestException("El token ha expirado");

    const user = await this.prisma.user.findUnique({ where: { id: reset.userId } });
    if (!user) throw new BadRequestException("Usuario no encontrado");

    const passwordHistory = (user.passwordHistory as string[]) ?? [];
    for (const oldHash of passwordHistory.slice(-5)) {
      if (await bcrypt.compare(dto.password, oldHash)) {
        throw new BadRequestException("La nueva contraseña no puede ser igual a una contraseña anterior");
      }
    }

    const newHash = await bcrypt.hash(dto.password, 12);
    const updatedHistory = [...passwordHistory.slice(-4), newHash];

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash, passwordHistory: updatedHistory }
      }),
      this.prisma.passwordReset.update({
        where: { tokenHash },
        data: { usedAt: new Date() }
      })
    ]);

    await this.audit.log({
      tenantId: user.tenantId ?? "system",
      actorType: "user",
      actorUserId: user.id,
      action: "auth.password_reset",
      entityType: "User",
      entityId: user.id,
      metadata: {}
    });

    return { data: { message: "Contraseña actualizada exitosamente" } };
  }

  // ------------------------------------------------------------------
  // Private helpers
  // ------------------------------------------------------------------

  private async findActiveUser(email: string): Promise<UserWithRoles | null> {
    return this.prisma.user.findFirst({
      where: { email },
      include: {
        roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } }
      }
    }) as Promise<UserWithRoles | null>;
  }

  private async buildFullSession(user: UserWithRoles): Promise<object> {
    const permissions = this.extractPermissions(user);
    const accessToken = this.signAccessToken(
      user.id,
      user.tenantId ?? "",
      user.email,
      user.fullName,
      permissions
    );

    const { newRefreshToken, newTokenHash } = this.generateRefreshTokenRaw();
    const familyId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 86400 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        tenantId: user.tenantId ?? "system",
        userId: user.id,
        tokenHash: newTokenHash,
        familyId,
        expiresAt
      }
    });

    await this.audit.log({
      tenantId: user.tenantId ?? "system",
      actorType: "user",
      actorUserId: user.id,
      action: "auth.login",
      entityType: "User",
      entityId: user.id,
      metadata: {}
    });

    return {
      data: {
        accessToken,
        refreshToken: newRefreshToken,
        tokenType: "Bearer",
        expiresIn: ACCESS_TOKEN_SECONDS,
        user: {
          id: user.id,
          tenantId: user.tenantId,
          email: user.email,
          fullName: user.fullName,
          permissions
        }
      }
    };
  }

  private extractPermissions(user: UserWithRoles): string[] {
    return Array.from(
      new Set(
        user.roles.flatMap((item) =>
          item.role.permissions.map((rp) => rp.permission.code)
        )
      )
    );
  }

  private signAccessToken(
    sub: string,
    tenantId: string,
    email: string,
    fullName: string,
    permissions: string[]
  ): string {
    return this.jwt.sign(
      { sub, tenantId, email, fullName, permissions },
      { secret: this.jwtSecret(), expiresIn: ACCESS_TOKEN_TTL }
    );
  }

  private generateRefreshTokenRaw(): { newRefreshToken: string; newTokenHash: string } {
    const newRefreshToken = crypto.randomBytes(48).toString("hex");
    const newTokenHash = crypto.createHash("sha256").update(newRefreshToken).digest("hex");
    return { newRefreshToken, newTokenHash };
  }

  private jwtSecret(): string {
    return this.config.get<string>("JWT_SECRET", "change-me");
  }

  private generateDemoOtp(secret: string): string {
    // Deterministic demo OTP: first 6 chars of sha256(secret + current 30s window)
    const window = Math.floor(Date.now() / 30000).toString();
    return crypto.createHash("sha256").update(secret + window).digest("hex").slice(0, 6);
  }
}
