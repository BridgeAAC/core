# Third-Party Notices

Last updated December 13, 2026

BridgeAAC's own code and its original symbols are MIT licensed (see [LICENSE](LICENSE)). The app also includes or downloads work by other people under their own licenses. This file credits them and states those licenses. The other licenses apply to their parts only and don't change the MIT License of BridgeAAC's own code.

## Pictures

BridgeAAC's own symbols are original work under the MIT License. Emoji are drawn by the font on your device; BridgeAAC doesn't include an emoji image set. BridgeAAC doesn't use ARASAAC pictograms.

### Mulberry Symbols

Mulberry Symbols by Steve Lee are licenced under the Creative Commons Attribution-ShareAlike 4.0 License. See https://mulberrysymbols.org for details.

- License: [Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Commercial use is allowed with credit.
- Copyright 2018-2026 Steve Lee, originally created by Garry Paxton. Source: [github.com/mulberrysymbols/mulberry-symbols](https://github.com/mulberrysymbols/mulberry-symbols), release 3.6.1.
- BridgeAAC includes the symbols unmodified, apart from leaving out the country maps and the few symbols Mulberry marks as rated. The symbol pictures and the index of their names in `src/data/mulberry/` stay under CC BY-SA 4.0; BridgeAAC's MIT License doesn't cover them.
- **Share-alike:** if you change a Mulberry symbol and share it, share your version under CC BY-SA 4.0 too.
- Boards exported in Open Board format mark each Mulberry picture with this license.

## Voices

Natural voices are downloaded only when you choose them. The first table lists the thirteen models available for download and the licenses reported for their training datasets. The pinned Piper voice repository lists MIT at repository level, at [commit 9642c3d](https://huggingface.co/rhasspy/piper-voices/blob/9642c3d66c983be64ac78d7c95eaa30aee17f638/README.md) for the first ten voices and [commit 97f2183](https://huggingface.co/rhasspy/piper-voices/blob/97f2183611472245675bc257b5849a85ad0e853e/README.md) for the Arabic, Hindi and Chinese voices. [Bryce Beattie](https://brycebeattie.com/files/tts/) also identifies the LJ Speech and Kristin models as public domain. See the [source manifest](voices-server/files.tsv) for individual model cards and checksums.

| Voice | Dataset | License |
|---|---|---|
| English (US), "LJ" | [LJ Speech](https://keithito.com/LJ-Speech-Dataset/) | Public domain |
| English (US), "kristin" | [LibriVox](https://librivox.org) recordings | Public domain |
| English (US), "joe" | OHF-Voice voice-datasets | CC0 |
| English (UK), "alba" | Hi-Fi TTS, University of Edinburgh | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Spanish (Mexico), "ald" | Ald Mexican Spanish speech dataset | Unlicense |
| Spanish (Spain), "davefx" | OHF-Voice voice-datasets | CC0 |
| French, "siwis" | SIWIS, University of Edinburgh | CC BY 4.0 |
| German, "thorsten" | Thorsten-Voice, Thorsten Müller | CC0 |
| Portuguese (Brazil), "faber" | OHF-Voice voice-datasets | CC0 |
| Italian, "paola" | OHF-Voice voice-datasets | CC0 |
| Arabic, "clartts" | [ClArTTS](https://huggingface.co/datasets/MBZUAI/ClArTTS) by Kulkarni, Kulkarni, Shatnawi and Aldarmaki (MBZUAI), from a LibriVox recording | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Hindi, "rohan" | [Indic TTS](https://www.iitm.ac.in/donlab/indictts) Hindi male, IIT Madras | [Indic TTS license](https://www.iitm.ac.in/donlab/indictts/downloads/license.pdf) (royalty-free, redistribution allowed) |
| Chinese, "chaowen" | OHF-Voice voice-datasets | CC0 |

Some voices were fine-tuned from a base model. The "joe", "ald", "davefx" and "thorsten" voices start from the "rdh" model (CC0). The "clartts" and "rohan" voices also start from "rdh". The "alba", "siwis", "faber", "paola" and "chaowen" voices start from the "hifi_tts_92" model, which uses the voice of reader 92 of the [Hi-Fi Multi-Speaker English TTS Dataset](https://www.openslr.org/109/) by NVIDIA Corporation, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

New downloads of the following six voices are paused pending review. They remain listed here to credit existing installations. School devices continue to block playback.

| Voice | Dataset | License |
|---|---|---|
| English (US), "hfc female" and "hfc male" | Hi-Fi-CAPTAIN, NICT | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) (non-commercial) |
| English (US), "amy" | Mycroft mimic3-voices | Not stated in the model card |
| Italian, "riccardo" | M-AILABS speech dataset | Not stated in the model card |
| Arabic, "kareem" | arabicttstrain | Not stated in the model card |
| Chinese, "huayan" | HuaYan_TTS | Unknown |

The "hfc male", "kareem" and "huayan" voices were fine-tuned from the Piper "lessac" voice, whose dataset is licensed for non-commercial research.

Voice models are from [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices) and run with [Piper](https://github.com/rhasspy/piper) through [@diffusionstudio/vits-web](https://github.com/diffusionstudio/vits-web) (MIT) and [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT). Piper turns text into sounds with [piper-phonemize](https://github.com/rhasspy/piper-phonemize) and [eSpeak NG](https://github.com/espeak-ng/espeak-ng), which is licensed under the [GNU General Public License, version 3](https://www.gnu.org/licenses/gpl-3.0.html). The iOS app bundles the engine. Other platforms may download it as `piper_phonemize.wasm` and `piper_phonemize.data`, and its source code is at the eSpeak NG link.

The "rohan" voice is a derivative of the Indic TTS database, which asks redistributors to keep this notice: “COPYRIGHT 2016 TTS Consortium, TDIL, Meity represented by Hema A Murthy & S Umesh, DEPARTMENT OF Computer Science and Engineering and Electrical Engineering, IIT Madras. ALL RIGHTS RESERVED”

Arabic text is given its vowel marks before speaking with [libtashkeel](https://github.com/mush42/libtashkeel) by Musharraf (MIT). Chinese text is turned into pinyin with [pinyin-pro](https://github.com/zh-lx/pinyin-pro) (MIT).

Unchanged copies of these files are hosted at `voices.bridgeaac.org`. The `voices-server` folder of this repository lists each file with its source and checksum.

## meSpeak.js and eSpeak

The basic offline voice uses [meSpeak.js](https://www.masswerk.at/mespeak/) by Norbert Landsteiner, which includes eSpeak by Jonathan Duddington. It is licensed under the [GNU General Public License, version 3](https://www.gnu.org/licenses/gpl-3.0.html). Its source code is available from the link above and from the `mespeak` package on npm.

## Software libraries

| Library | License |
|---|---|
| [Preact](https://preactjs.com) and [@preact/signals](https://github.com/preactjs/signals) | MIT |
| [sql.js](https://github.com/sql-js/sql.js) | MIT |
| [fflate](https://github.com/101arrowz/fflate) | MIT |
| [Capacitor](https://capacitorjs.com) and [@capacitor-community/text-to-speech](https://github.com/capacitor-community/text-to-speech) | MIT |
| [jsQR](https://github.com/cozmo/jsQR) | Apache License 2.0 |
| [pinyin-pro](https://github.com/zh-lx/pinyin-pro) | MIT |

The full license text of each library is included in its package and in the source code at the links above.

## Online services

When you turn them on, these services receive data as described in the [Privacy Policy](https://bridgeaac.org/privacy): Google text-to-speech (online speech), and the BridgeAAC voice server, with Hugging Face and public CDNs as backups (voice downloads). Each has its own terms.
