import { logger } from "./logger.js";
import { startHealthServer, type HealthState } from "./health.js";
import { closeAll, createAiClassificationWorker, pingRedis } from "./queue.js";
import { closeStreamPublisher } from "./stream.js";
import { closeDb } from "./db.js";

async function bootstrap() {
  const state: HealthState = {
    ready: false,
    redisReady: false,
    startedAt: new Date().toISOString()
  };

  const healthServer = startHealthServer(state);

  state.redisReady = await pingRedis();
  if (!state.redisReady) {
    logger.warn("redis not reachable yet; worker will retry in background");
  }

  const aiWorker = createAiClassificationWorker();
  const workers = [aiWorker];

  state.ready = true;
  logger.info("avyro-worker ready");

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "shutdown requested");
    state.ready = false;
    healthServer.close();
    await closeAll(workers);
    await closeStreamPublisher();
    await closeDb();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

bootstrap().catch((err) => {
  logger.error({ err }, "worker failed to start");
  process.exit(1);
});
