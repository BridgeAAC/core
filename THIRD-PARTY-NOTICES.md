# Third-Party Notices

Last updated December 4, 2026

BridgeAAC's own code and its original symbols are MIT licensed (see [LICENSE](LICENSE)). The app also includes or downloads work by other people under their own licenses. This file credits them and states those licenses. The other licenses apply to their parts only and don't change the MIT License of BridgeAAC's own code.

## ARASAAC pictograms

The pictographic symbols used are the property of the Government of Aragón and have been created by Sergio Palao for ARASAAC (https://arasaac.org), that distribute them under Creative Commons License BY-NC-SA.

- License: [Creative Commons Attribution-NonCommercial-ShareAlike 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- BridgeAAC doesn't bundle ARASAAC pictograms. The app downloads them from static.arasaac.org by number when a board uses them.
- **Non-commercial:** ARASAAC pictograms may not be used for commercial purposes. If you export a board that contains ARASAAC pictograms, those pictograms remain under this license.
- **Share-alike:** a changed version of an ARASAAC pictogram must be shared under the same license.

## Voices

Natural voices are downloaded only when you choose them. Each voice model was trained on a recorded speech dataset, and the dataset's license applies to the voice. The voices in the first table allow any use.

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

Some voices were fine-tuned from a base model. The "joe", "ald", "davefx" and "thorsten" voices start from the "rdh" model (CC0). The "alba", "siwis", "faber" and "paola" voices start from the "hifi_tts_92" model, which uses the voice of reader 92 of the [Hi-Fi Multi-Speaker English TTS Dataset](https://www.openslr.org/109/) by NVIDIA Corporation, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

These voices are offered for personal use only. Their training data is licensed for non-commercial use, or its license isn't stated, so the app turns them off on devices managed by a school or district:

| Voice | Dataset | License |
|---|---|---|
| English (US), "hfc female" and "hfc male" | Hi-Fi-CAPTAIN, NICT | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) (non-commercial) |
| English (US), "amy" | Mycroft mimic3-voices | Not stated in the model card |
| Italian, "riccardo" | M-AILABS speech dataset | Not stated in the model card |
| Arabic, "kareem" | arabicttstrain | Not stated in the model card |
| Chinese, "huayan" | HuaYan_TTS | Unknown |

The "hfc male", "kareem" and "huayan" voices were fine-tuned from the Piper "lessac" voice, whose dataset is licensed for non-commercial research.

Voice models are from [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices) and run with [Piper](https://github.com/rhasspy/piper) through [@diffusionstudio/vits-web](https://github.com/diffusionstudio/vits-web) (MIT) and [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT). Piper turns text into sounds with [piper-phonemize](https://github.com/rhasspy/piper-phonemize) and [eSpeak NG](https://github.com/espeak-ng/espeak-ng), which is licensed under the [GNU General Public License, version 3](https://www.gnu.org/licenses/gpl-3.0.html). It is downloaded with the voices as `piper_phonemize.wasm` and `piper_phonemize.data`, and its source code is at the eSpeak NG link.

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

The full license text of each library is included in its package and in the source code at the links above.

## Online services

When you turn them on, these services receive data as described in the [Privacy Policy](https://bridgeaac.org/privacy): ARASAAC (symbol search and pictures), Google text-to-speech (online speech), and the BridgeAAC voice server, with Hugging Face and public CDNs as backups (voice downloads). Each has its own terms.
