import { send, signOut } from "./harness";
import { beforeAll, describe, expect, it } from "vitest";
import app from "@/app";
import OpenApiProvider from "@/providers/openApi";

// DEV_NOTE: Needs no database, so the pre-commit hook and CI run it (`openapi:check`)
interface Spec {
  paths: Record<string, Record<string, { operationId?: string; security?: unknown }>>;
}

let spec: Spec;

beforeAll(async () => {
  signOut();
  spec = await (await send("/openapi.json")).json<Spec>();
});

describe("OpenAPI spec", () => {
  it("matches the committed openapi.json (after a change: pnpm --filter backend openapi:generate)", async () => {
    await expect(`${JSON.stringify(spec, null, 2)}\n`).toMatchFileSnapshot("../../openapi.json");
  });

  it("documents every route the app serves", () => {
    const served = app.routes
      .filter((route) => route.method !== "ALL" && route.path !== "/openapi.json")
      .map(
        (route) => `${route.method.toLowerCase()} ${route.path.replaceAll(/:([^/]+)/g, "{$1}")}`,
      );
    const documented = Object.entries(spec.paths).flatMap(([path, operations]) =>
      Object.keys(operations).map((method) => `${method} ${path}`),
    );
    expect(documented.sort()).toEqual([...new Set(served)].sort());
  });

  // DEV_NOTE: A route that is public on purpose (a webhook) is named here, so leaving out sign-in is always a choice
  it("gives every operation a unique id and requires sign-in", () => {
    const operations = Object.values(spec.paths).flatMap((path) => Object.values(path));
    const ids = operations.map((operation) => operation.operationId);

    expect(ids).not.toContain(undefined);
    expect(new Set(ids).size).toBe(ids.length);
    for (const operation of operations) {
      expect(operation.security, operation.operationId).toEqual(OpenApiProvider.SECURITY);
    }
  });
});
