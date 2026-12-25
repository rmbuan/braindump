import { publicProcedure, router } from "../trpc";
import { z } from "zod";
import prisma from "@/lib/db";
import { getServerSession } from "next-auth";
import { auth } from "@/lib/auth";

export const collectionRouter = router({
  list: publicProcedure.query(async () => {
    const session = await getServerSession(auth);
    if (!session?.user?.id) throw new Error("Unauthorized");

    return prisma.collection.findMany({
      where: {
        OR: [{ userId: session.user.id }, { isPublic: true }],
      },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { links: true } } },
    });
  }),

  get: publicProcedure
    .input(z.string().uuid())
    .query(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      return prisma.collection.findFirst({
        where: {
          id: input,
          OR: [{ userId: session.user.id }, { isPublic: true }],
        },
        include: {
          links: {
            include: { link: { include: { tags: { include: { tag: true } } } } },
          },
        },
      });
    }),

  create: publicProcedure
    .input(
      z.object({
        name: z.string(),
        description: z.string().optional(),
        isPublic: z.boolean().default(false),
      })
    )
    .mutation(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      return prisma.collection.create({
        data: { ...input, userId: session.user.id },
      });
    }),

  update: publicProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().optional(),
        description: z.string().optional(),
        isPublic: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      return prisma.collection.update({
        where: { id: input.id, userId: session.user.id },
        data: input,
      });
    }),

  delete: publicProcedure.input(z.string().uuid()).mutation(async ({ input }) => {
    const session = await getServerSession(auth);
    if (!session?.user?.id) throw new Error("Unauthorized");

    await prisma.collection.delete({
      where: { id: input, userId: session.user.id },
    });

    return { success: true };
  }),

  addLink: publicProcedure
    .input(
      z.object({
        collectionId: z.string().uuid(),
        linkId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      return prisma.collectionLink.create({
        data: { ...input },
      });
    }),

  removeLink: publicProcedure
    .input(
      z.object({
        collectionId: z.string().uuid(),
        linkId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      const session = await getServerSession(auth);
      if (!session?.user?.id) throw new Error("Unauthorized");

      await prisma.collectionLink.deleteMany({
        where: {
          collectionId: input.collectionId,
          linkId: input.linkId,
          collection: { userId: session.user.id },
        },
      });
      return { success: true };
    }),
});
