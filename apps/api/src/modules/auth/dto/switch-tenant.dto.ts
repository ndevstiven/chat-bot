import { IsUUID } from "class-validator";

export class SwitchTenantDto {
  @IsUUID("4", { message: "tenantId inválido" })
  tenantId: string;
}
