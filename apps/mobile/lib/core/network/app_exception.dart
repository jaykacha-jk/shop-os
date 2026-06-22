enum AppExceptionType {
  network,
  server,
  unauthorized,
  validation,
  unknown,
}

class AppException implements Exception {
  const AppException({
    required this.message,
    required this.type,
    this.statusCode,
  });

  final String message;
  final AppExceptionType type;
  final int? statusCode;

  factory AppException.network([String? message]) => AppException(
        message: message ?? 'No internet connection',
        type: AppExceptionType.network,
      );

  factory AppException.server([String? message, int? statusCode]) =>
      AppException(
        message: message ?? 'Server error',
        type: AppExceptionType.server,
        statusCode: statusCode,
      );

  factory AppException.unauthorized([String? message]) => AppException(
        message: message ?? 'Session expired',
        type: AppExceptionType.unauthorized,
      );

  @override
  String toString() => 'AppException($type): $message';
}
