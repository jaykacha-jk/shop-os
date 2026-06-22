import 'package:equatable/equatable.dart';

/// Cached product row for offline POS search.
class PosProduct extends Equatable {
  const PosProduct({
    required this.id,
    required this.tenantId,
    required this.shopId,
    required this.name,
    this.sku,
    required this.sellingPriceInPaise,
    required this.gstRate,
    required this.stockQty,
    required this.updatedAt,
  });

  final String id;
  final String tenantId;
  final String shopId;
  final String name;
  final String? sku;
  final int sellingPriceInPaise;
  final int gstRate;
  final double stockQty;
  final DateTime updatedAt;

  @override
  List<Object?> get props => [id];
}

class CartLine extends Equatable {
  const CartLine({
    required this.product,
    required this.quantity,
  });

  final PosProduct product;
  final double quantity;

  int get lineTotalInPaise =>
      (product.sellingPriceInPaise * quantity).round();

  CartLine copyWith({double? quantity}) => CartLine(
        product: product,
        quantity: quantity ?? this.quantity,
      );

  @override
  List<Object?> get props => [product.id, quantity];
}
