import { IsEnum, IsOptional, IsUUID } from "class-validator";
import { ConversationStatus, Priority } from "@prisma/client";

export class UpdateConversationDto {
  @IsOptional()
  @IsEnum(ConversationStatus)
  status?: ConversationStatus;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsOptional()
  @IsUUID()
  assignedUserId?: string;
}
