import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export interface SearchResult {
  type: "conversation" | "contact" | "ticket";
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(tenantId: string, q: string, limit = 20): Promise<{ data: SearchResult[] }> {
    const term = q.trim();
    if (!term) return { data: [] };

    const [contacts, conversations, tickets] = await Promise.all([
      this.prisma.contact.findMany({
        where: {
          tenantId,
          OR: [
            { fullName: { contains: term, mode: "insensitive" } },
            { primaryPhone: { contains: term } },
            { email: { not: null, contains: term, mode: "insensitive" } }
          ]
        },
        take: limit,
        select: { id: true, fullName: true, primaryPhone: true, email: true }
      }),

      this.prisma.conversation.findMany({
        where: {
          tenantId,
          OR: [{ id: { contains: term } }]
        },
        take: Math.floor(limit / 2),
        select: { id: true, status: true, channel: true, createdAt: true },
        orderBy: { createdAt: "desc" }
      }),

      this.prisma.ticket.findMany({
        where: {
          tenantId,
          OR: [
            { title: { contains: term, mode: "insensitive" } },
            { description: { contains: term, mode: "insensitive" } },
            { externalId: { contains: term } }
          ]
        },
        take: limit,
        select: { id: true, title: true, status: true, priority: true }
      })
    ]);

    const results: SearchResult[] = [
      ...contacts.map((c) => ({
        type: "contact" as const,
        id: c.id,
        title: c.fullName ?? c.primaryPhone,
        subtitle: c.primaryPhone,
        href: `/contacts/${c.id}`
      })),
      ...conversations.map((c) => ({
        type: "conversation" as const,
        id: c.id,
        title: `Conversación ${c.id.slice(0, 8)}`,
        subtitle: `${c.channel} · ${c.status}`,
        href: `/conversations/${c.id}`
      })),
      ...tickets.map((t) => ({
        type: "ticket" as const,
        id: t.id,
        title: t.title,
        subtitle: `${t.status} · ${t.priority}`,
        href: `/tickets/${t.id}`
      }))
    ];

    return { data: results.slice(0, limit) };
  }
}
