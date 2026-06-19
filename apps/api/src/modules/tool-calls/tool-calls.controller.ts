import { Controller, Get, Query } from "@nestjs/common";
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from "class-validator";
import { Type } from "class-transformer";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { ToolCallsService } from "./tool-calls.service";

class ToolCallsQueryDto {
  @IsOptional()
  @IsUUID()
  runId?: string;

  @IsOptional()
  @IsUUID()
  conversationId?: string;

  @IsOptional()
  @IsString()
  toolName?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}

@Controller("tool-calls")
@Permissions("conversations.read")
export class ToolCallsController {
  constructor(private readonly toolCallsService: ToolCallsService) {}

  @Get()
  list(@TenantId() tenantId: string, @Query() query: ToolCallsQueryDto) {
    return this.toolCallsService.list(tenantId, {
      runId: query.runId,
      conversationId: query.conversationId,
      toolName: query.toolName,
      status: query.status,
      page: query.page,
      limit: query.limit
    });
  }
}
