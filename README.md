# Find My Apple

A fast, streamlined Android launcher for Apple's **iCloud Find My** (`https://www.icloud.com/find`), built with React + TypeScript + Capacitor 6.

## Features
- **Streamlined Welcome Skin**: Clean single-screen prompt to save your Apple ID & password and jump straight into Find My (no unnecessary fake biometric screens).
- **Encrypted Local Storage**: Saves credentials on-device using Android Keystore AES-256-GCM encryption (never transmitted to any third-party server).
- **Optional Auto-Launch**: Automatically opens `icloud.com/find` on app startup with a quick cancel/edit option.
- **Native In-App Android WebView (`findmy-webview` plugin)**:
  - Opens `https://www.icloud.com/find` directly inside the app (no iframe blocking).
  - Persistent cookies keep your Apple 2FA trusted-browser session across launches.
  - Automatic JS credential auto-fill plus a collapsible **Fill Apple ID / Fill Password** bottom toolbar with native Android input injection (works even inside Apple's cross-origin `idmsa.apple.com` sign-in frame).
  - Apple-only domain guard blocks external links.
- **Automated APK Builds**: GitHub Actions builds and publishes the debug APK automatically.

## Development
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npx cap sync android
```

## Manual APK Build
```bash
npm run build
npx cap add android || true
npx cap sync android
cd android && ./gradlew assembleDebug
```