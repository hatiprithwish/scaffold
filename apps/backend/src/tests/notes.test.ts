import { deleteTestUsers, send, signInAs, testClerkId } from "./harness";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type * as Schemas from "@app/schemas";

const USER = testClerkId();
const OTHER_USER = testClerkId();

afterAll(() => deleteTestUsers([USER, OTHER_USER]));
beforeEach(() => signInAs(USER));

async function createNote(note: Schemas.CreateNoteApiRequest["note"]) {
  const res = await send("/notes", "POST", { note });
  expect(res.status).toBe(201);
  const { note: created } = await res.json<Schemas.CreateNoteApiResponse>();
  if (!created) throw new Error("No note in the response");
  return created;
}

async function listIds() {
  const { notes } = await (await send("/notes")).json<Schemas.GetNotesApiResponse>();
  return notes?.map((note) => note.publicId);
}

describe("notes", () => {
  it("creates a note without exposing internal ids", async () => {
    const note = await createNote({ title: "First", body: "Body" });

    expect(note).toMatchObject({ title: "First", body: "Body", noteStatusLabel: "Draft" });
    expect(note).not.toHaveProperty("id");
    expect(note).not.toHaveProperty("userId");
    expect(await listIds()).toContain(note.publicId);
  });

  it("leaves an omitted field unchanged and clears a null one", async () => {
    const { publicId } = await createNote({ title: "Before", body: "Keep me" });

    const renamed = await send(`/notes/${publicId}`, "PATCH", { note: { title: "After" } });
    expect((await renamed.json<Schemas.UpdateNoteApiResponse>()).note).toMatchObject({
      title: "After",
      body: "Keep me",
    });

    const cleared = await send(`/notes/${publicId}`, "PATCH", { note: { body: null } });
    expect((await cleared.json<Schemas.UpdateNoteApiResponse>()).note).toMatchObject({
      title: "After",
      body: null,
    });
  });

  it("deletes, answers 404 for what is gone, and restores", async () => {
    const { publicId } = await createNote({ title: "Delete me" });

    expect((await send(`/notes/${publicId}`, "DELETE")).status).toBe(200);
    expect((await send(`/notes/${publicId}`)).status).toBe(404);
    expect((await send(`/notes/${publicId}`, "DELETE")).status).toBe(404);
    expect(await listIds()).not.toContain(publicId);

    expect((await send(`/notes/${publicId}/restore`, "POST")).status).toBe(200);
    expect((await send(`/notes/${publicId}`)).status).toBe(200);
  });
});

// DEV_NOTE: Every feature keeps this test: the user filter in the DAL is all that separates two users' data
describe("another user's note", () => {
  it("can't be read, listed, changed, deleted or restored", async () => {
    const { publicId } = await createNote({ title: "Private" });

    signInAs(OTHER_USER);
    expect(await listIds()).toEqual([]);
    expect((await send(`/notes/${publicId}`)).status).toBe(404);
    const patch = await send(`/notes/${publicId}`, "PATCH", { note: { title: "Mine now" } });
    expect(patch.status).toBe(404);
    expect((await send(`/notes/${publicId}`, "DELETE")).status).toBe(404);

    signInAs(USER);
    await send(`/notes/${publicId}`, "DELETE");
    signInAs(OTHER_USER);
    expect((await send(`/notes/${publicId}/restore`, "POST")).status).toBe(404);

    signInAs(USER);
    await send(`/notes/${publicId}/restore`, "POST");
    const mine = await (await send(`/notes/${publicId}`)).json<Schemas.GetNoteApiResponse>();
    expect(mine.note?.title).toBe("Private");
  });
});
