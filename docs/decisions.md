# Decisions

Why the project is the way it is, one short entry per decision. Add one with `pnpm adr:new "The decision as a sentence"`.

A changed decision gets a new entry. The old one is never edited, except its status: `(Superseded by NNNN)`.

## 0001 Every per-user table stores users.id, not the Clerk id (Accepted)

- `checkAuth` turns the Clerk id into the internal `users.id` once per request; every per-user query filters by it.
- Why: changing auth provider then touches one column instead of every table.

## 0002 A deleted row is marked, not removed (Accepted)

- Delete sets `deletedAt`, every read leaves those rows out, and a restore route clears it. The toast offers Undo.
- Why: Undo replaces "Are you sure?" dialogs, and a mistake never loses data.

## 0003 A failure carries a code only when the caller must tell it apart (Accepted)

- The DAL never throws: it answers `isSuccess: false`, with a code such as `NotFound` when there is one. `Utility.statusFor` is the only place a code becomes a status; no code means 500.
- Why: a database outage must not look like a missing row.

## 0004 The API documentation is generated from the routes (Accepted)

- Every route is a `createRoute`; the spec is public at `/openapi.json` and committed as `apps/backend/openapi.json`. A check fails when the two differ or a route is missing.
- Why: hand-written API docs go stale, and a committed spec shows every API change in review.
