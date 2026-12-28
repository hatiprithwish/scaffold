## Setup

### Rename the project (first)

Every worker name, URL and Sentry project is called `scaffold`. Rename them all at once, or the first push deploys over another project's workers. Use lowercase letters, digits and dashes:

```bash
git grep -lz scaffold | xargs -0 perl -pi -e 's/scaffold/my-app/g'
```

Then run `pnpm install` and `pnpm format`, and check that the `hatiprithwish.workers.dev` URLs match your Cloudflare subdomain.

### GitHub (deploy workflows)

Create these in both the `staging` and `production` environments (Settings → Environments).

**Secrets** (`${{ secrets.NAME }}`, credentials only):

- `CLOUDFLARE_API_TOKEN`
- `SENTRY_AUTH_TOKEN`

**Variables** (`${{ vars.NAME }}`, plain values, not secret):

- `CLOUDFLARE_ACCOUNT_ID`
- `VITE_API_URL`
- `VITE_CLERK_PUBLISHABLE_KEY`
- `VITE_SENTRY_DSN`
- `SENTRY_ORG`
- `SENTRY_PROJECT`

`VITE_SENTRY_ENVIRONMENT` is hardcoded in the workflows.

### Frontend (`apps/web`)

- Copy `.env.example` and populate the secrets. You will need to create a Sentry project for this, although you can reuse the "Project Token" (Stored in Bitwarden).
- Add secrets via `wrangler secret put <KEY_NAME>`

### Backend (`apps/backend`)

- Create a Neon project. Create a `dev` branch and a `test` branch alongside `main`
- Create a Hyperdrive config pointing at the Neon `main` branch (use the direct, non-pooled connection string):
  `pnpm --filter backend exec wrangler hyperdrive create scaffold-db --connection-string="<neon-connection-string>"`
- Replace every `REPLACE_WITH_HYPERDRIVE_ID` in `apps/backend/wrangler.jsonc` with the returned ID
- Copy `apps/backend/.env.example` to `apps/backend/.env` and fill in `DATABASE_URL` (main), `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` (dev branch, used by `wrangler dev`) and `TEST_DATABASE_URL` (test branch, used by `pnpm --filter backend test`)
- Replace every `REPLACE_WITH_CLERK_PUBLISHABLE_KEY` in `apps/backend/wrangler.jsonc` with that environment's Clerk publishable key (it is public)
- Copy `apps/backend/.dev.vars.example` to `apps/backend/.dev.vars` and fill in `CLERK_SECRET_KEY`
- Add secrets via `wrangler secret put <KEY_NAME>`
- Run migrations: `pnpm --filter backend db:migrate` (main) and `pnpm --filter backend db:migrate:test` (test branch). For the dev branch, run `db:migrate` with `DATABASE_URL` pointed at it

### Run everything

```bash
pnpm install
pnpm dev
```

---

## Tech Stack

- TanStack Start
- Zustand — Lightweight client state management
- tanstack query — Server state & data fetching
- tanstack form — Form state management
- Tailwind CSS — Utility-first CSS framework
- shadcn — Component library (Radix UI + Tailwind)
- Class Variance Authority — CSS variant utility
- clsx — Conditional CSS class utility
- tailwind-merge — Merges Tailwind classes intelligently
- tw-animate-css — Tailwind animation utilities
- @phosphor-icons/react — Icon library
- Zod — Schema validation & TypeScript types
- @clerk/tanstack-react-start — Clerk auth for TanStack Start
- sonner — Toast notification library
- @sentry/tanstackstart-react — Sentry error tracking
- Cloudflare Workers — Runtime environment
- wrangler — Cloudflare CLI tool
- Vitest — Unit & component testing
- ESLint — Linting
- TypeScript — Type system
- @vitejs/plugin-react — Vite React plugin
- eslint-plugin-react-hooks — React hooks linting
- eslint-plugin-react-x — React best practices linting
- Hono — Lightweight web framework (Cloudflare Workers compatible)
- Cloudflare Workers — Serverless runtime
- wrangler — Cloudflare CLI & local dev server
- Drizzle ORM — Type-safe ORM for PostgreSQL
- drizzle-kit — Schema generation & migration tools
- Neon — Serverless PostgreSQL
- Cloudflare Hyperdrive — Connection pooling between Workers and Neon
- postgres (postgres.js) — PostgreSQL driver used through Hyperdrive
- @hono/zod-openapi — Request validation and API documentation from the same Zod schemas (served at `/openapi.json`)
- @clerk/backend — Clerk backend SDK for token verification
- @logtape/logtape — Structured logging
- @logtape/hono — Hono integration for LogTape
- @logtape/redaction — Sensitive data redaction
- @cloudflare/vitest-pool-workers — Vitest pool for Cloudflare Workers
- typescript-eslint — TypeScript linting
- Prettier — Code formatter
- eslint-config-prettier — Disables conflicting ESLint rules
- Husky — Git hook runner
- lint-staged — Run linters on staged files
