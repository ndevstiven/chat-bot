import { Module } from "@nestjs/common";
import { TenantConfigController } from "./tenant-config.controller";
import { TenantConfigService } from "./tenant-config.service";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  controllers: [TenantConfigController],
  providers: [TenantConfigService],
  exports: [TenantConfigService]
})
export class TenantConfigModule {}
