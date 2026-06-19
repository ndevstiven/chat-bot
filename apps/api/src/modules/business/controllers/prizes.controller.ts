import { Controller, Get } from "@nestjs/common";
import { Permissions } from "../../../common/decorators/permissions.decorator";
import { TenantId } from "../../../common/decorators/tenant.decorator";
import { BusinessService } from "../business.service";

@Controller("prizes")
@Permissions("prizes.read")
export class PrizesController {
  constructor(private readonly business: BusinessService) {}

  @Get()
  async list(@TenantId() tenantId: string) {
    return { data: await this.business.prizes(tenantId) };
  }
}
