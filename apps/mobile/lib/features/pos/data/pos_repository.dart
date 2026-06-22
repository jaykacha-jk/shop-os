import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:drift/drift.dart';

import '../../../core/auth/auth_session.dart';
import '../../../core/database/app_database.dart';
import 'package:uuid/uuid.dart';
import '../domain/models/pos_models.dart';

class PosRepository {
  PosRepository({
    required AppDatabase db,
    required Dio dio,
    required AuthSessionNotifier sessionNotifier,
  })  : _db = db,
        _dio = dio,
        _session = sessionNotifier;

  final AppDatabase _db;
  final Dio _dio;
  final AuthSessionNotifier _session;
  static const _uuid = Uuid();

  static const _lastSyncKey = 'products_last_sync';

  static String generateBillId() => _uuid.v4();

  Future<List<PosProduct>> getCachedProducts({String? search}) async {
    final rows = await _db.select(_db.cachedProducts).get();
    Iterable<CachedProduct> filtered = rows;
    if (search != null && search.isNotEmpty) {
      final term = search.toLowerCase();
      filtered = rows.where(
        (r) =>
            r.name.toLowerCase().contains(term) ||
            (r.sku?.toLowerCase().contains(term) ?? false),
      );
    }
    final list = filtered.toList()..sort((a, b) => a.name.compareTo(b.name));
    return list.map(_mapRow).toList();
  }

  Future<void> refreshProductCache() async {
    final since = await _db.getMeta(_lastSyncKey);
    final params = since != null ? {'since': since} : null;
    final response = await _dio.get<Map<String, dynamic>>(
      '/products/sync',
      queryParameters: params,
    );
    final data = response.data!;
    final items = data['items'] as List<dynamic>;
    final session = _session.session;
    if (session == null) return;

    await _db.transaction(() async {
      for (final raw in items) {
        final item = raw as Map<String, dynamic>;
        await _db.into(_db.cachedProducts).insertOnConflictUpdate(
              CachedProductsCompanion.insert(
                id: item['id'] as String,
                tenantId: session.tenantId,
                shopId: item['shopId'] as String,
                name: item['name'] as String,
                sku: Value(item['sku'] as String?),
                sellingPriceInPaise: item['sellingPriceInPaise'] as int,
                gstRate: item['gstRate'] as int,
                stockQty: double.parse(item['stockQty'] as String),
                updatedAt: DateTime.parse(item['updatedAt'] as String),
              ),
            );
      }
    });

    await _db.setMeta(
      _lastSyncKey,
      data['syncedAt'] as String? ?? DateTime.now().toIso8601String(),
    );
  }

  Future<String> completeSale({
    required List<CartLine> cart,
    required String paymentMethod,
  }) async {
    final session = _session.session!;
    final shopId = session.shopId ?? cart.first.product.shopId;

    final clientBillId = generateBillId();
    final lineItems = cart
        .map(
          (line) => {
            'productId': line.product.id,
            'quantity': line.quantity,
            'unitPriceInPaise': line.product.sellingPriceInPaise,
            'discountInPaise': 0,
            'gstRate': line.product.gstRate,
            'lineTotalInPaise': line.lineTotalInPaise,
          },
        )
        .toList();

    final subtotalInPaise =
        lineItems.fold<int>(0, (sum, l) => sum + (l['lineTotalInPaise'] as int));

    final payload = {
      'clientBillId': clientBillId,
      'shopId': shopId,
      'subtotalInPaise': subtotalInPaise,
      'discountInPaise': 0,
      'taxInPaise': 0,
      'totalInPaise': subtotalInPaise,
      'paymentMethod': paymentMethod,
      'createdAt': DateTime.now().toUtc().toIso8601String(),
      'lineItems': lineItems,
    };

    await _db.transaction(() async {
      await _db.into(_db.pendingBills).insert(
            PendingBillsCompanion.insert(
              clientBillId: clientBillId,
              tenantId: session.tenantId,
              shopId: shopId,
              staffId: session.userId,
              billPayloadJson: jsonEncode(payload),
              createdAt: DateTime.now(),
            ),
          );

      await _db.into(_db.syncQueue).insert(
            SyncQueueCompanion.insert(
              operationType: 'bill_sync',
              payloadRef: clientBillId,
              priority: const Value(100),
              createdAt: DateTime.now(),
            ),
          );

      for (final line in cart) {
        await (_db.update(_db.cachedProducts)
              ..where((p) => p.id.equals(line.product.id)))
            .write(
          CachedProductsCompanion(
            stockQty: Value(line.product.stockQty - line.quantity),
          ),
        );
      }
    });

    return clientBillId;
  }

  Future<int> pendingBillCount() => _db.countPendingBills();

  PosProduct _mapRow(CachedProduct row) => PosProduct(
        id: row.id,
        tenantId: row.tenantId,
        shopId: row.shopId,
        name: row.name,
        sku: row.sku,
        sellingPriceInPaise: row.sellingPriceInPaise,
        gstRate: row.gstRate,
        stockQty: row.stockQty,
        updatedAt: row.updatedAt,
      );
}
