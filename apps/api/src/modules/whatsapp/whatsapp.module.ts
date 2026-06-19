import { Module } from "@nestjs/common";
import { WhatsappController } from "./whatsapp.controller";
import { InstagramController } from "./instagram.controller";
import { WhatsappService } from "./whatsapp.service";

@Module({
  controllers: [WhatsappController, InstagramController],
  providers: [WhatsappService]
})
export class WhatsappModule {}
