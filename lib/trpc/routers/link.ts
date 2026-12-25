import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../init";
import { z } from "zod";
import prisma from "@/lib/db";
import { fetchLinkMetadata } from "@/lib/scraper";

/** Throws unless every one of these links belongs to the user. */
export async function requireOwnLinks(userId: string, ids: string[]) {
  const unique = [...new Set(ids)];
  const owned = await prisma.link.count({ where: { id: { in: unique }, userId } });
  if (owned !== unique.length) throw new TRPCError({ code: "NOT_FOUND", message: "Link not found" });
}

export const linkRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        page: z.number().default(1),
        limit: z.number().default(20),
        search: z.string().optional(),
        tag: z.string().optional(),
        domain: z.string().optional(),
        sortBy: z.enum(["createdAt", "title", "domain"]).default("createdAt"),
        sortOrder: z.enum(["asc", "desc"]).default("desc"),
      })
    )
    .query(async ({ ctx, input }) => {
      const where: any = { userId: ctx.userId };

      if (input.search) {
        where.OR = [
          { title: { contains: input.search, mode: "insensitive" } },
          { description: { contains: input.search, mode: "insensitive" } },
          { url: { contains: input.search, mode: "insensitive" } },
        ];
      }

      if (input.tag) {
        where.tags = {
          some: { tag: { name: input.tag } },
        };
      }

      if (input.domain) {
        where.domain = input.domain;
      }

      const [links, total] = await Promise.all([
        prisma.link.findMany({
          where,
          include: {
            tags: { include: { tag: true } },
            _count: { select: { backlinksTo: true, backlinksFrom: true } },
          },
          orderBy: { [input.sortBy]: input.sortOrder },
          skip: (input.page - 1) * input.limit,
          take: input.limit,
        }),
        prisma.link.count({ where }),
      ]);

      return {
        links,
        total,
        page: input.page,
        totalPages: Math.ceil(total / input.limit),
      };
    }),

  get: protectedProcedure.input(z.string().uuid()).query(async ({ ctx, input }) => {
    const link = await prisma.link.findFirst({
      where: { id: input, userId: ctx.userId },
      include: {
        tags: { include: { tag: true } },
        notes: true,
        backlinksFrom: { include: { fromLink: true } },
        backlinksTo: { include: { toLink: true } },
        collections: { include: { collection: true } },
      },
    });

    if (!link) throw new TRPCError({ code: "NOT_FOUND", message: "Link not found" });
    return link;
  }),

  create: protectedProcedure
    .input(
      z.object({
        url: z.string().url(),
        title: z.string().optional(),
        description: z.string().optional(),
        tagNames: z.array(z.string()).default([]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Fetch metadata
      const metadata = await fetchLinkMetadata(input.url).catch(() => {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Could not read that address" });
      });

      // Allow title override
      if (input.title) metadata.title = input.title;
      if (input.description) metadata.description = input.description;

      // Create or find tags
      const tags = await Promise.all(
        input.tagNames.map((name) =>
          prisma.tag.upsert({
            where: { name_userId: { name, userId: ctx.userId } },
            update: {},
            create: { name, userId: ctx.userId },
          })
        )
      );

      // Create link
      const link = await prisma.link.create({
        data: {
          userId: ctx.userId,
          url: input.url,
          title: metadata.title,
          description: metadata.description,
          faviconUrl: metadata.faviconUrl,
          ogImageUrl: metadata.ogImageUrl,
          domain: metadata.domain,
          content: metadata.content,
          metadata: metadata.metadata,
          tags: {
            create: tags.map((tag) => ({ tagId: tag.id })),
          },
        },
        include: {
          tags: { include: { tag: true } },
        },
      });

      return link;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().optional(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return prisma.link.update({
        where: { id: input.id, userId: ctx.userId },
        data: {
          title: input.title,
          description: input.description,
        },
        include: {
          tags: { include: { tag: true } },
        },
      });
    }),

  delete: protectedProcedure.input(z.string().uuid()).mutation(async ({ ctx, input }) => {
    await prisma.link.delete({
      where: { id: input, userId: ctx.userId },
    });

    return { success: true };
  }),

  addTag: protectedProcedure
    .input(
      z.object({
        linkId: z.string().uuid(),
        tagName: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await requireOwnLinks(ctx.userId, [input.linkId]);

      const tag = await prisma.tag.upsert({
        where: { name_userId: { name: input.tagName, userId: ctx.userId } },
        update: {},
        create: { name: input.tagName, userId: ctx.userId },
      });

      await prisma.linkTag.create({
        data: { linkId: input.linkId, tagId: tag.id },
      });

      return tag;
    }),

  removeTag: protectedProcedure
    .input(
      z.object({
        linkId: z.string().uuid(),
        tagId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await prisma.linkTag.deleteMany({
        where: {
          linkId: input.linkId,
          tagId: input.tagId,
          link: { userId: ctx.userId },
        },
      });
      return { success: true };
    }),

  addBacklink: protectedProcedure
    .input(
      z.object({
        fromLinkId: z.string().uuid(),
        toLinkId: z.string().uuid(),
        note: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await requireOwnLinks(ctx.userId, [input.fromLinkId, input.toLinkId]);

      return prisma.backlink.create({
        data: {
          fromLinkId: input.fromLinkId,
          toLinkId: input.toLinkId,
          note: input.note,
        },
        include: {
          fromLink: true,
          toLink: true,
        },
      });
    }),

  removeBacklink: protectedProcedure
    .input(
      z.object({
        fromLinkId: z.string().uuid(),
        toLinkId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await prisma.backlink.deleteMany({
        where: {
          fromLinkId: input.fromLinkId,
          toLinkId: input.toLinkId,
          fromLink: { userId: ctx.userId },
        },
      });
      return { success: true };
    }),

  graphData: protectedProcedure.query(async ({ ctx }) => {
    const links = await prisma.link.findMany({
      where: { userId: ctx.userId },
      take: 200,
      select: {
        id: true,
        title: true,
        domain: true,
        tags: { select: { tag: { select: { name: true } } } },
      },
    });

    const backlinks = await prisma.backlink.findMany({
      where: {
        fromLink: { userId: ctx.userId },
        toLink: { userId: ctx.userId },
      },
      select: { fromLinkId: true, toLinkId: true },
    });

    return {
      nodes: links.map((link) => ({
        id: link.id,
        label: link.title || link.domain || link.id.slice(0, 8),
        domain: link.domain,
        tags: link.tags.map((t) => t.tag.name),
      })),
      links: backlinks.map((bl) => ({
        source: bl.fromLinkId,
        target: bl.toLinkId,
      })),
    };
  }),
});
