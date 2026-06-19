import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PERMISSIONS_KEY } from "../decorators/permissions.decorator";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import { RequestUser } from "../decorators/current-user.decorator";

export const PERMISSIONS_DENIED_CODE = "PERMISSIONS_DENIED";

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (isPublic) return true;

    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (!required?.length) return true;

    const request = context.switchToHttp().getRequest<{ user?: RequestUser }>();
    const owned = request.user?.permissions ?? [];

    const allowed = required.every((permission) => owned.includes(permission));
    if (!allowed) {
      throw new ForbiddenException({
        statusCode: 403,
        error: "Forbidden",
        code: PERMISSIONS_DENIED_CODE,
        message: "Permisos insuficientes para realizar esta operación",
        required
      });
    }
    return true;
  }
}
