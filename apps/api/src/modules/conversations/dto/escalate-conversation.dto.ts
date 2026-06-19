import { IsOptional, IsString, MaxLength } from "class-validator";

export class EscalateConversationDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
