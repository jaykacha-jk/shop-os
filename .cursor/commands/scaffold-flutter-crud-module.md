---
description: "Scaffold a full Flutter CRUD module (list, detail, create/edit) for a tenant-scoped entity"
---

Scaffold a complete CRUD feature in `apps/mobile` for the entity I name, mirroring the NestJS module in `apps/api`.

Follow `.cursor/rules/20-flutter-core.mdc` and PRD §3 RBAC.

Generate:
1. List screen — paginated, search if applicable.
2. Detail screen (if useful for entity).
3. Create/edit form screen with validation.
4. API client, repository, Bloc/Cubit per screen or shared where sensible.
5. `go_router` routes with role guards matching the NestJS controller's `@Roles()`.
6. Use `packages/shared-types` shapes as reference for field names — map to Dart models locally.

Do not implement POS/offline sync unless this entity is Product (product cache) or Sale/Bill.

Flag PRD-specific business rules (stock adjustment logging, GST slabs) rather than guessing.

Entity name:
