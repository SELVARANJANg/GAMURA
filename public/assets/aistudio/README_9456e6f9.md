# GAMURA Sense

Five instruments in one installable PWA: **Sound meter · Bubble level · Compass · Motion/g-force · Device & network diagnostics.**

- No storage: no localStorage, cookies, IndexedDB or database. Readings live in memory and vanish when you close the app.
- No API keys, no accounts, no analytics, no third-party requests.
- Service worker caches only the app's own files for offline use.
- Strict CSP and security headers included for Vercel and Firebase.
- 6 languages, auto-detected: English, Español, Français, हिन्दी, தமிழ், 中文.

## Deploy

**GitHub:** create a repo, then `git init && git add . && git commit -m "GAMURA Sense" && git remote add origin <url> && git push -u origin main`

**Vercel:** Import the GitHub repo. Framework preset: *Other*. No build command, no output directory. Deploy.

**Firebase:**
```
npm i -g firebase-tools
firebase login
firebase init hosting   # public dir: . | single-page app: No | don't overwrite files
firebase deploy
```
(`firebase.json` is already included.)

HTTPS is required for the microphone and motion sensors; Vercel and Firebase provide it.

## Notes
- Decibel reading is approximate (phone mics differ). Use it for relative comparison.
- iOS asks for motion permission once via a button; Android grants it automatically.
