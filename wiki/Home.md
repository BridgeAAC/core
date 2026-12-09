# BridgeAAC

## Augmentative & Alternative Communication for Everyone.

![BridgeAAC Overview](images/feature-graphic.png)

> [!IMPORTANT]
> **A Personal Mission**: Built by a 15-year-old developer for his 16-year-old sister who relies on an iPad for an AAC device to speak. Every individual deserves an autonomous, dignified voice without having to pay thousands of dollars for proprietary hardware, software licenses, or locked ecosystems. 
>
> **100% Free** &bull; **Open Source (MIT)** &bull; **Completely Offline** &bull; **Zero Subscriptions or Tracking**
>
> **Free forever.** The app will never have paywalls, ads or a paid version. A separate, paid and closed-source service for school districts, **BridgeAAC Cloud**, is in development. It never takes anything away from the free app. See [BridgeAAC for School Districts](BridgeAAC-for-School-Districts), or email [hello@kashcotton.com](mailto:hello@kashcotton.com).

---

## At a Glance

BridgeAAC provides a modern, touch-first communication system engineered to run on any device a family or school already owns — whether that is an iPad, an Android tablet, a Chromebook, or a PC.

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  Universal File Support      Offline Neural Speech        Accessible Design     │
│  AAC Backup (.ce, .c4v, .wf)  Piper ONNX on-device models  Calm Sensory Mode     │
│  Open Board (.obf, .obz)     meSpeak instant Web Audio    Switch Scanning       │
│  BridgeAAC native (.bridge)  One-click vocab audio cache  Pointer Dwell (Gaze)  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## Visual Tour

| Communication board | Calm theme |
| :---: | :---: |
| ![Communication Board](images/01-communication-board.png) | ![Calm theme](images/02-calm-sensory-mode.png) |
| *BridgeWords 60 with word suggestions and the message bar. Colors follow word type.* | *Lower glare and softer colors for people who find bright screens hard.* |

| Planner | Moods |
| :---: | :---: |
| ![Daily Planner](images/03-daily-planner-rewards.png) | ![Mood Tracking](images/04-mood-tracker-analytics.png) |
| *A visual daily schedule with spoken steps and star rewards.* | *Log how you feel, tap a coping phrase, and look back at past check-ins.* |

| Games | Natural voices |
| :---: | :---: |
| ![Learning games](images/05-gamified-learning.png) | ![Voice settings](images/06-offline-voices-customization.png) |
| *Sentence builder and emotion matching games that speak every tile.* | *Download a natural voice once and it speaks offline from then on.* |

| Modeling | Start small |
| :---: | :---: |
| ![Modeling mode](images/modeling.jpg) | ![A board with most buttons hidden](images/start-small.jpg) |
| *Taps light up and speak, but stay out of the communicator's message.* | *Hide buttons and bring them back as words are learned. Every word stays in the same place.* |

| Word use log | On a phone |
| :---: | :---: |
| ![The word use log](images/word-log.jpg) | ![The board on an iPhone](images/phone-board.jpg) |
| *An optional log of which words get used, kept on the device. Shown with sample data.* | *The same board on a phone, with the tools in one row.* |

### Five layouts

Same board, same words, same places. Only the controls around it move.

| Standard | Picture message |
| :---: | :---: |
| ![The standard layout](images/layout-classic.jpg) | ![The picture message layout](images/layout-strip.jpg) |
| *The BridgeAAC layout: the toolbar and message at the top.* | *Each word in the message shows its picture, in a larger message bar.* |

| Toolbar at the bottom | Side controls |
| :---: | :---: |
| ![The toolbar at the bottom layout](images/layout-tabs.jpg) | ![The side controls layout](images/layout-rail.jpg) |
| *Home, Back and the other tools in a bar along the bottom.* | *Speak, Delete and Clear in a column beside the board.* |

| Focus |
| :---: |
| ![The focus layout](images/layout-focus.jpg) |
| *Only Home, Back, the message, Speak, Delete and Clear. Everything else is in the More menu.* |

### Built-in Symbols

Every button can show a clear picture without any setup. BridgeAAC includes more than 600 original symbols for core words, people, food, feelings, places, actions, body parts, animals, school and home. They are bundled with the app, so they work offline.

![Built-in BridgeAAC symbols](images/symbols.png)

---

## Documentation Index

Explore the complete system documentation:

