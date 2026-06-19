import { Injectable, UnauthorizedException, Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";
import { RealtimeService } from "../realtime/realtime.service";
import { StartSessionDto } from "./dto/start-session.dto";
import { SendMessageDto } from "./dto/send-message.dto";

const GREETINGS = [
  "¡Hola! Soy el asistente de Avyro. ¿En qué puedo ayudarte hoy?",
  "¡Bienvenido! Estoy aquí para ayudarte. ¿Cuéntame qué necesitas?",
  "¡Hola! ¿Cómo puedo asistirte hoy?",
  "¡Buen día! Soy tu asistente virtual. ¿En qué te puedo ayudar?",
  "¡Hola! Estoy listo para ayudarte. ¿Qué necesitas saber?",
];

function cryptoRandom() {
  const arr = new Uint8Array(8);
  globalThis.crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

export type WidgetSessionPayload = {
  sub: string;
  tenantId: string;
  contactId: string;
  conversationId: string;
  scope: "widget";
};

const AI_ACTIVE_STATUSES = new Set(["NEW", "OPEN"]);

@Injectable()
export class WidgetService {
  private readonly log = new Logger("WidgetService");

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly queue: QueueService,
    private readonly realtime: RealtimeService
  ) {}

  private signSession(payload: WidgetSessionPayload, ttlSeconds: number) {
    return this.jwt.sign(payload, {
      secret: this.config.get<string>("JWT_SECRET")!,
      expiresIn: ttlSeconds
    });
  }

  verifySession(token: string): WidgetSessionPayload {
    try {
      const payload = this.jwt.verify<WidgetSessionPayload>(token, {
        secret: this.config.get<string>("JWT_SECRET")!
      });
      if (payload.scope !== "widget") throw new Error("scope_mismatch");
      return payload;
    } catch {
      throw new UnauthorizedException("invalid widget session");
    }
  }

  async start(dto: StartSessionDto) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: dto.tenantId } });
    if (!tenant) throw new UnauthorizedException("tenant_unknown");

    const existingConfig = await this.prisma.aiAgentConfig.findFirst({
      where: { tenantId: tenant.id, enabled: true },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }]
    });
    if (!existingConfig) {
      await this.prisma.aiAgentConfig.create({ data: { tenantId: tenant.id, isDefault: true } });
    }

    const visitorPhone = `widget:${cryptoRandom()}`;
    const contact = await this.prisma.contact.create({
      data: {
        tenantId: tenant.id,
        primaryPhone: visitorPhone,
        fullName: "Visitante widget",
        status: "active"
      }
    });

    const conversation = await this.prisma.conversation.create({
      data: {
        tenantId: tenant.id,
        contactId: contact.id,
        channel: "widget"
      }
    });

    const sessionToken = this.signSession(
      {
        sub: contact.id,
        tenantId: tenant.id,
        contactId: contact.id,
        conversationId: conversation.id,
        scope: "widget"
      },
      60 * 60 * 4
    );

    return {
      data: {
        sessionToken,
        conversationId: conversation.id,
        contactId: contact.id,
        greeting: GREETINGS[Math.floor(Math.random() * GREETINGS.length)],
        agentName: existingConfig?.agentName ?? "Soporte"
      }
    };
  }

  async ingestMessage(token: string, dto: SendMessageDto) {
    const session = this.verifySession(token);
    if (session.conversationId !== dto.conversationId) {
      throw new UnauthorizedException("conversation_mismatch");
    }

    const conversation = await this.prisma.conversation.findFirst({
      where: { id: dto.conversationId, tenantId: session.tenantId }
    });
    if (!conversation) throw new UnauthorizedException("conversation_not_found");

    const inbound = await this.prisma.message.create({
      data: {
        tenantId: session.tenantId,
        conversationId: dto.conversationId,
        direction: "inbound",
        senderType: "customer",
        type: "text",
        body: dto.content,
        status: "received"
      }
    });

    await this.prisma.conversation.update({
      where: { id: dto.conversationId },
      data: { lastMessageAt: new Date() }
    });

    // Publish customer message to conversation stream (backoffice SSE receives this via conv channel)
    await this.realtime.publishToConversation(dto.conversationId, {
      type: "customer_message",
      id: inbound.id,
      body: dto.content,
      senderType: "customer",
      createdAt: inbound.createdAt.toISOString()
    });

    // Publish to global backoffice channel for list updates
    await this.realtime.publishToBackoffice(session.tenantId, {
      type: "conversation_updated",
      conversationId: dto.conversationId,
      lastMessage: dto.content,
      lastMessageAt: inbound.createdAt.toISOString(),
      status: conversation.status
    });

    // Only enqueue AI job when the conversation is still AI-handled
    const canRunAi =
      conversation.aiEnabled &&
      AI_ACTIVE_STATUSES.has(conversation.status as string) &&
      conversation.currentHandlerType === "ai";

    if (canRunAi) {
      this.log.log(`enqueue AI for conversation ${dto.conversationId}`);
      await this.queue.enqueueClassification({
        tenantId: session.tenantId,
        conversationId: dto.conversationId,
        messageId: inbound.id,
        content: dto.content
      });
    } else {
      this.log.log(
        `AI skipped for conversation ${dto.conversationId} - status=${conversation.status} aiEnabled=${conversation.aiEnabled} handler=${conversation.currentHandlerType}`
      );
    }

    return {
      data: {
        inboundId: inbound.id,
        accepted: true,
        streamUrl: `/api/v1/widget/stream/${dto.conversationId}?token=${encodeURIComponent(token)}`
      }
    };
  }
}
