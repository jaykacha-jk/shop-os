import 'dart:async';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/foundation.dart';

/// Tracks online/offline state for global UI (offline banner on POS).
class ConnectivityNotifier extends ChangeNotifier {
  ConnectivityNotifier(Connectivity connectivity) : _connectivity = connectivity {
    _connectivity.checkConnectivity().then(_onResult);
    _subscription = _connectivity.onConnectivityChanged.listen(_onResult);
  }

  final Connectivity _connectivity;
  late final StreamSubscription<List<ConnectivityResult>> _subscription;

  bool _isOffline = false;

  bool get isOffline => _isOffline;

  void _onResult(List<ConnectivityResult> results) {
    final offline =
        results.isEmpty || results.every((r) => r == ConnectivityResult.none);
    if (offline != _isOffline) {
      _isOffline = offline;
      notifyListeners();
    }
  }

  @override
  void dispose() {
    _subscription.cancel();
    super.dispose();
  }
}
