import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/material.dart';

import '../auth/auth_session.dart';
import '../config/app_config.dart';
import '../database/app_database.dart';
import '../network/dio_client.dart';
import '../network/connectivity_notifier.dart';
import '../sync/bill_sync_processor.dart';
import '../../features/dashboard/data/dashboard_repository.dart';
import '../../features/pos/data/pos_repository.dart';
import '../../features/products/data/products_repository.dart';
import '../../features/shift/data/sales_repository.dart';

/// Simple service locator — replace with get_it when the graph grows.
class AppDependencies {
  AppDependencies._({
    required this.config,
    required this.sessionNotifier,
    required this.tokenStorage,
    required this.dioClient,
    required this.database,
    required this.billSyncProcessor,
    required this.posRepository,
    required this.salesRepository,
    required this.dashboardRepository,
    required this.productsRepository,
    required this.connectivity,
    required this.connectivityNotifier,
  });

  factory AppDependencies.create({AppConfig? config}) {
    final appConfig = config ?? AppConfig.dev;
    final sessionNotifier = AuthSessionNotifier();
    final tokenStorage = SecureTokenStorage();
    final dioClient = DioClient(
      config: appConfig,
      sessionNotifier: sessionNotifier,
    );
    final database = AppDatabase();
    final billSyncProcessor = BillSyncProcessor(
      db: database,
      dio: dioClient.dio,
    );
    final posRepository = PosRepository(
      db: database,
      dio: dioClient.dio,
      sessionNotifier: sessionNotifier,
    );
    final salesRepository = SalesRepository(dio: dioClient.dio);
    final dashboardRepository = DashboardRepository(dio: dioClient.dio);
    final productsRepository = ProductsRepository(dio: dioClient.dio);

    final connectivity = Connectivity();
    final connectivityNotifier = ConnectivityNotifier(connectivity);

    return AppDependencies._(
      config: appConfig,
      sessionNotifier: sessionNotifier,
      tokenStorage: tokenStorage,
      dioClient: dioClient,
      database: database,
      billSyncProcessor: billSyncProcessor,
      posRepository: posRepository,
      salesRepository: salesRepository,
      dashboardRepository: dashboardRepository,
      productsRepository: productsRepository,
      connectivity: connectivity,
      connectivityNotifier: connectivityNotifier,
    );
  }

  final AppConfig config;
  final AuthSessionNotifier sessionNotifier;
  final SecureTokenStorage tokenStorage;
  final DioClient dioClient;
  final AppDatabase database;
  final BillSyncProcessor billSyncProcessor;
  final PosRepository posRepository;
  final SalesRepository salesRepository;
  final DashboardRepository dashboardRepository;
  final ProductsRepository productsRepository;
  final Connectivity connectivity;
  final ConnectivityNotifier connectivityNotifier;

  Stream<List<ConnectivityResult>> get connectivityStream =>
      connectivity.onConnectivityChanged;
}
