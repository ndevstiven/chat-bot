import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post } from "@nestjs/common";
import { IsBoolean, IsOptional, IsString, IsUrl } from "class-validator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { IntegrationsService } from "./integrations.service";

class UpsertZendeskBody {
  @IsOptional() @IsUrl() baseUrl?: string;
  @IsOptional() @IsString() token?: string;
  @IsOptional() @IsString() defaultGroupId?: string;
  @IsOptional() @IsString() webhookSigningSecret?: string;
  @IsOptional() @IsBoolean() mockMode?: boolean;
  @IsOptional() @IsBoolean() enabled?: boolean;
}

class UpsertLotteryBody {
  @IsOptional() @IsUrl() baseUrl?: string;
  @IsOptional() @IsString() authSecretRef?: string;
  @IsOptional() @IsBoolean() mockMode?: boolean;
  @IsOptional() @IsBoolean() enabled?: boolean;
}

@Controller("integrations")
export class IntegrationsController {
  constructor(private readonly svc: IntegrationsService) {}

  // ── Zendesk ─────────────────────────────────────────────────────

  @Get("zendesk")
  @Permissions("integrations.view")
  getZendesk(@TenantId() tenantId: string) {
    return this.svc.getZendesk(tenantId);
  }

  @Patch("zendesk")
  @Permissions("integrations.manage")
  upsertZendesk(@TenantId() tenantId: string, @Body() dto: UpsertZendeskBody) {
    return this.svc.upsertZendesk(tenantId, dto);
  }

  @Post("zendesk/test")
  @HttpCode(HttpStatus.OK)
  @Permissions("integrations.manage")
  testZendesk(@TenantId() tenantId: string) {
    return this.svc.testZendesk(tenantId);
  }

  // ── Lottery ──────────────────────────────────────────────────────

  @Get("lottery")
  @Permissions("integrations.view")
  getLottery(@TenantId() tenantId: string) {
    return this.svc.getLottery(tenantId);
  }

  @Patch("lottery/:product")
  @Permissions("integrations.manage")
  upsertLottery(
    @TenantId() tenantId: string,
    @Param("product") product: string,
    @Body() dto: UpsertLotteryBody
  ) {
    return this.svc.upsertLottery(tenantId, product, dto);
  }

  @Post("lottery/:product/test")
  @HttpCode(HttpStatus.OK)
  @Permissions("integrations.manage")
  testLottery(@TenantId() tenantId: string, @Param("product") product: string) {
    return this.svc.testLottery(tenantId, product);
  }
}
