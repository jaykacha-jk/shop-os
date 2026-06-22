# Shop OS

Multi-tenant SaaS for small Indian retail shops. Monorepo with NestJS API, Next.js web admin, and Flutter Android mobile app.

**Docs:** [PRD](docs/PRD-shop-management-system.md) · [Setup plan](docs/setup-plan-shop-os.md)

## Stack

| App | Path | Port |
|-----|------|------|
| API (NestJS) | `apps/api` | 3000 |
| Web (Next.js) | `apps/web` | 3001 |
| Mobile (Flutter Android) | `apps/mobile` | — |
| Shared types | `packages/shared-types` | — |

## Prerequisites

- Node.js 20+
- Docker (for PostgreSQL)
- Flutter SDK (for mobile only)

> **Note:** This repo uses **npm workspaces** at the root. `pnpm-workspace.yaml` is kept for future use if Corepack/pnpm is fixed on your machine.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Environment files
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.local.example apps/web/.env.local

Local dev uses OTP **`123456`** (`DEV_OTP` in `apps/api/.env`). Razorpay and MSG91 keys are optional — leave empty for stub OTP and dev subscription renewal.

# 3. Start Postgres
npm run db:up

# 4. Run migrations + seed (requires Postgres)
npm run db:migrate
npm run db:seed

# 5. Start API + Web (separate terminals)
npm run dev:api
npm run dev:web
```

- Web: http://localhost:3001
- API health: http://localhost:3000/health

### Auth (Phase 3)

| Endpoint | Description |
|----------|-------------|
| `POST /auth/otp` | Request OTP `{ "phone": "9000000001" }` |
| `POST /auth/verify` | Verify OTP `{ "phone", "otp": "123456" }` |
| `POST /auth/signup/otp` | OTP for new owner signup (phone must be unused) |
| `POST /auth/signup` | Create tenant + shop + 14-day trial, returns JWT |
| `GET /auth/me` | JWT checkpoint — tenantId + role |
| `GET /shops/:id` | Tenant-scoped shop lookup |
| `GET /shops` | List tenant shops |
| `PATCH /shops/:id` | Update shop profile (OWNER) |
| `GET /products` | Paginated product list |
| `POST /products` | Create product (OWNER) |
| `PATCH /products/:id` | Update product (OWNER) |
| `GET /products/sync` | Product cache delta for mobile POS |
| `POST /sales/sync` | Idempotent offline bill upload |
| `GET /sales/shift-summary` | Today's shift totals (Staff: own bills; Owner: shop) |
| `GET /suppliers` | Paginated supplier list |
| `POST /suppliers` | Create supplier (OWNER) |
| `PATCH /suppliers/:id` | Update supplier (OWNER) |
| `GET /reports/daily` | Daily sales report (OWNER only) |
| `GET /reports/dashboard` | Owner dashboard — sales, low stock, supplier dues |
| `GET /products/low-stock` | Products at or below alert threshold |
| `GET /purchases` | Paginated purchase list (OWNER) |
| `POST /purchases` | Create stock-in entry (OWNER) |
| `PATCH /purchases/:id/receive` | Mark received → updates inventory (OWNER) |
| `PATCH /purchases/:id/payment-status` | Update payable status (OWNER) |
| `POST /auth/admin/login` | Super admin email/password login |
| `GET /admin/tenants` | List tenants + subscription status (SUPER_ADMIN) |
| `PATCH /admin/tenants/:id/subscription` | Manual plan/status renewal (SUPER_ADMIN, audited) |
| `GET /admin/plans` | Subscription plans (SUPER_ADMIN) |
| `GET /admin/audit-logs` | Super-admin audit trail |
| `GET /subscription/me` | Owner subscription + grace status |
| `GET /subscription/plans` | Active plans for owner |
| `GET /subscription/payments` | Owner subscription payment history |
| `GET /subscription/payment-config` | Whether Razorpay checkout is enabled |
| `POST /subscription/checkout` | Create Razorpay order for selected plan |
| `POST /subscription/verify-payment` | Verify Razorpay payment + activate subscription |
| `POST /subscription/renew` | Dev-only simulated renewal (non-production, no Razorpay keys) |
| `POST /products/:id/adjust-stock` | Stock adjustment with audit reason (OWNER) |
| `GET /staff` | List staff + permissions (OWNER) |
| `POST /staff` | Add staff cashier (OWNER, plan limit enforced) |
| `PATCH /staff/:id` | Toggle permissions / active status (OWNER) |
| `GET /suppliers/:id/ledger` | Purchase history, payments, outstanding (OWNER; STAFF if allowed) |
| `POST /suppliers/:id/payments` | Record supplier payment (OWNER) |

**Web:** http://localhost:3001/login → Owner dashboard · http://localhost:3001/admin/login → Super Admin

**Subscription grace:** 3-day read-only window after trial/period ends (writes blocked; GET still works per PRD).

**Mobile POS:** Login → Billing. Shift summary shows today's totals from `/sales/shift-summary`. Works offline after first product cache sync. Unsynced bills badge shown until `/sales/sync` succeeds.

**Seed accounts** (after `npm run db:seed`):

| Phone | Role | OTP |
|-------|------|-----|
| 9000000001 | Owner A | 123456 |
| 9000000002 | Owner B | 123456 |
| 9000000011 | Staff A | 123456 |
| admin@shopos.local | Super Admin | admin123 |

## Mobile

```bash
npm run setup:mobile   # flutter pub get + drift codegen
npm run dev:mobile
```

Dev OTP: `123456` (override with `DEV_OTP` in `apps/api/.env`).

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev:api` | NestJS watch mode |
| `npm run dev:web` | Next.js dev server |
| `npm run dev:mobile` | Flutter run |
| `npm run db:up` | Start Postgres (Docker) |
| `npm run db:migrate` | Prisma migrate dev |
| `npm run db:seed` | Seed demo tenants |
| `npm run db:studio` | Prisma Studio |
| `npm run build:types` | Build shared TypeScript types |

## Build order

Follow `docs/setup-plan-shop-os.md` — do not skip tenant isolation before features.

1. ~~Phase 1 — Skeleton~~ ✓
2. ~~Phase 2 — Data model~~ ✓ (run `npm run db:migrate` + `db:seed`)
3. ~~Phase 3 — Auth + tenant guards~~ ✓
4. ~~Phase 4 — Products vertical slice~~ ✓
5. ~~Phase 5 — Offline POS (Flutter)~~ ✓ (local SQLite + sync queue + `/sales/sync`)
6. ~~Phase 6 — Suppliers + reports~~ ✓ (API + web + mobile shift summary)
7. ~~Phase 7 — Purchases~~ ✓ (stock-in entry, receive → inventory update)
8. ~~Phase 8 — Super Admin + subscription grace~~ ✓ (tenant list, plans, audit log, write guard)
9. ~~Phase 9 — Owner polish~~ ✓ (staff permissions UI, subscription banner)
10. ~~Phase 10 — Supplier ledger~~ ✓ (payments, outstanding balance)
11. ~~Phase 11 — Shop profile + owner subscription~~ ✓ (settings page, dev renew)
12. ~~Phase 12 — Owner dashboard~~ ✓ (sales, low stock, supplier dues)
13. ~~Phase 13 — Owner self-signup~~ ✓ (Flow A: phone OTP → trial tenant)
14. ~~Phase 14 — Razorpay checkout~~ ✓ (order + verify; dev renew fallback)
15. ~~Phase 15 — MVP polish (PRD §4.2.3/§4.2.9)~~ ✓ (plan usage, payment history, stock adjust, renewal reminders)
