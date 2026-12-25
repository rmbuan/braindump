import { publicProcedure, router } from "../trpc";
import { z } from "zod";
import prisma from "@/lib/db";
import { fetchLinkMetadata } from "@/lib/scraper";
import { getServerSession } from "next-auth";
import { auth } from "@/lib/auth";

export const linkRouter = router({
  list: publicProcedure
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
    .query(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      const where: any = { userId: session.user.id };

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

  get: publicProcedure.input(z.string().uuid()).query(async ({ input }) => {
    const session = await getServerSession(auth);
    if (!session?.user?.id) throw new Error("Unauthorized");

    const link = await prisma.link.findFirst({
      where: { id: input, userId: session.user.id },
      include: {
        tags: { include: { tag: true } },
        notes: true,
        backlinksFrom: { include: { fromLink: true } },
        backlinksTo: { include: { toLink: true } },
        collections: { include: { collection: true } },
      },
    });

    if (!link) throw new Error("Link not found");
    return link;
  }),

  create: publicProcedure
    .input(
      z.object({
        url: z.string().url(),
        title: z.string().optional(),
        description: z.string().optional(),
        tagNames: z.array(z.string()).default([]),
      })
    )
    .mutation(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      // Fetch metadata
      let metadata = await fetchLinkMetadata(input.url);

      // Allow title override
      if (input.title) metadata.title = input.title;
      if (input.description) metadata.description = input.description;

      // Create or find tags
      const tags = await Promise.all(
        input.tagNames.map((name) =>
          prisma.tag.upsert({
            where: { name_userId: { name, userId: session.user.id } },
            update: {},
            create: { name, userId: session.user.id },
          })
        )
      );

      // Create link
      const link = await prisma.link.create({
        data: {
          userId: session.user.id,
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

  update: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().optional(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      return prisma.link.update({
        where: { id: input.id, userId: session.user.id },
        data: {
          title: input.title,
          description: input.description,
        },
        include: {
          tags: { include: { tag: true } },
        },
      });
    }),

  delete: publicProcedure.input(z.string().uuid()).mutation(async ({ input }) => {
    const session = await getServerSession(auth);
    if (!session?.user?.id) throw new Error("Unauthorized");

    await prisma.link.delete({
      where: { id: input, userId: session.user.id },
    });

    return { success: true };
  }),

  addTag: publicProcedure
    .input(
      z.object({
        linkId: z.string().uuid(),
        tagName: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      const tag = await prisma.tag.upsert({
        where: { name_userId: { name: input.tagName, userId: session.user.id } },
        update: {},
        create: { name: input.tagName, userId: session.user.id },
      });

      await prisma.linkTag.create({
        data: { linkId: input.linkId, tagId: tag.id },
      });

      return tag;
    }),

  removeTag: publicProcedure
    .input(
      z.object({
        linkId: z.string().uuid(),
        tagId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      await prisma.linkTag.deleteMany({
        where: {
          linkId: input.linkId,
          tagId: input.tagId,
          link: { userId: session.user.id },
        },
      });
      return { success: true };
    }),

  addBacklink: publicProcedure
    .input(
      z.object({
        fromLinkId: z.string().uuid(),
        toLinkId: z.string().uuid(),
        note: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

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

  removeBacklink: publicProcedure
    .input(
      z.object({
        fromLinkId: z.string().uuid(),
        toLinkId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      await prisma.backlink.deleteMany({
        where: {
          fromLinkId: input.fromLinkId,
          toLinkId: input.toLinkId,
          fromLink: { userId: session.user.id },
        },
      });
      return { success: true };
    }),

  graphData: publicProcedure.query(async () => {
    const session = await getServerSession(auth);
    if (!session?.user?.id) throw new Error("Unauthorized");

    const links = await prisma.link.findMany({
      where: { userId: session.user.id },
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
        fromLink: { userId: session.user.id },
        toLink: { userId: session.user.id },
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
