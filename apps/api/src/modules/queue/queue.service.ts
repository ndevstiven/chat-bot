import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Queue } from "bullmq";
import IORedis from "ioredis";

export type AiClassificationJob = {
  tenantId: string;
  conversationId: string;
  messageId: string;
  content: string;
};

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger("QueueService");
  private connection!: IORedis;
  private classificationQueue!: Queue<AiClassificationJob>;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const url = this.config.get<string>("REDIS_URL") ?? "redis://localhost:6379";
    this.connection = new IORedis(url, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true
    });
    this.connection.on("error", (err) => this.log.error(`redis error: ${err.message}`));
    const queueName =
      this.config.get<string>("QUEUE_AI_CLASSIFICATION") ?? "ai.classification";
    this.classificationQueue = new Queue<AiClassificationJob>(queueName, {
      connection: this.connection
    });
    this.log.log(`queue ${queueName} ready`);
  }

  async enqueueClassification(job: AiClassificationJob) {
    await this.classificationQueue.add("ai.classification", job, {
      removeOnComplete: { age: 3600, count: 1000 },
      attempts: 2,
      backoff: { type: "exponential", delay: 2000 }
    });
  }

  async onModuleDestroy() {
    await this.classificationQueue?.close().catch(() => {});
    await this.connection?.quit().catch(() => {});
  }
}
