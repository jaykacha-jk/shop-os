# Product Requirements Document
## Multi-Tenant Small Business Management Platform (Shop OS)

**Version:** 1.0
**Status:** Draft for review
**Owner:** [Your name]
**Last updated:** June 19, 2026

---

## 1. Background & Problem Statement

Small shop owners in India — pan parlours, general/kirana stores, medical stores, hardware shops — currently run their business on paper registers (*khata*), WhatsApp messages to suppliers, and memory. This causes:

- No visibility into which products are actually profitable
- Stock-outs and overstock because nobody tracks reorder points
- Disputes with suppliers over what was ordered/delivered/paid
- No record of staff-handled cash transactions (shrinkage risk)
- Owners running 2-3 shops can't see combined performance
- Tax filing (GST) is a manual, error-prone exercise done once a quarter in a panic

Existing solutions (Vyapar, myBillBook, RetailCore) solve **single-shop billing + GST** well, but this product's differentiator is being explicitly **multi-tenant from day one** — a platform a small SaaS operator (the "super admin") can sell to many independent shop owners, where each owner can run multiple shop types under one login, with role-based access for their staff.

**This PRD treats it as a real SaaS product with three distinct user types, not just a billing app.**

---

## 2. Goals

### Business goals
- Launch a subscription SaaS product sellable to small retail businesses (general stores, pan shops, and similar) in regional/semi-urban India
- Reach profitability through tiered monthly/yearly subscriptions
- Build a platform generic enough to onboard new shop "types" (pan shop, general store, stationery, medical store) without rebuilding core logic

### User goals
- **Owner:** Replace the paper register. See stock, sales, supplier dues, and staff activity in one place, from phone or desktop.
- **Cashier/staff:** Bill a customer in under 15 seconds, even with patchy internet.
- **Super admin:** Onboard new shop owners, manage their subscriptions, monitor platform health, and support them — without touching any single shop's data unnecessarily.

### Non-goals (explicitly out of scope for v1)
- Multi-warehouse / large-format retail (chains, supermarkets)
- B2B wholesale distribution workflows
- Full accounting suite (ledgers, balance sheets, P&L) — only what's needed to run a shop day-to-day
- E-commerce / online storefront integration
- Manufacturing or recipe-based inventory (e.g., restaurant BOM costing)

---

## 3. User Roles & Hierarchy

```
SUPER ADMIN (platform owner — you)
   │
   ├── manages → Owners (tenants)
   ├── manages → Subscription Plans
   ├── manages → Platform-wide settings, support tickets, broadcast announcements
   │
   ▼
OWNER (tenant — e.g., owns 1+ shops)
   │
   ├── manages → Shop(s) profile & settings
   ├── manages → Staff/Cashiers (invite, assign role, revoke access)
   ├── manages → Suppliers
   ├── manages → Products & Inventory
   ├── manages → Purchases (stock-in from suppliers)
   ├── manages → Own Subscription (upgrade/downgrade/renew)
   ├── views   → Reports across all their shops
   │
   ▼
STAFF / CASHIER (shop-level, invited by Owner)
   │
   ├── creates → Bills / Sales (POS)
   ├── views   → Product stock (read-only or limited edit, owner-configurable)
   ├── views   → Their own shift/sales summary
   └── cannot  → see supplier costs, other staff's data, subscription/billing info
```

### Role permission matrix

| Capability | Super Admin | Owner | Staff/Cashier |
|---|---|---|---|
| Create/suspend tenant accounts | ✅ | ❌ | ❌ |
| Manage subscription plans (create/edit pricing) | ✅ | ❌ | ❌ |
| Subscribe/renew/upgrade own plan | ❌ | ✅ | ❌ |
| Add/edit shop profile | ❌ | ✅ | ❌ |
| Add/manage staff accounts | ❌ | ✅ | ❌ |
| Add/manage suppliers | ❌ | ✅ | View only (optional, owner toggle) |
| Add/edit products & pricing | ❌ | ✅ | View only (optional, owner toggle) |
| Record purchases (stock-in) | ❌ | ✅ | ❌ (or owner can delegate) |
| Create bills / POS sales | ❌ | ✅ | ✅ |
| View own shop reports | ❌ | ✅ | Limited (own shift only) |
| View cost price / margins | ❌ | ✅ | ❌ |
| Impersonate tenant for support | ✅ (logged, audited) | ❌ | ❌ |

