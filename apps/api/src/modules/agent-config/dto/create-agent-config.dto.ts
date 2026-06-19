import { IsArray, IsBoolean, IsIn, IsNumber, IsOptional, IsString, Max, Min } from "class-validator";

export const AGENT_TYPES = [
  "soporte_general",
  "cuentas",
  "premios_tickets",
  "punto_venta",
  "soporte_tecnico",
  "custom"
] as const;

export class CreateAgentConfigDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  @IsIn(AGENT_TYPES)
  agentType?: string;

  @IsString()
  @IsOptional()
  agentName?: string;

  @IsString()
  @IsOptional()
  language?: string;

  @IsString()
  @IsOptional()
  tone?: string;

  @IsString()
  @IsOptional()
  systemPrompt?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(1)
  manualReviewThreshold?: number;

  @IsBoolean()
  @IsOptional()
  allowRag?: boolean;

  @IsBoolean()
  @IsOptional()
  allowDatabaseTools?: boolean;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  alwaysEscalate?: string[];

  @IsBoolean()
  @IsOptional()
  enabled?: boolean;

  @IsString()
  @IsOptional()
  activeFlow?: string | null;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  allowedFlows?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  handledIntents?: string[];
}
