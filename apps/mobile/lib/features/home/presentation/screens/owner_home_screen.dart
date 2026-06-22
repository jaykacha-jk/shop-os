import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/app_dependencies.dart';
import '../../../../core/routing/app_router.dart';
import '../../../../core/strings/app_strings.dart';
import '../../../../core/theme/app_spacing.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/stat_card.dart';
import '../../../dashboard/domain/models/owner_dashboard.dart';

class OwnerHomeScreen extends StatefulWidget {
  const OwnerHomeScreen({super.key});

  @override
  State<OwnerHomeScreen> createState() => _OwnerHomeScreenState();
}

class _OwnerHomeScreenState extends State<OwnerHomeScreen> {
  late Future<OwnerDashboard> _dashboardFuture;

  @override
  void initState() {
    super.initState();
    _load();
  }

  void _load() {
    final deps = context.read<AppDependencies>();
    _dashboardFuture = deps.dashboardRepository.fetchDashboard();
  }

  String _formatRupees(int paise) => '₹${(paise / 100).toStringAsFixed(2)}';

  String _greeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return AppStrings.dashboardGreetingMorning;
    if (hour < 17) return AppStrings.dashboardGreetingAfternoon;
    return AppStrings.dashboardGreetingEvening;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_greeting()),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => setState(_load),
            tooltip: 'Refresh',
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          setState(_load);
          await _dashboardFuture;
        },
        child: FutureBuilder<OwnerDashboard>(
          future: _dashboardFuture,
          builder: (context, snapshot) {
            if (snapshot.connectionState == ConnectionState.waiting) {
              return ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(AppSpacing.sm),
                children: const [
                  SizedBox(height: 120),
                  Center(child: CircularProgressIndicator()),
                ],
              );
            }

            if (snapshot.hasError) {
              return ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                children: [
                  AppErrorState(
                    message: AppStrings.serverError,
                    onRetry: () => setState(_load),
                  ),
                ],
              );
            }

            final data = snapshot.data!;
            final hasAttention =
                data.lowStockCount > 0 ||
                (data.supplierOutstandingInPaise ?? 0) > 0;

            return ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(AppSpacing.sm),
              children: [
                Text(
                  AppStrings.dashboardSubtitle,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: AppTheme.muted,
                      ),
                ),
                const SizedBox(height: AppSpacing.sm),
                AppStatCard(
                  label: AppStrings.todaySales,
                  value: _formatRupees(data.totalSalesInPaise),
                  subtitle:
                      '${data.totalBills} bills · Cash ${_formatRupees(data.cashInPaise)}',
                ),
                const SizedBox(height: AppSpacing.sm),
                if (!hasAttention)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(AppSpacing.sm),
                    decoration: BoxDecoration(
                      color: AppTheme.successSubtle,
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: const Color(0xFFA7F3D0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          AppStrings.allClear,
                          style:
                              Theme.of(context).textTheme.titleSmall?.copyWith(
                                    color: const Color(0xFF065F46),
                                  ),
                        ),
                        Text(
                          AppStrings.allClearSubtitle,
                          style:
                              Theme.of(context).textTheme.bodySmall?.copyWith(
                                    color: const Color(0xFF047857),
                                  ),
                        ),
                      ],
                    ),
                  )
                else
                  Row(
                    children: [
                      Expanded(
                        child: AppStatCard(
                          label: AppStrings.lowStock,
                          value: '${data.lowStockCount}',
                          highlight: data.lowStockCount > 0,
                        ),
                      ),
                      const SizedBox(width: AppSpacing.sm),
                      Expanded(
                        child: AppStatCard(
                          label: AppStrings.supplierDues,
                          value: data.supplierOutstandingInPaise != null
                              ? _formatRupees(
                                  data.supplierOutstandingInPaise!,
                                )
                              : '—',
                          highlight:
                              (data.supplierOutstandingInPaise ?? 0) > 0,
                        ),
                      ),
                    ],
                  ),
                if (data.lowStockCount > 0) ...[
                  const SizedBox(height: AppSpacing.md),
                  Text(
                    AppStrings.lowStockAlert,
                    style: Theme.of(context).textTheme.titleSmall,
                  ),
                  const SizedBox(height: AppSpacing.xs),
                  ...data.lowStockItems.take(5).map(
                        (item) => Card(
                          margin: const EdgeInsets.only(bottom: AppSpacing.xs),
                          color: AppTheme.warningSubtle,
                          child: ListTile(
                            dense: true,
                            title: Text(item.name),
                            subtitle: Text(
                              '${item.stockQty} ${item.unit} left (alert at ${item.lowStockThreshold})',
                            ),
                          ),
                        ),
                      ),
                ],
                const SizedBox(height: AppSpacing.md),
                Text(
                  AppStrings.quickActions,
                  style: Theme.of(context).textTheme.titleSmall,
                ),
                const SizedBox(height: AppSpacing.xs),
                Row(
                  children: [
                    Expanded(
                      child: _QuickActionTile(
                        icon: Icons.point_of_sale,
                        label: AppStrings.openBilling,
                        color: AppTheme.moneyGreen,
                        onTap: () => context.go(AppRoutes.ownerSales),
                      ),
                    ),
                    const SizedBox(width: AppSpacing.xs),
                    Expanded(
                      child: _QuickActionTile(
                        icon: Icons.inventory_2_outlined,
                        label: AppStrings.viewProducts,
                        onTap: () => context.go(AppRoutes.ownerProducts),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.xs),
                Row(
                  children: [
                    Expanded(
                      child: _QuickActionTile(
                        icon: Icons.bar_chart_outlined,
                        label: AppStrings.viewReports,
                        onTap: () => context.go(AppRoutes.ownerReports),
                      ),
                    ),
                    const Expanded(child: SizedBox()),
                  ],
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _QuickActionTile extends StatelessWidget {
  const _QuickActionTile({
    required this.icon,
    required this.label,
    required this.onTap,
    this.color,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Container(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.sm,
          ),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: AppTheme.border),
          ),
          child: Row(
            children: [
              Icon(icon, color: color ?? AppTheme.primary, size: 22),
              const SizedBox(width: AppSpacing.xs),
              Expanded(
                child: Text(
                  label,
                  style: Theme.of(context).textTheme.titleSmall,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
