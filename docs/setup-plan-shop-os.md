# Shop OS — Build Setup Plan (Solo Dev, Cursor)

**Stack:** Next.js (web) + NestJS (api) + Flutter Android (mobile) + PostgreSQL
**Companion to:** `PRD-shop-management-system.md`
**Goal of this doc:** the concrete, ordered first steps to go from PRD → working skeleton → first real feature, without painful rework later.

---

## Why order matters here

The riskiest mistake at this stage isn't writing bad code — it's building UI or features on top of a data model that's wrong, especially the multi-tenancy structure. That's expensive to unwind once real data exists. So: **decisions → data model → backend core → auth → first vertical feature → UI**, in that order. Don't reorder this for a multi-tenant SaaS.

---

## Phase 0 — Lock decisions before writing code

These are cheap today, expensive after you have data in a real database.

| Decision | Choice | Why |
|---|---|---|
| Repo structure | **Monorepo** (`apps/web`, `apps/api`, `apps/mobile`, `packages/shared-types`) | Solo dev, less context-switching in Cursor; shared TS types for web + api; Flutter mobile for Owner/Staff |
| Multi-tenancy strategy | **Shared database, `tenant_id` column on every tenant-scoped table** | Schema-per-tenant is overkill for solo MVP; shared DB + tenant_id is simplest and scales fine for your stage |
| Package manager | **pnpm** with workspaces | Lighter and faster than npm for monorepos |
| Auth (initial) | **Email/password or simple OTP stub for local dev**, real SMS provider (e.g., MSG91) wired in later | Don't block week 1 on SMS provider approval/KYC; build the auth interface so the provider is swappable |
| Local Postgres | **Docker Compose**, not a native install | Matches production environment, trivial to reset/wipe during early schema churn |
| Mobile | **Flutter Android only** (`apps/mobile`) | Owner + Staff in one app with role-based routing; offline-first POS (PRD §6). No iOS, no Flutter Web for v1. |

**Do not proceed past this section until these six rows are actually decided**, even if the decision is "default as written above."

---

## Phase 1 — Repo & project skeleton (Day 1)

1. Create the monorepo folder structure:
   ```
   shop-os/
     apps/
       api/              ← NestJS
       web/              ← Next.js (Super Admin + Owner back-office)
       mobile/           ← Flutter Android (Owner + Staff)
     packages/
       shared-types/     ← TypeScript types shared between api & web
     docker-compose.yml
     pnpm-workspace.yaml
     package.json
   ```
2. Scaffold NestJS: `cd apps && nest new api`
3. Scaffold Next.js: `cd apps && npx create-next-app@latest web`
4. Scaffold Flutter Android: `cd apps && flutter create --platforms=android mobile` then apply Shop OS structure per `.cursor/rules/20-flutter-core.mdc` (or use the pre-scaffolded `apps/mobile` skeleton in this repo).
5. Set up `pnpm-workspace.yaml` at root listing `apps/*` and `packages/*`.
6. Write `docker-compose.yml` with a single `postgres` service (pin a version, e.g. `postgres:16`), persistent volume, exposed on `5432`.
7. **Checkpoint:** `npm install` at root works, `docker compose up` brings up Postgres, NestJS boots (`npm run dev:api`), Next.js boots (`npm run dev:web`), Flutter runs (`npm run setup:mobile` then `npm run dev:mobile`). Commit as "skeleton — runs, does nothing."

---

## Phase 2 — Data model (before any feature code)

Don't open Cursor and start building screens yet. Model the database first, from the PRD's §7 entity list.

1. Install an ORM in `apps/api` — **Prisma** is the better fit here over raw TypeORM for solo dev: faster to iterate, great migration story, good NestJS integration.
2. Write the initial `schema.prisma` covering the **core MVP entities only** (per PRD §10):
   - `Tenant` (the Owner account)
   - `Shop` (belongs to Tenant)
   - `Staff` (belongs to Shop, permission flags as per PRD §3 matrix)
   - `Product` (belongs to Shop)
   - `StockAdjustmentLog`
   - `Supplier` (belongs to Shop)
   - `Purchase` + `PurchaseLineItem`
   - `Sale`/`Bill` + `BillLineItem`
   - `Subscription` (belongs to Tenant, not Shop — per PRD §7 suggestion)
   - `SubscriptionPlan`
