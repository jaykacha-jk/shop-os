part of 'auth_cubit.dart';

enum AuthStatus { initial, loading, otpSent, authenticated, failure }

class AuthState extends Equatable {
  const AuthState({
    required this.status,
    this.phone,
    this.errorMessage,
  });

  const AuthState.initial()
      : status = AuthStatus.initial,
        phone = null,
        errorMessage = null;

  final AuthStatus status;
  final String? phone;
  final String? errorMessage;

  AuthState copyWith({
    AuthStatus? status,
    String? phone,
    String? errorMessage,
  }) {
    return AuthState(
      status: status ?? this.status,
      phone: phone ?? this.phone,
      errorMessage: errorMessage,
    );
  }

  @override
  List<Object?> get props => [status, phone, errorMessage];
}
