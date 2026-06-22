import 'package:dio/dio.dart';

import '../domain/models/shift_summary.dart';

class SalesRepository {
  SalesRepository({required Dio dio}) : _dio = dio;

  final Dio _dio;

  Future<ShiftSummary> fetchShiftSummary() async {
    final response = await _dio.get<Map<String, dynamic>>('/sales/shift-summary');
    return ShiftSummary.fromJson(response.data!);
  }
}
