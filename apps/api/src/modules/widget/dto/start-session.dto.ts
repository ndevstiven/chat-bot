import { IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

export class StartSessionDto {
  @IsUUID()
  tenantId: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  locale?: string;
}
