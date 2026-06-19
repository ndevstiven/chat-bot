import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import { RequestUser } from "../decorators/current-user.decorator";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      query?: { token?: string };
      user?: RequestUser;
    }>();

    const token = request.headers.authorization?.replace("Bearer ", "") ?? request.query?.token;
    if (!token) {
      throw new UnauthorizedException({
        statusCode: 401,
        error: "Unauthorized",
        code: "MISSING_TOKEN",
        message: "Se requiere autenticación"
      });
    }

    let payload: RequestUser & { mfaPending?: boolean };
    try {
      payload = this.jwtService.verify(token, {
        secret: this.config.get<string>("JWT_SECRET", "change-me")
      }) as typeof payload;
    } catch {
      throw new UnauthorizedException({
        statusCode: 401,
        error: "Unauthorized",
        code: "INVALID_TOKEN",
        message: "Token inválido o expirado"
      });
    }

    // Reject partial MFA tokens on non-MFA endpoints
    if (payload.mfaPending) {
      throw new ForbiddenException({
        statusCode: 403,
        error: "Forbidden",
        code: "MFA_REQUIRED",
        message: "Se requiere segundo factor de autenticación"
      });
    }

    request.user = payload;
    return true;
  }
}
