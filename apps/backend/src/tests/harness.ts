import { env, createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { vi } from "vitest";
import { inArray } from "drizzle-orm";
import getDbClient, { type DbClient } from "@/db/dbClient";
import { notes, users } from "@/db/tables";
import worker from "../index";

// DEV_NOTE: What every backend test file imports first: Clerk and the logger mocked, requests sent through the real
// worker to the real test database. Each file makes its own users with testClerkId() and removes them in afterAll with
// deleteTestUsers(), so files never see each other's rows.
declare module "cloudflare:test" {
  interface ProvidedEnv extends Env {}
}

const { mockAuthenticateRequest, mockGetUser } = vi.hoisted(() => ({
  mockAuthenticateRequest: vi.fn(),
  mockGetUser: vi.fn(),
}));

// Real token verification needs the network and valid keys
vi.mock("@/providers/clerk", () => ({
  default: {
    getClerkClient: () => ({
      authenticateRequest: mockAuthenticateRequest,
      users: { getUser: mockGetUser },
    }),
  },
}));

vi.mock("@/providers/logger", () => ({
  default: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  configureLogger: vi.fn().mockResolvedValue(undefined),
  disposeLogger: vi.fn().mockResolvedValue(undefined),
  withRequestContext: vi.fn().mockImplementation((_id, next) => next()),
}));

export const testClerkId = () => `user_test_${crypto.randomUUID()}`;

export function signInAs(clerkId: string) {
  mockAuthenticateRequest.mockResolvedValue({
    isSignedIn: true,
    reason: null,
    toAuth: () => ({ userId: clerkId, sessionId: `sess_${clerkId}` }),
  });
  mockGetUser.mockResolvedValue({
    primaryEmailAddressId: "primary",
    emailAddresses: [
      { id: "old", emailAddress: `old-${clerkId}@example.com` },
      { id: "primary", emailAddress: `${clerkId}@example.com` },
    ],
  });
}

export function signOut() {
  mockAuthenticateRequest.mockResolvedValue({ isSignedIn: false, reason: "no-token" });
}

export async function send(path: string, method = "GET", body?: unknown) {
  const ctx = createExecutionContext();
  const res = await worker.fetch(
    new Request(`http://localhost${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    env,
    ctx,
  );
  await waitOnExecutionContext(ctx);
  return res;
}

export async function withTestDb<T>(fn: (db: DbClient) => Promise<T>) {
  const db = getDbClient(env);
  try {
    return await fn(db);
  } finally {
    await db.$client.end();
  }
}

// DEV_NOTE: A new per-user table is deleted here too, before users
export async function deleteTestUsers(clerkIds: string[]) {
  await withTestDb(async (db) => {
    const ids = db.select({ id: users.id }).from(users).where(inArray(users.clerkId, clerkIds));
    await db.delete(notes).where(inArray(notes.userId, ids));
    await db.delete(users).where(inArray(users.clerkId, clerkIds));
  });
}
