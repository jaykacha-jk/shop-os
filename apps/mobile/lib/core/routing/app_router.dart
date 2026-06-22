import 'package:go_router/go_router.dart';

import '../../features/auth/presentation/screens/login_screen.dart';
import '../../features/auth/presentation/screens/otp_screen.dart';
import '../../features/home/presentation/screens/owner_home_screen.dart';
import '../../features/home/presentation/screens/owner_profile_screen.dart';
import '../../features/home/presentation/screens/owner_shell_screen.dart';
import '../../features/home/presentation/screens/staff_shell_screen.dart';
import '../../features/pos/presentation/screens/pos_screen.dart';
import '../../features/products/presentation/screens/products_list_screen.dart';
import '../../features/shift/presentation/screens/shift_summary_screen.dart';
import '../auth/auth_session.dart';

abstract final class AppRoutes {
  static const login = '/login';
  static const otp = '/otp';
  static const ownerHome = '/owner';
  static const ownerProducts = '/owner/products';
  static const ownerSales = '/owner/sales';
  static const ownerReports = '/owner/reports';
  static const ownerProfile = '/owner/profile';
  static const ownerMore = '/owner/more';
  static const staffHome = '/staff';
  static const pos = '/pos';
  static const shiftSummary = '/shift';
}

GoRouter createAppRouter(AuthSessionNotifier sessionNotifier) {
  return GoRouter(
    initialLocation: AppRoutes.login,
    refreshListenable: sessionNotifier,
    redirect: (context, state) {
      final session = sessionNotifier.session;
      final isLoggedIn = session?.isAuthenticated ?? false;
      final onAuth = state.matchedLocation == AppRoutes.login ||
          state.matchedLocation == AppRoutes.otp;

      if (!isLoggedIn && !onAuth) return AppRoutes.login;
      if (isLoggedIn && onAuth) {
        return session!.isOwner ? AppRoutes.ownerHome : AppRoutes.pos;
      }

      if (isLoggedIn && session!.isStaff) {
        final ownerRoutes = [
          AppRoutes.ownerHome,
          AppRoutes.ownerProducts,
          AppRoutes.ownerSales,
          AppRoutes.ownerReports,
          AppRoutes.ownerProfile,
          AppRoutes.ownerMore,
          AppRoutes.staffHome,
        ];
        if (ownerRoutes.any((r) => state.matchedLocation.startsWith(r))) {
          return AppRoutes.pos;
        }
      }

      return null;
    },
    routes: [
      GoRoute(
        path: AppRoutes.login,
        builder: (_, __) => const LoginScreen(),
      ),
      GoRoute(
        path: AppRoutes.otp,
        builder: (_, state) {
          final phone = state.extra as String? ?? '';
          return OtpScreen(phone: phone);
        },
      ),
      ShellRoute(
        builder: (_, __, child) => OwnerShellScreen(child: child),
        routes: [
          GoRoute(
            path: AppRoutes.ownerHome,
            pageBuilder: (_, __) =>
                const NoTransitionPage(child: OwnerHomeScreen()),
          ),
          GoRoute(
            path: AppRoutes.ownerProducts,
            pageBuilder: (_, __) =>
                const NoTransitionPage(child: ProductsListScreen()),
          ),
          GoRoute(
            path: AppRoutes.ownerSales,
            pageBuilder: (_, __) => const NoTransitionPage(
              child: PosScreen(showSignOut: false),
            ),
          ),
          GoRoute(
            path: AppRoutes.ownerReports,
            pageBuilder: (_, __) => const NoTransitionPage(
              child: ShiftSummaryScreen(showSignOut: false),
            ),
          ),
          GoRoute(
            path: AppRoutes.ownerProfile,
            pageBuilder: (_, __) =>
                const NoTransitionPage(child: OwnerProfileScreen()),
          ),
        ],
      ),
      ShellRoute(
        builder: (_, __, child) => StaffShellScreen(child: child),
        routes: [
          GoRoute(
            path: AppRoutes.pos,
            pageBuilder: (_, __) => const NoTransitionPage(
              child: PosScreen(showSignOut: true),
            ),
          ),
          GoRoute(
            path: AppRoutes.shiftSummary,
            pageBuilder: (_, __) => const NoTransitionPage(
              child: ShiftSummaryScreen(showSignOut: true),
            ),
          ),
        ],
      ),
    ],
  );
}
