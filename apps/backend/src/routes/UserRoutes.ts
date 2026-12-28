import { createRoute } from "@hono/zod-openapi";
import UsersRepo from "@/repositories/UsersRepo";
import checkAuth from "@/middlewares/AuthMiddleware";
import ClerkProvider from "@/providers/clerk";
import OpenApiProvider from "@/providers/openApi";
import * as Schemas from "@app/schemas";
import Utility from "@/utils/Utility";

const UsersRoutes = OpenApiProvider.createRouter();

const COMMON = {
  tags: ["Users"],
  security: OpenApiProvider.SECURITY,
  middleware: checkAuth,
  responses: {
    200: OpenApiProvider.json(Schemas.ZUserApiResponse, "The signed-in user."),
    ...OpenApiProvider.ERROR_RESPONSES,
  },
};

const syncClerkUserRoute = createRoute({
  ...COMMON,
  method: "post",
  path: "/clerk-sync",
  operationId: "syncClerkUser",
  summary: "Copy the signed-in user's primary email from Clerk",
});

UsersRoutes.openapi(syncClerkUserRoute, async (c) => {
  const clerkId = c.get("clerkUserId");
  const clerkUser = await ClerkProvider.getClerkClient(c.env).users.getUser(clerkId);

  const repo = new UsersRepo(c.get("db"));
  const response = await repo.syncClerkUser({
    clerkId,
    email: Utility.getPrimaryEmail(clerkUser),
    role: Schemas.UserRoleEnum.User,
  });

  return c.json(response, Utility.statusFor(response, 200));
});

const getMeRoute = createRoute({
  ...COMMON,
  method: "get",
  path: "/me",
  operationId: "getMe",
  summary: "Read the signed-in user",
});

UsersRoutes.openapi(getMeRoute, async (c) => {
  const repo = new UsersRepo(c.get("db"));
  const response = await repo.getUserDetails({ userId: c.get("userId") });

  return c.json(response, Utility.statusFor(response, 200));
});

export default UsersRoutes;
