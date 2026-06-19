import { IsIn, IsInt, IsOptional, IsString, Min } from "class-validator";

export const FLOW_STATUSES = ["draft", "published", "archived"] as const;

export class CreateFlowVersionDto {
  @IsString()
  content: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  version?: number;
}

export class UpdateFlowVersionDto {
  @IsString()
  @IsOptional()
  content?: string;
}

export class PublishFlowVersionDto {
  // body vacío — la acción la determina el endpoint
}

export class FlowVersionQueryDto {
  @IsString()
  @IsOptional()
  @IsIn(FLOW_STATUSES)
  status?: string;
}
