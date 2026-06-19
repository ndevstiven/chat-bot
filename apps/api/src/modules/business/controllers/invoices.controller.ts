import { Controller, Get, Param, Post } from "@nestjs/common";
import { Permissions } from "../../../common/decorators/permissions.decorator";
import { TenantId } from "../../../common/decorators/tenant.decorator";
import { BusinessService } from "../business.service";

@Controller("invoices")
@Permissions("invoices.read")
export class InvoicesController {
  constructor(private readonly business: BusinessService) {}

  @Get()
  async list(@TenantId() tenantId: string) {
    return { data: await this.business.invoices(tenantId) };
  }

  @Post(":id/resend")
  async resend(@TenantId() tenantId: string, @Param("id") id: string) {
    return { data: { id, tenantId, status: "queued", channel: "whatsapp" } };
  }
}
