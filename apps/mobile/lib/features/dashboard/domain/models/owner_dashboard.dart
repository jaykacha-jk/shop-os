class LowStockItem {
  const LowStockItem({
    required this.id,
    required this.name,
    required this.stockQty,
    required this.lowStockThreshold,
    required this.unit,
  });

  final String id;
  final String name;
  final String stockQty;
  final String lowStockThreshold;
  final String unit;
}

class OwnerDashboard {
  const OwnerDashboard({
    required this.totalBills,
    required this.totalSalesInPaise,
    required this.cashInPaise,
    required this.digitalInPaise,
    required this.lowStockCount,
    required this.lowStockItems,
    this.supplierOutstandingInPaise,
  });

  final int totalBills;
  final int totalSalesInPaise;
  final int cashInPaise;
  final int digitalInPaise;
  final int lowStockCount;
  final List<LowStockItem> lowStockItems;
  final int? supplierOutstandingInPaise;

  factory OwnerDashboard.fromJson(Map<String, dynamic> json) {
    final today = json['todaySales'] as Map<String, dynamic>;
    final lowStock = json['lowStockItems'] as List<dynamic>? ?? [];

    return OwnerDashboard(
      totalBills: today['totalBills'] as int,
      totalSalesInPaise: today['totalSalesInPaise'] as int,
      cashInPaise: today['cashInPaise'] as int,
      digitalInPaise: today['digitalInPaise'] as int,
      lowStockCount: json['lowStockCount'] as int,
      supplierOutstandingInPaise: json['supplierOutstandingInPaise'] as int?,
      lowStockItems: lowStock
          .map(
            (raw) => LowStockItem(
              id: raw['id'] as String,
              name: raw['name'] as String,
              stockQty: raw['stockQty'] as String,
              lowStockThreshold: raw['lowStockThreshold'] as String,
              unit: raw['unit'] as String,
            ),
          )
          .toList(),
    );
  }
}
