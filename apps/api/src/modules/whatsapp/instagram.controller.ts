import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Public } from "../../common/decorators/public.decorator";

/**
 * Instagram Direct webhook stub (HU-P2-018 phase 1).
 * Verifies the Meta webhook challenge and accepts inbound events.
 * Full processing is deferred to phase 2 once a Meta Instagram app is provisioned.
 */
@Controller("webhooks/meta/instagram")
export class InstagramController {
  constructor(private readonly config: ConfigService) {}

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
  receive(@Body() _payload: unknown) {
    return { status: "ok", note: "instagram_processing_deferred" };
  }
}
