import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import IORedis from 'ioredis';

@Injectable()
export class RealtimeService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('Realtime');
  private publisher!: IORedis;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const url = this.config.get<string>('REDIS_URL') ?? 'redis://localhost:6379';
    this.publisher = new IORedis(url, { maxRetriesPerRequest: null });
    this.publisher.on('error', (err) => this.log.error(`publisher error: ${err.message}`));
    this.log.log('realtime publisher ready');
  }

  async publishToConversation(conversationId: string, event: Record<string, unknown>): Promise<void> {
    await this.publisher.publish(`avyro:stream:${conversationId}`, JSON.stringify(event));
  }

  async publishToBackoffice(tenantId: string, event: Record<string, unknown>): Promise<void> {
    await this.publisher.publish(`avyro:backoffice:${tenantId}`, JSON.stringify(event));
  }

  async onModuleDestroy() {
    await this.publisher?.quit().catch(() => {});
  }
}
