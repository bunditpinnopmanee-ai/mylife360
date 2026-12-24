/**
 * MyLife 360 — Android Native Configuration Helper
 * Configures permissions in AndroidManifest.xml and injects optional env-driven
 * Release Signing configuration into android/app/build.gradle without committing secrets.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const androidDir = path.join(root, 'android');

if (!fs.existsSync(androidDir)) {
  console.log('Android directory not initialized yet. Run `npx cap add android` first.');
  process.exit(0);
}

// 1. Ensure optional permissions (Location & Notifications) in AndroidManifest.xml
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  const requiredPerms = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.POST_NOTIFICATIONS'
  ];
  const additions = requiredPerms
    .filter((perm) => !xml.includes(perm))
    .map((perm) => `    <uses-permission android:name="${perm}" />`)
    .join('\n');

  if (additions) {
    xml = xml.replace('</manifest>', `${additions}\n</manifest>`);
    fs.writeFileSync(manifestPath, xml, 'utf8');
    console.log('Updated AndroidManifest.xml permissions.');
  }
}

// 2. Inject environment-driven signingConfigs into android/app/build.gradle
const appGradlePath = path.join(androidDir, 'app', 'build.gradle');
if (fs.existsSync(appGradlePath)) {
  let gradle = fs.readFileSync(appGradlePath, 'utf8');
  if (!gradle.includes('MYLIFE360_RELEASE_SIGNING')) {
    const signingBlock = `
    // MYLIFE360_RELEASE_SIGNING (reads strictly from environment variables in CI/local build)
    signingConfigs {
        release {
            if (System.getenv("ANDROID_KEYSTORE_PATH")) {
                storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }
`;
    gradle = gradle.replace(/android\s*\{/, `android {\n${signingBlock}`);
    gradle = gradle.replace(
      /buildTypes\s*\{\s*release\s*\{/,
      `buildTypes {\n        release {\n            if (System.getenv("ANDROID_KEYSTORE_PATH")) { signingConfig signingConfigs.release }`
    );
    fs.writeFileSync(appGradlePath, gradle, 'utf8');
    console.log('Configured environment-based release signing in android/app/build.gradle.');
  }
}
