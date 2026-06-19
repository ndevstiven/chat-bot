import { IsIn, IsOptional, IsString, MinLength } from "class-validator";

export class CreateTicketDto {
  @IsString()
  contactId: string;

  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsOptional()
  @IsString()
  intent?: string;

  @IsString()
  @MinLength(3)
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsIn(["LOW", "MEDIUM", "HIGH", "CRITICAL"])
  priority = "MEDIUM";
}
