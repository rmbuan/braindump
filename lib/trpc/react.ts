import { appRouter } from "@/lib/trpc";
import { createTRPCReact } from "@trpc/react-query";

export const trpc = createTRPCReact<typeof appRouter>();
