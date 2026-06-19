import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { CreateTicketDto } from "./dto/create-ticket.dto";
import { TicketsService } from "./tickets.service";

@Controller("tickets")
@Permissions("tickets.create")
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Get()
  list(@TenantId() tenantId: string) {
    return this.tickets.list(tenantId);
  }

  @Post()
  create(@TenantId() tenantId: string, @Body() dto: CreateTicketDto) {
    return this.tickets.create(tenantId, dto);
  }

  @Patch(":id/resolve")
  @Permissions("tickets.resolve")
  resolve(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.tickets.resolve(tenantId, id);
  }
}
