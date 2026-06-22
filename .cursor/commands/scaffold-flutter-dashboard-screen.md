---
description: "Scaffold an Owner dashboard screen with summary cards and paginated sections"
---

Scaffold an Owner dashboard screen in `apps/mobile` for the metrics I name.

Follow `.cursor/rules/20-flutter-core.mdc`. PRD §4.2.8 (Reports & Dashboard) for MVP scope.

Generate:
1. Summary cards (daily/weekly sales, top products, supplier dues — only what exists in API).
2. Lazy-loaded/paginated drill-down lists — no unbounded fetches.
3. Pull-to-refresh when online; show cached data with stale indicator when offline.
4. OWNER role only — STAFF must not reach this route.
5. Lightweight layout for budget Android — avoid charts libraries unless already in project; prefer simple stat cards for MVP.

Dashboard sections and API endpoints to use:
