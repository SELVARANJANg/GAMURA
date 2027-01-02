# GAMURA — Google Play Store Launch Checklist

Updated to match the **Google Play Store Launch & Monetization Playbook** (2027 · Android 16 / API Level 36+).
Open the live interactive Launch Hub inside the app at **`/playstore`** (or **`/gps`**) for real-time checks, the `assetlinks.json` generator, closed tester tracker, and package naming planner.

## 1. Technical PWA & TWA Readiness
- [x] `public/manifest.json` configured (`id`, `start_url: "/"`, `scope: "/"`, `display: "standalone"`, `theme_color: "#FFFFFF"`, `background_color: "#F5F5F7"`, separate `any` / `maskable` 192 & 512 PNG icons, and app shortcuts).
- [x] `public/site.webmanifest` synced with `manifest.json`.
- [x] `public/sw.js` service worker (`gamura-v9`) with offline caching, shell warmup, and `/.well-known/` verification bypass.
- [x] `public/offline.html` Apple-style offline fallback screen with one-tap Retry & Enter in Offline Mode.
- [x] In-app PWA install prompt (`src/hooks/usePWAInstall.ts` + `src/components/PWAInstallButton.tsx`) mounted in Launch Store and `/playstore`.
- [x] `public/.well-known/assetlinks.json` ready (replace `"PASTE:SHA256:FINGERPRINT:HERE"` after generating your Play Console app signing key).
- [x] `vercel.json` headers & SPA rewrite exclusions configured so `sw.js`, `offline.html`, `icons/`, manifests, embedded apps, and `/.well-known/assetlinks.json` serve cleanly.
- [x] Required policy pages live at `/privacy`, `/terms`, and `/delete-account`.
- [x] `<meta name="mobile-web-app-capable" content="yes" />` and iOS `apple-touch-icon` PNG configured in `index.html`.

## 2. Android Package (`.aab`) Generation
- **Route A — PWABuilder / Bubblewrap (Fastest, Free)**:
  1. Open [PWABuilder.com](https://www.pwabuilder.com/) and enter `https://gamura.vercel.app/`.
  2. Choose **Android > Google Play** and confirm target **Android 16 / API Level 36+**.
  3. Set Package ID: `com.gamura.app` (Version Code `1`, Version Name `1.0.0`).
  4. Download the `.aab` bundle, signing keystore (`.keystore` / `.jks`), and `assetlinks.json`.
  5. Store the signing keystore securely offline — never commit it to a public GitHub repo.
- **Route B — Capacitor (Best for AdMob / Play Billing / FCM)**:
  Wrap the web build inside Android Studio to add Google AdMob ads, In-App Purchases, or Subscriptions.

## 3. Google Play Console Setup
1. Register at [play.google.com/console](https://play.google.com/console) ($25 one-time fee; Personal account is recommended to start and can upgrade to Organization for free later with a D-U-N-S number).
2. Verify identity (Aadhaar / Passport / Driving License) + Android phone via the Play Console app.
3. Create app: **GAMURA** | Language: English | Free | App.
4. Copy the **SHA-256 certificate fingerprint** from **Test and release → Setup → App integrity → App signing**.
5. Generate your finalized file on `/playstore`, save it to `public/.well-known/assetlinks.json`, push to GitHub, and deploy to Vercel so `https://gamura.vercel.app/.well-known/assetlinks.json` serves it with no Chrome URL bar.

## 4. Required Listing Assets & Policy URLs
- **Icon**: `512×512` PNG (`/icons/icon-512.png`)
- **Feature Graphic**: `1024×500` PNG
- **Mobile Screenshots**: Phone & tablet screenshots
- **Privacy Policy URL**: `https://gamura.vercel.app/privacy`
- **Account Deletion URL**: `https://gamura.vercel.app/delete-account`
- **Short Description (max 80 chars)**: `Gamura - games, tools and your digital identity in one app.`

## 5. Closed Testing (12+ Testers for 14 Continuous Days)
- Aim for **15–16 testers** as a safety buffer (keep your 6 real friends/family + 8–10 from test-for-test developer communities like `r/AndroidClosedTesting`, `r/AndroidAppTesters`, `r/TestersCommunity`, or Testers Community / App Hive).
- Use a Google Group so testers can opt in without manual email entry.
- Keep real Android devices across different networks opening the app for 30 seconds every few days.
- On Day 15, click **Apply for production**.
