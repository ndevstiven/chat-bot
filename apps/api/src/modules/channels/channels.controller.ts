import { Body, Controller, Get, Param, Patch, Put } from "@nestjs/common";
import { CurrentUser, RequestUser } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { UpsertChannelDto } from "./dto/upsert-channel.dto";
import { ChannelsService } from "./channels.service";
import { IsEnum } from "class-validator";

class UpdateStatusBodyDto {
  @IsEnum(["active", "inactive", "degraded"])
  status: "active" | "inactive" | "degraded";
}

@Controller("channels")
export class ChannelsController {
  constructor(private readonly service: ChannelsService) {}

  @Get()
  @Permissions("integrations.view")
  list(@TenantId() tenantId: string) {
    return this.service.list(tenantId);
  }

  @Put()
  @Permissions("integrations.manage")
  upsert(@TenantId() tenantId: string, @Body() dto: UpsertChannelDto, @CurrentUser() user: RequestUser) {
    return this.service.upsert(tenantId, dto, user.sub);
  }

  @Patch(":type/status")
  @Permissions("integrations.manage")
  updateStatus(
    @TenantId() tenantId: string,
    @Param("type") type: string,
    @Body() body: UpdateStatusBodyDto,
    @CurrentUser() user: RequestUser
  ) {
    return this.service.updateStatus(tenantId, type, body.status, user.sub);
  }
}
