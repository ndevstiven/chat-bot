import IORedis from "ioredis";
import { config } from "./config.js";
import { logger } from "./logger.js";

export type StreamEvent =
  | { type: "typing" }
  | { type: "intent"; intent: string; confidence: number; route: string; flowTarget?: string }
  | { type: "agent_name"; name: string }
  | { type: "tool_used"; tool: string; ok: boolean; durationMs?: number }
  | { type: "token"; delta: string }
  | { type: "message"; id: string; body: string; sources?: unknown[] }
  | { type: "escalated"; reason: string }
  | { type: "error"; error: string }
  | { type: "done"; confidence?: number; latencyMs?: number };

const publisher = new IORedis(config.redisUrl, { maxRetriesPerRequest: null });

publisher.on("error", (err) => logger.error({ err }, "stream publisher redis error"));

export function streamChannel(conversationId: string) {
  return `avyro:stream:${conversationId}`;
}

export async function publishStreamEvent(conversationId: string, event: StreamEvent) {
  try {
    await publisher.publish(streamChannel(conversationId), JSON.stringify(event));
  } catch (err) {
    logger.error({ err, conversationId }, "failed to publish stream event");
  }
}

export async function closeStreamPublisher() {
  await publisher.quit().catch(() => {});
}
