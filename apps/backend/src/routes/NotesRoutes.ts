import { createRoute } from "@hono/zod-openapi";
import NotesRepo from "@/repositories/NotesRepo";
import checkAuth from "@/middlewares/AuthMiddleware";
import OpenApiProvider from "@/providers/openApi";
import * as Schemas from "@app/schemas";
import Utility from "@/utils/Utility";

const NotesRoutes = OpenApiProvider.createRouter();

// DEV_NOTE: What every route here shares. checkAuth runs before the request is validated.
const COMMON = {
  tags: ["Notes"],
  security: OpenApiProvider.SECURITY,
  middleware: checkAuth,
};

const createNoteRoute = createRoute({
  ...COMMON,
  method: "post",
  path: "/",
  operationId: "createNote",
  summary: "Create a note",
  request: { body: OpenApiProvider.body(Schemas.ZCreateNoteApiRequest) },
  responses: {
    201: OpenApiProvider.json(Schemas.ZNoteApiResponse, "The created note."),
    ...OpenApiProvider.ERROR_RESPONSES,
  },
});

NotesRoutes.openapi(createNoteRoute, async (c) => {
  const repo = new NotesRepo(c.get("db"));
  const response = await repo.createNote({ userId: c.get("userId"), ...c.req.valid("json") });

  return c.json(response, Utility.statusFor(response, 201));
});

const getNotesRoute = createRoute({
  ...COMMON,
  method: "get",
  path: "/",
  operationId: "getNotes",
  summary: "List the user's notes",
  responses: {
    200: OpenApiProvider.json(Schemas.ZNotesApiResponse, "The user's notes, without deleted ones."),
    ...OpenApiProvider.ERROR_RESPONSES,
  },
});

NotesRoutes.openapi(getNotesRoute, async (c) => {
  const repo = new NotesRepo(c.get("db"));
  const response = await repo.getNotes({ userId: c.get("userId") });

  return c.json(response, Utility.statusFor(response, 200));
});

const getNoteRoute = createRoute({
  ...COMMON,
  method: "get",
  path: "/{publicId}",
  operationId: "getNote",
  summary: "Read a note",
  request: { params: Schemas.ZPublicIdParam },
  responses: {
    200: OpenApiProvider.json(Schemas.ZNoteApiResponse, "The note."),
    ...OpenApiProvider.ERROR_RESPONSES,
  },
});

NotesRoutes.openapi(getNoteRoute, async (c) => {
  const { publicId } = c.req.valid("param");

  const repo = new NotesRepo(c.get("db"));
  const response = await repo.getNoteDetails({ publicId, userId: c.get("userId") });

  return c.json(response, Utility.statusFor(response, 200));
});

const updateNoteRoute = createRoute({
  ...COMMON,
  method: "patch",
  path: "/{publicId}",
  operationId: "updateNote",
  summary: "Change a note",
  description: "A field left out is unchanged. `body: null` clears the body.",
  request: {
    params: Schemas.ZPublicIdParam,
    body: OpenApiProvider.body(Schemas.ZUpdateNoteApiRequest),
  },
  responses: {
    200: OpenApiProvider.json(Schemas.ZNoteApiResponse, "The changed note."),
    ...OpenApiProvider.ERROR_RESPONSES,
  },
});

NotesRoutes.openapi(updateNoteRoute, async (c) => {
  const { publicId } = c.req.valid("param");

  const repo = new NotesRepo(c.get("db"));
  const response = await repo.updateNote({
    ...c.req.valid("json"),
    publicId,
    userId: c.get("userId"),
  });

  return c.json(response, Utility.statusFor(response, 200));
});

const deleteNoteRoute = createRoute({
  ...COMMON,
  method: "delete",
  path: "/{publicId}",
  operationId: "deleteNote",
  summary: "Delete a note",
  description: "The note can be brought back with `restoreNote`.",
  request: { params: Schemas.ZPublicIdParam },
  responses: {
    200: OpenApiProvider.json(Schemas.ZApiResponse, "Deleted."),
    ...OpenApiProvider.ERROR_RESPONSES,
  },
});

NotesRoutes.openapi(deleteNoteRoute, async (c) => {
  const { publicId } = c.req.valid("param");

  const repo = new NotesRepo(c.get("db"));
  const response = await repo.deleteNote({ publicId, userId: c.get("userId") });

  return c.json(response, Utility.statusFor(response, 200));
});

const restoreNoteRoute = createRoute({
  ...COMMON,
  method: "post",
  path: "/{publicId}/restore",
  operationId: "restoreNote",
  summary: "Bring back a deleted note",
  request: { params: Schemas.ZPublicIdParam },
  responses: {
    200: OpenApiProvider.json(Schemas.ZNoteApiResponse, "The restored note."),
    ...OpenApiProvider.ERROR_RESPONSES,
  },
});

NotesRoutes.openapi(restoreNoteRoute, async (c) => {
  const { publicId } = c.req.valid("param");

  const repo = new NotesRepo(c.get("db"));
  const response = await repo.restoreNote({ publicId, userId: c.get("userId") });

  return c.json(response, Utility.statusFor(response, 200));
});

export default NotesRoutes;
