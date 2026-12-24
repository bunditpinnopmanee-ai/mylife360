# MyLife 360 — Android APK Build & Release Guide

MyLife 360 packages the web application into a native Android APK (`com.mylife360.personal`) using **Capacitor 6** (`@capacitor/android`, `@capacitor/local-notifications`, `@capacitor/geolocation`).

---

## 1. Automated Build via GitHub Actions (Recommended — Zero Local SDK Required)

Workflow file: `.github/workflows/android-release.yml`

### 1.1 Debug APK (Works Immediately After Pushing to GitHub)
1. Push this repository to GitHub.
2. Open the **Actions** tab → **Build, Test & Release Android APK** → **Run workflow** (or push to `main`).
3. GitHub Actions automatically runs:
   - `npm install`
   - `npm run lint` (Static analysis & secret scan)
   - `npm test` (Unit & integration tests)
   - `npm run build:web` & Capacitor Android sync
   - `./gradlew assembleDebug`
4. Download artifact **`MyLife360-debug-apk`** (`app-debug.apk`) and install on your Android phone.

### 1.2 Signed Release APK & Versioned GitHub Releases
To build a production **Signed Release APK** (`app-release.apk`):

1. Generate an Android Upload/Release Keystore locally (keep this file private, **never commit it**):
   ```bash
   keytool -genkey -v -keystore mylife360-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias mylife360
   ```
2. Base64-encode the keystore:
   - Linux/macOS: `base64 -i mylife360-release.jks | tr -d '\n'`
   - Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("mylife360-release.jks"))`
3. In GitHub → **Settings → Secrets and variables → Actions**, add:
   - `ANDROID_KEYSTORE_BASE64`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS` (e.g. `mylife360`)
   - `ANDROID_KEY_PASSWORD`
4. Push a version tag (e.g. `git tag v2.0.0 && git push origin v2.0.0`):
   - The workflow builds both `app-debug.apk` and signed `app-release.apk`, uploads artifacts, and creates an official **GitHub Release** automatically.

---

## 2. Local Android Build (Requires Node.js 20+, JDK 17, Android SDK)

```bash
npm install
npm run lint
npm test
npm run build:web
npx cap add android
npm run android:configure
npx cap sync android
cd android
./gradlew assembleDebug
```

Output path: `android/app/build/outputs/apk/debug/app-debug.apk`

For a local Signed Release APK, set environment variables `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`, then run `./gradlew assembleRelease`.
