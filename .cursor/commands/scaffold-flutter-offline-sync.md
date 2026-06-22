---
description: "Scaffold offline sync infrastructure — Drift tables, sync queue, background processor"
---

Scaffold or extend offline sync infrastructure in `apps/mobile` per `.cursor/rules/21-flutter-offline-sync.mdc`.

Generate or update:
1. Drift table definitions: product cache, pending bills, sync queue.
2. `SyncRepository` / `SyncProcessor` — drain queue, exponential backoff, idempotent bill upload with `clientBillId`.
3. Connectivity listener hook to trigger sync on reconnect.
4. Integration with POS bill creation — write local first, enqueue sync.
5. Owner "unsynced bills" status screen or badge (minimal MVP UI).
6. Unit test stubs for offline save and retry deduplication.

Do not implement barcode lookup, thermal print, or WhatsApp share.

Specific sync scope (e.g. bills only, products delta, both):
