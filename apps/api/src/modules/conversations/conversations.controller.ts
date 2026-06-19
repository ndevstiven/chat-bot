import { Body, Controller, Get, Param, Patch, Post, Query, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { CurrentUser, RequestUser } from "../../common/decorators/current-user.decorator";
import { ConversationsService } from "./conversations.service";
import { WidgetStreamService } from "../widget/widget-stream.service";
import { CreateConversationDto } from "./dto/create-conversation.dto";
import { EscalateConversationDto } from "./dto/escalate-conversation.dto";
import { ListConversationsDto } from "./dto/list-conversations.dto";
import { SendMessageDto } from "./dto/send-message.dto";
import { SendLiveMessageDto } from "./dto/send-live-message.dto";
import { UpdateConversationDto } from "./dto/update-conversation.dto";

@Controller("conversations")
@Permissions("conversations.read")
export class ConversationsController {
  constructor(
    private readonly conversations: ConversationsService,
    private readonly widgetStream: WidgetStreamService
  ) {}

  // IMPORTANT: this route must be declared before `:id` routes to prevent
  // NestJS from interpreting "backoffice-stream" as a dynamic :id param.
  @Get("backoffice-stream")
  backofficeStream(
    @TenantId() tenantId: string,
    @Req() req: Request,
    @Res() res: Response
  ) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    (res as Response & { flushHeaders?: () => void }).flushHeaders?.();

    const send = (event: Record<string, unknown>) => {
      res.write(`event: ${String(event["type"])}\n`);
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    send({ type: "open", tenantId });

    const unsubscribe = this.widgetStream.subscribeBackoffice(tenantId, send);
    const keepalive = setInterval(() => res.write(": keepalive\n\n"), 25_000);

    req.on("close", () => {
      clearInterval(keepalive);
      unsubscribe();
      res.end();
    });
  }

  @Get()
  list(@TenantId() tenantId: string, @Query() query: ListConversationsDto) {
    return this.conversations.list(tenantId, {
      status: query.status,
      contactId: query.contactId,
      assignedUserId: query.assignedUserId,
      priority: query.priority,
      escalated: query.escalated,
      page: query.page,
      limit: query.limit
    });
  }

  @Post()
  create(@TenantId() tenantId: string, @Body() dto: CreateConversationDto) {
    return this.conversations.create(tenantId, dto);
  }

  @Get(":id")
  get(@TenantId() tenantId: string, @Param("id") id: string) {
    return this.conversations.get(tenantId, id);
  }

  @Patch(":id")
  @Permissions("conversations.manage")
  update(@CurrentUser() actor: RequestUser, @Param("id") id: string, @Body() dto: UpdateConversationDto) {
    return this.conversations.update(actor, id, dto);
  }

  @Post(":id/escalate")
  @Permissions("conversations.manage")
  escalate(@CurrentUser() actor: RequestUser, @Param("id") id: string, @Body() dto: EscalateConversationDto) {
    return this.conversations.escalate(actor, id, dto);
  }

  @Post(":id/take")
  @Permissions("conversations.reply")
  take(@CurrentUser() actor: RequestUser, @Param("id") id: string) {
    return this.conversations.take(actor, id);
  }

  @Post(":id/live-message")
  @Permissions("conversations.reply")
  sendLiveMessage(
    @CurrentUser() actor: RequestUser,
    @Param("id") id: string,
    @Body() dto: SendLiveMessageDto
  ) {
    return this.conversations.sendLiveMessage(actor, id, dto);
  }

  @Post(":id/messages")
  @Permissions("conversations.reply")
  sendMessage(@TenantId() tenantId: string, @Param("id") id: string, @Body() dto: SendMessageDto) {
    return this.conversations.sendMessage(tenantId, id, dto);
  }

  @Get(":id/stream")
  conversationStream(
    @TenantId() tenantId: string,
    @Param("id") id: string,
    @Req() req: Request,
    @Res() res: Response
  ) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    (res as Response & { flushHeaders?: () => void }).flushHeaders?.();

    const send = (event: Record<string, unknown>) => {
      res.write(`event: ${String(event["type"])}\n`);
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    send({ type: "open", conversationId: id, tenantId });

    const unsubscribe = this.widgetStream.subscribe(id, send);
    const keepalive = setInterval(() => res.write(": keepalive\n\n"), 25_000);

    req.on("close", () => {
      clearInterval(keepalive);
      unsubscribe();
      res.end();
    });
  }
}
