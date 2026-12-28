import { Hono } from "hono";
import NotesRepo from "@/repositories/NotesRepo";
import checkAuth from "@/middlewares/AuthMiddleware";
import type AppContext from "@/config/AppContext";
import * as Schemas from "@app/schemas";
import Utility from "@/utils/Utility";
import { zValidator } from "@hono/zod-validator";

const NotesRoutes = new Hono<AppContext>();

NotesRoutes.post("/", checkAuth, zValidator("json", Schemas.ZCreateNoteApiRequest), async (c) => {
  const repo = new NotesRepo(c.get("db"));
  const response = await repo.createNote({ userId: c.get("userId"), ...c.req.valid("json") });

  return c.json(response, Utility.statusFor(response, 201));
});

NotesRoutes.get("/", checkAuth, async (c) => {
  const repo = new NotesRepo(c.get("db"));
  const response = await repo.getNotes({ userId: c.get("userId") });

  return c.json(response, Utility.statusFor(response));
});

NotesRoutes.get("/:publicId", checkAuth, zValidator("param", Schemas.ZPublicIdParam), async (c) => {
  const { publicId } = c.req.valid("param");

  const repo = new NotesRepo(c.get("db"));
  const response = await repo.getNoteDetails({ publicId, userId: c.get("userId") });

  return c.json(response, Utility.statusFor(response));
});

NotesRoutes.patch(
  "/:publicId",
  checkAuth,
  zValidator("param", Schemas.ZPublicIdParam),
  zValidator("json", Schemas.ZUpdateNoteApiRequest),
  async (c) => {
    const { publicId } = c.req.valid("param");

    const repo = new NotesRepo(c.get("db"));
    const response = await repo.updateNote({
      ...c.req.valid("json"),
      publicId,
      userId: c.get("userId"),
    });

    return c.json(response, Utility.statusFor(response));
  },
);

NotesRoutes.delete(
  "/:publicId",
  checkAuth,
  zValidator("param", Schemas.ZPublicIdParam),
  async (c) => {
    const { publicId } = c.req.valid("param");

    const repo = new NotesRepo(c.get("db"));
    const response = await repo.deleteNote({ publicId, userId: c.get("userId") });

    return c.json(response, Utility.statusFor(response));
  },
);

// DEV_NOTE: What the delete toast's Undo calls
NotesRoutes.post(
  "/:publicId/restore",
  checkAuth,
  zValidator("param", Schemas.ZPublicIdParam),
  async (c) => {
    const { publicId } = c.req.valid("param");

    const repo = new NotesRepo(c.get("db"));
    const response = await repo.restoreNote({ publicId, userId: c.get("userId") });

    return c.json(response, Utility.statusFor(response));
  },
);

export default NotesRoutes;
