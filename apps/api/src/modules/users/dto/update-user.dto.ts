import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  @MinLength(2)
  @MaxLength(100)
  fullName?: string;

  @IsEnum(["ACTIVE", "DISABLED", "LOCKED"], { message: "Estado inválido" })
  @IsOptional()
  status?: "ACTIVE" | "DISABLED" | "LOCKED";
}
