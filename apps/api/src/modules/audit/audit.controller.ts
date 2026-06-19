import { Controller, Get, Query } from "@nestjs/common";
import { Transform } from "class-transformer";
import { IsDateString, IsInt, IsOptional, IsString, Max, Min } from "class-validator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { CurrentUser, RequestUser } from "../../common/decorators/current-user.decorator";
import { AuditService } from "./audit.service";

class ListAuditQueryDto {
  @IsString()
  @IsOptional()
  actorUserId?: string;

  @IsString()
  @IsOptional()
  entityType?: string;

  @IsString()
  @IsOptional()
  action?: string;

  @IsDateString()
  @IsOptional()
  from?: string;

  @IsDateString()
  @IsOptional()
  to?: string;

  @Transform(({ value }) => parseInt(value as string, 10))
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @Transform(({ value }) => parseInt(value as string, 10))
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number;
}

@Controller("audit-logs")
@Permissions("audit.read")
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  list(@CurrentUser() user: RequestUser, @Query() query: ListAuditQueryDto) {
    return this.audit.list({
      tenantId: user.tenantId,
      actorUserId: query.actorUserId,
      entityType: query.entityType,
      action: query.action,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      page: query.page,
      limit: query.limit
    });
  }
}
