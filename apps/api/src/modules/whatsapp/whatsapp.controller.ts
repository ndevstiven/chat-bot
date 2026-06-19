import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Public } from "../../common/decorators/public.decorator";
import { MetaWebhookTestDto } from "./dto/meta-webhook-test.dto";
import { WhatsappService } from "./whatsapp.service";

@Controller("webhooks/meta/whatsapp")
export class WhatsappController {
  constructor(
    private readonly config: ConfigService,
    private readonly whatsapp: WhatsappService
  ) {}

  @Public()
  @Get()
  verify(
    @Query("hub.mode") mode?: string,
    @Query("hub.verify_token") token?: string,
    @Query("hub.challenge") challenge?: string
  ) {
    if (mode === "subscribe" && token === this.config.get<string>("META_VERIFY_TOKEN", "change-me")) {
      return challenge ?? "";
    }
    return { error: "invalid_verify_token" };
  }

  @Public()
  @Post()
  @HttpCode(HttpStatus.OK)
  async receive(@Body() payload: unknown) {
    // Meta requires a 200 ack immediately; process async without blocking
    this.whatsapp.processWebhook(payload as Parameters<typeof this.whatsapp.processWebhook>[0]).catch(() => {});
    return { status: "ok" };
  }

  @Public()
  @Post("test")
  testInbound(@Body() dto: MetaWebhookTestDto) {
    return this.whatsapp.processTestInbound(dto);
  }
}
