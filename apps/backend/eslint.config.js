import baseConfig from "../../eslint.config.js";
import tseslint from "typescript-eslint";
import globals from "globals";
import prettier from "eslint-config-prettier";

// DEV_NOTE: Routes → Repo → DAL → DB, never skipped or reversed. Type-only imports are fine.
const layer = (folder, group, message) => ({
  files: [`src/${folder}/**/*.ts`],
  rules: {
    "@typescript-eslint/no-restricted-imports": [
      "error",
      { patterns: [{ group, message, allowTypeImports: true }] },
    ],
  },
});
const DRIZZLE = ["drizzle-orm", "drizzle-orm/**", "**/db/dbClient", "**/db/tables"];

export default tseslint.config(
  ...baseConfig,
  prettier,
  {
    files: ["**/*.ts"],
    languageOptions: {
      globals: {
        ...globals.worker,
      },
    },
    rules: {
      "no-restricted-imports": [
        "error",
        { name: "zod", message: "Zod schemas and types live in packages/schemas." },
        {
          name: "@hono/zod-openapi",
          importNames: ["z"],
          message: "Zod schemas and types live in packages/schemas.",
        },
      ],
    },
  },
  layer("routes", ["**/data-access-layer/**", ...DRIZZLE], "A route calls a Repo."),
  layer("repositories", ["**/routes/**", ...DRIZZLE], "A Repo calls a DAL."),
  layer("data-access-layer", ["**/routes/**", "**/repositories/**"], "A DAL calls only the DB."),
  {
    files: ["src/tests/**/*.ts"],
    rules: {
      "@typescript-eslint/no-empty-object-type": "off",
    },
  },
);
