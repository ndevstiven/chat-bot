import { IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateTenantDto {
  @IsString()
  @IsNotEmpty({ message: "El nombre del tenant no puede estar vacío" })
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsString()
  @IsOptional()
  timezone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(2)
  country?: string;

  @IsString()
  @IsOptional()
  plan?: string;

  @IsEnum(["active", "suspended", "inactive"], { message: "Estado inválido" })
  @IsOptional()
  status?: "active" | "suspended" | "inactive";
}
