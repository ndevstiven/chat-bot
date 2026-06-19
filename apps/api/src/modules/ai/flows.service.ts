import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaService } from "../prisma/prisma.service";
import { FLOW_MAP } from "./config/flow-map";
import { CreateFlowVersionDto, UpdateFlowVersionDto } from "./dto/create-flow-version.dto";

@Injectable()
export class FlowsService {
  constructor(private readonly prisma: PrismaService) {}

  // Devuelve todos los flowKeys conocidos con su version publicada activa (si la hay)
  async listFlows(tenantId: string) {
    const published = await this.prisma.flowVersion.findMany({
      where: { tenantId, status: "published" },
      select: { flowKey: true, version: true, publishedAt: true, id: true }
    });
    const publishedMap = new Map(published.map((p) => [p.flowKey, p]));

    const flows = Object.entries(FLOW_MAP).map(([key, entry]) => ({
      key,
      title: entry.title,
      category: entry.category,
      source: publishedMap.has(key) ? "db" : "file",
      publishedVersion: publishedMap.get(key) ?? null
    }));

    return { data: flows };
  }

  // Lista versiones de un flowKey para el tenant
  async listVersions(tenantId: string, flowKey: string, statusFilter?: string) {
    if (!FLOW_MAP[flowKey]) throw new NotFoundException("flow_not_found");

    const versions = await this.prisma.flowVersion.findMany({
      where: {
        tenantId,
        flowKey,
        ...(statusFilter ? { status: statusFilter } : {})
      },
      orderBy: { version: "desc" }
    });
    return { data: versions };
  }

  // Crea un nuevo borrador de versión
  async createVersion(
    tenantId: string,
    flowKey: string,
    dto: CreateFlowVersionDto,
    actorId: string
  ) {
    if (!FLOW_MAP[flowKey]) throw new NotFoundException("flow_not_found");

    // Determinar número de versión: si no se provee, es max+1
    let version = dto.version;
    if (!version) {
      const last = await this.prisma.flowVersion.findFirst({
        where: { tenantId, flowKey },
        orderBy: { version: "desc" },
        select: { version: true }
      });
      version = (last?.version ?? 0) + 1;
    }

    const existing = await this.prisma.flowVersion.findUnique({
      where: { tenantId_flowKey_version: { tenantId, flowKey, version } }
    });
    if (existing) throw new ConflictException("flow_version_exists");

    const fv = await this.prisma.flowVersion.create({
      data: {
        tenantId,
        flowKey,
        version,
        content: dto.content,
        status: "draft",
        createdByUserId: actorId
      }
    });

    await this._audit(tenantId, actorId, "flow_version.created", fv.id, { flowKey, version });
    return { data: fv };
  }

  async getVersion(tenantId: string, flowKey: string, id: string) {
    const fv = await this.prisma.flowVersion.findFirst({ where: { id, tenantId, flowKey } });
    if (!fv) throw new NotFoundException("flow_version_not_found");
    return { data: fv };
  }

  async updateVersion(
    tenantId: string,
    flowKey: string,
    id: string,
    dto: UpdateFlowVersionDto,
    actorId: string
  ) {
    const fv = await this.prisma.flowVersion.findFirst({ where: { id, tenantId, flowKey } });
    if (!fv) throw new NotFoundException("flow_version_not_found");
    if (fv.status !== "draft") throw new BadRequestException("only_drafts_are_editable");

    const updated = await this.prisma.flowVersion.update({
      where: { id },
      data: { content: dto.content!, updatedAt: new Date() }
    });

    await this._audit(tenantId, actorId, "flow_version.updated", id, { flowKey });
    return { data: updated };
  }

  // Publica una versión draft. Archiva automáticamente la versión publicada anterior.
  async publishVersion(tenantId: string, flowKey: string, id: string, actorId: string) {
    const fv = await this.prisma.flowVersion.findFirst({ where: { id, tenantId, flowKey } });
    if (!fv) throw new NotFoundException("flow_version_not_found");
    if (fv.status === "published") return { data: fv };
    if (fv.status === "archived") throw new BadRequestException("cannot_publish_archived_version");

    const now = new Date();

    // Archivar version publicada actual (si existe) en la misma transaccion
    await this.prisma.$transaction([
      this.prisma.flowVersion.updateMany({
        where: { tenantId, flowKey, status: "published", id: { not: id } },
        data: { status: "archived", archivedAt: now }
      }),
      this.prisma.flowVersion.update({
        where: { id },
        data: { status: "published", publishedAt: now }
      })
    ]);

    const published = await this.prisma.flowVersion.findUniqueOrThrow({ where: { id } });
    await this._audit(tenantId, actorId, "flow_version.published", id, { flowKey, version: fv.version });
    return { data: published };
  }

  async archiveVersion(tenantId: string, flowKey: string, id: string, actorId: string) {
    const fv = await this.prisma.flowVersion.findFirst({ where: { id, tenantId, flowKey } });
    if (!fv) throw new NotFoundException("flow_version_not_found");

    const activeCfg = await this.prisma.aiAgentConfig.findFirst({
      where: { tenantId, activeFlow: flowKey, enabled: true }
    });
    if (fv.status === "published" && activeCfg) {
      throw new BadRequestException("cannot_archive_active_flow");
    }

    const updated = await this.prisma.flowVersion.update({
      where: { id },
      data: { status: "archived", archivedAt: new Date() }
    });

    await this._audit(tenantId, actorId, "flow_version.archived", id, { flowKey });
    return { data: updated };
  }

  // Usado por InternalFlowsController: devuelve el contenido del flujo.
  // Prioriza la versión publicada en DB; cae al archivo .md si no existe.
  async resolveFlowContent(flowKey: string, tenantId?: string): Promise<string> {
    if (tenantId) {
      const published = await this.prisma.flowVersion.findFirst({
        where: { tenantId, flowKey, status: "published" }
      });
      if (published) return published.content;
    }

    const entry = FLOW_MAP[flowKey];
    if (!entry) throw new NotFoundException("flow_not_found");

    const filePath = join(process.cwd(), "src/modules/ai/flows", `${entry.path}.md`);
    try {
      return readFileSync(filePath, "utf-8");
    } catch {
      throw new NotFoundException("flow_file_not_found");
    }
  }

  private async _audit(
    tenantId: string,
    actorUserId: string,
    action: string,
    entityId: string,
    metadata: Record<string, unknown>
  ) {
    await this.prisma.auditLog.create({
      data: {
        tenantId,
        actorType: "user",
        actorUserId,
        action,
        entityType: "FlowVersion",
        entityId,
        metadata: metadata as unknown as Prisma.InputJsonValue
      }
    });
  }
}
