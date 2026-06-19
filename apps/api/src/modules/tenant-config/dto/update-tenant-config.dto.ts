import { IsArray, IsInt, IsObject, IsOptional, IsString, Min } from "class-validator";

export class UpdateTenantConfigDto {
  @IsObject()
  @IsOptional()
  products?: Record<string, { enabled: boolean; phase?: number }>;

  @IsInt()
  @Min(1)
  @IsOptional()
  slaBaseMinutes?: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  activeChannels?: string[];

  @IsObject()
  @IsOptional()
  metadata?: Record<string, unknown>;
}
