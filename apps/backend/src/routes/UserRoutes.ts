import { Hono } from "hono";
import UsersRepo from "@/repositories/UsersRepo";
import checkAuth from "@/middlewares/AuthMiddleware";
import ClerkProvider from "@/providers/clerk";
import type AppContext from "@/config/AppContext";
import * as Schemas from "@app/schemas";
import Utility from "@/utils/Utility";

const UsersRoutes = new Hono<AppContext>();

UsersRoutes.post("/clerk-sync", checkAuth, async (c) => {
  const clerkId = c.get("clerkUserId");
  const clerkUser = await ClerkProvider.getClerkClient(c.env).users.getUser(clerkId);

  const repo = new UsersRepo(c.get("db"));
  const response = await repo.syncClerkUser({
    clerkId,
    email: Utility.getPrimaryEmail(clerkUser),
    role: Schemas.UserRoleEnum.User,
  });

  return c.json(response, Utility.statusFor(response));
});

UsersRoutes.get("/me", checkAuth, async (c) => {
  const repo = new UsersRepo(c.get("db"));
  const response = await repo.getUserDetails({ userId: c.get("userId") });

  return c.json(response, Utility.statusFor(response));
});

export default UsersRoutes;
