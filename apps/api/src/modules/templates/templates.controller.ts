import { Body, Controller, Get, Post } from "@nestjs/common";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { CreateTemplateDto } from "./dto/create-template.dto";
import { TemplatesService } from "./templates.service";

@Controller("templates")
@Permissions("templates.manage")
export class TemplatesController {
  constructor(private readonly templates: TemplatesService) {}

  @Get()
  list(@TenantId() tenantId: string) {
    return this.templates.list(tenantId);
  }

  @Post()
  create(@TenantId() tenantId: string, @Body() dto: CreateTemplateDto) {
    return this.templates.create(tenantId, dto);
  }
}
