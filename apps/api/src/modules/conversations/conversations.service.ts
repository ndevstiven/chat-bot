import { Injectable, NotFoundException, Logger } from "@nestjs/common";
import { ConversationStatus, Priority, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { RealtimeService } from "../realtime/realtime.service";
import { CreateConversationDto } from "./dto/create-conversation.dto";
import { EscalateConversationDto } from "./dto/escalate-conversation.dto";
import { SendMessageDto } from "./dto/send-message.dto";
import { SendLiveMessageDto } from "./dto/send-live-message.dto";
import { UpdateConversationDto } from "./dto/update-conversation.dto";
import { RequestUser } from "../../common/decorators/current-user.decorator";

export interface ListConversationsQuery {
  status?: ConversationStatus;
  contactId?: string;
  assignedUserId?: string;
  priority?: Priority;
  escalated?: boolean;
  page: number;
  limit: number;
}

@Injectable()
export class ConversationsService {
  private readonly log = new Logger("ConversationsService");

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService
  ) {}

  async list(tenantId: string, query: ListConversationsQuery) {
    const { status, contactId, assignedUserId, priority, escalated, page, limit } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ConversationWhereInput = {
      tenantId,
      ...(status !== undefined && { status }),
      ...(contactId !== undefined && { contactId }),
      ...(assignedUserId !== undefined && { assignedUserId }),
      ...(priority !== undefined && { priority }),
      ...(escalated !== undefined && {
        messages: { some: { escalated: true } }
      })
    };

    const [data, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where,
        include: {
          contact: { select: { fullName: true, primaryPhone: true } }
        },
        orderBy: { lastMessageAt: "desc" },
        skip,
        take: limit
      }),
      this.prisma.conversation.count({ where })
    ]);

    return { data: { data, total, page, limit } };
  }

  async create(tenantId: string, dto: CreateConversationDto) {
    const conversation = await this.prisma.conversation.create({
      data: { tenantId, contactId: dto.contactId, channel: dto.channel }
    });
    return { data: conversation };
  }

  async get(tenantId: string, id: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { tenantId, id },
      include: { contact: true, messages: { orderBy: { createdAt: "asc" } }, tickets: true }
    });
    if (!conversation) throw new NotFoundException("Conversation not found");
    return { data: conversation };
  }

  async update(actor: RequestUser, id: string, dto: UpdateConversationDto) {
    const existing = await this.prisma.conversation.findFirst({ where: { tenantId: actor.tenantId, id } });
    if (!existing) throw new NotFoundException("Conversation not found");

    const conversation = await this.prisma.conversation.update({
      where: { id },
      data: {
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
        ...(dto.assignedUserId !== undefined && { assignedUserId: dto.assignedUserId })
      }
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actorType: "user",
        actorUserId: actor.sub,
        action: "conversation.updated",
        entityType: "Conversation",
        entityId: id,
        metadata: { changes: dto } as unknown as Prisma.InputJsonValue
      }
    });

    // Notify backoffice of status change
    if (dto.status) {
      await this.realtime.publishToBackoffice(actor.tenantId, {
        type: "conversation_status_changed",
        conversationId: id,
        status: conversation.status
      });
    }

    return { data: conversation };
  }

  async escalate(actor: RequestUser, id: string, dto: EscalateConversationDto) {
    const existing = await this.prisma.conversation.findFirst({
      where: { tenantId: actor.tenantId, id }
    });
    if (!existing) throw new NotFoundException("Conversation not found");

    const [conversation] = await Promise.all([
      this.prisma.conversation.update({
        where: { id },
        data: {
          status: ConversationStatus.WAITING_AGENT,
          aiEnabled: false,
          currentHandlerType: "human"
        }
      }),
      this.prisma.message.create({
        data: {
          tenantId: actor.tenantId,
          conversationId: id,
          direction: "outbound",
          senderType: "system",
          type: "text",
          body: dto.reason ?? "Conversación escalada para revisión manual",
          status: "delivered",
          escalated: true
        }
      }),
      this.prisma.auditLog.create({
        data: {
          tenantId: actor.tenantId,
          actorType: "user",
          actorUserId: actor.sub,
          action: "conversation.escalated",
          entityType: "Conversation",
          entityId: id,
          metadata: { reason: dto.reason ?? null } as unknown as Prisma.InputJsonValue
        }
      })
    ]);

    // Notify widget: escalated to human
    await this.realtime.publishToConversation(id, {
      type: "escalated",
      reason: "manual_escalation",
      status: "WAITING_AGENT"
    });

    // Notify backoffice list
    await this.realtime.publishToBackoffice(actor.tenantId, {
      type: "conversation_escalated",
      conversationId: id,
      status: "WAITING_AGENT"
    });

    this.log.log(`conversation ${id} escalated by ${actor.sub} - AI disabled`);

    return { data: conversation };
  }

  async take(actor: RequestUser, id: string) {
    const existing = await this.prisma.conversation.findFirst({
      where: { tenantId: actor.tenantId, id }
    });
    if (!existing) throw new NotFoundException("Conversation not found");

    const conversation = await this.prisma.conversation.update({
      where: { id },
      data: {
        assignedUserId: actor.sub,
        status: ConversationStatus.OPEN,
        aiEnabled: false,
        currentHandlerType: "human"
      }
    });

    // System message visible in widget
    await this.prisma.message.create({
      data: {
        tenantId: actor.tenantId,
        conversationId: id,
        direction: "outbound",
        senderType: "system",
        type: "text",
        body: "Un agente de soporte se ha unido a la conversación.",
        status: "delivered"
      }
    });

    // Notify widget: agent assigned
    await this.realtime.publishToConversation(id, {
      type: "agent_assigned",
      agentName: actor.fullName ?? "Agente de soporte",
      status: "OPEN"
    });

    // Notify backoffice list
    await this.realtime.publishToBackoffice(actor.tenantId, {
      type: "conversation_assigned",
      conversationId: id,
      agentId: actor.sub,
      status: "OPEN"
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actorType: "user",
        actorUserId: actor.sub,
        action: "conversation.taken",
        entityType: "Conversation",
        entityId: id,
        metadata: {} as Prisma.InputJsonValue
      }
    });

    this.log.log(`conversation ${id} taken by agent ${actor.sub}`);
    return { data: conversation };
  }

  async sendLiveMessage(actor: RequestUser, conversationId: string, dto: SendLiveMessageDto) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { tenantId: actor.tenantId, id: conversationId }
    });
    if (!conversation) throw new NotFoundException("Conversation not found");

    const message = await this.prisma.message.create({
      data: {
        tenantId: actor.tenantId,
        conversationId,
        direction: "outbound",
        senderType: "human_agent",
        type: "text",
        body: dto.body,
        status: "delivered"
      }
    });

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: message.createdAt }
    });

    // Publish to widget SSE stream so the customer receives it in real time
    await this.realtime.publishToConversation(conversationId, {
      type: "message",
      id: message.id,
      body: dto.body,
      senderType: "human_agent",
      senderName: actor.fullName ?? "Agente",
      createdAt: message.createdAt.toISOString()
    });

    // Publish to backoffice list for last-message update
    await this.realtime.publishToBackoffice(actor.tenantId, {
      type: "conversation_updated",
      conversationId,
      lastMessage: dto.body,
      lastMessageAt: message.createdAt.toISOString()
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actorType: "user",
        actorUserId: actor.sub,
        action: "conversation.human_message",
        entityType: "Conversation",
        entityId: conversationId,
        metadata: { messageId: message.id } as unknown as Prisma.InputJsonValue
      }
    });

    this.log.log(`human agent ${actor.sub} sent message to conversation ${conversationId}`);
    return { data: message };
  }

  async sendMessage(tenantId: string, conversationId: string, dto: SendMessageDto) {
    const conversation = await this.prisma.conversation.findFirst({ where: { tenantId, id: conversationId } });
    if (!conversation) throw new NotFoundException("Conversation not found");

    const message = await this.prisma.message.create({
      data: {
        tenantId,
        conversationId,
        direction: "outbound",
        senderType: "agent",
        type: dto.type,
        body: dto.body ?? "",
        status: "queued"
      }
    });
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { status: "OPEN", lastMessageAt: message.createdAt }
    });
    return { data: message, meta: { queuedFor: "whatsapp.outbound" } };
  }
}
