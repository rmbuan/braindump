import { initTRPC } from "@trpc/server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@/lib/trpc";
import { auth } from "@/lib/auth";
import type { NextRequest } from "next/server";

const handler = (req: NextRequest) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () => ({ session: auth() }),
    onError: ({ error }) => {
      console.error("tRPC error:", error);
    },
  });

export { handler as GET, handler as POST };
