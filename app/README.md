# CityLink Mobile App

Flutter WebView wrapper for the CityLink web application.

## Setup

1. Install Flutter SDK
2. Run `flutter pub get`
3. Update the `webUrl` in `lib/main.dart` to your production URL
4. Run the app:

```bash
flutter run
```

## Build

### Android
```bash
flutter build apk --release
```

### iOS
```bash
flutter build ios --release
```

## Configuration

The app is a simple WebView wrapper with:
- JavaScript enabled
- DOM storage enabled
- No business logic (all logic in web app)
- Loading indicator

**Important:** Update the URL in `lib/main.dart` before deployment:
- Local testing (Android emulator): `http://10.0.2.2:3000`
- Production: `https://your-domain.com`
