import app from "@/app";
import { configureLogger, disposeLogger } from "@/providers/logger";

// DEV_NOTE: Configure logger at the top level to ensure it's ready before handling any requests
await configureLogger();

export default {
  fetch(req: Request, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(disposeLogger());
    return app.fetch(req, env, ctx);
  },
};
