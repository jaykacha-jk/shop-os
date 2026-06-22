import 'package:dio/dio.dart';
import 'package:logger/logger.dart';

import '../auth/auth_session.dart';
import '../config/app_config.dart';
import 'app_exception.dart';

class DioClient {
  DioClient({
    required AppConfig config,
    required AuthSessionNotifier sessionNotifier,
    Dio? dio,
    Logger? logger,
  })  : _sessionNotifier = sessionNotifier,
        _logger = logger ?? Logger(),
        _dio = dio ??
            Dio(
              BaseOptions(
                baseUrl: config.apiBaseUrl,
                connectTimeout: const Duration(seconds: 15),
                receiveTimeout: const Duration(seconds: 15),
                headers: {'Content-Type': 'application/json'},
              ),
            ) {
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          final token = _sessionNotifier.session?.accessToken;
          if (token != null) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          final session = _sessionNotifier.session;
          if (session != null) {
            options.headers['X-Tenant-Id'] = session.tenantId;
            if (session.shopId != null) {
              options.headers['X-Shop-Id'] = session.shopId;
            }
          }
          handler.next(options);
        },
        onError: (error, handler) {
          _logger.e('Dio error', error: error);
          handler.next(error);
        },
      ),
    );
  }

  final Dio _dio;
  final AuthSessionNotifier _sessionNotifier;
  final Logger _logger;

  Dio get dio => _dio;

  AppException mapError(Object error) {
    if (error is DioException) {
      if (error.type == DioExceptionType.connectionError ||
          error.type == DioExceptionType.connectionTimeout) {
        return AppException.network();
      }
      final status = error.response?.statusCode;
      if (status == 401) return AppException.unauthorized();
      if (status != null && status >= 400 && status < 500) {
        final msg = error.response?.data?['message']?.toString();
        return AppException(
          message: msg ?? 'Invalid request',
          type: AppExceptionType.validation,
          statusCode: status,
        );
      }
      return AppException.server(null, status);
    }
    _logger.e('Unknown error', error: error);
    return const AppException(
      message: 'Unexpected error',
      type: AppExceptionType.unknown,
    );
  }
}
