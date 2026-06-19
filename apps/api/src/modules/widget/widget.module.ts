import { Module } from "@nestjs/common";
import { WidgetController } from "./widget.controller";
import { WidgetService } from "./widget.service";
import { WidgetStreamService } from "./widget-stream.service";
import { RealtimeModule } from "../realtime/realtime.module";

@Module({
  imports: [RealtimeModule],
  controllers: [WidgetController],
  providers: [WidgetService, WidgetStreamService],
  exports: [WidgetService, WidgetStreamService]
})
export class WidgetModule {}
