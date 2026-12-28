import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

// DEV_NOTE: A Worker cannot reuse a connection across requests, so withDb creates one client per request and every
// Repo shares it. Hyperdrive pools the actual connections to Neon.
// max: 5 stays under the Workers limit of 6 concurrent outbound connections.
// fetch_types: false skips postgres.js's type-introspection round trip; we use no custom array types.
export default function getDbClient(env: Env) {
  const client = postgres(env.HYPERDRIVE.connectionString, {
    max: 5,
    fetch_types: false,
  });
  return drizzle({ client });
}

export type DbClient = ReturnType<typeof getDbClient>;

// DEV_NOTE: What a DAL method runs on: the request's client, or the transaction a Repo opened with db.transaction()
export type DbExecutor = DbClient | Parameters<Parameters<DbClient["transaction"]>[0]>[0];
