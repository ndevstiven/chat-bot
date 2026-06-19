import { Module } from "@nestjs/common";
import { BetsController } from "./controllers/bets.controller";
import { BusinessService } from "./business.service";
import { InvoicesController } from "./controllers/invoices.controller";
import { PrizesController } from "./controllers/prizes.controller";
import { ReceiptsController } from "./controllers/receipts.controller";

@Module({
  controllers: [BetsController, ReceiptsController, InvoicesController, PrizesController],
  providers: [BusinessService]
})
export class BusinessModule {}
