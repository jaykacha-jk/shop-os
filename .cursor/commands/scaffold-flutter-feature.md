---
description: "Scaffold a complete Flutter feature module (data/domain/presentation) in apps/mobile"
---

Scaffold a new Flutter feature in `apps/mobile/lib/features/` for the feature I name.

Follow `.cursor/rules/20-flutter-core.mdc` and PRD §3 RBAC.

Structure to generate:
```
features/<feature_name>/
  data/
    api/<feature>_api.dart
    repositories/<feature>_repository_impl.dart
  domain/
    entities/
    repositories/<feature>_repository.dart
  presentation/
    bloc/   (or cubit/)
    screens/
    widgets/
```

Requirements:
1. Repository interface in domain, implementation in data using Dio API client.
2. Bloc/Cubit for async state; no business logic in widgets.
3. Register routes in `go_router` with role guards (OWNER vs STAFF per PRD §3).
4. If feature touches POS or bills, also read `.cursor/rules/21-flutter-offline-sync.mdc` and wire local Drift tables + sync queue.
5. All user-facing strings in a strings/localization-ready form.
6. Do not add barcode, camera, printer, or iOS/Web code.

Feature name and specific requirements:
