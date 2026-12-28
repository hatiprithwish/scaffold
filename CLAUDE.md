# Claude Instructions

> Non-negotiable. Every session.

## Principles

- **Scan before code.** Read the closest golden file below before writing anything new. Mirror its naming, imports, and folder placement. No pre-existing pattern → flag it, don't assume.
- **Ambiguity halt.** Requirement unclear or conflicts with existing architecture → stop, ask one specific question. Don't guess.
- **No stubs.** No `// TODO`, placeholders, or partial features. Every delivered feature fetches, renders, errors, and empties end-to-end.
- **Multi-file features need a plan first.** Before writing code that touches >1 file, output: files to create/modify, golden file mirrored, new packages needed (if any — ask before adding), ambiguities. Wait for confirmation.
- **One job, one form; one home per concept.** Before adding a component, table, helper or wording, search for the one that already does the job and use it. A second one → stop and ask.
- **Decisions are written down.** A choice a later session could undo by accident (a data model, a package, a pattern) gets an entry in `docs/decisions.md` (`pnpm adr:new "…"`). Read that file before changing how something works; a changed decision supersedes the old entry, never edits it.
- **Ship complete.** All files in one response, fully wired — no "you'll need to connect this yourself."

### Golden files

| Layer               | File                                                      |
| ------------------- | --------------------------------------------------------- |
| DAL                 | `apps/backend/src/data-access-layer/NotesDAL.ts`          |
| Repository          | `apps/backend/src/repositories/NotesRepo.ts`              |
| Routes              | `apps/backend/src/routes/NotesRoutes.ts`                  |
| Frontend data layer | `apps/web/src/routes/_authenticated/notes/-data.ts`       |
| Backend tests       | `apps/backend/src/tests/notes.test.ts`                    |
| Frontend page       | `apps/web/src/routes/_authenticated/notes/index.tsx`      |
| List and its states | `apps/web/src/routes/_authenticated/notes/-NotesList.tsx` |
| Shared data layer   | `apps/web/src/data/users.ts`                              |
| Dropdown            | `apps/web/src/components/AppSelect.tsx`                   |
| Date field          | `apps/web/src/components/AppDatePicker.tsx`               |
| Time field          | `apps/web/src/components/AppTimePicker.tsx`               |

## Stack

Monorepo (pnpm workspaces): `apps/web` (TanStack Start, React 19, Cloudflare Workers) · `apps/backend` (Hono, Drizzle, Neon Postgres via Cloudflare Hyperdrive) · `packages/schemas` (Zod schemas + types, source of truth for all types — never duplicate one in an app).

**Approved packages — don't introduce alternatives:** routing `@tanstack/react-router`+`react-start` · server state `@tanstack/react-query` · client state `zustand` · forms `@tanstack/react-form` (not react-hook-form) · validation `zod` v4 · UI `shadcn/ui` in `src/shadcn/ui/` + Tailwind v4 · calendar `react-day-picker` (only through shadcn's `Calendar`) · icons `@phosphor-icons/react` · auth `@clerk/tanstack-react-start` (web) / `@clerk/backend` (worker) · HTTP `hono` v4 + `@hono/zod-openapi` · ORM `drizzle-orm` + `postgres` (postgres.js, `drizzle-orm/postgres-js`) through Hyperdrive → Neon · logging `@logtape/logtape` via `AppLogger` (never `console.log`) · errors Sentry · tests Vitest + RTL.

Before using any third-party API: check the installed version in `package.json`, read its file under `llm-context/`, and use context7 if still unclear. Never code against training-data memory of a library.

## New feature checklist

