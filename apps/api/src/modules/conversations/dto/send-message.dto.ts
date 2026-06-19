import { IsIn, IsOptional, IsString, MinLength } from "class-validator";

export class SendMessageDto {
  @IsIn(["text", "document", "image", "template"])
  type: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  body?: string;
}