3. **Every tenant-scoped table gets a `tenantId` column, indexed.** This is the single most important line item in this whole document. Skipping this on even one table is how cross-tenant data leaks happen later.
4. Run the first migration (`prisma migrate dev`). **Checkpoint:** tables exist in Postgres, you can see them via `prisma studio` or `psql`.
5. Defer customer credit/khata ledger, multi-language fields, and anything in PRD §10's "defer to v2" list — don't model what you're not building yet, it just adds noise.

---

## Phase 3 — Backend core: tenant isolation & auth (before any business feature)

This is the part that's genuinely hard to retrofit, so it goes before POS/products/suppliers — even though it's less visually satisfying than building a feature.

1. **Auth module** in NestJS:
   - Implement login (start with email/password or OTP-stub, per Phase 0 decision)
   - Issue a JWT containing `userId`, `tenantId`, `role` (`SUPER_ADMIN` / `OWNER` / `STAFF`), and `shopId` if staff
2. **Tenant-scoping guard/middleware** — write this once, reuse everywhere:
   - A NestJS guard that reads `tenantId` from the JWT and makes it available to every service call
   - Every Prisma query for a tenant-scoped table **must** filter by this `tenantId` — ideally enforce this at a repository/service layer wrapper, not by remembering to add `where: { tenantId }` manually in every single query (you will forget eventually; bake it in structurally)
3. **Role guard** — a decorator/guard pair (`@Roles('OWNER')`) to gate endpoints by role, matching PRD §3's permission matrix.
4. **Checkpoint:** write one test endpoint that returns "your tenantId is X, your role is Y" after login, and manually verify two different tenants can't see each other's data even by guessing IDs in the URL.

---

## Phase 4 — First vertical feature, end-to-end

Pick **one** thin slice and build it completely (API + DB + UI) before touching anything else. Recommendation: **Product management**, because Billing/POS depends on it and it's simpler to get right first.

1. API: `POST /products`, `GET /products`, `PATCH /products/:id` — scoped to the logged-in owner's shop via the tenant guard from Phase 3
2. Web: a simple authenticated page in Next.js — login, then a product list + "add product" form
3. Mobile (optional in Phase 4): Owner product list screen in Flutter — same API, proves mobile vertical slice
4. **Checkpoint:** you can log in as a seeded test Owner, add a product, see it in the list, and confirm in Postgres directly that `tenantId`/`shopId` are set correctly on the row.

This is your proof that the whole vertical (auth → tenant scoping → DB → API → UI) actually works end-to-end. Everything after this is repeating the same pattern for Suppliers, Purchases, and then the bigger one: POS/Billing.

---

## Phase 5 — Then, and only then: POS/Billing

Per PRD §6, this is the highest-stakes feature (offline-first requirement, highest-frequency user action) — deliberately build it **after** Phase 4 proves your foundation works, not first, even though it's the "main" feature. Building it on an unproven foundation means debugging two things at once.

When you get here, use `.cursor/rules/21-flutter-offline-sync.mdc` and the `scaffold-flutter-offline-sync` command. Scope: Drift/SQLite product cache, offline bill creation, sync queue with retry and idempotent upload, conflict handling.

Mobile POS is the primary billing surface; web POS is optional and also requires offline architecture if built.

---

## Phase 1.5 — Flutter mobile skeleton (parallel with Phase 1)

Can run alongside web/api skeleton once Flutter SDK is installed.

1. `apps/mobile` with feature-first layout (`lib/core/`, `lib/features/`)
2. Dependencies: `flutter_bloc`, `dio`, `go_router`, `flutter_secure_storage`, `drift`, `connectivity_plus`
3. Auth flow UI: phone + OTP screens (stub OTP until Phase 3 API)
4. Role-based routing: OWNER → dashboard, STAFF → POS + shift summary
5. Drift table definitions for product cache and pending bills (codegen via `pnpm setup:mobile`)
6. **Checkpoint:** `pnpm dev:mobile` launches login; dev OTP `123456` → Owner home, `654321` → Staff home

---

## Order summary (don't skip ahead)

1. Lock the 6 decisions in Phase 0
2. Skeleton repo runs (Phase 1) — web, api, and mobile
3. Data model + migration exists (Phase 2)
4. Auth + tenant isolation proven with a test endpoint (Phase 3)
5. One full vertical (Products) works end-to-end (Phase 4)
6. Only then: Suppliers → Purchases → POS/Billing (Phase 5+), repeating the Phase 4 pattern each time
