import { Controller, ForbiddenException, Get, Headers, Param, Query, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Response } from "express";
import { Public } from "../../common/decorators/public.decorator";
import { FlowsService } from "../ai/flows.service";

@Controller("internal/flows")
export class InternalFlowsController {
  constructor(
    private readonly config: ConfigService,
    private readonly flowsService: FlowsService
  ) {}

  @Public()
  @Get(":key")
  async getFlow(
    @Param("key") key: string,
    @Headers("x-internal-secret") secret: string | undefined,
    @Query("tenant") tenantId: string | undefined,
    @Res() res: Response
  ) {
    const expected = this.config.get<string>("INTERNAL_API_SECRET");
    if (!expected || secret !== expected) {
      throw new ForbiddenException("invalid_secret");
    }

    const content = await this.flowsService.resolveFlowContent(key, tenantId);

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.send(content);
  }
}
