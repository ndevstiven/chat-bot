import { Module } from "@nestjs/common";
import { InternalToolsController } from "./internal-tools.controller";
import { InternalFlowsController } from "./internal-flows.controller";
import { InternalToolsService } from "./internal-tools.service";
import { ZendeskModule } from "../integrations/zendesk/zendesk.module";
import { LotteryModule } from "../integrations/lottery/lottery.module";
import { AiModule } from "../ai/ai.module";

@Module({
  imports: [ZendeskModule, LotteryModule, AiModule],
  controllers: [InternalToolsController, InternalFlowsController],
  providers: [InternalToolsService]
})
export class InternalToolsModule {}
