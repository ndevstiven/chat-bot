import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { CurrentUser, RequestUser } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { CreateRoleDto } from "./dto/create-role.dto";
import { UpdateRoleDto } from "./dto/update-role.dto";
import { RbacService } from "./rbac.service";

@Controller("roles")
export class RolesController {
  constructor(private readonly rbac: RbacService) {}

  @Get()
  @Permissions("roles.view")
  list(@TenantId() tenantId: string) {
    return this.rbac.roles(tenantId);
  }

  @Get(":id")
  @Permissions("roles.view")
  findById(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.rbac.findRoleById(tenantId, id);
  }

  @Post()
  @Permissions("roles.manage")
  create(
    @TenantId() tenantId: string,
    @Body() dto: CreateRoleDto,
    @CurrentUser() user: RequestUser
  ) {
    return this.rbac.createRole(tenantId, dto, user.sub);
  }

  @Patch(":id")
  @Permissions("roles.manage")
  update(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() user: RequestUser
  ) {
    return this.rbac.updateRole(tenantId, id, dto, user.sub);
  }

  @Post(":id/duplicate")
  @Permissions("roles.manage")
  duplicate(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @CurrentUser() user: RequestUser
  ) {
    return this.rbac.duplicateRole(tenantId, id, user.sub);
  }
}
