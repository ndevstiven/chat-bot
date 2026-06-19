import { IsEnum, IsOptional, IsString } from "class-validator";

export class UpsertChannelDto {
  @IsEnum(["webchat", "whatsapp", "instagram"], { message: "Tipo de canal inválido" })
  type: "webchat" | "whatsapp" | "instagram";

  @IsEnum(["active", "inactive", "degraded"], { message: "Estado inválido" })
  @IsOptional()
  status?: "active" | "inactive" | "degraded";

  @IsString()
  @IsOptional()
  credentialRef?: string;
}
