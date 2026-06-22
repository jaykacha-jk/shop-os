import 'package:dio/dio.dart';

import '../domain/models/owner_dashboard.dart';

class DashboardRepository {
  DashboardRepository({required Dio dio}) : _dio = dio;

  final Dio _dio;

  Future<OwnerDashboard> fetchDashboard() async {
    final response =
        await _dio.get<Map<String, dynamic>>('/reports/dashboard');
    return OwnerDashboard.fromJson(response.data!);
  }
}
