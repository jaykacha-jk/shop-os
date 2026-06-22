import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/network/connectivity_notifier.dart';
import '../../../../core/routing/app_router.dart';
import '../../../../core/strings/app_strings.dart';
import '../../../../core/widgets/offline_banner.dart';
import '../../../auth/presentation/cubit/auth_cubit.dart';

/// Staff shell with bottom nav: Billing | Shift.
class StaffShellScreen extends StatelessWidget {
  const StaffShellScreen({super.key, required this.child});

  final Widget child;

  int _indexForLocation(String location) {
    if (location.startsWith(AppRoutes.shiftSummary)) return 1;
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
              context.go(
                index == 0 ? AppRoutes.pos : AppRoutes.shiftSummary,
              );
            },
            destinations: const [
              NavigationDestination(
                icon: Icon(Icons.point_of_sale_outlined),
                selectedIcon: Icon(Icons.point_of_sale),
                label: AppStrings.staffPos,
              ),
              NavigationDestination(
                icon: Icon(Icons.summarize_outlined),
                selectedIcon: Icon(Icons.summarize),
                label: AppStrings.shiftSummary,
              ),
            ],
          ),
        );
      },
    );
  }
}

/// App bar actions shared on staff screens.
List<Widget> staffAppBarActions(BuildContext context) {
  return [
    IconButton(
      icon: const Icon(Icons.logout),
      tooltip: AppStrings.signOut,
      onPressed: () => context.read<AuthCubit>().signOut(),
    ),
  ];
}