1. `packages/schemas/src/<feature>/` — `<Feature>Common.ts`, `ApiRequest.ts`, `ApiResponse.ts`, `DALRequest.ts`, `DALResponse.ts` (raw rows; the Repo maps them to the `ApiResponse` shapes), `index.ts`; export from `packages/schemas/src/index.ts`. Add `LogCategory`/`LogAction` entries in `log.ts`. Status fields get the Status Enum Pattern (below).
2. `apps/backend/src/db/tables.ts` — add the table (see DB Tables below), then `pnpm --filter backend db:generate` immediately, commit the migration with the schema change.
3. `data-access-layer/<Feature>DAL.ts` → `repositories/<Feature>Repo.ts` → `routes/<Feature>Routes.ts`, mounted in `apps/backend/src/app.ts`. Test it in `apps/backend/src/tests/<feature>.test.ts` (import `./harness` first), always including that another user can't read, change or delete the row; add the table to `deleteTestUsers`. Then `pnpm --filter backend openapi:generate`, and commit the spec with the route.
4. `apps/web/src/routes/_authenticated/<feature>/` — `-data.ts`, `index.tsx`, `new/index.tsx` and `$id/index.tsx` if applicable, `-Component.tsx` co-located (prefixed `-`).

**Layers never skip or reverse:** Routes → Repo → DAL → DB (`pnpm lint` checks it).

## Done means

- `pnpm lint`, `pnpm typecheck`, `pnpm docs:check` and the tests of what you touched pass, and you say which you ran and which you couldn't.
- Every state in `docs/ux.md` is built, and you opened the screen at desktop and 375 px wide.
- What the change made unused is deleted, and any doc that names what you changed is updated.

## Conventions

