import { IsString, Length } from "class-validator";

export class VerifyMfaDto {
  @IsString()
  partialToken: string;

  @IsString()
  @Length(6, 6, { message: "El código OTP debe tener 6 dígitos" })
  code: string;
}
