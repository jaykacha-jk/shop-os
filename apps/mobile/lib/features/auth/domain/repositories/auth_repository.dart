import '../../../../core/auth/auth_session.dart';

abstract class AuthRepository {
  Future<void> requestOtp(String phone);
  Future<AuthSession> verifyOtp({required String phone, required String otp});
  Future<void> signOut();
}
