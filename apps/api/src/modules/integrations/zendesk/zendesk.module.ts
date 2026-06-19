import { Module } from "@nestjs/common";
import { ZendeskService } from "./zendesk.service.js";
import { ZendeskWebhookController } from "./zendesk-webhook.controller.js";
import { ZendeskWebhookService } from "./zendesk-webhook.service.js";

@Module({
  controllers: [ZendeskWebhookController],
  providers: [ZendeskService, ZendeskWebhookService],
  exports: [ZendeskService]
})
export class ZendeskModule {}
