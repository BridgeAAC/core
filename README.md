<div align="center">
  <img src="public/icon.svg" alt="BridgeAAC logo" width="80" height="80" />
  <h1>BridgeAAC</h1>
  <p><strong>Free, open-source communication software for people who can't rely on speech.</strong></p>
  <p>
    <a href="https://bridgeaac.org"><strong>Website</strong></a> &bull;
    <a href="https://apps.apple.com/us/app/bridgeaac/id6835693845"><strong>App Store</strong></a> &bull;
    <a href="https://bridgeaac.org/app/"><strong>Open the app</strong></a> &bull;
    <a href="https://github.com/BridgeAAC/core/wiki"><strong>Documentation</strong></a> &bull;
    <a href="#project-status"><strong>Status</strong></a> &bull;
    <a href="#governance-and-funding"><strong>Governance and funding</strong></a> &bull;
    <a href="#developing"><strong>Developing</strong></a>
  </p>
  <p>
    <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg" /></a>
    <a href="https://github.com/BridgeAAC/core/actions/workflows/ci-deploy.yml"><img alt="CI" src="https://github.com/BridgeAAC/core/actions/workflows/ci-deploy.yml/badge.svg" /></a>
    <a href="https://hosted.weblate.org/projects/bridgeaac/"><img alt="Translation status" src="https://hosted.weblate.org/widget/bridgeaac/svg-badge.svg" /></a>
  </p>
</div>

---

## Mission

Augmentative and alternative communication (AAC) lets people who can't rely on speech talk by tapping pictures and words that a device speaks aloud. Autistic children and adults, and people with cerebral palsy, Down syndrome, apraxia, ALS or a brain injury, may depend on it every day.

Commercial AAC apps usually cost hundreds of dollars, on top of the device. That price keeps many families, classrooms and clinics without a tool their child or client needs.

BridgeAAC exists so that cost is never the reason someone can't communicate. The app is:

- **Free, with every feature.** No paywalls, subscriptions, ads or "pro" version, now or later.
- **Private.** No accounts, analytics or tracking. Boards, messages and notes stay on the device.
- **Offline.** Speaking, building messages and editing boards all work with no internet connection.
- **Open.** All source code is public under the MIT License, so anyone can inspect, audit, improve or host it.
- **Runs on what people already own.** iPad, iPhone, Android, Chromebook, Windows, Mac, Linux, or any modern web browser.

### Why it was started

BridgeAAC was started by Kash Cotton, a 15-year-old developer in California, whose older sister uses an iPad to communicate. Seeing what families pay for AAC software led to building a version that anyone can use for free.

---

## Project status

