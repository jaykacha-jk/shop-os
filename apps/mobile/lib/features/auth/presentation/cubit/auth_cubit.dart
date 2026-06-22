import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/app_exception.dart';
import '../../domain/repositories/auth_repository.dart';

part 'auth_state.dart';

class AuthCubit extends Cubit<AuthState> {
  AuthCubit(this._repository) : super(const AuthState.initial());

  final AuthRepository _repository;

  Future<void> requestOtp(String phone) async {
    emit(state.copyWith(status: AuthStatus.loading, errorMessage: null));
    try {
      await _repository.requestOtp(phone);
      emit(state.copyWith(status: AuthStatus.otpSent, phone: phone));
    } on AppException catch (e) {
      emit(state.copyWith(status: AuthStatus.failure, errorMessage: e.message));
    }
  }

  Future<void> verifyOtp(String otp) async {
    final phone = state.phone;
    if (phone == null) return;

    emit(state.copyWith(status: AuthStatus.loading, errorMessage: null));
    try {
      await _repository.verifyOtp(phone: phone, otp: otp);
      emit(state.copyWith(status: AuthStatus.authenticated));
    } on AppException catch (e) {
      emit(state.copyWith(status: AuthStatus.failure, errorMessage: e.message));
    }
  }

  Future<void> signOut() async {
    await _repository.signOut();
    emit(const AuthState.initial());
  }
}
