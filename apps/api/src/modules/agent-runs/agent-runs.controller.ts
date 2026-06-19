import { Controller, Get, Param, Query } from "@nestjs/common";
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from "class-validator";
import { Transform, Type } from "class-transformer";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { AgentRunsService } from "./agent-runs.service";

class AgentRunsQueryDto {
  @IsOptional()
  @IsUUID()
  conversationId?: string;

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

@Controller("agent-runs")
@Permissions("conversations.read")
export class AgentRunsController {
  constructor(private readonly agentRunsService: AgentRunsService) {}

  @Get()
  list(@TenantId() tenantId: string, @Query() query: AgentRunsQueryDto) {
    return this.agentRunsService.list(tenantId, {
      conversationId: query.conversationId,
      status: query.status,
      page: query.page,
      limit: query.limit
    });
  }

  @Get(":id")
  get(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.agentRunsService.get(tenantId, id);
  }
}
