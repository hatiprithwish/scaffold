import { send, signInAs, signOut, testClerkId } from "./harness";
import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import * as Schemas from "@app/schemas";
import NotesDAL from "@/data-access-layer/NotesDAL";
import getDbClient from "@/db/dbClient";
import UsersRepo from "@/repositories/UsersRepo";
import Utility from "@/utils/Utility";

// DEV_NOTE: These need no database
describe("errors", () => {
  it("answers 401 when signed out", async () => {
    signOut();
    expect((await send("/notes")).status).toBe(401);
  });

  it("never reports a database failure as not found", async () => {
    const db = getDbClient(env);
    await db.$client.end();

    const note = await new NotesDAL(db).getNoteDetails({ publicId: "any", userId: 1 });
    expect(Utility.statusFor(note, 200)).toBe(500);
    // checkAuth would otherwise take it for a new user
    await expect(new UsersRepo(db).findUserId({ clerkId: "any" })).rejects.toThrow();
  });

  it("answers 400 with the field that broke a rule", async () => {
    signInAs(testClerkId());
    const res = await send("/notes", "POST", { note: { title: " " } });

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      isSuccess: false,
      code: Schemas.ApiErrorCodeEnum.ValidationFailed,
      issues: [{ path: "note.title", message: "Enter a title" }],
    });
  });

  it("maps a response to its status", () => {
    const { NotFound } = Schemas.ApiErrorCodeEnum;
    expect(Utility.statusFor({ isSuccess: true }, 201)).toBe(201);
    expect(Utility.statusFor({ isSuccess: false, code: NotFound }, 200)).toBe(404);
    expect(Utility.statusFor({ isSuccess: false }, 200)).toBe(500);
  });

  it("picks the primary email, not the first", () => {
    const emailAddresses = [
      { id: "a", emailAddress: "old@example.com" },
      { id: "b", emailAddress: "main@example.com" },
    ];
    expect(Utility.getPrimaryEmail({ primaryEmailAddressId: "b", emailAddresses })).toBe(
      "main@example.com",
    );
    expect(Utility.getPrimaryEmail({ primaryEmailAddressId: null, emailAddresses: [] })).toBe("");
  });
});
