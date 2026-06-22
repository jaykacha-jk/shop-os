import 'dart:convert';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:dio/dio.dart';
import 'package:drift/drift.dart';
import 'package:logger/logger.dart';

import '../database/app_database.dart';

/// Drains the sync queue and uploads pending bills to POST /sales/sync.
class BillSyncProcessor {
  BillSyncProcessor({
    required AppDatabase db,
    required Dio dio,
    Logger? logger,
  })  : _db = db,
        _dio = dio,
        _logger = logger ?? Logger();

  final AppDatabase _db;
  final Dio _dio;
  final Logger _logger;

  static const _maxRetries = 10;
  static const _backoffSeconds = [5, 30, 120, 600];

  Future<void> onConnectivityRestored() => processQueue();

  Future<void> processQueue() async {
    final connectivity = await Connectivity().checkConnectivity();
    if (connectivity.contains(ConnectivityResult.none)) {
      return;
    }

    final now = DateTime.now();
    final jobs = await (_db.select(_db.syncQueue)
          ..where(
            (q) =>
                q.operationType.equals('bill_sync') &
                (q.nextRetryAt.isNull() | q.nextRetryAt.isSmallerOrEqualValue(now)),
          )
          ..orderBy([
            (q) => OrderingTerm.desc(q.priority),
            (q) => OrderingTerm.asc(q.createdAt),
          ]))
        .get();

    for (final job in jobs) {
      await _syncBill(job.payloadRef);
    }
  }

  Future<void> _syncBill(String clientBillId) async {
    final bill = await (_db.select(_db.pendingBills)
          ..where((b) => b.clientBillId.equals(clientBillId)))
        .getSingleOrNull();

    if (bill == null || bill.syncStatus == 'synced') {
      await (_db.delete(_db.syncQueue)
            ..where((q) => q.payloadRef.equals(clientBillId)))
          .go();
      return;
    }

    if (bill.retryCount >= _maxRetries) {
      await (_db.update(_db.pendingBills)
            ..where((b) => b.clientBillId.equals(clientBillId)))
          .write(
        const PendingBillsCompanion(syncStatus: Value('failed')),
      );
      return;
    }

    await (_db.update(_db.pendingBills)
          ..where((b) => b.clientBillId.equals(clientBillId)))
        .write(const PendingBillsCompanion(syncStatus: Value('syncing')));

    try {
      final payload = jsonDecode(bill.billPayloadJson) as Map<String, dynamic>;
      final response = await _dio.post<Map<String, dynamic>>(
        '/sales/sync',
        data: {'bills': [payload]},
      );

      final results = response.data!['results'] as List<dynamic>;
      final result = results.first as Map<String, dynamic>;
      final status = result['status'] as String;

      if (status == 'accepted' || status == 'duplicate') {
        await (_db.update(_db.pendingBills)
              ..where((b) => b.clientBillId.equals(clientBillId)))
            .write(
          PendingBillsCompanion(
            syncStatus: const Value('synced'),
            serverBillId: Value(result['serverBillId'] as String?),
            lastError: const Value(null),
          ),
        );
        await (_db.delete(_db.syncQueue)
              ..where((q) => q.payloadRef.equals(clientBillId)))
            .go();
      } else {
        await _markFailed(
          clientBillId,
          result['reason'] as String? ?? 'Rejected by server',
          bill.retryCount,
        );
      }
    } on DioException catch (e) {
      _logger.w('Bill sync network error', error: e);
      await _scheduleRetry(clientBillId, bill.retryCount, 'Network error');
    } catch (e) {
      await _markFailed(clientBillId, e.toString(), bill.retryCount);
    }
  }

  Future<void> _scheduleRetry(
    String clientBillId,
    int retryCount,
    String error,
  ) async {
    final idx = retryCount.clamp(0, _backoffSeconds.length - 1);
    final next = DateTime.now().add(Duration(seconds: _backoffSeconds[idx]));

    await (_db.update(_db.pendingBills)
          ..where((b) => b.clientBillId.equals(clientBillId)))
        .write(
      PendingBillsCompanion(
        syncStatus: const Value('pending'),
        retryCount: Value(retryCount + 1),
        lastError: Value(error),
        nextRetryAt: Value(next),
      ),
    );

    await (_db.update(_db.syncQueue)
          ..where((q) => q.payloadRef.equals(clientBillId)))
        .write(SyncQueueCompanion(nextRetryAt: Value(next)));
  }

  Future<void> _markFailed(
    String clientBillId,
    String error,
    int retryCount,
  ) async {
    await (_db.update(_db.pendingBills)
          ..where((b) => b.clientBillId.equals(clientBillId)))
        .write(
      PendingBillsCompanion(
        syncStatus: const Value('failed'),
        retryCount: Value(retryCount + 1),
        lastError: Value(error),
      ),
    );
  }
}
