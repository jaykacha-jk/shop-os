import 'package:flutter_test/flutter_test.dart';
import 'package:shop_os_mobile/app.dart';
import 'package:shop_os_mobile/core/di/app_dependencies.dart';

void main() {
  testWidgets('Shop OS app launches login screen', (tester) async {
    final deps = AppDependencies.create();
    await tester.pumpWidget(ShopOsApp(deps: deps));
    await tester.pumpAndSettle();

    expect(find.text('Sign in'), findsOneWidget);
    expect(find.text('Send OTP'), findsOneWidget);
  });
}
