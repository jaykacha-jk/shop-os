import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../auth/presentation/cubit/auth_cubit.dart';
import '../../../../core/strings/app_strings.dart';

/// Secondary owner destinations (reports, subscription — web for now).
class OwnerMoreScreen extends StatelessWidget {
  const OwnerMoreScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text(AppStrings.moreTitle)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _MoreTile(
            title: AppStrings.shiftSummary,
            subtitle: 'View on web back-office',
            icon: Icons.bar_chart_outlined,
            enabled: false,
          ),
          _MoreTile(
            title: 'Subscription',
            subtitle: 'Manage plan on web',
            icon: Icons.card_membership_outlined,
            enabled: false,
          ),
          _MoreTile(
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

class _MoreTile extends StatelessWidget {
  const _MoreTile({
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
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: Icon(icon),
        title: Text(title),
        subtitle: Text(subtitle),
        trailing: enabled
            ? const Icon(Icons.chevron_right)
            : Chip(
                label: Text(
                  AppStrings.comingSoon,
                  style: Theme.of(context).textTheme.labelSmall,
                ),
                visualDensity: VisualDensity.compact,
              ),
        onTap: enabled ? onTap : null,
      ),
    );
  }
}
