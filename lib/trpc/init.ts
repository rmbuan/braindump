import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { auth } from "@/lib/auth";

export const createContext = async () => ({ session: await auth() });

const t = initTRPC.context<typeof createContext>().create({
  transformer: superjson,
});

export const router = t.router;

/** Requires a login, and passes the user's id on as `ctx.userId`. */
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  const userId = ctx.session?.user?.id;
  if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });
  return next({ ctx: { userId } });
});
