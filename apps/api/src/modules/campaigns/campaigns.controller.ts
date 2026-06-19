import { Body, Controller, Get, Post } from "@nestjs/common";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { CampaignsService } from "./campaigns.service";
import { CreateCampaignDto } from "./dto/create-campaign.dto";

@Controller("campaigns")
@Permissions("campaigns.manage")
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Get()
  list(@TenantId() tenantId: string) {
    return this.campaigns.list(tenantId);
  }

  @Post()
  create(@TenantId() tenantId: string, @Body() dto: CreateCampaignDto) {
    return this.campaigns.create(tenantId, dto);
  }
}
