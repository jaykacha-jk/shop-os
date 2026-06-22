import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/strings/app_strings.dart';
import '../../../../core/sync/bill_sync_processor.dart';
import '../../data/pos_repository.dart';
import '../../domain/models/pos_models.dart';

part 'pos_state.dart';

class PosCubit extends Cubit<PosState> {
  PosCubit({
    required PosRepository repository,
    required BillSyncProcessor syncProcessor,
  })  : _repository = repository,
        _syncProcessor = syncProcessor,
        super(const PosState.initial());

  final PosRepository _repository;
  final BillSyncProcessor _syncProcessor;

  static const _maxRecent = 12;

  Future<void> init() async {
    emit(state.copyWith(status: PosStatus.loading, errorMessage: null));
    try {
      try {
        await _repository.refreshProductCache();
      } catch (_) {
        // Offline — use existing cache
      }
      await _loadProducts();
      final pending = await _repository.pendingBillCount();
      emit(state.copyWith(status: PosStatus.ready, pendingSyncCount: pending));
      _syncProcessor.processQueue();
    } catch (e) {
      emit(state.copyWith(
        status: PosStatus.error,
        errorMessage: 'Could not load products',
      ));
    }
  }

  Future<void> search(String query) async {
    await _loadProducts(search: query);
  }

  void setProductFilter(PosProductFilter filter) {
    emit(state.copyWith(productFilter: filter));
  }

  void addProduct(PosProduct product) {
    final existing = state.cart.indexWhere((c) => c.product.id == product.id);
    final cart = List<CartLine>.from(state.cart);
    if (existing >= 0) {
      cart[existing] = cart[existing].copyWith(
        quantity: cart[existing].quantity + 1,
      );
    } else {
      cart.add(CartLine(product: product, quantity: 1));
    }

    final recent = [
      product.id,
      ...state.recentProductIds.where((id) => id != product.id),
    ].take(_maxRecent).toList();

    emit(state.copyWith(cart: cart, recentProductIds: recent));
  }

  void incrementLine(String productId) {
    final cart = state.cart.map((line) {
      if (line.product.id != productId) return line;
      return line.copyWith(quantity: line.quantity + 1);
    }).toList();
    emit(state.copyWith(cart: cart));
  }

  void decrementLine(String productId) {
    final index = state.cart.indexWhere((c) => c.product.id == productId);
    if (index < 0) return;

    final line = state.cart[index];
    if (line.quantity <= 1) {
      removeLine(productId);
      return;
    }

    final cart = List<CartLine>.from(state.cart);
    cart[index] = line.copyWith(quantity: line.quantity - 1);
    emit(state.copyWith(cart: cart));
  }

  void removeLine(String productId) {
    emit(state.copyWith(
      cart: state.cart.where((c) => c.product.id != productId).toList(),
    ));
  }

  void clearCart() {
    emit(state.copyWith(cart: const []));
  }

  void clearLastSaleMessage() {
    emit(state.copyWith(clearLastSale: true));
  }

  Future<void> completeSale({
    required String paymentMethod,
    bool isOffline = false,
  }) async {
    if (state.cart.isEmpty) return;
    emit(state.copyWith(isCheckingOut: true, errorMessage: null));
    try {
      final billId = await _repository.completeSale(
        cart: state.cart,
        paymentMethod: paymentMethod,
      );
      final pending = await _repository.pendingBillCount();
      emit(state.copyWith(
        cart: const [],
        isCheckingOut: false,
        pendingSyncCount: pending,
        lastBillId: billId,
        lastSaleMessage: isOffline
            ? AppStrings.saleSavedOffline
            : AppStrings.saleSaved,
      ));
      await _loadProducts(search: state.searchQuery);
      _syncProcessor.processQueue();
    } catch (e) {
      emit(state.copyWith(
        isCheckingOut: false,
        errorMessage: 'Could not save sale',
      ));
    }
  }

  Future<void> _loadProducts({String search = ''}) async {
    final products = await _repository.getCachedProducts(
      search: search.isEmpty ? null : search,
    );
    emit(state.copyWith(products: products, searchQuery: search));
  }
}
