import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routing/app_router.dart';
import '../../../../core/strings/app_strings.dart';
import '../../../../core/theme/app_spacing.dart';
import '../../../auth/presentation/cubit/auth_cubit.dart';

/// Owner profile and account actions.
class OwnerProfileScreen extends StatelessWidget {
  const OwnerProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text(AppStrings.profileTitle)),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.sm),
        children: [
          Text(
            AppStrings.profileSubtitle,
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: AppSpacing.sm),
          _ProfileTile(
            title: AppStrings.shiftSummary,
            subtitle: 'View today\'s bills and payment breakdown',
            icon: Icons.summarize_outlined,
            onTap: () => context.go(AppRoutes.ownerReports),
          ),
          _ProfileTile(
            title: 'Subscription',
            subtitle: 'Manage your plan on the web back-office',
            icon: Icons.card_membership_outlined,
            enabled: false,
          ),
          _ProfileTile(
            title: AppStrings.signOut,
            subtitle: 'Log out of this device',
            icon: Icons.logout,
            onTap: () => context.read<AuthCubit>().signOut(),
          ),
        ],
      ),
    );
  }
}

class _ProfileTile extends StatelessWidget {
  const _ProfileTile({
    required this.title,
    required this.subtitle,
    required this.icon,
    this.enabled = true,
    this.onTap,
  });

  final String title;
  final String subtitle;
  final IconData icon;
  final bool enabled;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: AppSpacing.xs),
      child: ListTile(
        leading: Icon(icon, color: enabled ? null : Theme.of(context).disabledColor),
        title: Text(title),
        subtitle: Text(subtitle),
        trailing: enabled
            ? const Icon(Icons.chevron_right, size: 20)
            : Text(
                AppStrings.comingSoon,
                style: Theme.of(context).textTheme.labelSmall,
              ),
        onTap: enabled ? onTap : null,
      ),
    );
  }
}