| Guide | Core Content | Audience |
| :--- | :--- | :--- |
| **[Getting Started & Installation](Getting-Started)** | Step-by-step setup on iPad (Safari PWA + Guided Access), Android, Windows, macOS, and Linux. | All Users, Families |
| **[File Interoperability & Migration](Open-Board-and-Backup-Migration)** | Importing `.ce`, `.c4v`, `.wf`, `.obf`, and `.obz` files with full round-trip layout and symbol fidelity. | SLPs, Therapists, Parents |
| **[Offline Speech & Neural Voices](Speech-and-Offline-Audio)** | The four-tier speech engine, Piper neural ONNX models, audio caching, and pronunciation overrides. | All Users, Caregivers |
| **[Motor Access & Switch Scanning](Motor-Access-and-Switch-Scanning)** | Touch timing filters (hold/repeat debounce), pointer dwell for eye-gaze, 1/2-switch scanning, and partner-assisted scanning. | OTs, Assistive Tech Specialists |
| **[Grid Editor & Customization](Grid-Editor-and-Customization)** | Built-in symbols with offline search, visual button editor, personal photo uploads, photo scenes, show & hide, page creation, printing, and Word Finder. | SLPs, Teachers, Parents |
| **[Life & Learning Hub](Life-and-Learning-Hub)** | Daily Planner, Mood Tracker, Sentence Builder & Emotion Match games, "About Me" passport, and Notes. | Caregivers, Teachers, Users |
| **[Settings & Configuration](Settings-and-Configuration)** | Complete guide to voices, touch timing, switch scanning, visual ergonomic styling, and PIN locks. | All Users |
| **[Caregiver & Classroom Guide](Caregiver-and-Classroom-Guide)** | Modeling mode, showing words over time, the word use log, quick phrases, photo scenes, printing paper boards, locking button positions, Guided Access, PIN protection and backups. | Parents, Teachers, SLPs, Aides |
| **[Privacy, HIPAA & Security](Privacy-HIPAA-and-Security)** | What stays on the device, which optional features use the network, PIN and Caregiver Notes encryption, and HIPAA considerations. | SLPs, Clinics, Families |
| **[Languages & Localization](Languages-and-Localization)** | Breakdown of all 10 supported languages, RTL Arabic engine, multilingual keyboards, and prediction. | International Users, SLPs |
| **[Technical Architecture & Build](Technical-Architecture-and-Deployment)** | Deep technical look at IndexedDB, OPFS, SQLite WASM, Piper ONNX, Electron, Swift, and CI/CD. | Developers, Contributors |
| **[Troubleshooting & FAQ](Troubleshooting-and-FAQ)** | Solutions for audio silence, offline storage limits, AAC Backup file imports, and switch setups. | All Users |
| **[Legal & Medical Disclaimer](Legal-and-Medical-Disclaimer)** | Critical medical disclaimers, limitation of liability, and third-party trademark notices. | All Users |

---

## Immediate Support for Autism Parents & Families

If you are an autism parent, caregiver, special education teacher, or therapist and run into any bug, crash, display issue, or accessibility roadblock affecting a communicator:

> [!IMPORTANT]
> **Priority Family Support**: Contact us directly at **[support@bridgeaac.org](mailto:support@bridgeaac.org?subject=Urgent%20Family%20Support%20-%20BridgeAAC)**. We prioritize bug fixes and accommodations for non-speaking individuals and families immediately.

---

## Platform Support

> [!TIP]
> On iPad and iPhone, BridgeAAC runs as a standalone full-screen Progressive Web App via Safari (`Add to Home Screen`). It requires zero App Store purchases and remains completely functional offline.

| Device | Operating System | Installation Method | Offline Storage | Guided Access / Lock |
| :--- | :--- | :--- | :---: | :---: |
| **Apple iPad / iPad mini / iPad Pro** | iPadOS 15.0+ | Safari PWA (`Add to Home Screen`) | OPFS & IndexedDB | Apple Guided Access |
| **Apple iPhone** | iOS 15.0+ | Safari PWA (`Add to Home Screen`) | OPFS & IndexedDB | Apple Guided Access |
| **Android Tablet / Phone** | Android 8.0+ | Chrome PWA or Native APK | IndexedDB & Cache | Android App Pinning |
| **Chromebook** | ChromeOS 100+ | Chrome PWA (`Install app`) | IndexedDB & Cache | Kiosk Mode |
| **Windows PC / Surface** | Windows 10/11 | Desktop Installer (`.exe`) | Local Filesystem | Windows Assigned Access |
| **macOS** | macOS 12+ | Desktop App (`.dmg`) / Swift | Local Filesystem | Native App Sandbox |
| **Linux** | Modern x86_64 | AppImage / Debian package | Local Filesystem | System Window Lock |

---

## Repository & Open-Source Community

BridgeAAC is developed openly under the MIT License by the community at [**bridgeaac/core**](https://github.com/bridgeaac/core).

- **Core Codebase**: [github.com/bridgeaac/core](https://github.com/bridgeaac/core)
- **Official Web App**: [bridgeaac.org/app](https://bridgeaac.org/app/)
- **Website**: [bridgeaac.org](https://bridgeaac.org)
- **Releases & Installers**: [github.com/bridgeaac/core/releases](https://github.com/bridgeaac/core/releases)
