import { IsString, Matches, MaxLength, MinLength } from "class-validator";

export class AcceptInvitationDto {
  @IsString()
  token: string;

  @IsString()
  @MinLength(8, { message: "La contraseña debe tener al menos 8 caracteres" })
  @MaxLength(128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: "La contraseña debe contener mayúscula, minúscula y número"
  })
  password: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  passwordConfirm: string;
}
