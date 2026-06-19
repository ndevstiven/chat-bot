import { IsOptional, IsString, MinLength } from "class-validator";

export class MetaWebhookTestDto {
  @IsString()
  @MinLength(8)
  from: string;

  @IsString()
  @MinLength(1)
  text: string;

  @IsOptional()
  @IsString()
  providerMessageId?: string;
}
