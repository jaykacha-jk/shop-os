import 'package:flutter/foundation.dart';

enum UserRole {
  owner('OWNER'),
  staff('STAFF');

  const UserRole(this.value);
  final String value;

  static UserRole fromString(String value) {
    return UserRole.values.firstWhere(
      (r) => r.value == value.toUpperCase(),
      orElse: () => UserRole.staff,
    );
  }
}

class AuthSession {
  const AuthSession({
    required this.userId,
    required this.tenantId,
    required this.role,
    this.shopId,
    this.accessToken,
  });

  final String userId;
  final String tenantId;
  final UserRole role;
  final String? shopId;
  final String? accessToken;

  bool get isOwner => role == UserRole.owner;
  bool get isStaff => role == UserRole.staff;
  bool get isAuthenticated => accessToken != null && accessToken!.isNotEmpty;

  AuthSession copyWith({
    String? userId,
    String? tenantId,
    UserRole? role,
    String? shopId,
    String? accessToken,
  }) {
    return AuthSession(
      userId: userId ?? this.userId,
      tenantId: tenantId ?? this.tenantId,
      role: role ?? this.role,
      shopId: shopId ?? this.shopId,
      accessToken: accessToken ?? this.accessToken,
    );
  }
}

class AuthSessionNotifier extends ChangeNotifier {
  AuthSession? _session;

  AuthSession? get session => _session;

  void setSession(AuthSession session) {
    _session = session;
    notifyListeners();
  }

  void clear() {
    _session = null;
    notifyListeners();
  }
}
