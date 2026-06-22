import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/di/app_dependencies.dart';
import '../../../../core/strings/app_strings.dart';
import '../../../../core/theme/app_spacing.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/error_state.dart';
import '../../domain/models/product_list_item.dart';

class ProductsListScreen extends StatefulWidget {
  const ProductsListScreen({super.key});

  @override
  State<ProductsListScreen> createState() => _ProductsListScreenState();
}

class _ProductsListScreenState extends State<ProductsListScreen> {
  final _searchController = TextEditingController();
  List<ProductListItem> _products = [];
  int _total = 0;
  int _page = 1;
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;
  String _search = '';
  bool _syncingCache = false;
  Timer? _debounce;

  @override
  void initState() {
    super.initState();
    _load(page: 1);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _load({required int page, bool append = false}) async {
    if (append) {
      setState(() => _loadingMore = true);
    } else {
      setState(() {
        _loading = true;
        _error = null;
      });
    }

    try {
      final deps = context.read<AppDependencies>();
      final data = await deps.productsRepository.fetchProducts(
        page: page,
        search: _search,
      );
      setState(() {
        _page = page;
        _total = data.total;
        _products = append ? [..._products, ...data.items] : data.items;
        _error = null;
      });
    } catch (_) {
      setState(() => _error = AppStrings.serverError);
    } finally {
      setState(() {
        _loading = false;
        _loadingMore = false;
      });
    }
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 350), () {
      setState(() => _search = value.trim());
      _load(page: 1);
    });
  }

  String _formatRupees(int paise) => '₹${(paise / 100).toStringAsFixed(2)}';

  bool get _hasMore => _products.length < _total;

  Future<void> _syncPosCache() async {
    setState(() => _syncingCache = true);
    try {
      final deps = context.read<AppDependencies>();
      await deps.posRepository.refreshProductCache();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text(AppStrings.posCacheSynced)),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text(AppStrings.posCacheSyncFailed)),
      );
    } finally {
      if (mounted) setState(() => _syncingCache = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text(AppStrings.productsTitle),
        actions: [
          IconButton(
            icon: _syncingCache
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.sync),
            tooltip: AppStrings.syncPosCache,
            onPressed: _syncingCache ? null : _syncPosCache,
          ),
        ],
      ),
      body: Column(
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
              decoration: InputDecoration(
                hintText: AppStrings.searchProducts,
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _search.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear),
                        onPressed: () {
                          _searchController.clear();
                          _onSearchChanged('');
                        },
                      )
                    : null,
                border: const OutlineInputBorder(),
              ),
              onSubmitted: _onSearchChanged,
              onChanged: _onSearchChanged,
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
            child: Align(
              alignment: Alignment.centerLeft,
              child: Text(
                '$_total items',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: Colors.grey.shade600,
                    ),
              ),
            ),
          ),
          Expanded(
            child: _buildBody(),
          ),
        ],
      ),
    );
  }

  Widget _buildBody() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_error != null) {
      return AppErrorState(
        message: _error!,
        onRetry: () => _load(page: 1),
      );
    }

    if (_products.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          AppEmptyState(
            title: AppStrings.noProductsOnline,
            description: AppStrings.productsWebHint,
          ),
        ],
      );
    }

    return RefreshIndicator(
      onRefresh: () => _load(page: 1),
      child: ListView.builder(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        itemCount: _products.length + (_hasMore ? 1 : 0),
        itemBuilder: (context, index) {
          if (index >= _products.length) {
            return Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: Center(
                child: _loadingMore
                    ? const CircularProgressIndicator()
                    : TextButton(
                        onPressed: () =>
                            _load(page: _page + 1, append: true),
                        child: const Text('Load more'),
                      ),
              ),
            );
          }

          final p = _products[index];
          return Card(
            margin: const EdgeInsets.only(bottom: AppSpacing.xs),
            color: p.isLowStock ? const Color(0xFFFFFBEB) : null,
            child: ListTile(
              contentPadding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.sm,
                vertical: AppSpacing.xs,
              ),
              title: Text(
                p.name,
                style: Theme.of(context).textTheme.titleSmall,
              ),
              subtitle: Text(
                '${p.sku != null ? 'SKU ${p.sku} · ' : ''}'
                'Stock: ${p.stockQty} ${p.unit} · GST ${p.gstRate}%',
              ),
              trailing: Text(
                _formatRupees(p.sellingPriceInPaise),
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  color: AppTheme.moneyGreen,
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
