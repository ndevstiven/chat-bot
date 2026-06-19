import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { CurrentUser, RequestUser } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { CreateTenantDto } from "./dto/create-tenant.dto";
import { ListTenantsDto } from "./dto/list-tenants.dto";
import { UpdateTenantDto } from "./dto/update-tenant.dto";
import { TenantsService } from "./tenants.service";

@Controller("tenants")
export class TenantsController {
  constructor(private readonly service: TenantsService) {}

  @Post()
  @Permissions("tenants.manage")
  create(@Body() dto: CreateTenantDto, @CurrentUser() user: RequestUser) {
    return this.service.create(dto, user.sub);
  }

  @Get()
  @Permissions("tenants.view")
  list(@Query() query: ListTenantsDto) {
    return this.service.list(query);
  }

  @Get(":id")
  @Permissions("tenants.view")
  findById(@Param("id") id: string) {
    return this.service.findById(id);
  }

  @Patch(":id")
  @Permissions("tenants.manage")
  update(@Param("id") id: string, @Body() dto: UpdateTenantDto, @CurrentUser() user: RequestUser) {
    return this.service.update(id, dto, user.sub, user.tenantId);
  }
}
