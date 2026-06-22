class AppConfig {
  const AppConfig({
    required this.apiBaseUrl,
  });

  /// Default: Android emulator → host machine NestJS on port 3000.
  static const AppConfig dev = AppConfig(
    apiBaseUrl: String.fromEnvironment(
      'API_BASE_URL',
      defaultValue: 'http://10.0.2.2:3000',
    ),
  );

  final String apiBaseUrl;
}
