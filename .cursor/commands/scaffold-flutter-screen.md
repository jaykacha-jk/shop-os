---
description: "Scaffold a single Flutter screen with Bloc/Cubit and routing"
---

Scaffold a Flutter screen in `apps/mobile` for the screen I name.

Follow `.cursor/rules/20-flutter-core.mdc`.

Generate:
1. Screen widget in `features/<feature>/presentation/screens/`.
2. Associated Cubit/Bloc + state classes in `presentation/bloc/`.
3. Route entry in `go_router` with appropriate role guard (PRD §3).
4. Loading, empty, and error states — use `BlocBuilder`/`BlocListener`.
5. Paginated list if displaying API data; form validation if input screen.
6. Lightweight UI for budget Android — `ListView.builder`, const widgets, no heavy animations.

If this is a POS/billing screen, stop and apply `.cursor/rules/21-flutter-offline-sync.mdc` — offline-first is mandatory.

Screen name, feature folder, and UI requirements:
