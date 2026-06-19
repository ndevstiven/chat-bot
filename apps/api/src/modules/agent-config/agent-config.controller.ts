import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from "@nestjs/common";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { CurrentUser, RequestUser } from "../../common/decorators/current-user.decorator";
import { AgentConfigService } from "./agent-config.service";
import { CreateAgentConfigDto } from "./dto/create-agent-config.dto";
import { UpdateAgentConfigDto } from "./dto/update-agent-config.dto";

@Controller("agent-config")
export class AgentConfigController {
  constructor(private readonly agentConfigService: AgentConfigService) {}

  @Get("stats")
  @Permissions("conversations.read")
  stats(@TenantId() tenantId: string) {
    return this.agentConfigService.stats(tenantId);
  }

  @Get()
  @Permissions("conversations.read")
  list(@TenantId() tenantId: string) {
    return this.agentConfigService.list(tenantId);
  }

  @Post()
  @Permissions("agent.config.manage")
  create(
    @TenantId() tenantId: string,
    @CurrentUser() actor: RequestUser,
    @Body() dto: CreateAgentConfigDto
  ) {
    return this.agentConfigService.create(tenantId, actor.sub, dto);
  }

  // HU-P2-015: Inicializa los 5 agentes estandar del plan profesional para el tenant
  @Post("seed-defaults")
  @HttpCode(HttpStatus.OK)
  @Permissions("agent.config.manage")
  seedDefaults(@TenantId() tenantId: string, @CurrentUser() actor: RequestUser) {
    return this.agentConfigService.seedDefaults(tenantId, actor.sub);
  }

  @Get("flows")
  @Permissions("conversations.read")
  listFlows() {
    return this.agentConfigService.listAvailableFlows();
  }

  @Get(":id")
  @Permissions("conversations.read")
  get(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.agentConfigService.get(tenantId, id);
  }

  @Patch(":id")
  @Permissions("agent.config.manage")
  update(
    @CurrentUser() actor: RequestUser,
    @Param("id") id: string,
    @Body() dto: UpdateAgentConfigDto
  ) {
    return this.agentConfigService.update(actor, id, dto);
  }

  @Post(":id/default")
  @HttpCode(HttpStatus.OK)
  @Permissions("agent.config.manage")
  setDefault(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.agentConfigService.setDefault(tenantId, id);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Permissions("agent.config.manage")
  delete(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.agentConfigService.delete(tenantId, id);
  }
}
