# Shop OS Mobile (Flutter Android)

Owner and Staff app for Shop OS. Android only — see `.cursor/rules/20-flutter-core.mdc`.

## Prerequisites

- Flutter SDK 3.2+ ([install](https://docs.flutter.dev/get-started/install))
- Android Studio or Android SDK (API 23+)

## First-time setup

```bash
cd apps/mobile
flutter pub get
dart run build_runner build --delete-conflicting-outputs
```

## Run

From repo root:

```bash
pnpm dev:mobile
```

Or from this directory:

```bash
flutter run
```

## POS (Phase 5)

- Product catalog cached locally via `GET /products/sync`
- Bills saved to SQLite immediately; uploaded via `POST /sales/sync`
- Works offline after first successful product sync
- Dev: login as Owner A (`9000000001`) or Staff A (`9000000011`), OTP `123456`
- Add products via web first (`/products/new`) so POS has items to sell

## API base URL

Default dev API: `http://10.0.2.2:3000` (Android emulator → host machine).

Override with dart-define:

```bash
flutter run --dart-define=API_BASE_URL=http://192.168.1.10:3000
```

## Code generation

After changing Drift tables or JSON models:

```bash
dart run build_runner build --delete-conflicting-outputs
```
