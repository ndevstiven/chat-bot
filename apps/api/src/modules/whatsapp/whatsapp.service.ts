import { Injectable, Logger } from "@nestjs/common";
import { ConversationStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";
import { MetaWebhookTestDto } from "./dto/meta-webhook-test.dto";

interface MetaTextMessage {
  from: string;
  id: string;
  timestamp: string;
  type: "text";
  text: { body: string };
}

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    id: string;
    changes?: Array<{
      field: string;
      value: {
        metadata?: { phone_number_id: string; display_phone_number: string };
        contacts?: Array<{ profile: { name: string }; wa_id: string }>;
        messages?: MetaTextMessage[];
      };
    }>;
  }>;
}

const AI_ACTIVE_STATUSES = new Set(["NEW", "OPEN"]);

@Injectable()
export class WhatsappService {
  private readonly log = new Logger(WhatsappService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService
  ) {}

  // Finds the tenant owning this Meta phone_number_id (stored as credentialRef)
  private async resolveTenant(phoneNumberId: string): Promise<string | null> {
    const ch = await this.prisma.channelConfig.findFirst({
      where: { type: "whatsapp", credentialRef: phoneNumberId }
    });
    return ch?.tenantId ?? null;
  }

  async processWebhook(payload: MetaWebhookPayload): Promise<void> {
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        if (change.field !== "messages") continue;

        const { metadata, contacts = [], messages = [] } = change.value;
        if (!metadata || !messages.length) continue;

        const tenantId = await this.resolveTenant(metadata.phone_number_id);
        if (!tenantId) {
          this.log.warn({ phoneNumberId: metadata.phone_number_id }, "no tenant found for phone_number_id");
          continue;
        }

        const contactName = contacts[0]?.profile?.name;

        for (const msg of messages) {
          if (msg.type !== "text") continue;
          await this.ingestMessage(tenantId, msg, contactName);
        }
      }
    }
  }

  private async ingestMessage(
    tenantId: string,
    msg: MetaTextMessage,
    contactName?: string
  ): Promise<void> {
    // Idempotency: skip if already ingested
    const existing = await this.prisma.message.findFirst({
      where: { tenantId, providerMessageId: msg.id }
    });
    if (existing) {
      this.log.debug({ msgId: msg.id }, "duplicate whatsapp message — skipping");
      return;
    }

    // Upsert contact by phone
    const contact = await this.prisma.contact.upsert({
      where: { tenantId_primaryPhone: { tenantId, primaryPhone: msg.from } },
      update: { ...(contactName ? { fullName: contactName } : {}) },
      create: { tenantId, primaryPhone: msg.from, fullName: contactName ?? msg.from, status: "active" }
    });

    // Find open whatsapp conversation or create one
    let conversation = await this.prisma.conversation.findFirst({
      where: {
        tenantId,
        contactId: contact.id,
        channel: "whatsapp",
        status: { in: ["NEW", "OPEN", "WAITING_AGENT", "PENDING_CUSTOMER"] }
      },
      orderBy: { createdAt: "desc" }
    });

    if (!conversation) {
      conversation = await this.prisma.conversation.create({
        data: { tenantId, contactId: contact.id, channel: "whatsapp" }
      });
    }

    const inbound = await this.prisma.message.create({
      data: {
        tenantId,
        conversationId: conversation.id,
        direction: "inbound",
        senderType: "customer",
        type: "text",
        body: msg.text.body,
        providerMessageId: msg.id,
        status: "received"
      }
    });

    await this.prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date() }
    });

    const canRunAi =
      conversation.aiEnabled &&
      AI_ACTIVE_STATUSES.has(conversation.status) &&
      conversation.currentHandlerType === "ai";

    if (canRunAi) {
      await this.queue.enqueueClassification({
        tenantId,
        conversationId: conversation.id,
        messageId: inbound.id,
        content: msg.text.body
      });
      this.log.log({ conversationId: conversation.id }, "whatsapp message enqueued for AI");
    }
  }

  // Test endpoint — creates conversation in default tenant, no AI queue
  async processTestInbound(dto: MetaWebhookTestDto) {
    const tenantId = "00000000-0000-4000-8000-000000000001";
    const contact = await this.prisma.contact.upsert({
      where: { tenantId_primaryPhone: { tenantId, primaryPhone: dto.from } },
      update: {},
      create: { tenantId, primaryPhone: dto.from }
    });
    const conversation = await this.prisma.conversation.create({
      data: { tenantId, contactId: contact.id, channel: "whatsapp", status: ConversationStatus.OPEN }
    });
    const inbound = await this.prisma.message.create({
      data: {
        tenantId,
        conversationId: conversation.id,
        direction: "inbound",
        senderType: "customer",
        type: "text",
        body: dto.text,
        providerMessageId: dto.providerMessageId,
        status: "received"
      }
    });
    return { data: { contact, conversation, inbound } };
  }
}
