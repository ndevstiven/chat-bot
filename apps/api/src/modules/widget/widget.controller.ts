import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException
} from "@nestjs/common";
import type { Request, Response } from "express";
import { Public } from "../../common/decorators/public.decorator";
import { WidgetService } from "./widget.service";
import { WidgetStreamService } from "./widget-stream.service";
import { StartSessionDto } from "./dto/start-session.dto";
import { SendMessageDto } from "./dto/send-message.dto";

@Controller("widget")
export class WidgetController {
  constructor(
    private readonly widget: WidgetService,
    private readonly stream: WidgetStreamService
  ) {}

  @Public()
  @Post("session")
  startSession(@Body() dto: StartSessionDto) {
    return this.widget.start(dto);
  }

  @Public()
  @Post("messages")
  sendMessage(@Headers("authorization") auth: string | undefined, @Body() dto: SendMessageDto) {
    const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
    if (!token) throw new UnauthorizedException("missing_session_token");
    return this.widget.ingestMessage(token, dto);
  }

  @Public()
  @Get("stream/:conversationId")
  stream_sse(
    @Param("conversationId") conversationId: string,
    @Query("token") token: string | undefined,
    @Headers("authorization") auth: string | undefined,
    @Req() req: Request,
    @Res() res: Response
  ) {
    const bearer = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
    const sessionToken = token ?? bearer;
    if (!sessionToken) throw new UnauthorizedException("missing_session_token");
    const session = this.widget.verifySession(sessionToken);
    if (session.conversationId !== conversationId) throw new UnauthorizedException("conversation_mismatch");

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const send = (event: { type: string; [k: string]: unknown }) => {
      res.write(`event: ${event.type}\n`);
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    send({ type: "open", conversationId });

    const unsubscribe = this.stream.subscribe(conversationId, send);

    const keepalive = setInterval(() => {
      res.write(`: keepalive\n\n`);
    }, 25_000);

    req.on("close", () => {
      clearInterval(keepalive);
      unsubscribe();
      res.end();
    });
  }
}
