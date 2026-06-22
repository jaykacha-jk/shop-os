import 'package:dio/dio.dart';

import '../../../../core/auth/auth_session.dart';
import '../../../../core/network/app_exception.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/storage/secure_token_storage.dart';
import '../../domain/repositories/auth_repository.dart';

class AuthRepositoryImpl implements AuthRepository {
  AuthRepositoryImpl({
    required DioClient dioClient,
    required SecureTokenStorage tokenStorage,
    required AuthSessionNotifier sessionNotifier,
  })  : _dio = dioClient.dio,
        _tokenStorage = tokenStorage,
        _sessionNotifier = sessionNotifier;

  final Dio _dio;
  final SecureTokenStorage _tokenStorage;
  final AuthSessionNotifier _sessionNotifier;

  @override
  Future<void> requestOtp(String phone) async {
    try {
      await _dio.post('/auth/otp', data: {'phone': phone});
    } on DioException catch (e) {
      throw _mapError(e);
    }
  }

  @override
  Future<AuthSession> verifyOtp({
    required String phone,
    required String otp,
  }) async {
    try {
      final response = await _dio.post<Map<String, dynamic>>(
        '/auth/verify',
        data: {'phone': phone, 'otp': otp},
      );
      final data = response.data!;
      final user = data['user'] as Map<String, dynamic>;
      final accessToken = data['accessToken'] as String;

      final session = AuthSession(
        userId: user['userId'] as String,
        tenantId: user['tenantId'] as String,
        role: UserRole.fromString(user['role'] as String),
        shopId: user['shopId'] as String?,
        accessToken: accessToken,
      );

      await _tokenStorage.saveTokens(
        accessToken: accessToken,
        refreshToken: accessToken,
      );
      _sessionNotifier.setSession(session);
      return session;
    } on DioException catch (e) {
      throw _mapError(e);
    }
  }

  @override
  Future<void> signOut() async {
    await _tokenStorage.clear();
    _sessionNotifier.clear();
  }

  AppException _mapError(DioException e) {
    final status = e.response?.statusCode;
    final message = e.response?.data?['message'];
    if (status == 401) {
      return AppException.unauthorized(
        message is String ? message : null,
      );
    }
    if (status != null && status >= 400 && status < 500) {
      return AppException(
        message: message is String ? message : 'Invalid request',
        type: AppExceptionType.validation,
        statusCode: status,
      );
    }
    return AppException.network();
  }
}
