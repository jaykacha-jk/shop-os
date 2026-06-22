import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/network/connectivity_notifier.dart';
import '../../../../core/routing/app_router.dart';
import '../../../../core/strings/app_strings.dart';
import '../../../../core/widgets/offline_banner.dart';

/// Owner bottom nav: Home · Products · Sales · Reports · Profile.
class OwnerShellScreen extends StatelessWidget {
  const OwnerShellScreen({super.key, required this.child});

  final Widget child;

  int _indexForLocation(String location) {
    if (location.startsWith(AppRoutes.ownerProducts)) return 1;
    if (location.startsWith(AppRoutes.ownerSales)) return 2;
    if (location.startsWith(AppRoutes.ownerReports)) return 3;
    if (location.startsWith(AppRoutes.ownerProfile)) return 4;
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).matchedLocation;
    final selectedIndex = _indexForLocation(location);
    final connectivity = context.read<ConnectivityNotifier>();

    return ListenableBuilder(
      listenable: connectivity,
      builder: (context, _) {
        return Scaffold(
          body: Column(
            children: [
              OfflineBanner(isOffline: connectivity.isOffline),
              Expanded(child: child),
            ],
          ),
          bottomNavigationBar: NavigationBar(
            selectedIndex: selectedIndex,
            onDestinationSelected: (index) {
              switch (index) {
                case 0:
                  context.go(AppRoutes.ownerHome);
                case 1:
                  context.go(AppRoutes.ownerProducts);
                case 2:
                  context.go(AppRoutes.ownerSales);
                case 3:
                  context.go(AppRoutes.ownerReports);
                case 4:
                  context.go(AppRoutes.ownerProfile);
              }
            },
            destinations: const [
              NavigationDestination(
                icon: Icon(Icons.home_outlined),
                selectedIcon: Icon(Icons.home),
                label: AppStrings.navHome,
              ),
              NavigationDestination(
                icon: Icon(Icons.inventory_2_outlined),
                selectedIcon: Icon(Icons.inventory_2),
                label: AppStrings.navProducts,
              ),
              NavigationDestination(
                icon: Icon(Icons.point_of_sale_outlined),
                selectedIcon: Icon(Icons.point_of_sale),
                label: AppStrings.navSales,
              ),
              NavigationDestination(
                icon: Icon(Icons.bar_chart_outlined),
                selectedIcon: Icon(Icons.bar_chart),
                label: AppStrings.navReports,
              ),
              NavigationDestination(
                icon: Icon(Icons.person_outline),
                selectedIcon: Icon(Icons.person),
                label: AppStrings.navProfile,
              ),
            ],
          ),
        );
      },
    );
  }
}
