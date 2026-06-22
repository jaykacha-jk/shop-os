import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../home/presentation/screens/staff_shell_screen.dart';
import '../../../../core/di/app_dependencies.dart';
import '../../../../core/strings/app_strings.dart';
import '../../../../core/theme/app_spacing.dart';
import '../../../../core/widgets/stat_card.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/page_header.dart';
import '../../domain/models/shift_summary.dart';

class ShiftSummaryScreen extends StatefulWidget {
  const ShiftSummaryScreen({super.key, this.showSignOut = true});

  final bool showSignOut;

  @override
  State<ShiftSummaryScreen> createState() => _ShiftSummaryScreenState();
}

class _ShiftSummaryScreenState extends State<ShiftSummaryScreen> {
  late Future<ShiftSummary> _summaryFuture;

  @override
  void initState() {
    super.initState();
    _load();
  }

  void _load() {
    final deps = context.read<AppDependencies>();
    _summaryFuture = deps.salesRepository.fetchShiftSummary();
  }

  String _formatRupees(int paise) => '₹${(paise / 100).toStringAsFixed(2)}';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          widget.showSignOut
              ? AppStrings.shiftSummary
              : AppStrings.reportsTitle,
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => setState(_load),
          ),
          if (widget.showSignOut) ...staffAppBarActions(context),
        ],
      ),
      body: FutureBuilder<ShiftSummary>(
        future: _summaryFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return AppErrorState(
              message: AppStrings.serverError,
              onRetry: () => setState(_load),
            );
          }

          final summary = snapshot.data!;
          return RefreshIndicator(
            onRefresh: () async {
              setState(_load);
              await _summaryFuture;
            },
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.sm),
              children: [
                if (!widget.showSignOut)
                  const AppPageHeader(
                    title: AppStrings.reportsTitle,
                    subtitle: AppStrings.reportsSubtitle,
                  ),
                if (!widget.showSignOut) const SizedBox(height: AppSpacing.sm),
                GridView.count(
                  crossAxisCount: 2,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  mainAxisSpacing: AppSpacing.sm,
                  crossAxisSpacing: AppSpacing.sm,
                  childAspectRatio: 1.6,
                  children: [
                    AppStatCard(
                      label: 'Total bills',
                      value: '${summary.totalBills}',
                    ),
                    AppStatCard(
                      label: 'Total sales',
                      value: _formatRupees(summary.totalSalesInPaise),
                    ),
                    AppStatCard(
                      label: 'Cash',
                      value: _formatRupees(summary.cashInPaise),
                    ),
                    AppStatCard(
                      label: 'Digital',
                      value: _formatRupees(summary.digitalInPaise),
                    ),
                  ],
                ),
                if (summary.bills.isNotEmpty) ...[
                  const SizedBox(height: AppSpacing.md),
                  Text(
                    'Recent bills',
                    style: Theme.of(context).textTheme.titleSmall,
                  ),
                  const SizedBox(height: AppSpacing.xs),
                  ...summary.bills.take(10).map(
                        (bill) => Card(
                          margin: const EdgeInsets.only(bottom: AppSpacing.xs),
                          child: ListTile(
                            title: Text(
                              bill.paymentMethod[0].toUpperCase() +
                                  bill.paymentMethod.substring(1),
                            ),
                            trailing: Text(
                              _formatRupees(bill.totalInPaise),
                              style: Theme.of(context).textTheme.titleSmall,
                            ),
                          ),
                        ),
                      ),
                ],
              ],
            ),
          );
        },
      ),
    );
  }
}
