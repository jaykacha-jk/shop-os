class ShiftBillSummary {
  const ShiftBillSummary({
    required this.id,
    required this.totalInPaise,
    required this.paymentMethod,
    required this.createdAt,
  });

  final String id;
  final int totalInPaise;
  final String paymentMethod;
  final DateTime createdAt;
}

class ShiftSummary {
  const ShiftSummary({
    required this.totalBills,
    required this.totalSalesInPaise,
    required this.cashInPaise,
    required this.digitalInPaise,
    required this.bills,
  });

  final int totalBills;
  final int totalSalesInPaise;
  final int cashInPaise;
  final int digitalInPaise;
  final List<ShiftBillSummary> bills;

  factory ShiftSummary.fromJson(Map<String, dynamic> json) {
    final billsJson = json['bills'] as List<dynamic>? ?? [];
    return ShiftSummary(
      totalBills: json['totalBills'] as int,
      totalSalesInPaise: json['totalSalesInPaise'] as int,
      cashInPaise: json['cashInPaise'] as int,
      digitalInPaise: json['digitalInPaise'] as int,
      bills: billsJson
          .map(
            (raw) => ShiftBillSummary(
              id: raw['id'] as String,
              totalInPaise: raw['totalInPaise'] as int,
              paymentMethod: raw['paymentMethod'] as String,
              createdAt: DateTime.parse(raw['createdAt'] as String),
            ),
          )
          .toList(),
    );
  }
}
