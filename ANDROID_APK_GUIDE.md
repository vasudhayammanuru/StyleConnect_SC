# Building StyleConnect as an Android APK

This workspace preview cannot compile native Android `.apk` binaries directly, so the project is prepared with two clean paths using your exact branding assets:

- **App Icon (SC Shopping Bag):** `public/assets/aistudio/Elegant_Blush_SC_Shopping_Bag_Icon_b8e36933.png`
- **Splash Screen Logo (SC Woman Emblem):** `public/assets/aistudio/StyleConnect_Fashion_Emblem_cb3514e8.png`

---

## Option 1: Fastest APK (Wraps this exact UI with Capacitor)

Keeps every screen, image, animation, and styling detail from the live preview.

1. Export or clone this repository locally.
2. Install dependencies and build the web bundle:
   ```bash
   npm install
   npm run build
   ```
3. Add Capacitor and Android:
   ```bash
   npm install @capacitor/core @capacitor/android @capacitor/splash-screen
   npm install -D @capacitor/cli @capacitor/assets
   npx cap add android
   ```
4. Place your launcher icon and splash screen into `resources/`:
   - `resources/icon.png` ← copy `public/assets/aistudio/Elegant_Blush_SC_Shopping_Bag_Icon_b8e36933.png`
   - `resources/splash.png` ← copy `public/assets/aistudio/StyleConnect_Fashion_Emblem_cb3514e8.png`
   *(Tip: pad `icon.png` and `splash.png` onto a `#FAF4EC` cream square so Android adaptive icons have no dark outer corners.)*
5. Generate native Android icon & splash drawables and sync:
   ```bash
   npx capacitor-assets generate --android
   npx cap sync android
   ```
6. Build the APK:
   - Open in Android Studio: `npx cap open android` → **Build → Build Bundle(s) / APK(s) → Build APK(s)**
   - Or via command line: `cd android && ./gradlew assembleDebug`
   - Your installable file will be at `android/app/build/outputs/apk/debug/app-debug.apk`

> **Note:** For the native APK, change the initial `authScreen` in `src/App.tsx` from `'launcher'` to `'splash'` (or `'welcome'`), since Android's own home screen replaces the simulated preview launcher.

---

## Option 2: Native Expo / React Native APK

Use `expo/app.json` and `expo/eas.json` when porting the screens into a React Native Expo project, then run:

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

EAS Build compiles a downloadable `.apk` in the cloud with your SC shopping bag icon and SC woman emblem splash screen.
