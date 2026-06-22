import 'package:flutter/material.dart';

import '../strings/app_strings.dart';
import '../theme/app_theme.dart';

const paymentMethods = ['cash', 'upi', 'card'];

Future<String?> showPaymentMethodSheet(
  BuildContext context, {
  required int totalInPaise,
  bool cashOnly = false,
}) {
  return showModalBottomSheet<String>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (ctx) => _PaymentMethodSheet(
      totalInPaise: totalInPaise,
      cashOnly: cashOnly,
    ),
  );
}

class _PaymentMethodSheet extends StatefulWidget {
  const _PaymentMethodSheet({
    required this.totalInPaise,
    this.cashOnly = false,
  });

  final int totalInPaise;
  final bool cashOnly;

  @override
  State<_PaymentMethodSheet> createState() => _PaymentMethodSheetState();
}

class _PaymentMethodSheetState extends State<_PaymentMethodSheet> {
  String _selected = 'upi';

  String _formatRupees(int paise) => '₹${(paise / 100).toStringAsFixed(2)}';

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.paddingOf(context).bottom;
    final methods = widget.cashOnly
        ? const ['cash']
        : paymentMethods.where((m) => m != 'cash').toList();

    return Padding(
      padding: EdgeInsets.fromLTRB(24, 0, 24, 24 + bottom),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            AppStrings.otherPayment,
            style: Theme.of(context).textTheme.titleLarge,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 4),
          Text(
            _formatRupees(widget.totalInPaise),
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                  color: AppTheme.moneyGreen,
                ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 24),
          SegmentedButton<String>(
            segments: methods
                .map(
                  (m) => ButtonSegment(
                    value: m,
                    label: Text(_labelForMethod(m)),
                  ),
                )
                .toList(),
            selected: {_selected},
            onSelectionChanged: (s) => setState(() => _selected = s.first),
          ),
          const SizedBox(height: 24),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(_selected),
            style: FilledButton.styleFrom(
              minimumSize: const Size.fromHeight(52),
              backgroundColor: AppTheme.moneyGreen,
            ),
            child: Text(AppStrings.confirmSale),
          ),
        ],
      ),
    );
  }

  String _labelForMethod(String method) {
    switch (method) {
      case 'upi':
        return AppStrings.paymentUpi;
      case 'card':
        return AppStrings.paymentCard;
      default:
        return AppStrings.paymentCash;
    }
  }
}
