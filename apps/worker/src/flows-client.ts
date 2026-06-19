import { config } from "./config.js";
import { logger } from "./logger.js";

export async function fetchFlow(key: string, tenantId?: string): Promise<string> {
  try {
    const base = `${config.internalApiUrl}/api/v1/internal/flows/${key}`;
    const url = tenantId ? `${base}?tenant=${encodeURIComponent(tenantId)}` : base;
    const res = await fetch(url, {
      headers: { "x-internal-secret": config.internalApiSecret }
    });
    if (!res.ok) return "";
    return await res.text();
  } catch (err) {
    logger.warn({ err, key }, "failed to fetch flow content — using empty");
    return "";
  }
}
