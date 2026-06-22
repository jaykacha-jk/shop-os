---
description: "Scaffold a Flutter feature module shell (folders, barrel exports, DI registration)"
---

Scaffold the folder shell for a Flutter module in `apps/mobile/lib/features/<name>/`.

Follow `.cursor/rules/20-flutter-core.mdc`.

Create:
1. `data/`, `domain/`, `presentation/` subfolders with `.gitkeep` or barrel files.
2. Empty repository interface + impl stubs.
3. Module registration hook (e.g. `get_it` or manual provider list in `core/di/` if the project uses DI).
4. Placeholder route in `go_router`.

Do not implement business logic — structure only. Flag PRD-specific requirements I should implement next.

Module name:
