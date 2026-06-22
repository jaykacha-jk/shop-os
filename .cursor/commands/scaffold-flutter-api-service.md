---
description: "Generate a Flutter Dio API service class for a NestJS resource"
---

Generate a Dio API client in `apps/mobile/lib/features/<feature>/data/api/` for the NestJS resource I name.

Follow `.cursor/rules/20-flutter-core.mdc`.

Requirements:
1. Methods mirror existing NestJS endpoints in `apps/api` — read the controller first, don't invent routes.
2. Use shared request/response models with `json_serializable` or manual fromJson.
3. Rely on core Dio interceptors for JWT and error mapping — do not duplicate auth header logic here.
4. Include pagination params on list methods.
5. For sync endpoints (sales, products delta), match the offline-sync API contract in `.cursor/rules/21-flutter-offline-sync.mdc`.

Resource/entity name:
