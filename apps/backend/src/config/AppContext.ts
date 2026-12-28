import type { DbClient } from "@/db/dbClient";

interface AuthVariables {
  clerkUserId: string;
  clerkSessionId: string;
  // DEV_NOTE: Internal users.id, set by checkAuth. Every per-user query filters by it; never sent to a client.
  userId: number;
}

interface DbVariables {
  // DEV_NOTE: One db client per request, set by withDb; every Repo in the request shares it
  db: DbClient;
}

interface AppContext {
  Bindings: Env;
  Variables: AuthVariables & DbVariables;
}

export default AppContext;
