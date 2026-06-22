import 'package:dio/dio.dart';

import '../domain/models/product_list_item.dart';

class ProductsRepository {
  ProductsRepository({required Dio dio}) : _dio = dio;

  final Dio _dio;

  Future<PaginatedProducts> fetchProducts({
    int page = 1,
    String search = '',
    int limit = 20,
  }) async {
    final params = <String, dynamic>{
      'page': page,
      'limit': limit,
    };
    if (search.isNotEmpty) params['search'] = search;

    final response = await _dio.get<Map<String, dynamic>>(
      '/products',
      queryParameters: params,
    );
    return PaginatedProducts.fromJson(response.data!);
  }
}
