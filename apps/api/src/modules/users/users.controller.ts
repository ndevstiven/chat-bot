import { Body, Controller, Get, Param, Patch, Post, Put, Query } from "@nestjs/common";
import { CurrentUser, RequestUser } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { AcceptInvitationDto } from "./dto/accept-invitation.dto";
import { AssignRolesDto } from "./dto/assign-roles.dto";
import { CreateUserDto } from "./dto/create-user.dto";
import { InviteUserDto } from "./dto/invite-user.dto";
import { ListUsersDto } from "./dto/list-users.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Permissions("users.view")
  list(@TenantId() tenantId: string, @Query() query: ListUsersDto) {
    return this.users.list(tenantId, query);
  }

  @Get(":id")
  @Permissions("users.view")
  findById(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.users.findById(tenantId, id);
  }

  @Post()
  @Permissions("users.manage")
  create(@TenantId() tenantId: string, @Body() dto: CreateUserDto, @CurrentUser() user: RequestUser) {
    return this.users.create(tenantId, dto, user.sub);
  }

  @Patch(":id")
  @Permissions("users.manage")
  update(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() user: RequestUser
  ) {
    return this.users.update(tenantId, id, dto, user.sub);
  }

  @Put(":id/roles")
  @Permissions("users.manage")
  assignRoles(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Body() dto: AssignRolesDto,
    @CurrentUser() user: RequestUser
  ) {
    return this.users.assignRoles(tenantId, id, dto, user.sub);
  }

  @Post("invite")
  @Permissions("users.manage")
  invite(@TenantId() tenantId: string, @Body() dto: InviteUserDto, @CurrentUser() user: RequestUser) {
    return this.users.invite(tenantId, dto, user.sub);
  }

  @Public()
  @Post("accept-invitation")
  acceptInvitation(@Body() dto: AcceptInvitationDto) {
    return this.users.acceptInvitation(dto);
  }
}
