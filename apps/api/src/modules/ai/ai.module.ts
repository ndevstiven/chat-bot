import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { FlowsService } from "./flows.service";
import { FlowsController } from "./flows.controller";

@Module({
  imports: [PrismaModule],
  controllers: [FlowsController],
  providers: [FlowsService],
  exports: [FlowsService]
})
export class AiModule {}
