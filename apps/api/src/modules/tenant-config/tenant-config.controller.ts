import { Body, Controller, Get, Patch } from "@nestjs/common";
import { CurrentUser, RequestUser } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { UpdateTenantConfigDto } from "./dto/update-tenant-config.dto";
import { TenantConfigService } from "./tenant-config.service";

@Controller("tenant-config")
export class TenantConfigController {
  constructor(private readonly service: TenantConfigService) {}

  @Get()
  @Permissions("tenants.view")
  getConfig(@TenantId() tenantId: string) {
    return this.service.getConfig(tenantId);
  }

  @Patch()
  @Permissions("tenants.manage")
  updateConfig(
    @TenantId() tenantId: string,
    @Body() dto: UpdateTenantConfigDto,
    @CurrentUser() user: RequestUser
  ) {
    return this.service.updateConfig(tenantId, dto, user.sub);
  }
}
