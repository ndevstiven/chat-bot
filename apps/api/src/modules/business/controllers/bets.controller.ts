import { Controller, Get } from "@nestjs/common";
import { Permissions } from "../../../common/decorators/permissions.decorator";
import { TenantId } from "../../../common/decorators/tenant.decorator";
import { BusinessService } from "../business.service";

@Controller("bets")
@Permissions("bets.read")
export class BetsController {
  constructor(private readonly business: BusinessService) {}

  @Get()
  async list(@TenantId() tenantId: string) {
    return { data: await this.business.bets(tenantId) };
  }
}
