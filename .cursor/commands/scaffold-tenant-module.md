---
description: "Scaffold a new tenant-scoped NestJS module (entity + service + controller + DTOs) following Shop OS conventions"
---

Scaffold a new NestJS module for the entity I name, following the exact pattern already established in this project (check existing modules under `apps/api/src` for the pattern if any exist yet).

Requirements for the generated module:
1. Module, controller, service, and DTOs (create/update/response) for the entity.
2. Every service method that queries or mutates the entity must accept/derive `tenantId` from the authenticated request context and filter/scope by it — never accept tenantId from the request body.
3. Controller endpoints must have role guards applied per the PRD §3 permission matrix (@docs/PRD-shop-management-system.md) — ask me which roles can do what for this entity if it isn't already obvious from the PRD.
4. If the entity doesn't exist in `schema.prisma` yet, write the Prisma model first (with `tenantId` field + index, per `.cursor/rules/12-database.mdc`), generate the migration, then scaffold the module.
5. Add basic input validation (class-validator decorators on DTOs).
6. Do not implement business logic beyond basic CRUD unless I specify it — flag anything PRD-specific (e.g., stock auto-decrement on sale) as a follow-up rather than guessing the implementation.

Entity name and any specific fields:
