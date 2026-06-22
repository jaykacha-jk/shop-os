class ProductListItem {
  const ProductListItem({
    required this.id,
    required this.name,
    this.sku,
    required this.unit,
    required this.sellingPriceInPaise,
    required this.gstRate,
    required this.stockQty,
    required this.lowStockThreshold,
  });

  final String id;
  final String name;
  final String? sku;
  final String unit;
  final int sellingPriceInPaise;
  final int gstRate;
  final double stockQty;
  final double lowStockThreshold;

  bool get isLowStock => stockQty <= lowStockThreshold;

  factory ProductListItem.fromJson(Map<String, dynamic> json) {
    return ProductListItem(
      id: json['id'] as String,
      name: json['name'] as String,
      sku: json['sku'] as String?,
      unit: json['unit'] as String,
      sellingPriceInPaise: json['sellingPriceInPaise'] as int,
      gstRate: json['gstRate'] as int,
      stockQty: double.parse(json['stockQty'] as String),
      lowStockThreshold: double.parse(json['lowStockThreshold'] as String),
    );
  }
}

class PaginatedProducts {
  const PaginatedProducts({
    required this.items,
    required this.total,
    required this.page,
    required this.limit,
  });

  final List<ProductListItem> items;
  final int total;
  final int page;
  final int limit;

  factory PaginatedProducts.fromJson(Map<String, dynamic> json) {
    final itemsJson = json['items'] as List<dynamic>;
    return PaginatedProducts(
      items: itemsJson
          .map((e) => ProductListItem.fromJson(e as Map<String, dynamic>))
          .toList(),
      total: json['total'] as int,
      page: json['page'] as int,
      limit: json['limit'] as int,
    );
  }
}
