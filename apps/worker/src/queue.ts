import { Queue, Worker, type ConnectionOptions } from "bullmq";
import IORedis from "ioredis";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { runAgent, type AgentJobPayload } from "./agent.js";

const redis = new IORedis(config.redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: true
});

redis.on("connect", () => logger.info("redis connected"));
redis.on("error", (err) => logger.error({ err }, "redis error"));

export const connection: ConnectionOptions = redis;

export function createAiClassificationWorker() {
  const worker = new Worker<AgentJobPayload>(
    config.queues.aiClassification,
    async (job) => {
      logger.info(
        { jobId: job.id, conversationId: job.data.conversationId },
        "processing ai.classification"
      );
      await runAgent(job.data);
      return { ok: true };
    },
    { connection, concurrency: config.workerConcurrency, removeOnComplete: { age: 3600, count: 1000 } }
  );

  worker.on("ready", () => logger.info("ai.classification worker ready"));
  worker.on("failed", (job, err) =>
    logger.error({ jobId: job?.id, err: err.message }, "job failed")
  );
  worker.on("error", (err) => logger.error({ err }, "worker error"));

  return worker;
}

export const aiClassificationQueue = new Queue(config.queues.aiClassification, { connection });

export async function pingRedis(): Promise<boolean> {
  try {
    const pong = await redis.ping();
    return pong === "PONG";
  } catch {
    return false;
  }
}

export async function closeAll(workers: Worker[]) {
  await Promise.allSettled(workers.map((w) => w.close()));
  await aiClassificationQueue.close();
  await redis.quit();
}
