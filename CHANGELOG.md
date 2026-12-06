# Changelog

## 1.1.2 (December 2026)

### Pictures

- **ARASAAC is no longer part of BridgeAAC.** ARASAAC pictograms are licensed for non-commercial use only. Online ARASAAC symbol search and "Add ARASAAC pictures" are gone, and the app no longer contacts `arasaac.org`.
- Boards that already had ARASAAC pictures get the matching BridgeAAC symbol the next time they're opened. Buttons with no match show their label badge, and you can pick a new picture in the Button Editor. A board named "ARASAAC Core 50" is renamed "Core 50" and gets the new Core 50 Mulberry pictures. On district tablets the change syncs like any other edit.
- ARASAAC pictures saved on the device are deleted.
- **Mulberry Symbols:** more than 3,200 Mulberry Symbols by Steve Lee (CC BY-SA 4.0) are now part of the app. When a word has no BridgeAAC symbol, its Mulberry symbol is used automatically, and they show up in symbol search. The installed apps include them all; the web app downloads each one from bridgeaac.org the first time it's needed and then keeps it.
- **Core 50** is back as a starting board, with a Mulberry symbol on every button of every page, color-coded by word type.
- New **Symbols** tab in the Button Editor. It searches BridgeAAC's own symbols on the device, starting from the button's label, so nothing is sent anywhere. The "Symbol search" switch in Settings → Privacy is gone, since there's nothing left to turn on.

### Easier to use

