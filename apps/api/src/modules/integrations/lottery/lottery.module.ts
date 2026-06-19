import { Module } from "@nestjs/common";
import { LotteryService } from "./lottery.service.js";

@Module({
  providers: [LotteryService],
  exports: [LotteryService]
})
export class LotteryModule {}
