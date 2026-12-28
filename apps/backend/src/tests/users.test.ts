import { deleteTestUsers, send, signInAs, testClerkId } from "./harness";
import { afterAll, describe, expect, it } from "vitest";
import type * as Schemas from "@app/schemas";

const USER = testClerkId();

afterAll(() => deleteTestUsers([USER]));

describe("users", () => {
  it("creates the user on the first request, with the primary email", async () => {
    signInAs(USER);
    const res = await send("/users/me");
    const { user } = await res.json<Schemas.GetUserDetailsApiResponse>();

    expect(res.status).toBe(200);
    expect(user).toMatchObject({ clerkId: USER, email: `${USER}@example.com` });
    expect(user).not.toHaveProperty("id");
  });

  it("syncs the same user again instead of making a second one", async () => {
    signInAs(USER);
    const before = await (await send("/users/me")).json<Schemas.GetUserDetailsApiResponse>();
    const res = await send("/users/clerk-sync", "POST");
    const after = await res.json<Schemas.SyncClerkUserApiResponse>();

    expect(res.status).toBe(200);
    expect(after.user?.publicId).toBe(before.user?.publicId);
  });
});
