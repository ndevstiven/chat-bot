import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Headers,
  Param,
  Post,
  RawBodyRequest,
  Req
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, timingSafeEqual } from "node:crypto";
import { Request } from "express";
import { Public } from "../../common/decorators/public.decorator";
import { InternalToolsService } from "./internal-tools.service";
import { TOOL_NAMES, type ToolName } from "@avyro/tools-sdk";

@Controller("internal/tools")
export class InternalToolsController {
  constructor(
    private readonly tools: InternalToolsService,
    private readonly config: ConfigService
  ) {}

  @Public()
  @Post(":name")
  async invoke(
    @Param("name") name: string,
    @Headers("x-avyro-tenant") tenantId: string | undefined,
    @Headers("x-avyro-run-id") runId: string | undefined,
    @Headers("x-avyro-timestamp") timestamp: string | undefined,
    @Headers("x-avyro-signature") signature: string | undefined,
    @Body() body: Record<string, unknown>,
    @Req() req: RawBodyRequest<Request>
  ) {
    if (!tenantId) throw new BadRequestException("tenant_header_required");
    if (!timestamp || !signature) throw new ForbiddenException("missing_signature");

    const tsNum = Number(timestamp);
    if (!Number.isFinite(tsNum) || Math.abs(Date.now() - tsNum) > 60_000) {
      throw new ForbiddenException("timestamp_skew");
    }

    if (!TOOL_NAMES.includes(name as ToolName)) {
      throw new BadRequestException("unknown_tool");
    }

    const secret = this.config.get<string>("INTERNAL_API_SECRET");
    if (!secret) throw new ForbiddenException("server_misconfigured");

    const rawBody =
      req.rawBody?.toString("utf8") ?? JSON.stringify(body ?? {});
    const expected = createHmac("sha256", secret)
      .update(`${timestamp}.${tenantId}.${name}.${rawBody}`)
      .digest("hex");

    const provided = Buffer.from(signature, "hex");
    const expectedBuf = Buffer.from(expected, "hex");
    if (provided.length !== expectedBuf.length || !timingSafeEqual(provided, expectedBuf)) {
      throw new ForbiddenException("invalid_signature");
    }

    return this.tools.invoke(tenantId, runId ?? null, name as ToolName, body);
  }
}
