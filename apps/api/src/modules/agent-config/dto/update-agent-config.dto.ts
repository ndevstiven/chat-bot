import { IsArray, IsBoolean, IsIn, IsNumber, IsOptional, IsString, Max, Min } from "class-validator";
import { AGENT_TYPES } from "./create-agent-config.dto";

export class UpdateAgentConfigDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  @IsIn(AGENT_TYPES)
  agentType?: string;

  @IsOptional()
  @IsString()
  agentName?: string;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsString()
  tone?: string;

  @IsOptional()
  @IsString()
  systemPrompt?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  manualReviewThreshold?: number;

  @IsOptional()
  @IsBoolean()
  allowRag?: boolean;

  @IsOptional()
  @IsBoolean()
  allowDatabaseTools?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  alwaysEscalate?: string[];

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsString()
  activeFlow?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedFlows?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  handledIntents?: string[];
}
