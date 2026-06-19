import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from "class-validator";
import { Transform } from "class-transformer";

export class ListTenantsDto {
  @IsEnum(["active", "suspended", "inactive"], { message: "Estado inválido" })
  @IsOptional()
  status?: "active" | "suspended" | "inactive";

  @IsString()
  @IsOptional()
  search?: string;

  @Transform(({ value }) => parseInt(value as string, 10))
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @Transform(({ value }) => parseInt(value as string, 10))
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 20;
}
