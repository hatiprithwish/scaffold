import { createMiddleware } from "hono/factory";
import AppLogger from "@/providers/logger";
import * as Schemas from "@app/schemas";
import ClerkProvider from "@/providers/clerk";
import UsersRepo from "@/repositories/UsersRepo";
import Utility from "@/utils/Utility";
import type AppContext from "@/config/AppContext";

const checkAuth = createMiddleware<AppContext>(async (c, next) => {
  const clerk = ClerkProvider.getClerkClient(c.env);

  const allowedOrigins = c.env.ALLOWED_CORS_ORIGIN.split(",");
  const requestState = await clerk.authenticateRequest(c.req.raw, {
    authorizedParties: allowedOrigins,
  });

  const auth = requestState.isSignedIn ? requestState.toAuth() : null;
  if (!auth?.userId || !auth.sessionId) {
    AppLogger.warn({
      category: Schemas.LogCategory.Middleware,
      action: Schemas.LogAction.VerifyToken,
      message: "Unauthenticated request",
      metadata: { reason: requestState.reason },
    });
    return c.json({ isSuccess: false, message: "Can't authorize request" }, 401);
  }

  c.set("clerkUserId", auth.userId);
  c.set("clerkSessionId", auth.sessionId);

  // DEV_NOTE: Clerk id → internal users.id. A new user's first request creates the row here (the upsert is idempotent),
  // so a data fetch that races the web's clerk-sync call still finds a user.
  const usersRepo = new UsersRepo(c.get("db"));
  let userId = await usersRepo.findUserId({ clerkId: auth.userId });
  if (userId === null) {
    userId = await usersRepo.createUser({
      clerkId: auth.userId,
      email: Utility.getPrimaryEmail(await clerk.users.getUser(auth.userId)),
      role: Schemas.UserRoleEnum.User,
    });
  }
  c.set("userId", userId);

  AppLogger.info({
    category: Schemas.LogCategory.Middleware,
    action: Schemas.LogAction.VerifyToken,
    message: "Request authenticated",
    metadata: { userId },
  });

  await next();
});

export default checkAuth;
