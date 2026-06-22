import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'core/di/app_dependencies.dart';
import 'core/network/connectivity_notifier.dart';
import 'core/routing/app_router.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/data/repositories/auth_repository_impl.dart';
import 'features/auth/presentation/cubit/auth_cubit.dart';
import 'features/pos/presentation/cubit/pos_cubit.dart';

class ShopOsApp extends StatefulWidget {
  const ShopOsApp({super.key, required this.deps});

  final AppDependencies deps;

  @override
  State<ShopOsApp> createState() => _ShopOsAppState();
}

class _ShopOsAppState extends State<ShopOsApp> {
  @override
  void initState() {
    super.initState();
    widget.deps.connectivityStream.listen((results) {
      if (!results.contains(ConnectivityResult.none)) {
        widget.deps.billSyncProcessor.onConnectivityRestored();
      }
    });
  }

  @override
  void dispose() {
    widget.deps.connectivityNotifier.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final authRepository = AuthRepositoryImpl(
      dioClient: widget.deps.dioClient,
      tokenStorage: widget.deps.tokenStorage,
      sessionNotifier: widget.deps.sessionNotifier,
    );

    return MultiRepositoryProvider(
      providers: [
        RepositoryProvider<ConnectivityNotifier>.value(
          value: widget.deps.connectivityNotifier,
        ),
        RepositoryProvider<AuthRepositoryImpl>.value(value: authRepository),
        RepositoryProvider<AppDependencies>.value(value: widget.deps),
      ],
      child: MultiBlocProvider(
        providers: [
          BlocProvider(create: (_) => AuthCubit(authRepository)),
          BlocProvider(
            create: (_) => PosCubit(
              repository: widget.deps.posRepository,
              syncProcessor: widget.deps.billSyncProcessor,
            ),
          ),
        ],
        child: MaterialApp.router(
          title: 'Shop OS',
          theme: AppTheme.light,
          routerConfig: createAppRouter(widget.deps.sessionNotifier),
        ),
      ),
    );
  }
}
