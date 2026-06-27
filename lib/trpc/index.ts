import { router } from "../trpc";
import { linkRouter } from "./link";
import { collectionRouter } from "./collection";

export const appRouter = router({
  links: linkRouter,
  collections: collectionRouter,
});

export type AppRouter = typeof appRouter;