- **Status Enum Pattern** (any discrete-state field): DB stores int only. Define `<Feature>StatusIntEnum`, `<Feature>StatusLabelEnum`, `<FEATURE>_STATUS_LABEL_MAP` in `<Feature>Common.ts`. DAL returns raw int; Repo maps int→label in a private `withStatusLabel`; API response always carries both `<feature>Status` (int) and `<feature>StatusLabel` (string). See `NotesCommon.ts` / `NotesRepo.ts`.
- **Public ID Pattern** (every table): `id` (autoincrement int) is internal-only — joins/FKs, never sent to or accepted from a client. `publicId` (`Utility.generatePublicId()`, unique-indexed) is client-facing — every route param, API response, and frontend reference uses it instead. DAL generates it on insert and finds rows by it; API response types structurally omit `id` (`Omit<Note, "id">`). See `NotesCommon.ts` / `NotesDAL.ts` / `NotesRoutes.ts`.
- **DB tables**: `pgTable` aliased `table`; camelCase in code, `snake_case` in DB; `id` as `t.integer().primaryKey().generatedAlwaysAsIdentity()`; timestamps as `t.timestamp({ mode: "date", withTimezone: true })`; `createdAt` notNull, `updatedAt` and `deletedAt` nullable; a per-user table has `userId` → `users.id` (never the Clerk id); index every FK; unique-index `publicId` and any other unique field.
- **DAL**: class, ctor takes the request's `db`. Every method takes `(params, tx?: DbExecutor)`, runs on `tx ?? this.db`, inits `{ isSuccess: false }`, and in its catch returns `failed(…)`; a missing row returns `notFound(…)` (`dalResponses.ts`). Every query filters by `userId` and leaves deleted rows out. On update, `undefined` leaves a field unchanged and `null` clears it.
- **Repo**: business logic lives here, not in the DAL; maps rows to API shapes. Writes that must succeed together run in one `db.transaction`, throwing `TxRollbackError` when a step fails (`apps/backend/src/tests/transactions.test.ts`).
- **Routes**: a router is `OpenApiProvider.createRouter()`; every route is a `createRoute` with a stable `operationId`, a `summary`, `security`, `checkAuth`, and its request and response schemas, so the API documentation can't miss one. Response schemas are Zod in `<Feature>ApiResponse.ts` with `.meta({ id })`; dates are ISO strings. `new <Feature>Repo(c.get("db"))`, `c.get("userId")` for the user, `Utility.statusFor(response)` for the status. A new kind of failure gets a code in `ApiErrorCodeEnum` and its case there.
- **Frontend `-data.ts`**: `Queries` class with hierarchical keys (`keys.all()` invalidates every detail). `setQueryData` on update, an Undo toast on delete, `mutateAsync` when the caller must await, `mutate` otherwise. Every mutation needs a non-empty `onError` (toast).
- **Frontend pages**: `useAuth()` at page level, every state in `docs/ux.md` (read it before any UI work), all requests through `apiClient`.
- **Routes needing user data** live under `_authenticated/` — always.
- **Form controls look like the app, never the browser.** Every control is a shadcn component (`src/shadcn/ui/`) or one of our wrappers, themed by our tokens, the same on every OS. Production SaaS, not a browser default. `pnpm lint` refuses the native ones.
  - Dropdown → `AppSelect` (`apps/web/src/components/AppSelect.tsx`; plain `options`, full width, opens under the trigger). Menus of actions stay `DropdownMenu`.
  - Date → `AppDatePicker` (Popover + shadcn `Calendar`; value `"YYYY-MM-DD"`, `""` = none; pass the server's `today`).
  - Time → `AppTimePicker` (`AppSelect` over 15-minute slots; value `"HH:mm"`).
  - Radio / checkbox → a styled `<label>` around an `sr-only` input; number → `Input type="number"` (the web stylesheet hides the OS spinner); file → a `Button` that opens an `sr-only` `<input type="file">`; confirmations → a `Dialog` or a toast.
  - No shadcn component and no wrapper for what you need → add it from shadcn (`pnpm exec shadcn add <name>` in `apps/web`) and wrap it in `apps/web/src/components/App<Name>.tsx`; ask first if it needs a new package.
- **Shared frontend data** (`apps/web/src/data/<entity>.ts`, one file per entity): queries and mutations used by more than one route or by the app shell (the signed-in user) live here, not in one route's `-data.ts`. Same shape as `-data.ts` (a `Queries` class with hierarchical keys, hooks, non-empty `onError`). A route's own data stays in its `-data.ts`.
- **Styling**: Tailwind only, shadcn used as-is or via `className` (never edit `src/shadcn/ui/`), no CSS modules.

## Hard bans

- A browser-default control: `<select>`, `<input type="date" | "time" | "datetime-local" | "month" | "week" | "color">`, a visible native checkbox / radio / file input, or `alert` / `confirm` / `prompt` (use `AppSelect`, `AppDatePicker`, `AppTimePicker`, a `Dialog`, a toast)
- `console.log`, `any`, `@ts-ignore`/`as any` as a fix
- Types or Zod schemas defined outside `packages/schemas`
- Skipping a layer, or an authenticated route outside `_authenticated/`
- A client-supplied `id`, or an internal `id` in any response/param — `publicId` only
- A colour outside the theme tokens
- Installing a package without asking, or one with a native browser API equivalent
- Disabling an ESLint rule inline without asking
- A schema change without immediately running `db:generate`, or a route change without `openapi:generate`
- A mutation with an absent or empty `onError`
- `npm`/`yarn` — `pnpm` always

## Commands

```bash
pnpm dev                          # run all apps
pnpm lint                         # eslint, every package (pre-commit)
pnpm typecheck                    # tsc --noEmit, every package (pre-commit)
pnpm docs:check                   # docs name only paths and scripts that exist (pre-commit)
pnpm adr:new "<decision>"         # add an entry to docs/decisions.md
pnpm --filter web dev
pnpm --filter backend dev
pnpm --filter backend secret:put <NAME> --env staging  # set a Worker secret from anywhere in the repo (wrangler needs apps/backend)
pnpm --filter web test
pnpm --filter backend test            # needs TEST_DATABASE_URL in apps/backend/.env
pnpm --filter backend db:generate --name <change> # generate migration after schema change
pnpm --filter backend db:migrate      # apply migrations to DATABASE_URL (Neon)
pnpm --filter backend openapi:generate # rewrite apps/backend/openapi.json after a route or schema change
pnpm --filter backend db:migrate:test # apply migrations to TEST_DATABASE_URL (Neon test branch)
```

---

> Scan. Verify. Plan. Implement completely. The repo is the source of truth over training memory.