[Beta testing guide](https://bridgeaac.org/beta/) for TestFlight and Google Play users, including how to update, back up boards and send feedback.

| Platform | Status |
| :--- | :--- |
| Web app | **Available** at [bridgeaac.org/app](https://bridgeaac.org/app/). Installable on any device and works offline. |
| iPad and iPhone | [Download BridgeAAC on the App Store](https://apps.apple.com/us/app/bridgeaac/id6835693845) for free. Launched December 15, 2026. Use the direct link if search hasn’t caught up yet. |
| Android | Our [Google Play closed test](https://bridgeaac.org/try/#android) reached **12 testers**. Thank you! Please stay opted in for 14 consecutive days and keep using BridgeAAC. |
| Windows, macOS and Linux | **Beta** installers on [GitHub Releases](https://github.com/BridgeAAC/core/releases). |
| Interface languages | **10** built in (English, Spanish, French, German, Portuguese, Italian, Arabic, Chinese, Hindi, Tagalog), with more added by volunteers on [Weblate](https://hosted.weblate.org/projects/bridgeaac/). |

Changes in each version are listed in **[CHANGELOG.md](CHANGELOG.md)**.

---

## Screenshots

<div align="center">
  <img src="docs/images/screenshots.webp" alt="A slideshow of BridgeAAC screenshots: the BridgeWords 60 board on an iPad and a phone, the five layouts (Standard, Picture message, Toolbar at the bottom, Side controls and Focus), modeling, a board with most buttons hidden, the calm theme, the planner, moods, games, the word use log and natural voices" width="100%" />
</div>

<details>
<summary><strong>See every screenshot</strong></summary>

<br />

<div align="center">
  <img src="docs/images/01-communication-board.png" alt="The BridgeWords 60 board on an iPad, with a message in the message bar" width="92%" />
  <p><em>BridgeWords 60 with word suggestions and the message bar. Colors follow word type.</em></p>
</div>

<br />

| Calm theme | Planner |
| :---: | :---: |
| <img src="docs/images/02-calm-sensory-mode.png" alt="The board in the calm theme" width="100%" /> | <img src="docs/images/03-daily-planner-rewards.png" alt="The daily planner with morning routine steps checked off" width="100%" /> |
| *Lower glare and softer colors for kids who find bright screens rough.* | *A visual daily schedule with spoken steps and star rewards.* |

| Moods | Games |
| :---: | :---: |
| <img src="docs/images/04-mood-tracker-analytics.png" alt="The mood check-in screen with a coping tip and mood history" width="100%" /> | <img src="docs/images/05-gamified-learning.png" alt="The sentence builder game" width="100%" /> |
| *Log how you feel, tap a coping phrase, and check past check-ins.* | *Sentence builder and emotion matching games that speak every tile.* |

| Modeling | Start small |
| :---: | :---: |
| <img src="site/images/tour/06-modeling.jpg" alt="Modeling mode, with the word want lit up on the board and the message bar left empty" width="100%" /> | <img src="site/images/tour/07-start-small.jpg" alt="The board with most buttons hidden, leaving I, you, want, go, like, eat, play, more, help, yes and no" width="100%" /> |
| *Show words on the person's own board. Taps light up and speak, but stay out of their message.* | *Hide buttons and bring them back as words are learned. Every word stays in the same place.* |

| Word use log | Speech settings |
| :---: | :---: |
| <img src="site/images/tour/08-word-log.jpg" alt="The word use log with totals, a chart of words used each day, and the most used words" width="100%" /> | <img src="docs/images/06-offline-voices-customization.png" alt="Speech settings with downloadable Piper voices" width="100%" /> |
| *An optional log of which words get used, kept on the device. Shown here with sample data.* | *Download natural Piper voices once and they speak offline from then on.* |

<div align="center">
  <img src="docs/images/iphone-board.png" alt="The board on an iPhone, with the message I want more" width="32%" />
  <p><em>The same board on a phone, with the tools in one row.</em></p>
</div>

#### Five layouts

Same board, same words, same places. Only the controls around it move. Change it any time in **Settings → Display**.

| Standard | Picture message |
| :---: | :---: |
| <img src="site/images/layouts/classic.jpg" alt="The standard layout, with the toolbar across the top, the message bar and Speak below it, and the board underneath" width="100%" /> | <img src="site/images/layouts/strip.jpg" alt="The picture message layout, where the message I want to play shows a picture above each word" width="100%" /> |
| *The BridgeAAC layout: the toolbar and message at the top.* | *Each word in the message shows its picture, in a larger message bar. Helpful for people who are still learning to read.* |

| Toolbar at the bottom | Side controls |
| :---: | :---: |
| <img src="site/images/layouts/tabs.jpg" alt="The toolbar at the bottom layout, with the message bar at the top and the tools along the bottom edge" width="100%" /> | <img src="site/images/layouts/rail.jpg" alt="The side controls layout, with Speak, Word, Letter, Clear, Save and Show in a column to the right of the board" width="100%" /> |
| *The message at the top, and Home, Back and the other tools in a bar along the bottom.* | *Speak, Delete and Clear in a column beside the board, so the message bar and the buttons get more room.* |

<div align="center">
  <img src="site/images/layouts/focus.jpg" alt="The focus layout, with only Home, Back, the message, Speak, Word, Clear and a menu button above the board" width="49%" />
  <p><strong>Focus</strong><br /><em>Only Home, Back, the message, Speak, Delete and Clear. Everything else is in the More menu.</em></p>
</div>

</details>

---

## Features

### Vocabulary
**BridgeWords**, the built-in vocabulary, puts high-frequency core words on the home page, groups them by part of speech and colors them with the modified Fitzgerald Key. It comes in 42, 60, 84 and 108 buttons per page, and includes word endings for grammar, a keyboard with offline word prediction, and a **Find a Word** guide that highlights each step for modeling. **Core 50** is a 50-word core board with a Mulberry symbol on every button.

BridgeWords is new and hasn't been studied in published research. Communicators who already do well with an established language system should keep it; BridgeAAC can open backups from several of those apps. The design and its limits are explained in **[Vocabulary Design and Clinical Foundations](https://github.com/BridgeAAC/core/wiki/Vocabulary-Design-and-Clinical-Foundations)**.

### Pictures
- **770+ original symbols**, drawn for BridgeAAC and released under the MIT License, so boards work without an internet connection and can be printed and shared freely.
- **3,200+ [Mulberry Symbols](https://mulberrysymbols.org)** by Steve Lee (CC BY-SA 4.0), included in the app and used automatically when a word has no BridgeAAC symbol.
- Offline symbol search in the button editor, emoji, and your own photos.
- Every symbol set is licensed for any use, including in schools. Non-commercial libraries such as ARASAAC aren't used.

### Speech
- **Natural neural voices (Piper)** that run on the device after a one-time download, in English (US and UK), Spanish, French, German, Portuguese, Italian, Arabic, Hindi and Mandarin Chinese.
- A **built-in voice** that works immediately with no download, and support for the device's own system voices.
- An **audio cache** that prepares every button on a board in advance so taps speak instantly.
- Optional online voices, off by default, sent through BridgeAAC's relay so Google never sees the user's IP address.

### Access
- **Motor access:** hold time, repeat filtering, activate on release, dwell selection for eye-gaze and head tracking, and 1-switch or 2-switch scanning.
- **Partner-assisted scanning** for people who can't touch the screen or use a switch: a partner steps through rows and buttons and taps **Yes** when the person signals.
- **Photo scenes:** turn a photo into a page with spots that speak.
- **Toolbar buttons:** hide any toolbar button the person doesn't use, or pick **Just the basics**. Settings always stays.
- **Quick phrases:** a row of urgent phrases (Stop, Help, I need a break…) that stays on screen on every page.
- **Five layouts**, from the standard BridgeAAC screen to a picture message bar, a bottom toolbar, side controls and a minimal Focus layout.
- **Themes:** light, dark, high contrast and a low-glare **Calm** theme for sensory comfort, plus a dyslexia-friendly font.
- **PIN lock** so boards and settings aren't changed by accident.

### Tools for families, teachers and therapists
- Visual daily planner with spoken steps and star rewards, quick-phrase soundboard, mood check-ins with coping phrases, and sentence-building and emotion games.
- **About Me** communication passport (allergies, triggers, calming strategies, emergency contacts).
- **Caregiver Notes**, encrypted on the device with AES-256-GCM when a passcode is set.
- **Modeling:** a partner taps words on the person's own board to show them, without adding them to the message.
- **Word use log** (off unless turned on): words used per day, words a partner modeled, and a CSV export for progress notes. It stays on the device.
- **Hide words and show them over time** without moving any other button, and **lock button positions** so learned places stay the same.
- **Print** any page or the whole board as a paper communication book.

### Bringing existing boards
- Full **Open Board Format** (`.obf`, `.obz`) import and export.
- Imports `.ce`, `.c4v` and `.wf` backups on the device, keeping layout, colors, pictures, folders and word endings, so families don't have to rebuild a board by hand.

---

## Languages

BridgeAAC has 10 starter vocabularies (11 pages each: Home, Questions, Social, People, Food & Drink, Feelings & Needs, Places, Time, Numbers, Colors, and Quick Chat), translated menus, offline word prediction, and localized keyboards:

| Code | Language | Native Name | Direction | Offline Prediction | Piper Neural Voices |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `en` | English | English | LTR | Yes | `en_US-ljspeech-medium`, `en_US-kristin-medium`, `en_US-joe-medium`, `en_GB-alba-medium`, plus `en_US-amy-low`, `en_US-hfc_female-medium`, `en_US-hfc_male-medium`* |
| `es` | Spanish | Español | LTR | Yes | `es_MX-ald-medium`, `es_ES-davefx-medium` |
| `fr` | French | Français | LTR | Yes | `fr_FR-siwis-medium` |
| `de` | German | Deutsch | LTR | Yes | `de_DE-thorsten-medium` |
| `pt` | Portuguese | Português | LTR | Yes | `pt_BR-faber-medium` |
| `it` | Italian | Italiano | LTR | Yes | `it_IT-paola-medium`, plus `it_IT-riccardo-x_low`* |
| `ar` | Arabic | العربية | **RTL** | Yes | `ar_JO-clartts-medium`, plus `ar_JO-kareem-medium`* |
| `zh` | Chinese (Mandarin) | 中文 (普通话) | LTR | Yes | `zh_CN-chaowen-medium`, plus `zh_CN-huayan-medium`* |
| `hi` | Hindi | हिन्दी | LTR | Yes | `hi_IN-rohan-medium` |
| `tl` | Tagalog / Filipino | Tagalog | LTR | Yes | Built-in synth + System TTS |

\* New downloads of these six voices are paused while we review permissions. Installed copies remain available on personal devices. Removing one prevents reinstallation while downloads are paused. School devices continue to use the other voices.

**Help translate the menus into your language.** Anyone can add a language or fix a translation on [Weblate](https://hosted.weblate.org/projects/bridgeaac/app-interface/), with no coding. A new language shows up in the app once 80% of it is done. See [docs/translations.md](docs/translations.md).

---

## Privacy and security

BridgeAAC is built for kids, so it collects as little as possible:

- **No accounts, ads, analytics or tracking.** Boards, settings, notes and recordings stay on the device in local storage.
- **Works offline, and stays offline.** After the first load, tapping, building messages and speaking make no network requests. The only connections are app updates and features you choose: voice downloads, online voices and joining a school district.
- **Every connection is listed and tested.** **[docs/network.md](docs/network.md)** lists every address the app can contact, when, and what it sends, and an automated test fails if the code ever contacts an address that isn't on that list. Online voices always go through BridgeAAC's relay, so Google never sees your IP address. You can check it yourself: load the app, turn on airplane mode, and keep using it.
- **Encryption:** caregiver notes and encrypted backups use AES-256-GCM with keys from PBKDF2-HMAC-SHA-512 (210,000 rounds), the symmetric algorithms the NSA's CNSA 2.0 suite lists for resisting quantum computers. PIN checks take the same time whether they're right or wrong.
- **Locked-down app:** the website and desktop app use a strict Content Security Policy. Desktop windows are sandboxed, and the online voice relay only answers BridgeAAC itself.
- **Checked code:** every change runs type checks, 220+ automated tests and CodeQL security scanning, and Dependabot keeps dependencies up to date.

Found a security problem? Please follow **[SECURITY.md](SECURITY.md)** instead of opening a public issue.

---

## Install

The fastest way to start is the web app: open **[bridgeaac.org/app](https://bridgeaac.org/app/)** and use it right away, or add it to the home screen to run full-screen and offline.

- **iPad and iPhone:** [Download BridgeAAC on the App Store](https://apps.apple.com/us/app/bridgeaac/id6835693845), or open [bridgeaac.org/app](https://bridgeaac.org/app/) in Safari and choose **Share → Add to Home Screen**.
- **Android:** join the [Google Play closed test](https://bridgeaac.org/try/#android), or open [bridgeaac.org/app](https://bridgeaac.org/app/) in Chrome and choose **Install app**.
- **Windows, macOS and Linux:** download the installer from [GitHub Releases](https://github.com/BridgeAAC/core/releases).

Step-by-step guides, including setting up a dedicated communication tablet, are in the **[documentation](https://github.com/BridgeAAC/core/wiki)**.

---

## Governance and funding

### Who runs BridgeAAC
BridgeAAC is built and maintained by **Kash Cotton** and operated by **Darcy Cotton**, Kash's parent, as individuals in California. Darcy Cotton holds the BridgeAAC name and logo (see [TRADEMARKS.md](TRADEMARKS.md)) and is responsible for the project's legal agreements, including the [Terms of Use](https://bridgeaac.org/terms) and [Privacy Policy](https://bridgeaac.org/privacy).

BridgeAAC is fiscally sponsored by **The Hack Foundation** (doing business as [Hack Club](https://hackclub.com/hcb/)), a 501(c)(3) nonprofit, EIN 81-2908499. Hack Club holds and manages the money donated to the project through [HCB](https://hcb.hackclub.com/bridgeaac).

Development happens in public. Every change runs through automated tests and security scanning before it is deployed. Outside contributions, translations and bug reports are welcome (see [CONTRIBUTING.md](CONTRIBUTING.md)).

### Commitments
- The app stays **free and fully featured** for everyone. Nothing will be removed from the free app to be sold.
- The app's code stays **open source** under the MIT License.
- The app collects **no personal data**, and every network connection it can make is published in [docs/network.md](docs/network.md) and enforced by a test.
- Third-party material is used only under licenses that allow it, and is credited in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

### How money is used
BridgeAAC has no investors and no revenue from the app. Donations are held by Hack Club on the project's behalf and go toward the costs of keeping it free and available:

- Apple Developer Program and Google Play developer accounts, required to publish in the app stores
- Hardware for building and testing on Apple and Android devices
- Hosting for the website and the natural-voice download server, and the domain

**[Donate through HCB](https://hcb.hackclub.com/donations/start/bridgeaac)**. Donations are tax-deductible in the U.S. to the extent the law allows, and the project's account is at [hcb.hackclub.com/bridgeaac](https://hcb.hackclub.com/bridgeaac).

### School districts
A separate service, **BridgeAAC Cloud**, is in development to help school districts manage boards across many student tablets from a web dashboard. It is a distinct product, not part of this repository, and it doesn't change the free app: families, teachers and therapists keep every feature at no cost. Details are in **[DISTRICTS.md](DISTRICTS.md)** and at [bridgeaac.org/districts](https://bridgeaac.org/districts).

---

## Developing

You need Node.js 24 or newer.

```bash
npm install
npm run dev         # local dev server
npm run typecheck   # TypeScript check
npm test            # Vitest suite
npm run i18n:check  # how complete each interface language is
npm run i18n:extract # update src/locales/en.json after adding t() text
npm run build       # website into dist/, with the app in dist/app/
npm run build:app   # app only, into dist/ (used by the iOS, Android and desktop builds)
```

### Project layout

| Folder | What's in it |
| :--- | :--- |
| `site/` | The bridgeaac.org website: home page, about, downloads, districts, privacy and terms. `go.js` sends people who already use the app from bridgeaac.org to bridgeaac.org/app |
| `src/` | The app: Preact UI (`ui/`), speech, scanning and prediction (`engine/`), local storage and encryption (`store/`), board import and export (`io/`), school district sync (`sync/`) and translations (`locales/`) |
| `tests/` | Vitest tests |
| `electron/` | Windows, macOS and Linux desktop app |
| `Sources/` | Native iPad and iPhone app (Swift), built with xtool |
| `worker/`, `functions/` | Cloudflare Worker for the website and the online voice relay |
| `voices-server/` | Self-hosted voice server for Coolify or Docker. See its **[README](voices-server/README.md)** |
| `scripts/` | Build helpers, including the dependency patches that point voice downloads at the voice server |
| `wiki/` | Source for the [GitHub wiki](https://github.com/BridgeAAC/core/wiki) |

### CI and releases

GitHub Actions handles CI/CD automatically:
- `.github/workflows/ci-deploy.yml` runs typecheck, tests, and builds/deploys the web app to Cloudflare Pages (`bridgeaac.org`).
- `.github/workflows/build-apps.yml` builds the desktop installers, Android app and iOS app. Pushes to `main` update the "latest" GitHub release and Google Play internal testing. `v*` tags publish a versioned release and send the iOS build to TestFlight.
- `.github/workflows/codeql.yml` runs CodeQL security scanning, and Dependabot opens weekly update pull requests.

What changed in each version is in **[CHANGELOG.md](CHANGELOG.md)**.

### Hosting your own voices

Schools, clinics or anyone else can host the voice files themselves. Run the `voices-server` folder with Docker or Coolify, then put its address in **Settings → Speech → Voice download server**. Setup steps are in **[voices-server/README.md](voices-server/README.md)**.

### Contributing

Pull requests are welcome, including ones made with AI tools. Please read **[CONTRIBUTING.md](CONTRIBUTING.md)** first: it covers the [Contributor License Agreement](CLA.md), testing, and what to say about AI help in your pull request.

---

## Contact

- **Help and bug reports:** [support@bridgeaac.org](mailto:support@bridgeaac.org), or [open an issue](https://github.com/BridgeAAC/core/issues). Problems that stop someone from communicating are treated as the top priority.
- **Security issues:** follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
- **Schools, clinics, partners and press:** [hello@kashcotton.com](mailto:hello@kashcotton.com)

---

## License and legal

- **License:** the code and BridgeAAC's own symbols are released under the **[MIT License](LICENSE)**, provided as-is with no warranty. Mulberry Symbols by Steve Lee are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Voices, pictures and libraries are credited in **[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)**.
- **Not a medical device:** BridgeAAC is communication software. It isn't FDA-cleared and doesn't replace a speech-language pathologist. See **[DISCLAIMER.md](DISCLAIMER.md)**.
- **No emergency calling:** BridgeAAC can't contact 911 or other emergency services. Make sure the person using it always has another way to get help.
- **Trademarks:** BridgeAAC™ and its logo are trademarks of Darcy Cotton (U.S. application Serial No. 50259084, pending); the MIT License covers the code, not the name (see **[TRADEMARKS.md](TRADEMARKS.md)**). WordPower™ is a trademark of Inman Innovations, Inc. and SymbolStix® is a trademark of n2y LLC. File formats are named only to describe compatibility with backups people already own. BridgeAAC isn't affiliated with PRC-Saltillo, Inman Innovations, n2y, Tobii Dynavox, Apple or Google.
- **Terms and privacy:** [Terms of Use](https://bridgeaac.org/terms) · [Privacy Policy](https://bridgeaac.org/privacy)
