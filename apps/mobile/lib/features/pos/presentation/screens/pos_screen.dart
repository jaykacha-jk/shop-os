import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/connectivity_notifier.dart';
import '../../../../core/strings/app_strings.dart';
import '../../../../core/theme/app_spacing.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/payment_method_sheet.dart';
import '../../../../core/widgets/qty_stepper.dart';
import '../../../home/presentation/screens/staff_shell_screen.dart';
import '../cubit/pos_cubit.dart';
import '../../domain/models/pos_models.dart';

class PosScreen extends StatefulWidget {
  const PosScreen({super.key, this.showSignOut = true});

  final bool showSignOut;

  @override
  State<PosScreen> createState() => _PosScreenState();
}

class _PosScreenState extends State<PosScreen> {
  final _searchController = TextEditingController();
  final _searchFocus = FocusNode();
  Timer? _searchDebounce;
  bool _cartExpanded = false;

  @override
  void initState() {
    super.initState();
    context.read<PosCubit>().init();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _searchFocus.requestFocus();
    });
  }

  @override
  void dispose() {
    _searchDebounce?.cancel();
    _searchController.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  void _onSearchChanged(String value) {
    _searchDebounce?.cancel();
    _searchDebounce = Timer(const Duration(milliseconds: 200), () {
      if (mounted) {
        context.read<PosCubit>().search(value);
      }
    });
  }

  Future<void> _completeWithCash() async {
    final cubit = context.read<PosCubit>();
    if (cubit.state.cart.isEmpty) return;

    final isOffline = context.read<ConnectivityNotifier>().isOffline;
    await cubit.completeSale(paymentMethod: 'cash', isOffline: isOffline);
    if (mounted) {
      setState(() => _cartExpanded = false);
    }
  }

  Future<void> _onOtherPayment() async {
    final cubit = context.read<PosCubit>();
    final total = cubit.state.cartTotalInPaise;
    if (total <= 0) return;

    final method = await showPaymentMethodSheet(context, totalInPaise: total);
    if (method == null || !mounted) return;

    final isOffline = context.read<ConnectivityNotifier>().isOffline;
    await cubit.completeSale(paymentMethod: method, isOffline: isOffline);
    if (mounted) {
      setState(() => _cartExpanded = false);
    }
  }

  String _formatRupees(int paise) => '₹${(paise / 100).toStringAsFixed(2)}';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          widget.showSignOut ? AppStrings.staffPos : AppStrings.ownerPos,
        ),
        actions: [
          BlocBuilder<PosCubit, PosState>(
            buildWhen: (a, b) => a.pendingSyncCount != b.pendingSyncCount,
            builder: (context, state) {
              if (state.pendingSyncCount == 0) {
                return const SizedBox.shrink();
              }
              return Padding(
                padding: const EdgeInsets.only(right: AppSpacing.xs),
                child: ActionChip(
                  avatar: const Icon(Icons.cloud_upload_outlined, size: 16),
                  label: Text('${state.pendingSyncCount} unsynced'),
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text(AppStrings.unsyncedHint)),
                    );
                  },
                ),
              );
            },
          ),
          if (widget.showSignOut) ...staffAppBarActions(context),
        ],
      ),
      body: BlocConsumer<PosCubit, PosState>(
        listener: (context, state) {
          if (state.lastSaleMessage != null) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(state.lastSaleMessage!),
                behavior: SnackBarBehavior.floating,
              ),
            );
            context.read<PosCubit>().clearLastSaleMessage();
            _searchController.clear();
            context.read<PosCubit>().search('');
            _searchFocus.requestFocus();
          }
          if (state.errorMessage != null) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(state.errorMessage!)),
            );
          }
        },
        builder: (context, state) {
          if (state.status == PosStatus.loading) {
            return const Center(child: CircularProgressIndicator());
          }

          if (state.status == PosStatus.error) {
            return Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(state.errorMessage ?? 'Error'),
                  const SizedBox(height: AppSpacing.sm),
                  ElevatedButton(
                    onPressed: () => context.read<PosCubit>().init(),
                    child: const Text(AppStrings.retry),
                  ),
                ],
              ),
            );
          }

          final hasCart = state.cart.isNotEmpty;
          final showExpandedCart = hasCart && _cartExpanded;

          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.sm,
                  AppSpacing.sm,
                  AppSpacing.sm,
                  0,
                ),
                child: TextField(
                  controller: _searchController,
                  focusNode: _searchFocus,
                  style: const TextStyle(fontSize: 18),
                  decoration: InputDecoration(
                    hintText: AppStrings.searchProducts,
                    prefixIcon: const Icon(Icons.search, size: 28),
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.sm,
                      vertical: 16,
                    ),
                  ),
                  onChanged: _onSearchChanged,
                ),
              ),
              if (state.isSearchActive && state.visibleProducts.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.fromLTRB(
                    AppSpacing.sm,
                    AppSpacing.xs,
                    AppSpacing.sm,
                    0,
                  ),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      '${state.visibleProducts.length} found',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                ),
              if (!state.isSearchActive)
                Padding(
                  padding: const EdgeInsets.fromLTRB(
                    AppSpacing.sm,
                    AppSpacing.xs,
                    AppSpacing.sm,
                    0,
                  ),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: SegmentedButton<PosProductFilter>(
                      style: SegmentedButton.styleFrom(
                        visualDensity: VisualDensity.comfortable,
                      ),
                      segments: const [
                        ButtonSegment(
                          value: PosProductFilter.all,
                          label: Text(AppStrings.filterAll),
                        ),
                        ButtonSegment(
                          value: PosProductFilter.recent,
                          label: Text(AppStrings.filterRecent),
                        ),
                      ],
                      selected: {state.productFilter},
                      onSelectionChanged: (s) => context
                          .read<PosCubit>()
                          .setProductFilter(s.first),
                    ),
                  ),
                ),
              Expanded(
                child: RefreshIndicator(
                  onRefresh: () => context.read<PosCubit>().init(),
                  child: _ProductPicker(
                    products: state.visibleProducts,
                    onTap: (p) {
                      if (p.stockQty > 0) {
                        context.read<PosCubit>().addProduct(p);
                        if (!_cartExpanded && state.cart.isEmpty) {
                          setState(() => _cartExpanded = false);
                        }
                      }
                    },
                  ),
                ),
              ),
              if (hasCart && !showExpandedCart)
                _CartSummaryBar(
                  itemCount: state.cart.length,
                  totalInPaise: state.cartTotalInPaise,
                  isCheckingOut: state.isCheckingOut,
                  onExpand: () => setState(() => _cartExpanded = true),
                  onCashComplete: _completeWithCash,
                  onOtherPayment: _onOtherPayment,
                  formatRupees: _formatRupees,
                ),
              if (showExpandedCart)
                Expanded(
                  flex: 2,
                  child: _CartPanel(
                    cart: state.cart,
                    totalInPaise: state.cartTotalInPaise,
                    isCheckingOut: state.isCheckingOut,
                    onIncrement: (id) =>
                        context.read<PosCubit>().incrementLine(id),
                    onDecrement: (id) =>
                        context.read<PosCubit>().decrementLine(id),
                    onRemove: (id) => context.read<PosCubit>().removeLine(id),
                    onClear: () {
                      context.read<PosCubit>().clearCart();
                      setState(() => _cartExpanded = false);
                    },
                    onCollapse: () => setState(() => _cartExpanded = false),
                    onCashComplete: _completeWithCash,
                    onOtherPayment: _onOtherPayment,
                    formatRupees: _formatRupees,
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

class _CartSummaryBar extends StatelessWidget {
  const _CartSummaryBar({
    required this.itemCount,
    required this.totalInPaise,
    required this.isCheckingOut,
    required this.onExpand,
    required this.onCashComplete,
    required this.onOtherPayment,
    required this.formatRupees,
  });

  final int itemCount;
  final int totalInPaise;
  final bool isCheckingOut;
  final VoidCallback onExpand;
  final VoidCallback onCashComplete;
  final VoidCallback onOtherPayment;
  final String Function(int) formatRupees;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.sm,
        AppSpacing.sm,
        AppSpacing.sm,
        AppSpacing.sm,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: AppTheme.border)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          InkWell(
            onTap: onExpand,
            borderRadius: BorderRadius.circular(8),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: AppSpacing.xs),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Cart ($itemCount)',
                          style: Theme.of(context).textTheme.titleSmall,
                        ),
                        Text(
                          formatRupees(totalInPaise),
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                color: AppTheme.moneyGreen,
                                fontWeight: FontWeight.w700,
                              ),
                        ),
                      ],
                    ),
                  ),
                  Text(
                    AppStrings.expandCart,
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                          color: AppTheme.primary,
                        ),
                  ),
                  const Icon(Icons.keyboard_arrow_up, color: AppTheme.primary),
                ],
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          Row(
            children: [
              Expanded(
                flex: 3,
                child: FilledButton(
                  onPressed: isCheckingOut ? null : onCashComplete,
                  style: FilledButton.styleFrom(
                    minimumSize: const Size.fromHeight(52),
                    backgroundColor: AppTheme.moneyGreen,
                  ),
                  child: isCheckingOut
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : Text(
                          '${AppStrings.cashComplete} · ${formatRupees(totalInPaise)}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Expanded(
                flex: 2,
                child: OutlinedButton(
                  onPressed: isCheckingOut ? null : onOtherPayment,
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size.fromHeight(52),
                  ),
                  child: const Text(AppStrings.otherPayment),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ProductPicker extends StatelessWidget {
  const _ProductPicker({
    required this.products,
    required this.onTap,
  });

  final List<PosProduct> products;
  final void Function(PosProduct) onTap;

  @override
  Widget build(BuildContext context) {
    if (products.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: const [
          SizedBox(height: 48),
          Center(child: Text(AppStrings.noProductsInCache)),
        ],
      );
    }

    return ListView.separated(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(AppSpacing.sm),
      itemCount: products.length,
      separatorBuilder: (_, __) => const SizedBox(height: AppSpacing.xs),
      itemBuilder: (context, index) {
        final p = products[index];
        final outOfStock = p.stockQty <= 0;
        return _ProductListTile(
          product: p,
          outOfStock: outOfStock,
          onTap: outOfStock ? null : () => onTap(p),
        );
      },
    );
  }
}

class _ProductListTile extends StatelessWidget {
  const _ProductListTile({
    required this.product,
    required this.outOfStock,
    required this.onTap,
  });

  final PosProduct product;
  final bool outOfStock;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: outOfStock ? const Color(0xFFF4F4F5) : Colors.white,
      borderRadius: BorderRadius.circular(8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: AppTheme.border),
          ),
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: 16,
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      product.name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            color: outOfStock ? AppTheme.muted : null,
                          ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      outOfStock
                          ? 'Out of stock'
                          : 'Stock ${product.stockQty} · GST ${product.gstRate}%',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    '₹${(product.sellingPriceInPaise / 100).toStringAsFixed(2)}',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                      color: outOfStock ? AppTheme.muted : AppTheme.moneyGreen,
                    ),
                  ),
                  if (!outOfStock) ...[
                    const SizedBox(height: 4),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: AppTheme.primary.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: const Text(
                        '+ Add',
                        style: TextStyle(
                          color: AppTheme.primary,
                          fontWeight: FontWeight.w600,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CartPanel extends StatelessWidget {
  const _CartPanel({
    required this.cart,
    required this.totalInPaise,
    required this.isCheckingOut,
    required this.onIncrement,
    required this.onDecrement,
    required this.onRemove,
    required this.onClear,
    required this.onCollapse,
    required this.onCashComplete,
    required this.onOtherPayment,
    required this.formatRupees,
  });

  final List<CartLine> cart;
  final int totalInPaise;
  final bool isCheckingOut;
  final void Function(String productId) onIncrement;
  final void Function(String productId) onDecrement;
  final void Function(String productId) onRemove;
  final VoidCallback onClear;
  final VoidCallback onCollapse;
  final VoidCallback onCashComplete;
  final VoidCallback onOtherPayment;
  final String Function(int) formatRupees;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.sm,
            AppSpacing.sm,
            AppSpacing.xs,
            0,
          ),
          child: Row(
            children: [
              Text(
                'Cart (${cart.length})',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const Spacer(),
              TextButton(onPressed: onCollapse, child: const Text(AppStrings.collapseCart)),
              if (cart.isNotEmpty)
                TextButton(onPressed: onClear, child: const Text(AppStrings.clearCart)),
            ],
          ),
        ),
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xs),
            itemCount: cart.length,
            itemBuilder: (context, index) {
              final line = cart[index];
              return Padding(
                padding: const EdgeInsets.only(bottom: AppSpacing.xs),
                child: ListTile(
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.sm,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                    side: const BorderSide(color: AppTheme.border),
                  ),
                  tileColor: Colors.white,
                  title: Text(
                    line.product.name,
                    style: Theme.of(context).textTheme.titleSmall,
                  ),
                  subtitle: QtyStepper(
                    quantity: line.quantity,
                    onDecrement: () => onDecrement(line.product.id),
                    onIncrement: () => onIncrement(line.product.id),
                    onRemove: () => onRemove(line.product.id),
                  ),
                  trailing: Text(
                    formatRupees(line.lineTotalInPaise),
                    style: Theme.of(context).textTheme.titleSmall,
                  ),
                ),
              );
            },
          ),
        ),
        Container(
          padding: const EdgeInsets.all(AppSpacing.sm),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(top: BorderSide(color: AppTheme.border)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('Total', style: Theme.of(context).textTheme.titleMedium),
                  Text(
                    formatRupees(totalInPaise),
                    style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                          fontSize: 24,
                          color: AppTheme.moneyGreen,
                        ),
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.sm),
              Row(
                children: [
                  Expanded(
                    flex: 3,
                    child: FilledButton(
                      onPressed: isCheckingOut ? null : onCashComplete,
                      style: FilledButton.styleFrom(
                        minimumSize: const Size.fromHeight(52),
                        backgroundColor: AppTheme.moneyGreen,
                      ),
                      child: isCheckingOut
                          ? const SizedBox(
                              width: 22,
                              height: 22,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : Text(
                              AppStrings.cashComplete,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Expanded(
                    flex: 2,
                    child: OutlinedButton(
                      onPressed: isCheckingOut ? null : onOtherPayment,
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size.fromHeight(52),
                      ),
                      child: const Text(AppStrings.otherPayment),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}
