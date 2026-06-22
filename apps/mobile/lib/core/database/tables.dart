import 'package:drift/drift.dart';

/// Cached product catalog for offline POS lookup.
class CachedProducts extends Table {
  TextColumn get id => text()();
  TextColumn get tenantId => text()();
  TextColumn get shopId => text()();
  TextColumn get name => text()();
  TextColumn get sku => text().nullable()();
  IntColumn get sellingPriceInPaise => integer()();
  IntColumn get gstRate => integer()();
  RealColumn get stockQty => real()();
  DateTimeColumn get updatedAt => dateTime()();

  @override
  Set<Column<Object>> get primaryKey => {id};
}

/// Pending and synced bills — offline-first POS (PRD §6).
class PendingBills extends Table {
  TextColumn get clientBillId => text()();
  TextColumn get tenantId => text()();
  TextColumn get shopId => text()();
  TextColumn get staffId => text()();
  TextColumn get billPayloadJson => text()();
  DateTimeColumn get createdAt => dateTime()();
  TextColumn get syncStatus =>
      text().withDefault(const Constant('pending'))();
  TextColumn get serverBillId => text().nullable()();
  IntColumn get retryCount => integer().withDefault(const Constant(0))();
  TextColumn get lastError => text().nullable()();
  DateTimeColumn get nextRetryAt => dateTime().nullable()();

  @override
  Set<Column<Object>> get primaryKey => {clientBillId};
}

/// Sync queue for background upload (bills first).
class SyncQueue extends Table {
  IntColumn get id => integer().autoIncrement()();
  TextColumn get operationType => text()();
  TextColumn get payloadRef => text()();
  IntColumn get priority => integer().withDefault(const Constant(0))();
  DateTimeColumn get createdAt => dateTime()();
  DateTimeColumn get nextRetryAt => dateTime().nullable()();
}

/// Key-value metadata (e.g. last product sync timestamp).
class AppMeta extends Table {
  TextColumn get key => text()();
  TextColumn get value => text()();

  @override
  Set<Column<Object>> get primaryKey => {key};
}
