import { Controller, Get } from "@nestjs/common";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { RbacService } from "./rbac.service";

@Controller("permissions")
@Permissions("roles.manage")
export class PermissionsController {
  constructor(private readonly rbac: RbacService) {}

  @Get()
  list() {
    return this.rbac.permissions();
  }
}
