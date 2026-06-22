---
description: "Scaffold a Next.js page + data-fetching for a tenant-scoped feature, role-aware"
---

Build a Next.js page in `apps/web` for the feature I name, connected to its corresponding NestJS API.

Requirements:
1. Page must check the logged-in user's role (from session/auth context) and only render UI/data appropriate to that role — refer to the PRD §3 permission matrix (@docs/PRD-shop-management-system.md) for what STAFF vs OWNER should see.
2. Fetch data from the real API endpoint — don't mock data unless I explicitly say this is a UI-only/prototype pass.
3. Use shared types from `packages/shared-types` for the API response shape; if the type doesn't exist yet, add it there rather than defining it locally in the component.
4. Keep the UI lightweight per `.cursor/rules/11-web.mdc` — paginate lists, avoid heavy client bundles, assume a budget Android device and patchy connectivity.
5. If this is the POS/billing page specifically, stop and flag it — that page needs the offline-sync architecture decided first (PRD §6, setup plan Phase 5) before building the UI, don't build it as if it's a normal CRUD page.

Feature and any specific UI requirements:
