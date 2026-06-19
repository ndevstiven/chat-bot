export const config = {
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  workerPort: Number(process.env.WORKER_PORT ?? 4100),
  workerConcurrency: Number(process.env.WORKER_CONCURRENCY ?? 5),
  queues: {
    aiClassification: process.env.QUEUE_AI_CLASSIFICATION ?? "ai.classification",
    aiResponse: process.env.QUEUE_AI_RESPONSE ?? "ai.response"
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY ?? "",
    routerModel: process.env.GEMINI_MODEL_ROUTER ?? "gemini-2.0-flash-lite",
    supportModel: process.env.GEMINI_MODEL_SUPPORT ?? "gemini-2.0-flash-lite",
    embeddingModel: process.env.GEMINI_EMBEDDING_MODEL ?? "text-embedding-004",
    maxRouterTokens: Number(process.env.GEMINI_MAX_ROUTER_TOKENS ?? 256),
    maxSupportTokens: Number(process.env.GEMINI_MAX_SUPPORT_TOKENS ?? 1024)
  },
  internalApiUrl: process.env.INTERNAL_API_URL ?? "http://localhost:4000",
  internalApiSecret: process.env.INTERNAL_API_SECRET ?? "",
  defaultManualReviewThreshold: Number(process.env.DEFAULT_MANUAL_REVIEW_THRESHOLD ?? 0.65),
  alwaysEscalateKeywords: (process.env.ALWAYS_ESCALATE_KEYWORDS ?? "legal,refund,reembolso,pago,fraude,abogado,demandar")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
  // Memory: max recent messages to include as context (token saving)
  memoryMaxMessages: Number(process.env.MEMORY_MAX_MESSAGES ?? 10),
  logLevel: process.env.LOG_LEVEL ?? "info",
  nodeEnv: process.env.NODE_ENV ?? "development"
};
