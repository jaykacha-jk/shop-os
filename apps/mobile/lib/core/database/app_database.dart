import 'dart:io';

import 'package:drift/drift.dart';
import 'package:drift/native.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

import 'tables.dart';

part 'app_database.g.dart';

@DriftDatabase(tables: [CachedProducts, PendingBills, SyncQueue, AppMeta])
class AppDatabase extends _$AppDatabase {
  AppDatabase([QueryExecutor? executor]) : super(executor ?? _openConnection());

  @override
  int get schemaVersion => 1;

  static LazyDatabase _openConnection() {
    return LazyDatabase(() async {
      final dir = await getApplicationDocumentsDirectory();
      final file = File(p.join(dir.path, 'shop_os.sqlite'));
      return NativeDatabase(file);
    });
  }

  Future<String?> getMeta(String key) async {
    final row =
        await (select(appMeta)..where((m) => m.key.equals(key))).getSingleOrNull();
    return row?.value;
  }

  Future<void> setMeta(String key, String value) async {
    await into(appMeta).insertOnConflictUpdate(
      AppMetaCompanion.insert(key: key, value: value),
    );
  }

  Future<int> countPendingBills() async {
    final q = select(pendingBills)
      ..where((b) => b.syncStatus.isIn(['pending', 'failed', 'syncing']));
    return q.get().then((rows) => rows.length);
  }
}
