import { IsArray, IsEmail, IsOptional, IsUUID } from "class-validator";

export class InviteUserDto {
  @IsEmail({}, { message: "Email inválido" })
  email: string;

  @IsArray()
  @IsUUID("4", { each: true })
  @IsOptional()
  roleIds?: string[];
}
