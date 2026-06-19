import { Module } from "@nestjs/common";
import { PermissionsController } from "./permissions.controller";
import { RolesController } from "./roles.controller";
import { RbacService } from "./rbac.service";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  controllers: [RolesController, PermissionsController],
  providers: [RbacService],
  exports: [RbacService]
})
export class RbacModule {}
