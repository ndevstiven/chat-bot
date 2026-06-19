import { IsString, MinLength } from "class-validator";

export class CreateTemplateDto {
  @IsString()
  name: string;

  @IsString()
  category: string;

  @IsString()
  language = "es";

  @IsString()
  @MinLength(5)
  body: string;
}
