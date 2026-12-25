import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../init";
import { z } from "zod";
import prisma from "@/lib/db";
import { requireOwnLinks } from "./link";

export const collectionRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return prisma.collection.findMany({
      where: {
        OR: [{ userId: ctx.userId }, { isPublic: true }],
      },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { links: true } } },
    });
  }),

  get: protectedProcedure
    .input(z.string().uuid())
    .query(async ({ ctx, input }) => {
      return prisma.collection.findFirst({
        where: {
          id: input,
          OR: [{ userId: ctx.userId }, { isPublic: true }],
        },
        include: {
          links: {
            include: { link: { include: { tags: { include: { tag: true } } } } },
          },
        },
      });
    }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string(),
        description: z.string().optional(),
        isPublic: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return prisma.collection.create({
        data: { ...input, userId: ctx.userId },
      });
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().optional(),
        description: z.string().optional(),
        isPublic: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return prisma.collection.update({
        where: { id: input.id, userId: ctx.userId },
        data: input,
      });
    }),

  delete: protectedProcedure.input(z.string().uuid()).mutation(async ({ ctx, input }) => {
    await prisma.collection.delete({
      where: { id: input, userId: ctx.userId },
    });

    return { success: true };
  }),

  addLink: protectedProcedure
    .input(
      z.object({
        collectionId: z.string().uuid(),
        linkId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const collection = await prisma.collection.findFirst({
        where: { id: input.collectionId, userId: ctx.userId },
        select: { id: true },
      });
      if (!collection) throw new TRPCError({ code: "NOT_FOUND", message: "Collection not found" });
      await requireOwnLinks(ctx.userId, [input.linkId]);

      return prisma.collectionLink.create({
        data: { ...input },
      });
    }),

  removeLink: protectedProcedure
    .input(
      z.object({
        collectionId: z.string().uuid(),
        linkId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await prisma.collectionLink.deleteMany({
        where: {
          collectionId: input.collectionId,
          linkId: input.linkId,
          collection: { userId: ctx.userId },
        },
      });
      return { success: true };
    }),
});
