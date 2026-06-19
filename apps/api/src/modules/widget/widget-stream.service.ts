import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import IORedis from "ioredis";
import { EventEmitter } from "node:events";

export type StreamEvent = {
  type: string;
  [k: string]: unknown;
};

@Injectable()
export class WidgetStreamService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger("WidgetStream");
  private subscriber!: IORedis;
  private readonly emitter = new EventEmitter();
  private subscriberReady = false;

  constructor(private readonly config: ConfigService) {
    this.emitter.setMaxListeners(0);
  }

  async onModuleInit() {
    const url = this.config.get<string>("REDIS_URL") ?? "redis://localhost:6379";
    this.subscriber = new IORedis(url, { maxRetriesPerRequest: null });
    this.subscriber.on("error", (err) => this.log.error(`subscriber error: ${err.message}`));
    await this.subscriber.psubscribe("avyro:*");
    this.subscriberReady = true;
    this.subscriber.on("pmessage", (_pattern, channel, message) => {
      try {
        const event = JSON.parse(message) as StreamEvent;
        if (channel.startsWith("avyro:stream:")) {
          const conversationId = channel.replace("avyro:stream:", "");
          this.emitter.emit(`conv:${conversationId}`, event);
        } else if (channel.startsWith("avyro:backoffice:")) {
          const tenantId = channel.replace("avyro:backoffice:", "");
          this.emitter.emit(`bo:${tenantId}`, event);
        }
      } catch (err) {
        this.log.warn(`failed to parse stream event on ${channel}: ${err instanceof Error ? err.message : err}`);
      }
    });
    this.log.log("widget stream subscriber ready");
  }

  isReady() {
    return this.subscriberReady;
  }

  subscribe(conversationId: string, handler: (event: StreamEvent) => void): () => void {
    this.emitter.on(`conv:${conversationId}`, handler);
    return () => this.emitter.off(`conv:${conversationId}`, handler);
  }

  subscribeBackoffice(tenantId: string, handler: (event: StreamEvent) => void): () => void {
    this.emitter.on(`bo:${tenantId}`, handler);
    return () => this.emitter.off(`bo:${tenantId}`, handler);
  }

  async onModuleDestroy() {
    await this.subscriber?.quit().catch(() => {});
  }
}
