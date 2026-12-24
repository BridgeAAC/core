# How BridgeAAC is built

This page is for developers. It covers how the app is put together, where it keeps data, and how to build it for each platform.

---

## Goals

- **Works offline.** Boards, speech, editing, importing and exporting work with no internet. There's no telemetry and no server database. Online speech and voice downloads are optional.
- **Responds quickly.** A tap should light up and speak right away, so audio and UI work happens on the device.
- **Runs on cheap and old hardware.** Low-memory Android tablets and older iPads need to work.

---

## The pieces

| Part | What it uses |
| :--- | :--- |
| **UI** | Preact with `@preact/signals` |
| **Build** | Vite and TypeScript |
| **Reading `.ce` and `.c4v` files** | `sql.js`, SQLite compiled to WebAssembly |
| **Zip files (`.ce`, `.obz`)** | `fflate` |
| **Piper voices** | ONNX Runtime Web through `@diffusionstudio/vits-web` |
| **Built-in voice** | meSpeak |
| **Offline web app** | `vite-plugin-pwa` and Workbox |
| **Desktop apps** | Electron and `electron-builder` |
| **Android app** | Capacitor |
| **iPhone, iPad and Mac app** | A Swift app with a `WKWebView`, built with Xcode or `xtool` |

---

## Where data is kept

**IndexedDB**, in a database named `bridgeaac`:

- `vocabs`: boards, pages and buttons.
- `assets`: photos, pictures and recorded sounds.
- `kv`: settings and other small values.
- `tts_cache`: audio saved with **Save Vocabulary Audio**.

**Piper voice files** are kept in the browser's private file storage (OPFS) on the web. The iPhone, iPad and Mac app keeps them in its own cache folder.

**The service worker** precaches the app's code, styles, WebAssembly and symbols, so the app opens and works with no connection.

### Built-in symbols

- BridgeAAC's symbols are SVG drawings written in TypeScript under `src/data/symbol-sets/`, using shared drawing helpers in `draw.ts`.
- `src/data/symbols.ts` combines the sets and maps words to symbols with an alias table, so `television` and `tv` get the same picture.
- Buttons refer to them as `svg:bs-<id>`. They're part of the code, so they need no network, and they're embedded in exported `.ce` files.
- After changing symbols, run `npm run store:assets`, `npm run brand:assets` and `node scripts/generate-symbol-sheet.mjs` to redraw the images in the README, store listings and this wiki.

---

## Running it locally

You need Node.js 24 (what CI uses) and npm.

```bash
git clone https://github.com/bridgeaac/core.git
cd core
npm install
npm run dev
```

Then open `http://localhost:5173`.

```bash
npm run typecheck
npm test
npm run build
npm run build:app
```

- `npm run build` builds the website into `dist/`, with the app in `dist/app/`.
- `npm run build:app` builds the app alone into `dist/`, which is what the iOS, Android and desktop apps use.

---

## Desktop apps

```bash
npm run desktop:start
npm run desktop:build:win
npm run desktop:build:mac
npm run desktop:build:linux
```

`desktop:start` runs the app in Electron. The build scripts write installers to `release/`: an NSIS installer and portable `.exe` for Windows, a `.dmg` for Mac, and an AppImage and `.deb` for Linux.

---

## Android

```bash
npm run android:init
npm run android:build
npm run android:bundle
```

`android:init` creates the Capacitor project the first time. `android:build` makes a debug APK, and `android:bundle` makes a release bundle for Google Play.

---

## iPhone, iPad and Mac

The Swift app is in `Package.swift`, `Sources/BridgeAAC/` and `apple/`.

```bash
npm run ios:sync
npm run ios:build
```

`ios:sync` builds the app and copies it into the Swift app's bundle. `ios:build` builds it with `xtool`.

---

## Deployment

- **Cloudflare Pages** hosts [bridgeaac.org](https://bridgeaac.org) and the web app at [bridgeaac.org/app](https://bridgeaac.org/app/).
- **One address for the website and the app.** The website is in `site/` and the app is built into `/app/`. They share one origin, so boards, voices and settings saved before the move are still there. One service worker at `/sw.js` covers both, so the app keeps working offline. When someone opens bridgeaac.org on a device where they've used BridgeAAC, or from a home screen icon, `site/go.js` sends them to the app. `bridgeaac.org/?home` always shows the website.
- **GitHub Actions** in `.github/workflows/` typecheck, test and build every pull request. Merging to `main` deploys the website and builds the desktop and Android apps.
