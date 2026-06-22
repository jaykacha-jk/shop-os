import 'package:flutter/material.dart';

import '../theme/app_spacing.dart';

/// Cart quantity control with 48dp touch targets.
class QtyStepper extends StatelessWidget {
  const QtyStepper({
    super.key,
    required this.quantity,
    required this.onDecrement,
    required this.onIncrement,
    this.onRemove,
  });

  final double quantity;
  final VoidCallback onDecrement;
  final VoidCallback onIncrement;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    final qtyLabel = quantity == quantity.roundToDouble()
        ? quantity.toInt().toString()
        : quantity.toStringAsFixed(1);

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        _StepButton(
          icon: Icons.remove,
          onPressed: onDecrement,
        ),
        SizedBox(
          width: 40,
          child: Text(
            qtyLabel,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleSmall,
          ),
        ),
        _StepButton(
          icon: Icons.add,
          onPressed: onIncrement,
        ),
        if (onRemove != null) ...[
          const SizedBox(width: AppSpacing.xs),
          SizedBox(
            width: 48,
            height: 48,
            child: IconButton(
              icon: const Icon(Icons.delete_outline, size: 22),
              color: Theme.of(context).colorScheme.error,
              tooltip: 'Remove',
              onPressed: onRemove,
            ),
          ),
        ],
      ],
    );
  }
}

class _StepButton extends StatelessWidget {
  const _StepButton({required this.icon, required this.onPressed});

  final IconData icon;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 48,
      height: 48,
      child: IconButton.outlined(
        icon: Icon(icon, size: 20),
        padding: EdgeInsets.zero,
        onPressed: onPressed,
      ),
    );
  }
}