- **Show:** a new button on the message bar shows your message in big text, filling the screen, so someone across the table or in a noisy room can read it. **Flip** turns it upside down for the person facing you.
- **Now and Next** in the Planner: big cards show the current activity and the one after it. Tap them to hear "Now …, then …", and tap **Done** to move on. Reordering, removing and adding activities now sit behind **Edit Plan**, so the everyday view is just the list.
- **Settings** is laid out in clear cards with even spacing on every tab. Speech starts with the voice, then what happens when speaking, then the advanced voice options. Display is grouped into Look, Language, Size and spacing, and Buttons.
- **Privacy** has one Help and contact card, with Email Support and Copy Address for devices with no mail account set up, plus links to the Privacy Policy and Terms of Use.
- **Soundboard:** every tile is one big button that speaks when tapped. A small + adds the phrase to the message bar. Categories are easier to tap.
- **Tools:** the extra theme menu is gone (it's in Settings → Display). About me's Speak buttons no longer wrap, and caregiver notes are filtered from the Saved notes card.

### Security

- The PIN lock and the caregiver notes passcode keep their lockout after the app is closed or reloaded. Before, reloading reset the count. Lockouts now grow to 15 minutes.
- PINs, caregiver notes and encrypted backups now use PBKDF2 with HMAC-SHA-512 (210,000 rounds, the OWASP recommendation for SHA-512) and AES-256-GCM. These are the symmetric algorithms in the NSA's CNSA 2.0 suite for resisting future quantum computers. BridgeAAC has no public-key cryptography of its own, so nothing needed ML-KEM or ML-DSA. Existing PINs and notes are upgraded the next time they're unlocked, and older backups still open. New backups are version 2 and need this version of the app to open.
- An old-style PIN could be unlocked by typing its stored fingerprint instead of the PIN. Fixed, and all PIN checks now take the same time whether they're right or wrong.
- Every ID is made with the secure random generator. Fixes code scanning alert #22.
- **Desktop:** the app has the same Content Security Policy and security headers as the website, every window is sandboxed, embedded web views are blocked, and the spellchecker no longer downloads dictionaries from Google.
- Online speech now always goes through BridgeAAC's relay. Before, if the relay failed, the device could contact Google's speech service directly, which showed Google your IP address. Now it uses an offline voice instead.
- New: [docs/network.md](docs/network.md) lists every address the app can contact, when and what it sends, and a test fails if the code ever contacts an address that isn't listed. The privacy policy now also lists the GitHub and unpkg backup sources for voice downloads, and the website's Android beta form.

### Voices

- New natural voices that allow any use: "LJ" and "kristin" (US English, female, public domain), "joe" (US English, male, CC0) and "paola" (Italian, female, CC0).
- The "amy", "hfc female", "hfc male", "riccardo", "kareem" and "huayan" voices stay in the free app for personal use. Their licenses are non-commercial or unclear, so they're turned off on devices that join a school district. If one of them was selected, the device switches to its default voice.
- Voices now download from BridgeAAC's own server, `voices.bridgeaac.org`, so a tablet doesn't need to contact a third party. Hugging Face and public CDNs are used only if it can't be reached. Every file on the server is pinned to an exact checksum.

### Website

- bridgeaac.org is now a website about BridgeAAC, and the web app moved to **[bridgeaac.org/app](https://bridgeaac.org/app/)**.
- Nothing changes for people who already use it. Opening bridgeaac.org on a device you've used BridgeAAC on, or from your home screen, goes straight to the app, with all your boards, voices and settings. It still works offline.

### iPhone and iPad

- **Personal Voice:** if you made a Personal Voice on your device, Settings → Speech → "Use my Personal Voice" lets BridgeAAC speak with it.
- **Siri and Shortcuts:** "Say a phrase with BridgeAAC" speaks a saved phrase without opening the app. "Speak with BridgeAAC" says any text, and "Type with BridgeAAC" opens the keyboard. They can also go on the Action button.
- **Quick actions:** touch and hold the app icon to say one of your top three saved phrases, or open the keyboard.
- **iPad keyboard and menu bar:** a Board menu with Speak (⌘↩), Clear Message (⌘K), Home (⇧⌘H), Back (⌘[), Keyboard (⌘T) and Phrases (⇧⌘P). ⌘, opens Settings.
- Pinch zoom and link previews are off, so the board no longer zooms or pops up previews by accident.
- The offline speech engine now ships inside the app. Only voice data is ever downloaded, never code.
- Settings in the App Store version no longer shows GitHub links, and Privacy describes what the app itself does: it only goes online to download a voice you pick, and updates come from the App Store.
- The App Store version no longer shows links to other platforms or beta programs, and hides the school district and online speech settings, which aren't available there yet.
- New sample board for trying an import: [snack-time.obf](https://bridgeaac.org/samples/snack-time.obf).

### Fixed

- **Settings → Voice download server → Test** checked for a file no voice server has, so it always failed. It now checks the same paths the app downloads from.
- "Too many tries" and "That's not the passcode" in caregiver notes were shown in English on every board. They're translated now.

### Legal

- New [Terms of Use](https://bridgeaac.org/terms), trademark guidelines, third-party notices and contribution guidelines, including how AI-assisted contributions are accepted.

## 1.1.1 (December 2026)

BridgeAAC is free forever, with no paywalls, ads or paid version. A separate, paid service for school districts, BridgeAAC Cloud, is in development. It never takes anything away from the free app.

### Fixed

- **Switch scanning:** choosing the wrong row no longer traps you in it. After one pass through the row's buttons, scanning goes back to the rows.
- **Switch scanning:** after moving to another board, guided paths, click sounds and the repeat-press filter work again. New switch keys apply as soon as you set them.
- **Italian:** automatic capitals no longer change the article "i" to "I". The pronoun "I" is now capitalized only on English boards.
- **Erase all data** works after iOS drops the database connection in the background. Before, it could finish without erasing anything.
- Deleting a board or picture after the app was in the background could fail silently, and the board came back.
- Copying the message now says so if copying isn't allowed.
- **Desktop:** a board opened by double-click while the app was starting could be lost. It now opens once the app is ready.
- **Desktop (Windows, Linux):** opening a board while BridgeAAC is running opens it in the running app instead of a second copy.
- **Desktop (Mac):** clicking the Dock icon after closing the window opens it again.
- **Desktop:** photos and sounds are served with the right file types.

### Security

- The desktop app now runs on Electron 45.6.1 (was 35.0.0), with current Chromium security fixes.
- The online voice relay accepts requests only from BridgeAAC itself.
- Dependency updates: sql.js 1.17, Vite 8.4, Vitest 5.1.2. `npm audit` reports no known vulnerabilities.

## 1.1.0 (November 2026)

### New

- **Encrypted backup** (Settings → Privacy). One locked file with everything: boards, photos, recordings, phrases, planner, moods, About me, notes and settings. Keep it in your own cloud storage and open it on any device with your recovery code. Adding a backup never deletes anything, and keeps both copies of a board that changed on two devices. Nothing is sent to BridgeAAC. See [docs/encrypted-backup.md](docs/encrypted-backup.md).
- **District board sync.** A tablet that joined a district now receives its boards, and edits made on the tablet go back to staff. It works offline and catches up later. Two people editing different buttons never conflict; for the same button the later edit wins.
- **Locked boards.** Pages or boards a district locked can't be changed on the tablet, and the app says why.
- **Settings → Privacy → School district** shows when boards last updated, how many changes are waiting, and a **Sync boards now** button.
- All new text is translated into all 10 languages, including PIN messages that were only in English.

### Fixed

- Editing a board and quickly switching to another could lose the edit.
- Closing the app right after an edit could lose it. Unsaved changes are now written when the app goes to the background.
- A failed save was silent. The app now warns you.
- After iOS dropped the database connection in the background, saves failed until the app restarted. The app now reconnects.
- Undo stayed available after switching boards.
- Word prediction crashed after words such as "constructor".
- Words from one language showed up in another language's predictions.

### Faster

- Boards are stored once instead of twice, so saving no longer blocks the screen and startup no longer parses a second copy.
- Pictures are no longer all kept in memory.
- Less code to load at startup: settings, tools and editors load just after the board appears. They're still available offline.
- The speech cache and learned words are capped. They used to grow forever.
- Pictures that failed to download are retried once a minute, not on every redraw.
