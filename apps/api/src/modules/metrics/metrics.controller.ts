import { Controller, Get, Query } from "@nestjs/common";
import { IsISO8601, IsOptional } from "class-validator";
import { Transform } from "class-transformer";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { MetricsService } from "./metrics.service";

class DashboardQueryDto {
  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;
}

@Controller("metrics")
@Permissions("conversations.read")
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get("dashboard")
  async dashboard(@TenantId() tenantId: string, @Query() query: DashboardQueryDto) {
    // Envoltorio { data } consistente con el resto de la API; el cliente web
    // (apiRequest) desenvuelve payload.data. Sin el wrapper, el dashboard
    // recibe undefined y muestra todos los KPIs en cero.
    const data = await this.metricsService.dashboard(tenantId, {
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined
    });
    return { data };
  }
}
