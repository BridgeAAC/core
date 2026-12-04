# Pictures and Voices Licensing

[← BridgeAAC for School Districts](BridgeAAC-for-School-Districts)

Districts need to know they're allowed to use every picture and voice on a student's tablet. BridgeAAC Cloud is built so that district tablets only use pictures and voices whose licenses allow it.

## Why this comes up

The free BridgeAAC app is non-commercial: it's free, with no ads. Some picture sets and voices are licensed for **non-commercial use only**, which is fine in the free app. BridgeAAC Cloud is a paid service, so it can't use those.

## Pictures

| Picture source | Free app | BridgeAAC Cloud dashboard | District tablets |
|---|---|---|---|
| **BridgeAAC symbols** (770+, MIT License) | ✅ | ✅ Searched and shown | ✅ |
| **Photos staff or families upload** | ✅ | ✅ | ✅ |
| **ARASAAC** symbols (CC BY-NC-SA 4.0, non-commercial) | ✅ Optional | ❌ Never searched, downloaded or shown | Shown only if the board already had them |

- **BridgeAAC's own symbols** are MIT licensed, so districts can use, print and share them freely. Symbol search in the dashboard runs in the browser, so search words never leave the computer.
- **Uploaded photos** belong to whoever took them. Only upload pictures you have the right to use. Tablets remove hidden location data before uploading.
- **ARASAAC.** The pictograms are the property of the Government of Aragón, created by Sergio Palao for [ARASAAC](https://arasaac.org), under CC BY-NC-SA. BridgeAAC Cloud doesn't search, download, show or serve them. If a board made in the free app already has ARASAAC pictures, BridgeAAC Cloud keeps those references unchanged, the dashboard shows a "shown on the tablet" placeholder, and the tablet loads the picture from ARASAAC itself under ARASAAC's license. If your district needs to avoid ARASAAC entirely, replace those pictures with BridgeAAC symbols or photos.

## Voices

The app has three kinds of voices:

1. **Device voices**, built into iPadOS, Android, ChromeOS, Windows and macOS. They're covered by the device's own license.
2. **The built-in voice** (meSpeak), which works on every device with no download.
3. **Natural voices** (Piper), which download once and then run offline on the tablet.

The natural voices fall into two groups:

| Voice | Language | License | District tablets |
|---|---|---|:---:|
| LJ | English (US), female | Public domain | ✅ |
| Kristin | English (US), female | Public domain | ✅ |
| Joe | English (US), male | CC0 | ✅ |
| Alba | English (UK), female | CC BY 4.0 | ✅ |
| Ald | Spanish (Mexico) | Unlicense | ✅ |
| Dave | Spanish (Spain) | CC0 | ✅ |
| Siwis | French, female | CC BY 4.0 | ✅ |
| Thorsten | German, male | CC0 | ✅ |
| Faber | Portuguese (Brazil) | CC0 | ✅ |
| Paola | Italian, female | CC0 | ✅ |
| Amy | English (US), female | Not stated | ❌ Personal use |
| HFC Female, HFC Male | English (US) | CC BY-NC-SA 4.0 | ❌ Personal use |
| Riccardo | Italian | Not stated | ❌ Personal use |
| Kareem | Arabic | Not stated | ❌ Personal use |
| Huayan | Chinese (Mandarin) | Unknown | ❌ Personal use |

**On district tablets, personal-use voices turn off automatically.** When a tablet joins a district, those voices are hidden, can't be downloaded or played, and a tablet that was using one switches to its default voice. They come back if the tablet leaves the district.

For Arabic, Chinese, Hindi and Tagalog, district tablets use the device's own voices or the built-in voice.

Full voice credits are in the [third-party notices](https://github.com/BridgeAAC/core/blob/main/THIRD-PARTY-NOTICES.md).

### Where voices download from

Natural voices download from BridgeAAC's own voice server, `voices.bridgeaac.org`, with Hugging Face and public CDNs as backups. Every file is checked against a fixed checksum. Districts can also host the voices on their own server. See the [IT and Network Guide](District-IT-and-Network-Guide#hosting-voices-yourself).

## The app's code

The BridgeAAC app is open source under the [MIT License](https://github.com/BridgeAAC/core/blob/main/LICENSE). Districts can inspect it, and nothing in it limits use by schools. A few parts have their own open-source licenses (for example, the built-in voice is GPL-3.0), listed in the [third-party notices](https://github.com/BridgeAAC/core/blob/main/THIRD-PARTY-NOTICES.md).

BridgeAAC Cloud itself is closed source and licensed to districts under its terms of service.

## Trademarks

BridgeAAC™ is a trademark. BridgeAAC is independent and not affiliated with any other AAC company. See [TRADEMARKS.md](https://github.com/BridgeAAC/core/blob/main/TRADEMARKS.md).
