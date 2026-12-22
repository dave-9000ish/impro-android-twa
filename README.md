# Impro Android TWA

An Android **Trusted Web Activity (TWA)** wrapper and setup guide for a self-hosted [Impro](https://github.com/improsocial/impro) Bluesky client.

## Features

- **Full-screen TWA** — no browser URL bar once Digital Asset Links verify.
- **`bsky.app` link interception** — `ImproLauncherActivity` rewrites `bsky.app` / `www.bsky.app` links to your Impro host and opens them inside the app.
- **Android Share Target** — share text, links, and images (single or multiple) from other Android apps directly into Impro's composer.
- **Launcher shortcuts** — long-press the app icon for **New Post**, **Search**, **Chat**, and **Notifications**.

## Self-hosting vs. PWA

> **Why self-hosting is required for a TWA:** Chrome only hides the URL bar when the target website serves `/.well-known/assetlinks.json` containing **your** APK signing certificate's SHA-256 fingerprint.
>
> If you don't want to self-host Impro, just open `https://impro.social` in Chrome on Android and use **Install app / Add to Home screen** as a regular PWA instead.

## Directory Layout

- `android/` — minimal Gradle/Java TWA project (`androidbrowserhelper:2.5.0`).
- `signing/keystore.properties.example` — template for release signing credentials.
- `web/` — overlay files and patch for your self-hosted Impro fork:
  - `src/assetlinks.11ty.js` — generates `/.well-known/assetlinks.json`.
  - `functions/share-target.js` — Cloudflare Pages Function handling `POST /share-target` for text/URL shares.
  - `src/js/shareTargetStore.js` — IndexedDB helper for passing shared images from the Service Worker to the composer.
  - `share-target.patch` — manifest, Service Worker, header/routing, and composer hooks.
  - `deploy-web.sh.example` — example Cloudflare Pages build & deploy script.

## Setup

### 1. Generate a signing keystore & SHA-256 fingerprint

```bash
keytool -genkeypair \
  -v \
  -keystore signing/release.jks \
  -alias impro-twa \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000

keytool -list -v \
  -keystore signing/release.jks \
  -alias impro-twa | grep SHA256
```

Copy the `SHA256` fingerprint (uppercase hex with colons, e.g. `AA:BB:CC:...`).

### 2. Configure your domain & signing properties

1. Copy `signing/keystore.properties.example` to `signing/keystore.properties` and fill in your passwords.
2. Replace `impro.example.com` with your own domain in:
   - `android/app/src/main/res/values/strings.xml`
   - `android/app/src/main/res/xml/shortcuts.xml`
3. (Optional) Change `applicationId` / `namespace` in `android/app/build.gradle.kts` and `fileProvider` authority in `AndroidManifest.xml` if you want a custom package name (update `TWA_PACKAGE_NAME` to match).

### 3. Add Digital Asset Links & Share Target to your Impro web deployment

From your Impro web checkout:

```bash
cp path/to/impro-android-twa/web/src/assetlinks.11ty.js src/
cp path/to/impro-android-twa/web/src/js/shareTargetStore.js src/js/
mkdir -p functions
cp path/to/impro-android-twa/web/functions/share-target.js functions/
git apply --3way path/to/impro-android-twa/web/share-target.patch
```

Set `HOST_NAME`, `TWA_PACKAGE_NAME`, and `TWA_SHA256_FINGERPRINTS` when building/deploying (see `web/deploy-web.sh.example`), then deploy your site.

### 4. Verify Digital Asset Links

Confirm your site returns `200 OK`, `Content-Type: application/json`, and your exact package name + SHA-256 fingerprint:

```bash
curl -i https://impro.example.com/.well-known/assetlinks.json
```

### 5. Build & install the release APK

Open `android/` in Android Studio (or build with Gradle if installed) and build `assembleRelease`, then install on your phone:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

### 6. Enable `bsky.app` link interception

Android doesn't auto-verify `bsky.app` for third-party apps. Enable it once on your device:

**Settings → Apps → Impro → Open by default → Add link** → check `bsky.app` and `www.bsky.app`.

After that, tapping `bsky.app` links opens them directly inside your Impro TWA (rewritten to your host by `ImproLauncherActivity`).

## Troubleshooting

- **Browser URL bar is still visible:**
  - Verify `https://impro.example.com/.well-known/assetlinks.json` is reachable over HTTPS with no redirects and returns `application/json`.
  - Double-check that `sha256_cert_fingerprints` matches the **exact** keystore used to sign the installed APK (uppercase, colon-separated).
  - After updating `assetlinks.json`, clear the app's storage/cache or reinstall the APK so Chrome re-verifies Digital Asset Links.
- **Share Target images don't attach:**
  - Make sure the Service Worker (`/sw.js`) is registered and active (`src/js/app.js` registers it in `share-target.patch`).
  - Confirm `deploy/cloudflare/public/_routes.json` routes `/share-target` to your Pages Function for text-only fallback.

## License

MIT — see [LICENSE](LICENSE).
