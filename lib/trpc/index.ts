import { router } from "./init";
import { linkRouter } from "./routers/link";
import { collectionRouter } from "./routers/collection";

export const appRouter = router({
  links: linkRouter,
  collections: collectionRouter,
});

export type AppRouter = typeof appRouter;