**Suggestion:** Make the Staff permission toggles (view stock, view supplier info) **configurable per-owner**, since a one-person pan shop owner might want their single helper to do almost everything, while a general store owner with 3 cashiers wants tight restriction. Don't hardcode this.

---

## 4. Core Modules

### 4.1 Super Admin Module
- **Tenant management:** list, search, filter shop owners; view their plan, status (active/trial/expired/suspended), shop count
- **Subscription plan management:** create plans (name, price, billing cycle, feature limits — e.g., max staff, max products, max shops), edit/retire plans
- **Billing oversight:** view payment history, failed payments, upcoming renewals across all tenants
- **Support tools:** view (not edit) a tenant's data for troubleshooting, with mandatory audit logging of every access
- **Platform health dashboard:** active tenants, churn rate, MRR, signups this month, support ticket queue
- **Announcements:** push a banner/notification to all or segmented owners (e.g., "new feature," "maintenance window")
- **Audit log:** every super-admin action against tenant data is logged with timestamp, admin ID, reason

### 4.2 Owner Module

**4.2.1 Shop Profile**
- Shop name, type (general store / pan shop / medical / stationery / custom), address, GSTIN (optional), logo, default invoice template

**4.2.2 Supplier Management**
- Add supplier (name, phone, GSTIN, address, payment terms)
- Track supplier-wise purchase history and outstanding payable balance
- Record payments made to supplier (partial/full), see running ledger

**4.2.3 Product & Inventory Management**
- Add product: name, category, SKU/barcode, unit (piece/kg/litre/box), cost price, selling price, GST slab (0/5/12/18/28%), current stock, low-stock threshold
- Bulk import via CSV/Excel for shops with large catalogs (general stores)
- Barcode scan support (via phone camera or USB scanner) for fast lookup
- Stock adjustment log (manual correction, damage, expiry — with reason code, mandatory for audit trail)
- **Low-stock alerts** — push notification when stock falls below threshold

**4.2.4 Purchase Management (stock-in)**
- Create purchase order/entry against a supplier: line items, quantities, cost price
- Mark as received → auto-updates inventory
- Track payment status per purchase (paid/partial/unpaid) → feeds supplier ledger

**4.2.5 Billing / POS (Sales)**
- Fast item search (name, barcode, or category browse) — **this is the highest-frequency action in the whole app and must be optimized above all else**
- Cart-style bill building, quantity adjust, discount (item-level and bill-level)
- Payment methods: cash, UPI, card, split payment, "on credit" (customer ledger)
- Print/share receipt (thermal printer support + WhatsApp/SMS share of PDF receipt)
- Hold/resume a bill (useful when a customer steps out mid-purchase)
- **Must work offline**, queue and sync when connectivity returns (see §6, this is non-negotiable per real-world conditions in semi-urban/rural India)

**4.2.6 Customer Ledger (credit/khata)**
- Many small shops extend informal credit to regular customers — this is a real, common workflow, not optional
- Track customer name, phone, running balance, payment history
- Send payment reminder via SMS/WhatsApp

