import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { ContactsService } from "./contacts.service";
import { CreateContactDto } from "./dto/create-contact.dto";

@Controller("contacts")
@Permissions("contacts.read")
export class ContactsController {
  constructor(private readonly contacts: ContactsService) {}

  @Get()
  list(@TenantId() tenantId: string) {
    return this.contacts.list(tenantId);
  }

  @Post()
  create(@TenantId() tenantId: string, @Body() dto: CreateContactDto) {
    return this.contacts.create(tenantId, dto);
  }

  @Get(":id")
  get(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.contacts.get(tenantId, id);
  }
}
