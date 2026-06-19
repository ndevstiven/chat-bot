import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query
} from "@nestjs/common";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { CurrentUser, RequestUser } from "../../common/decorators/current-user.decorator";
import { FlowsService } from "./flows.service";
import { CreateFlowVersionDto, UpdateFlowVersionDto } from "./dto/create-flow-version.dto";

@Controller("ai/flows")
export class FlowsController {
  constructor(private readonly flowsService: FlowsService) {}

  @Get()
  @Permissions("conversations.read")
  listFlows(@TenantId() tenantId: string) {
    return this.flowsService.listFlows(tenantId);
  }

  @Get(":key/versions")
  @Permissions("conversations.read")
  listVersions(
    @TenantId() tenantId: string,
    @Param("key") flowKey: string,
    @Query("status") status?: string
  ) {
    return this.flowsService.listVersions(tenantId, flowKey, status);
  }

  @Post(":key/versions")
  @Permissions("agent.config.manage")
  createVersion(
    @TenantId() tenantId: string,
    @Param("key") flowKey: string,
    @Body() dto: CreateFlowVersionDto,
    @CurrentUser() actor: RequestUser
  ) {
    return this.flowsService.createVersion(tenantId, flowKey, dto, actor.sub);
  }

  @Get(":key/versions/:id")
  @Permissions("conversations.read")
  getVersion(
    @TenantId() tenantId: string,
    @Param("key") flowKey: string,
    @Param("id") id: string
  ) {
    return this.flowsService.getVersion(tenantId, flowKey, id);
  }

  @Patch(":key/versions/:id")
  @Permissions("agent.config.manage")
  updateVersion(
    @TenantId() tenantId: string,
    @Param("key") flowKey: string,
    @Param("id") id: string,
    @Body() dto: UpdateFlowVersionDto,
    @CurrentUser() actor: RequestUser
  ) {
    return this.flowsService.updateVersion(tenantId, flowKey, id, dto, actor.sub);
  }

  @Post(":key/versions/:id/publish")
  @HttpCode(HttpStatus.OK)
  @Permissions("agent.config.manage")
  publishVersion(
    @TenantId() tenantId: string,
    @Param("key") flowKey: string,
    @Param("id") id: string,
    @CurrentUser() actor: RequestUser
  ) {
    return this.flowsService.publishVersion(tenantId, flowKey, id, actor.sub);
  }

  @Post(":key/versions/:id/archive")
  @HttpCode(HttpStatus.OK)
  @Permissions("agent.config.manage")
  archiveVersion(
    @TenantId() tenantId: string,
    @Param("key") flowKey: string,
    @Param("id") id: string,
    @CurrentUser() actor: RequestUser
  ) {
    return this.flowsService.archiveVersion(tenantId, flowKey, id, actor.sub);
  }
}