**4.2.7 Staff Management**
- Invite staff via phone number/OTP
- Assign permissions (see matrix in §3)
- View staff-wise sales performance (for owner's own insight, not staff-visible by default)

**4.2.8 Reports & Dashboard**
- Daily/weekly/monthly sales summary
- Best-selling / slow-moving products
- Profit margin report (cost vs. selling price)
- Supplier dues outstanding
- Customer credit outstanding
- GST summary report (tax collected, slab-wise breakup) — exportable for accountant/CA use

**4.2.9 Subscription Management**
- View current plan, usage against limits (e.g., "8/10 staff used")
- Upgrade/downgrade, payment history, invoice download
- Renewal reminders (in-app + SMS/email) before expiry

### 4.3 Staff/Cashier Module
- Login (phone + OTP, no separate password to manage/forget)
- POS billing screen only (scoped by owner's permission settings)
- Own shift summary: total bills, total sales amount, cash vs. digital breakdown
- Cannot access supplier, purchase, subscription, or other staff's data

---

## 5. Key User Flows

### Flow A: Super admin onboards a new shop owner (or owner self-signs-up)
1. Owner signs up (phone/OTP or email) → selects shop type → selects subscription plan (or starts free trial)
2. System provisions tenant workspace
3. Owner completes shop profile, adds first products (manual or CSV import)
4. Owner invites staff (optional)
5. Owner is ready to bill

### Flow B: Daily billing (cashier)
1. Cashier logs in (phone + OTP)
2. Searches/scans product → adds to cart → repeats
3. Applies discount if needed → selects payment method → completes sale
4. Receipt auto-prints (if printer connected) or shared via WhatsApp
5. Stock auto-decrements; if now below threshold, owner gets notified (not cashier)

### Flow C: Stock replenishment
1. Owner notices low-stock alert (or proactively reviews stock report)
2. Creates purchase entry against a supplier, enters items/quantities/cost
3. Marks received → stock updates
4. Records payment (full/partial) → supplier ledger updates

### Flow D: Owner reviews business health (weekly)
1. Owner opens dashboard → sees sales trend, top products, supplier dues, customer credit outstanding
2. Drills into GST report before quarterly filing → exports for CA

### Flow E: Subscription renewal
1. System sends reminder 7 days and 1 day before expiry
2. On expiry: grace period (read-only access, e.g., 3 days) before full lockout — **never delete data on non-payment**
3. Owner renews → full access restored instantly

---

## 6. Critical Non-Functional Requirements

This is the section most generic SaaS PRDs skip, and it's where this product will actually succeed or fail in the real world.

| Requirement | Why it matters here |
|---|---|
| **Offline-first billing** | Internet in semi-urban/rural Indian shops is unreliable. POS must function fully offline (local cache of product/price data) and sync sales to server when connection returns. This is the single most important technical requirement — if billing breaks when wifi drops, the product fails on day one. |
| **Low-end device performance** | Many shop owners use budget Android phones (2-4GB RAM). The app must stay light — avoid heavy animations, lazy-load reports, paginate everything. |
| **Multi-language UI** | Hindi/regional language support is not a "nice to have" for this audience — many owners are more comfortable in their native language than English. Plan for i18n from the data-model level, not bolted on later. |
| **Data isolation between tenants** | Strict tenant-scoping at the database query level (not just UI-level filtering) — one shop owner must never be able to see another's data, even via API manipulation. This needs to be enforced server-side on every query. |
| **Fast POS interaction** | Target: complete a 3-item sale in under 20 seconds including search. Benchmark every release against this. |
| **Audit trail** | Every stock adjustment, price change, and super-admin access to tenant data must be logged with who/when/why. Small business owners will dispute "who changed this price" — this protects everyone, including you. |
| **Graceful degradation, not data loss, on subscription lapse** | Never lock an owner out of *viewing* their own historical data, even if they stop paying. Losing access to past records (needed for their own tax records) is a trust-destroying move. |

---

## 7. Data Model (high-level entities)

```
Tenant (Owner)
 ├── Shop (1-to-many: an owner can have multiple shops)
 │     ├── Staff (linked to shop, with permission flags)
 │     ├── Product (linked to shop)
 │     │     └── StockAdjustmentLog
 │     ├── Supplier (linked to shop)
 │     │     └── SupplierLedgerEntry
 │     ├── Purchase (linked to supplier + shop)
 │     │     └── PurchaseLineItem
 │     ├── Sale/Bill (linked to shop + staff who created it)
 │     │     └── BillLineItem
 │     └── Customer (linked to shop)
 │           └── CustomerLedgerEntry (credit/khata)
 └── Subscription (linked to tenant, not shop — one subscription can cover multiple shops depending on plan)

SuperAdmin
 └── AuditLog (super-admin actions on any tenant)

SubscriptionPlan (name, price, billing cycle, feature limits)
```

**Suggestion:** Model `Subscription` at the **Tenant** level, not per-shop, with plans differentiated by "number of shops included" (e.g., Starter = 1 shop, Growth = up to 3 shops). This matches how owners with multiple shops actually think about paying for one product, not N separate subscriptions.

---

## 8. Suggested Tech Stack (matching "few weeks to MVP, web + mobile" constraint)

| Layer | Suggestion | Why |
|---|---|---|
| Frontend (web) | React / Next.js | Fast to build, large ecosystem, good for dashboards |
| Mobile | React Native (or Flutter) | Single codebase for owner + staff apps; React Native if team already knows React |
| Backend | Node.js (NestJS) or Python (FastAPI/Django) | Either works; NestJS gives clean multi-tenant module structure out of the box |
| Database | PostgreSQL | Strong support for row-level security — useful for enforcing tenant data isolation at the DB layer, not just app layer |
| Offline sync | Local SQLite/WatermelonDB on device + background sync queue | Required for offline-first POS (see §6) |
| Auth | Phone OTP (via Twilio/MSG91 or similar India-friendly SMS provider) | Matches target user comfort — avoid password-based auth for staff |
| Hosting | Any major cloud (AWS/GCP) with a region close to India (ap-south-1) | Latency matters for a near-real-time POS experience |

---

## 9. Subscription & Monetization Suggestion

A 3-tier model fits this market well:

| Tier | Target | Suggested limits |
|---|---|---|
| **Starter** | Single shop, owner + 1 staff | 1 shop, 2 staff, up to ~500 products, basic reports |
| **Growth** | Owner with 2-3 shops or bigger single shop | Up to 3 shops, 5 staff/shop, unlimited products, full reports + GST export |
| **Pro** | Multi-shop owner, wants priority support | Unlimited shops/staff, advanced reports, priority WhatsApp/phone support |

**Suggestion:** Offer a **14-day full-feature free trial**, not a permanently limited free tier. Free tiers in this market tend to attract users who never convert; a time-boxed trial with no credit card required (matching what competitor Accountune does) tends to convert better and is cheap to support.

---

## 10. MVP Scope (what to actually build first)

To keep this shippable, the true v1 MVP should be:

1. Super admin: tenant list, plan management, basic audit log (skip the full analytics dashboard for v1)
2. Owner: shop setup, product management, supplier management, purchase entry, **POS billing (offline-capable)**, basic sales report
3. Staff: OTP login, POS billing only
4. Subscription: manual/simple payment integration (Razorpay is the standard India choice), plan upgrade/downgrade, grace period logic

**Defer to v2:** customer credit ledger, multi-language UI, barcode hardware integration, WhatsApp receipt sharing, advanced analytics, multi-shop reporting rollups. These all matter, but POS + inventory + supplier basics is the product's spine — everything else is muscle you add once the spine works.

---

## 11. Open Questions / Risks

- **Payment gateway for subscriptions:** Razorpay/PayU are standard for Indian SaaS billing — needs a decision before subscription module build starts.
- **Printer compatibility:** Thermal printer integration varies a lot by hardware brand/model — needs early hardware testing, not just software assumptions.
- **GST complexity creep:** GST rules and slabs can change; don't hardcode tax logic — make it a configurable, updatable table, not constants in code.
- **Support model:** Who handles a shop owner's "my bill didn't sync" call at 9pm on a Saturday? This is a real operational question for a small-business SaaS, not just a feature question — plan support staffing, not just software.
- **Competitive pressure:** Vyapar, myBillBook, RetailCore are entrenched and cheap (₹799-2,599/year). Differentiation likely needs to come from either a specific underserved shop-type (pan parlour-specific workflows aren't well served by general retail tools) or genuinely better offline reliability and UX, not feature parity.

---

## 12. Suggestions Summary (key recommendations beyond the base ask)

1. **Make staff permissions owner-configurable**, not fixed — shop sizes and trust levels vary too much for one-size-fits-all.
2. **Treat offline billing as a P0 requirement**, not a stretch goal — this is the difference between the product working and not working in its real target environment.
3. **Model subscriptions at the tenant level**, supporting multiple shops per plan, matching how multi-shop owners actually think about paying.
4. **Never hard-lock data on subscription lapse** — read-only grace access preserves trust and reduces support disputes.
5. **Build a customer credit/khata ledger** — informal credit is a real, common small-shop workflow; ignoring it would miss a core use case for this audience.
6. **Start with a time-boxed free trial, not a permanent free tier**, for healthier conversion economics.
7. **Differentiate by shop-type-specific workflows** (e.g., pan shop SKU patterns differ a lot from general store SKU patterns) rather than competing head-on with entrenched generic billing tools on price alone.
