---
paths:
  - "api/src/prisma/**"
  - "api/migrations/**"
  - "api/src/**/*.repository.ts"
  - "api/src/**/*.repository/**"
  - "api/src/temporal*.ts"
---

# API database (Prisma 8 — not the classic Prisma Client API)

- Its docs ship in the package: `api/node_modules/@prisma/orm-postgres/skills/prisma-8/` (`SKILL.md`, `references/queries-postgres.md`, `migrations.md`, …). Read those instead of guessing from classic Prisma.
- Schema: `src/prisma/contract.prisma`. After editing it, `yarn --cwd api contract:emit` regenerates `contract.json`/`contract.d.ts`; plan a migration with `yarn --cwd api prisma migration plan` (packages land in `api/migrations/app/`), then apply with `yarn --cwd api db:dev:migrate` / `yarn --cwd api db:test:migrate`. `prisma-delete.sh` drops and re-inits both databases.
- A migration with a hand-written data transform can be written and re-emitted with `node migration.ts` (self-emit). The generated `migration.ts` imports `…/contract'` without a suffix; `tsc` reports it (TS2835), and the fix is `…/contract.js'` (nodenext).
- **Upgrading Prisma:** follow `skills/prisma-8/references/upgrade-app.md` and run its per-step scripts from a copy outside `node_modules` (Node won't strip types there). Afterwards `contract:emit`, `prisma migration plan`, and `prisma db sign` each database (`--db <url>`; pass `--contract` if the schema also changed).
- Queries use the fluent ORM on `db.orm.public.<Model>` (`.where(c => c.field.eq(x))`, `.include`, `.select`, `.upsert`, `.first()`, `.all()`; combinators like `and` from `@prisma/orm-postgres/orm-client`).
- Idioms in use:
  - `createAndCount(rows, { onConflict: "skip", conflictOn: [...] })` for insert-if-absent (Postgres `ON CONFLICT DO NOTHING`). It returns how many rows were inserted, so 0 means the row already existed.
  - `.where(...).updateAndCount(...)` for guarded state changes. It returns how many rows changed: 1 means this call made the change, 0 means another caller already did or the condition didn't match. The condition is part of the `UPDATE` itself, so it's safe against races.
  - `.where(...).updateFirst(...)` only for unconditional writes: it returns the row or `null`, but it reads the row first and then updates it by id alone, so two callers can both pass a condition.
  - A write needs a filter. To change or delete every row on purpose, write `.where(all())` (`all` from `@prisma/orm-postgres/orm-client`): an empty `.where({})` throws `ORM.WHERE_MISSING`.
  - Detect a conflict from the count that `createAndCount` or `updateAndCount` returns, and let every other driver error reach the global error filter.
- Timestamps are `Temporal.Instant` (`temporal-polyfill`, the same polyfill `web/` uses), not `Date`; lint rejects `Date.now()` and `new Date()` without an argument in `api/src` outside tests. The API only emits UTC instants ending in `Z`. The generated contract types name `Temporal` from the `temporal-spec` package, which `temporal-polyfill` shares, so a polyfill with other types (such as `@js-temporal/polyfill`) does not type-check against them. [temporal.ts](../../api/src/temporal.ts) sets the global `Temporal` to `temporal-polyfill` (first import in `main.ts` and the test setup), so the ORM, the app and the tests share one implementation. Which clock to compare against database times is in [api/CLAUDE.md](../../api/CLAUDE.md) *Clock*.
- Applied migrations are history: `db migrate` runs the SQL in their `ops.json`, never the `migration.ts`. When a later contract makes an old `migration.ts` a type error, mark the call with `// @ts-expect-error <why>` and leave the call and the snapshot as they are.
- Newer repositories (checkout, payments, email, enrollments) take a `scope: DbScope` (from `types.ts`) as their first argument — either `prisma.db` or the `tx` from `prisma.db.transaction(async (tx) => …)` — so the service owns the transaction and several repositories can write atomically (rules for services: [api/CLAUDE.md](../../api/CLAUDE.md) *Transactions*).
