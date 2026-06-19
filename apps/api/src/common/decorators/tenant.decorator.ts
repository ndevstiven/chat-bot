import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export const TenantId = createParamDecorator((_data: unknown, context: ExecutionContext): string => {
  const request = context.switchToHttp().getRequest<{ user?: { tenantId?: string }; headers: Record<string, string | undefined> }>();
  return request.user?.tenantId ?? request.headers["x-tenant-id"] ?? "00000000-0000-4000-8000-000000000001";
});
