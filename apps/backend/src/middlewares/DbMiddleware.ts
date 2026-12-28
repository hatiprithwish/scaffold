import { createMiddleware } from "hono/factory";
import getDbClient from "@/db/dbClient";
import type AppContext from "@/config/AppContext";

// DEV_NOTE: Builds the request's only db client. It connects lazily, so a request that never queries opens nothing.
// It is not ended here: the Workers runtime closes the sockets when the request finishes.
const withDb = createMiddleware<AppContext>(async (c, next) => {
  c.set("db", getDbClient(c.env));
  await next();
});

export default withDb;
