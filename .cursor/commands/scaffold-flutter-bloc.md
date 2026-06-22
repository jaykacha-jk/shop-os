---
description: "Generate a Flutter Bloc or Cubit with states and events"
---

Generate a Bloc/Cubit for the flow I name in `apps/mobile`.

Follow `.cursor/rules/20-flutter-core.mdc`.

Generate:
1. Event + State classes (or Cubit state) using `equatable`/`freezed`.
2. Inject repository via constructor — no direct Dio/Drift access in Bloc.
3. Handle loading, success, failure states. Map `AppException` to user-facing messages.
4. For auth-aware flows, read role/tenant from `core/auth/` session.
5. Unit test stub file with at least one happy-path and one error-path test.

Use Cubit for simple flows; full Bloc when multiple event types needed.

Flow name and feature folder:
