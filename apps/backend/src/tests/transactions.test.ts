import { deleteTestUsers, send, signInAs, testClerkId, withTestDb } from "./harness";
import { afterAll, expect, it } from "vitest";
import NotesDAL from "@/data-access-layer/NotesDAL";
import TxRollbackError from "@/db/TxRollbackError";
import UsersRepo from "@/repositories/UsersRepo";
import type * as Schemas from "@app/schemas";

const USER = testClerkId();

afterAll(() => deleteTestUsers([USER]));

// DEV_NOTE: The pattern for a Repo method whose DAL calls must all succeed or all be undone
it("undoes the first write when the second one fails", async () => {
  signInAs(USER);
  await send("/users/me");

  await withTestDb(async (db) => {
    const userId = await new UsersRepo(db).findUserId({ clerkId: USER });
    if (userId === null) throw new Error("No test user");
    const dal = new NotesDAL(db);

    const run = db.transaction(async (tx) => {
      const created = await dal.createNote({ userId, title: "Half done" }, tx);
      if (!created.isSuccess) throw new TxRollbackError(created);
      const deleted = await dal.deleteNote({ userId, publicId: "missing" }, tx);
      if (!deleted.isSuccess) throw new TxRollbackError(deleted);
    });

    await expect(run).rejects.toBeInstanceOf(TxRollbackError);
  });

  const { notes } = await (await send("/notes")).json<Schemas.GetNotesApiResponse>();
  expect(notes).toEqual([]);
});
