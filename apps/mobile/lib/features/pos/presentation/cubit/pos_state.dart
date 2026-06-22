part of 'pos_cubit.dart';

enum PosStatus { initial, loading, ready, error }

enum PosProductFilter { all, recent }

class PosState extends Equatable {
  const PosState({
    required this.status,
    this.products = const [],
    this.cart = const [],
    this.searchQuery = '',
    this.productFilter = PosProductFilter.all,
    this.recentProductIds = const [],
    this.pendingSyncCount = 0,
    this.isCheckingOut = false,
    this.errorMessage,
    this.lastSaleMessage,
    this.lastBillId,
  });

  const PosState.initial()
      : status = PosStatus.initial,
        products = const [],
        cart = const [],
        searchQuery = '',
        productFilter = PosProductFilter.all,
        recentProductIds = const [],
        pendingSyncCount = 0,
        isCheckingOut = false,
        errorMessage = null,
        lastSaleMessage = null,
        lastBillId = null;

  final PosStatus status;
  final List<PosProduct> products;
  final List<CartLine> cart;
  final String searchQuery;
  final PosProductFilter productFilter;
  final List<String> recentProductIds;
  final int pendingSyncCount;
  final bool isCheckingOut;
  final String? errorMessage;
  final String? lastSaleMessage;
  final String? lastBillId;

  int get cartTotalInPaise =>
      cart.fold(0, (sum, line) => sum + line.lineTotalInPaise);

  /// Products to show in the picker (search + filter applied).
  List<PosProduct> get visibleProducts {
    if (searchQuery.isNotEmpty) return products;

    if (productFilter == PosProductFilter.recent &&
        recentProductIds.isNotEmpty) {
      final byId = {for (final p in products) p.id: p};
      final recent = <PosProduct>[];
      for (final id in recentProductIds) {
        final p = byId[id];
        if (p != null) recent.add(p);
      }
      if (recent.isNotEmpty) return recent;
    }

    return products;
  }

  bool get isSearchActive => searchQuery.trim().isNotEmpty;

  PosState copyWith({
    PosStatus? status,
    List<PosProduct>? products,
    List<CartLine>? cart,
    String? searchQuery,
    PosProductFilter? productFilter,
    List<String>? recentProductIds,
    int? pendingSyncCount,
    bool? isCheckingOut,
    String? errorMessage,
    String? lastSaleMessage,
    String? lastBillId,
    bool clearLastSale = false,
  }) {
    return PosState(
      status: status ?? this.status,
      products: products ?? this.products,
      cart: cart ?? this.cart,
      searchQuery: searchQuery ?? this.searchQuery,
      productFilter: productFilter ?? this.productFilter,
      recentProductIds: recentProductIds ?? this.recentProductIds,
      pendingSyncCount: pendingSyncCount ?? this.pendingSyncCount,
      isCheckingOut: isCheckingOut ?? this.isCheckingOut,
      errorMessage: errorMessage,
      lastSaleMessage:
          clearLastSale ? null : (lastSaleMessage ?? this.lastSaleMessage),
      lastBillId: lastBillId ?? this.lastBillId,
    );
  }

  @override
  List<Object?> get props => [
        status,
        products,
        cart,
        searchQuery,
        productFilter,
        recentProductIds,
        pendingSyncCount,
        isCheckingOut,
        errorMessage,
        lastSaleMessage,
        lastBillId,
      ];
}
