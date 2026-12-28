import { createRoute } from "@hono/zod-openapi";
import checkAuth from "@/middlewares/AuthMiddleware";
import ClerkProvider from "@/providers/clerk";
import AppLogger from "@/providers/logger";
import OpenApiProvider from "@/providers/openApi";
import * as Schemas from "@app/schemas";

const AuthRoutes = OpenApiProvider.createRouter();

const signOutRoute = createRoute({
  method: "post",
  path: "/sign-out",
  operationId: "signOut",
  summary: "End the current session",
  tags: ["Auth"],
  security: OpenApiProvider.SECURITY,
  middleware: checkAuth,
  responses: {
    200: OpenApiProvider.json(Schemas.ZApiResponse, "Signed out."),
    ...OpenApiProvider.ERROR_RESPONSES,
  },
});

AuthRoutes.openapi(signOutRoute, async (c) => {
  const sessionId = c.get("clerkSessionId");
  const userId = c.get("clerkUserId");

  try {
    const clerk = ClerkProvider.getClerkClient(c.env);
    await clerk.sessions.revokeSession(sessionId);

    AppLogger.info({
      category: Schemas.LogCategory.Route,
      action: Schemas.LogAction.SignOut,
      message: "Session revoked",
      metadata: { userId, sessionId },
    });

    return c.json({ isSuccess: true }, 200);
  } catch (error) {
    AppLogger.error({
      category: Schemas.LogCategory.Route,
      action: Schemas.LogAction.SignOut,
      message: "Failed to revoke session",
      error,
      metadata: { userId, sessionId },
    });
    return c.json({ isSuccess: false, message: "Sign out failed" }, 500);
  }
});

export default AuthRoutes;
