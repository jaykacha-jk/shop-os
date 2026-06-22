---
description: "Generate Flutter repository interface and implementation"
---

Generate a repository layer for the entity I name in `apps/mobile`.

Follow `.cursor/rules/20-flutter-core.mdc`.

Generate:
1. Abstract repository in `features/<feature>/domain/repositories/`.
2. Implementation in `features/<feature>/data/repositories/` injecting API client and local Drift database (if applicable).
3. Methods return domain entities, not DTOs.
4. For read-heavy data (products): local-first read, background refresh when online.
5. For writes (bills): local write + sync queue enqueue per `.cursor/rules/21-flutter-offline-sync.mdc` when offline-capable.

Entity name and whether it needs offline support:
