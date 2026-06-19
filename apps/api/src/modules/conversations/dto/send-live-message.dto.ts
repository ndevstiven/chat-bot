import { IsString, MinLength, MaxLength } from "class-validator";

export class SendLiveMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  body!: string;
}
