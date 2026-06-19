import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, Min } from "class-validator";
import { Transform } from "class-transformer";

export class ListUsersDto {
  @IsEnum(["ACTIVE", "DISABLED", "LOCKED", "INVITED"], { message: "Estado inválido" })
  @IsOptional()
  status?: string;

  @IsUUID("4")
  @IsOptional()
  roleId?: string;

  @IsString()
  @IsOptional()
  search?: string;

  @Transform(({ value }) => parseInt(value as string, 10))
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @Transform(({ value }) => parseInt(value as string, 10))
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number;
}
