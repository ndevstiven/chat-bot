import { createHmac } from "node:crypto";
import { config } from "./config.js";
import { logger } from "./logger.js";
import type { ToolName } from "@avyro/tools-sdk";

export type ToolInvokeResult = {
  ok: boolean;
  output: unknown;
  durationMs: number;
  status: number;
  error?: string;
};

export async function invokeTool(args: {
  tenantId: string;
  runId: string;
  toolName: ToolName;
  input: unknown;
}): Promise<ToolInvokeResult> {
  const start = Date.now();
  const body = JSON.stringify(args.input ?? {});
  const timestamp = String(Date.now());
  const signature = createHmac("sha256", config.internalApiSecret)
    .update(`${timestamp}.${args.tenantId}.${args.toolName}.${body}`)
    .digest("hex");

  try {
    const res = await fetch(`${config.internalApiUrl}/api/v1/internal/tools/${args.toolName}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-avyro-tenant": args.tenantId,
        "x-avyro-run-id": args.runId,
        "x-avyro-timestamp": timestamp,
        "x-avyro-signature": signature
      },
      body
    });

    const json = (await res.json().catch(() => ({}))) as { data?: unknown; message?: string };
    const durationMs = Date.now() - start;

    if (!res.ok) {
      logger.warn(
        { tool: args.toolName, status: res.status, message: json?.message },
        "tool invocation non-2xx"
      );
      return {
        ok: false,
        output: json,
        durationMs,
        status: res.status,
        error: typeof json?.message === "string" ? json.message : `http_${res.status}`
      };
    }

    return {
      ok: true,
      output: json.data ?? null,
      durationMs,
      status: res.status
    };
  } catch (err) {
    return {
      ok: false,
      output: null,
      durationMs: Date.now() - start,
      status: 0,
      error: err instanceof Error ? err.message : "network_error"
    };
  }
}
