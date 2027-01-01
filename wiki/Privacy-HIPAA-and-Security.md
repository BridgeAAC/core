# Privacy, HIPAA & Security

BridgeAAC is a **local-first** app. It has no accounts, no analytics and no trackers. Everything a communicator or caregiver creates is stored on their own device. Because BridgeAAC is used by children, autistic people, patients and their families, this page describes exactly what does and does not leave the device, including the optional features that use the internet.

---

## 1. What stays on the device

The following are stored only in the device's local storage (IndexedDB, localStorage and OPFS in the browser, or the app sandbox on iOS and desktop). BridgeAAC never uploads them:

- Vocabularies, boards, button labels, custom photos and recorded audio
- The message bar, phrase history and anything typed or spoken, **with online speech left off** (the default; see section 2)
- Mood logs, planner tasks, the "About Me" profile and Caregiver Notes
- Settings, including the PIN, which is stored as a salted hash
- The **word use log**, if you turn it on (it's off by default): for each day, which board buttons and quick phrases were used, which words a partner modeled, and how many messages were spoken. It's kept for about 13 months, is included in encrypted backups, and is deleted by **Clear log** or **Erase all data**. It leaves the device only if you tap **Export CSV**, and CSV files aren't encrypted.

They leave the device only when you export a file yourself (`.bridge`, `.obz`, `.ce`, `.txt`, a word use `.csv` or a settings backup) or print a board. Exported files are **not encrypted**, so store and share them carefully.

---

## 2. Everything that uses the network

| Feature | Default | What is sent | Sent to |
| :--- | :---: | :--- | :--- |
| **Online Natural voices** ("Online Natural (US/UK English)") | **Off** | The text being spoken | Google's text-to-speech service, directly or through the bridgeaac.org `/api/tts` proxy |
| **Online system voices** (such as "Google US English" in Chrome or "Microsoft … Online" in Edge) | **Off**, used only if you pick one; Settings labels them as online | The text being spoken, sent by the browser | The browser maker's speech service |
| Mulberry Symbols pictures (web app only) | On, for boards that use them | The name of the picture file, the first time it's shown | The bridgeaac.org web host |
| Piper neural voice downloads | Only when you tap Download | The name of the voice model | The voice CDN, or the custom mirror you configure |
| Pictures in imported boards | Only for boards that link to pictures on another website | A normal picture request, which shows that website the device's IP address | The websites named in the board file |
| School district sync (Settings → Privacy) | Off until an adult with the PIN joins a district | Boards, pictures added to buttons and photo scenes, and device health (battery level, charging, free storage, app version, whether the offline voice is ready). Never speech, messages, phrase history, the word use log, sounds, the About Me page or caregiver notes | The school district's BridgeAAC Cloud server shown before joining |
| Loading or updating the web app | On (web/PWA) | Standard web requests for the app's files | The bridgeaac.org web host |

Online speech is **off by default** and can be switched on or off in **Settings → Privacy → Online features** or **Settings → Speech**. Symbol search in the Button Editor runs on the device and sends nothing. When online speech is off, the Online Natural voices are disabled, and any existing selection of one is spoken by an on-device voice instead.

Like any website, the web host can see standard request information such as IP addresses when the app is loaded. To avoid this, install the desktop or iOS app, or use the installed PWA offline.

---

## 3. Offline speech

With online speech off, all speech is generated on the device:

- **Piper neural voices** (ONNX and WebAssembly) run locally once downloaded.
- **System voices** use the operating system's speech engine. They are run by the OS vendor, and some browsers or operating systems may use cloud voices for certain voice choices. Choose a voice marked local/offline in your OS if this matters to you.
- **The built-in meSpeak voice** is bundled with the app and always works offline.

---

## 4. PIN lock and Caregiver Notes

**Settings PIN.** The PIN in Settings → Privacy stops Edit Mode, Vocabularies and Settings from being opened by accident. It is stored as a salted PBKDF2-HMAC-SHA-512 hash, not as plaintext. It is an **access lock, not encryption**. Anyone with full access to the browser's storage (for example through developer tools on an unlocked computer) can remove it. It does not protect boards or settings from someone with that level of access.

**Caregiver Notes.** When a Caregiver Notes passcode is set, the notes are **encrypted on the device** with AES-256-GCM, using a key derived from the passcode with PBKDF2-HMAC-SHA-512 (210,000 iterations). The stored data cannot be read without the passcode.

- A short numeric passcode can be guessed by someone who copies the device's storage. **Use 8 or more characters** for meaningful protection.
- If the passcode is forgotten, encrypted notes **cannot be recovered**.
- Notes exported to `.txt` are plaintext.
- Notes from older versions are encrypted automatically the first time they are unlocked.

The most effective protection is still the device's own **screen lock and storage encryption**, which iOS, Android, ChromeOS and modern Windows and macOS provide.

---

## 5. HIPAA

BridgeAAC is **not certified as HIPAA compliant**, and this project does not sign Business Associate Agreements. HIPAA compliance depends on how an organization deploys and manages its devices, not on an app alone.

What we can say from the source code:

- BridgeAAC has no accounts or central database, so BridgeAAC does not receive or store communication content.
- With both online features left **off**, the app does not transmit communication text or vocabulary contents.
- With **online speech on**, spoken text goes to Google through our proxy. Organizations handling PHI should leave it off.
- Device security (screen locks, encryption, MDM, who can access the device) remains the organization's responsibility.

Covered entities should do their own risk assessment before using BridgeAAC with patients.

---

## 6. No analytics or tracking

- No Google Analytics, Firebase, Mixpanel, Sentry, PostHog or similar SDKs
- No advertising SDKs or tracking pixels
- No telemetry
- No selling of data, because no data is collected

The full source is MIT-licensed and open to audit at [github.com/BridgeAAC/core](https://github.com/BridgeAAC/core). If you find something that contradicts this page, please report it.

---

## 7. Donations
The app never asks for money and can't take a payment. Donations are made on the website through [HCB](https://hcb.hackclub.com/donations/start/bridgeaac), run by The Hack Foundation (Hack Club), BridgeAAC's fiscal sponsor and a 501(c)(3) nonprofit. HCB collects the payment details, so BridgeAAC never sees card numbers. HCB may show BridgeAAC a donor's name, email address and amount, which are used only for records and to say thank you.

## 8. Reporting a security or privacy issue

- **Contact**: [support@bridgeaac.org](mailto:support@bridgeaac.org?subject=Security%20Vulnerability%20Report%20-%20BridgeAAC)
- **GitHub private reporting**: [Report a vulnerability](https://github.com/BridgeAAC/core/security/advisories/new)

See [SECURITY.md](https://github.com/BridgeAAC/core/blob/main/SECURITY.md) for the full disclosure policy.
