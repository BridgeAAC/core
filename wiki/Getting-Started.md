# Getting started

BridgeAAC is free on iPad, iPhone, Android, Chromebook, Windows, Mac and Linux. It works offline, and there's nothing to buy or subscribe to.

![BridgeAAC Interface](images/01-communication-board.png)

> [!NOTE]
> [Get BridgeAAC on the App Store](https://apps.apple.com/us/app/bridgeaac/id6835693845) for iPhone and iPad. Use the direct link if it doesn't show up in search yet.

---

## What you need

| Device | Needs |
| :--- | :--- |
| **iPad or iPhone** | iOS or iPadOS 17 or later for the App Store app. Safari works on iOS 15 or later. |
| **Android** | Android 8.0 or later. |
| **Chromebook** | A recent version of ChromeOS. A touchscreen helps. |
| **Windows** | Windows 10 or 11, 64-bit. |
| **Mac** | A recent version of macOS. |
| **Linux** | A 64-bit x86 distribution. |

To try builds before they're released, see the [TestFlight and Google Play beta page](https://bridgeaac.org/beta/).

---

## iPad and iPhone

[Get BridgeAAC on the App Store](https://apps.apple.com/us/app/bridgeaac/id6835693845) and tap **Get**.

If you've been using BridgeAAC in Safari, export your boards first. The App Store app and Safari keep their boards separately.

### Using it from Safari instead

1. Open **Safari** and go to **[bridgeaac.org/app](https://bridgeaac.org/app/)**.
2. Tap **Share** (the square with an arrow), then **Add to Home Screen**, then **Add**.
3. Open BridgeAAC from the home screen icon. It opens full screen, without Safari's address bar.

### Locking the iPad to BridgeAAC with Guided Access

Guided Access keeps the person in BridgeAAC so they can't leave for YouTube, games or Settings by accident.

1. Open the iPad's **Settings** → **Accessibility** → **Guided Access** and turn it on.
2. Tap **Passcode Settings** → **Set Guided Access Passcode** and choose a code only adults know.
3. Open BridgeAAC.
4. Triple-click the top button, or the Home button on older iPads.
5. Tap **Options** if you want to turn off the volume or sleep buttons, then tap **Start**.
6. To leave Guided Access, triple-click again and enter the passcode.

---

## Android

BridgeAAC is in a [Google Play closed test](https://bridgeaac.org/try/#android) with 12 testers. If you've joined, please stay opted in for 14 days in a row and keep using the app. You can also install it from Chrome or download the APK.

### From Chrome

1. Open **Chrome** and go to **[bridgeaac.org/app](https://bridgeaac.org/app/)**.
2. Tap the three-dot menu, then **Install app** or **Add to Home screen**.
3. BridgeAAC is added to your apps and works offline.

### From the APK

1. Download `BridgeAAC-android.apk` from [GitHub Releases](https://github.com/bridgeaac/core/releases).
2. Open the file. If Android asks, allow installs from your browser or file manager.
3. Tap **Install**.

### Locking the tablet to BridgeAAC with app pinning

1. Turn on **App pinning** in Android Settings. It's usually under **Security**.
2. Open BridgeAAC, go to recent apps, tap the BridgeAAC icon at the top of its card and choose **Pin**.
3. To unpin, swipe up and hold, then enter the device PIN.

---

## Windows, Mac and Linux

Download the installer for your computer from [GitHub Releases](https://github.com/bridgeaac/core/releases).

- **Windows:** run `BridgeAAC-Setup.exe`, then open BridgeAAC from the Start menu. There's also a portable `.exe`.
- **Mac:** open `BridgeAAC.dmg` and drag BridgeAAC into Applications.
- **Linux:** use the AppImage or the Debian package.

  ```bash
  chmod +x BridgeAAC.AppImage
  ./BridgeAAC.AppImage
  ```

  ```bash
  sudo dpkg -i BridgeAAC.deb
  ```

---

## First things to set up

### 1. Pick a starting board

The first time you open BridgeAAC, it asks for a language and a starting board, from BridgeWords 42 with fewer, bigger buttons up to BridgeWords 108. There are boards in 10 languages: English, Spanish, French, German, Portuguese, Italian, Arabic, Chinese, Hindi and Tagalog. You can switch boards or edit them at any time.

If you already have a board from another AAC app (`.ce`, `.c4v`, `.wf`, `.obf` or `.obz`), tap the vocabulary button in the top bar and then **Import a board**. See [Moving boards in and out](Open-Board-and-Backup-Migration).

### 2. Save the board's audio

In **Settings** → **Speech** → **Offline audio**, tap **Save Vocabulary Audio**. Every button gets its audio saved on the device, so it speaks right away, even offline.

### 3. Download a natural voice (optional)

In **Settings** → **Speech** → **Piper voices**, tap **Download** next to a voice in your language. It's about 60 MB and works offline afterwards. See [Speech and offline voices](Speech-and-Offline-Audio).

### 4. Set a caregiver PIN

In **Settings** → **Privacy** → **PIN lock**, enter a PIN and tap **Set PIN**. Editing, switching boards and opening Settings then ask for the PIN, so buttons don't get deleted or settings changed by accident. The PIN is a lock, not encryption. See [Privacy and security](Privacy-HIPAA-and-Security).

---

## Help

If you get stuck setting up BridgeAAC, email **[support@bridgeaac.org](mailto:support@bridgeaac.org?subject=BridgeAAC%20setup%20help)**. See also the [legal and medical disclaimer](Legal-and-Medical-Disclaimer).
