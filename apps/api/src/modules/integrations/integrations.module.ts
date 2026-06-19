import { Module } from "@nestjs/common";
import { ZendeskModule } from "./zendesk/zendesk.module";
import { LotteryModule } from "./lottery/lottery.module";
import { IntegrationsController } from "./integrations.controller";
import { IntegrationsService } from "./integrations.service";

@Module({
  imports: [ZendeskModule, LotteryModule],
  controllers: [IntegrationsController],
  providers: [IntegrationsService]
})
export class IntegrationsModule {}
