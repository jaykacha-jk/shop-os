---
description: "Scaffold a Flutter form screen with validation and Bloc submission"
---

Scaffold a form screen in `apps/mobile` for the entity I name.

Follow `.cursor/rules/20-flutter-core.mdc`.

Generate:
1. `Form` with validated fields matching NestJS DTO constraints (read DTOs in `apps/api`).
2. Cubit/Bloc handling submit, loading, field-level and form-level errors.
3. Appropriate keyboards for numeric/text/phone fields.
4. Localization-ready labels and error strings.
5. Role guard — only roles allowed by PRD §3 can access this form.
6. Success navigation (pop or go_router redirect) on submit.

Entity name, fields, and which roles can submit:
