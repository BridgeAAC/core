# Every network connection BridgeAAC makes

This is the complete list of outside addresses the BridgeAAC app can contact, when it contacts them, and what it sends. It covers the web app, the iPhone and iPad app, the Android app and the desktop app.

**This list is enforced by a test.** [`tests/network.test.ts`](../tests/network.test.ts) scans the app's source code, the desktop app, the iPhone and iPad app, the website's server functions and the speech engine for web addresses, including addresses written without `https://`. It fails if any address isn't listed here. A new connection can't be added without updating this page.

## With default settings

After the app is installed or first loaded, using it with default settings makes **no network requests**, except:

- **Updates.** The web app checks `bridgeaac.org` for a new version when it's opened online. The app store versions update through the app store.
- **Mulberry pictures in the web app.** The web app downloads a Mulberry Symbols picture from `bridgeaac.org` the first time a board uses it, then keeps it on the device. The installed apps include every Mulberry picture, so they never download them.

Tapping buttons, building messages and speaking are fully offline. Boards, settings, notes and voices are stored on the device.

## Requests the app can make

| Address | Feature | Default | When | What is sent |
|---|---|---|---|---|
| `bridgeaac.org` | Loading and updating the web app | On (web app only) | When the web app is opened online | A normal page request. No account or identifier. |
| `bridgeaac.org` (`/app/mulberry/`) | Mulberry Symbols pictures | On (web app only) | The first time a board shows a picture, then kept on the device | The name of the picture file |
| `bridgeaac.org` (`/api/tts`) | Online speech relay | **Off** (website and desktop only; not in app store versions) | Only when an online voice is chosen and speaking | The words being spoken and the language. The relay forwards them to Google without your IP address and keeps nothing. |
| `translate.googleapis.com` | Online speech, through the relay | **Off** | Contacted by the relay server, never by the device | The words being spoken and the language |
| `voices.bridgeaac.org` | Natural voice downloads | Only when you tap Download | Once per voice | The name of the voice file |
| `huggingface.co`, `raw.githubusercontent.com`, `cdn.jsdelivr.net`, `cdnjs.cloudflare.com`, `unpkg.com` | Backup sources for voice downloads | Only when you tap Download | Only if the voice server can't be reached | The name of the voice or engine file |
| A voice server you set | Self-hosted voice downloads | **Off** | When you tap Download, if set in **Settings → Speech → Voice download server** | The name of the voice file |
| Your school district's BridgeAAC Cloud server, and its picture storage | School district sync | **Off** until an adult with the PIN joins a district | While joined | Boards, pictures added to buttons and photo scenes, and tablet health (battery, app version, whether the offline voice is ready). Never speech, messages, phrase history, the word use log, sounds, the About Me page or caregiver notes. |
| `github.com` | Desktop and Android downloads | Only when tapped | When you choose to download an installer | A normal download request |

## Website-only

| Address | Feature | When | What is sent |
|---|---|---|---|
| `www.youtube-nocookie.com` | Videos on the help pages | Only when someone presses play on a video | A normal video request. Until then the page shows a picture stored on bridgeaac.org and nothing loads from YouTube. |
| `oauth2.googleapis.com`, `admin.googleapis.com`, `www.googleapis.com` | Joining the Android beta from the website | Only when someone submits the beta form | The email address entered, which is added to the BridgeAAC Android testers group in Google Workspace so Google Play can offer the beta. Contacted by the website's server, not by the app. |

## Links that only open when tapped

These open in the browser when someone taps them. The app doesn't contact them on its own: `github.com` (source code, releases, disclaimer), `creativecommons.org`, `opensource.org`, `hcb.hackclub.com`, `hackclub.com`, `apps.apple.com`, `play.google.com`.

## Not network addresses

`www.w3.org` and `schema.org` appear in the code as names inside SVG and structured data, and `mulberrysymbols.org` is written into exported boards as the Mulberry Symbols license credit. Nothing is downloaded from them.

## Desktop app

The desktop app serves the app from a private server on `127.0.0.1` (your own computer). It is reachable only from the same computer, answers only BridgeAAC's own pages, and runs every window in a sandbox. Its spellchecker is off, so it never downloads dictionaries.

## How to check it yourself

- **Airplane mode test.** Load the app once, turn on airplane mode, and use it. Boards, speech and downloaded voices keep working.
- **Watch the traffic.** In a desktop browser, open the developer tools' Network tab and use the app. With default settings, tapping and speaking makes no requests.
- **Read the code.** Everything is open source at [github.com/BridgeAAC/core](https://github.com/BridgeAAC/core).

See also the [Privacy Policy](https://bridgeaac.org/privacy).
