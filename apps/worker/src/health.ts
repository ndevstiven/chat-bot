import { createServer } from "node:http";
import { config } from "./config.js";
import { logger } from "./logger.js";

export type HealthState = {
  ready: boolean;
  redisReady: boolean;
  startedAt: string;
};

export function startHealthServer(state: HealthState) {
  const server = createServer((req, res) => {
    if (req.url === "/health" || req.url === "/healthz") {
      res.writeHead(state.ready ? 200 : 503, { "content-type": "application/json" });
      res.end(JSON.stringify({ status: state.ready ? "ok" : "starting", ...state }));
      return;
    }
    res.writeHead(404).end();
  });
  server.listen(config.workerPort, () => {
    logger.info({ port: config.workerPort }, "worker health server listening");
  });
  return server;
}
