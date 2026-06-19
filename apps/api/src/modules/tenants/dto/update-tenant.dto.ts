import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class UpdateTenantDto {
  @IsString()
  @IsOptional()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsString()
  @IsOptional()
  timezone?: string;

  @IsString()
  @IsOptional()
  plan?: string;

  @IsEnum(["active", "suspended", "inactive"], { message: "Estado inválido" })
  @IsOptional()
  status?: "active" | "suspended" | "inactive";
}
