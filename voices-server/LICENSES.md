# BridgeAAC voice server: licenses

This server hosts unchanged copies of voice models and speech engine files for the free BridgeAAC app. Every file is listed in `files.tsv` with its source and SHA-256 checksum. Each voice folder also contains the original `MODEL_CARD`.

The app offers the thirteen voices in the first table for download. Dataset licenses and model distribution terms should be checked separately.

## Voices offered for download

Voice models are from [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices), made for [Piper](https://github.com/rhasspy/piper). The first ten are from commit `9642c3d66c983be64ac78d7c95eaa30aee17f638`. The Arabic, Hindi and Chinese voices are from commit `97f2183611472245675bc257b5849a85ad0e853e`.

| Voice | Dataset | License |
|---|---|---|
| en_US-ljspeech-medium | [LJ Speech](https://keithito.com/LJ-Speech-Dataset/) | Public domain |
| en_US-kristin-medium | [LibriVox](https://librivox.org) recordings | Public domain |
| en_US-joe-medium | [OHF-Voice voice-datasets](https://github.com/OHF-Voice/voice-datasets) | CC0 |
| en_GB-alba-medium | [Hi-Fi TTS](https://datashare.ed.ac.uk/handle/10283/3270), University of Edinburgh | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| es_MX-ald-medium | [Ald Mexican Spanish speech dataset](https://huggingface.co/datasets/rmcpantoja/Ald_Mexican_Spanish_speech_dataset) | [Unlicense](https://unlicense.org) |
| es_ES-davefx-medium | [OHF-Voice voice-datasets](https://github.com/OHF-Voice/voice-datasets) | CC0 |
| fr_FR-siwis-medium | [SIWIS](https://datashare.is.ed.ac.uk/handle/10283/2353), University of Edinburgh | CC BY 4.0 |
| de_DE-thorsten-medium | [Thorsten-Voice](https://github.com/thorstenMueller/Thorsten-Voice), Thorsten Müller | CC0 |
| pt_BR-faber-medium | [OHF-Voice voice-datasets](https://github.com/OHF-Voice/voice-datasets) | CC0 |
| it_IT-paola-medium | [OHF-Voice voice-datasets](https://github.com/OHF-Voice/voice-datasets) | CC0 |
| ar_JO-clartts-medium | [ClArTTS](https://huggingface.co/datasets/MBZUAI/ClArTTS), MBZUAI, from a [LibriVox](https://librivox.org) recording | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| hi_IN-rohan-medium | [Indic TTS](https://www.iitm.ac.in/donlab/indictts), Hindi male, IIT Madras | [Indic TTS license](https://www.iitm.ac.in/donlab/indictts/downloads/license.pdf) |
| zh_CN-chaowen-medium | [OHF-Voice voice-datasets](https://github.com/OHF-Voice/voice-datasets) | CC0 |

Base models the voices were fine-tuned from:

- **rdh** (joe, ald, davefx, thorsten, clartts, rohan): one Flemish speaker, CC0.
- **hifi_tts_92** (alba, siwis, faber, paola, chaowen): the voice of Cori Samuel, reader 92 of the [Hi-Fi Multi-Speaker English TTS Dataset](https://www.openslr.org/109/) by NVIDIA Corporation, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The Indic TTS license allows royalty-free copying, changes and redistribution, and asks redistributors to keep this notice: “COPYRIGHT 2016 TTS Consortium, TDIL, Meity represented by Hema A Murthy & S Umesh, DEPARTMENT OF Computer Science and Engineering and Electrical Engineering, IIT Madras. ALL RIGHTS RESERVED”

## Speech engine files

| File | Project | License |
|---|---|---|
| ort-wasm-simd.wasm | [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.18.0, Microsoft | MIT |
| piper_phonemize.wasm, piper_phonemize.data | [@diffusionstudio/piper-wasm](https://github.com/diffusionstudio/piper-wasm) 1.0.0, built from [piper-phonemize](https://github.com/rhasspy/piper-phonemize) and [eSpeak NG](https://github.com/espeak-ng/espeak-ng) | MIT for the package; eSpeak NG is [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html), and its source is at the eSpeak NG link |
| tashkeel/libtashkeel-model.onnx | [libtashkeel](https://github.com/mush42/libtashkeel) by Musharraf, commit `9b91c2dbc3dc4085dc4f77a9e250e5dd095d7d0c`. Adds vowel marks to Arabic text for the clartts voice. | MIT |

## Downloads paused in the app

These voices come from commit `9642c3d66c983be64ac78d7c95eaa30aee17f638` of [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices). Their training data is licensed for non-commercial use, or its license isn't stated. New downloads of the following six voices are paused pending review. They remain listed here to credit existing installations. School devices continue to block playback. If you hold rights in one of these voices or datasets and want it removed, open an issue at https://github.com/BridgeAAC/core/issues and it will be taken down.

| Voice | Dataset | License |
|---|---|---|
| en_US-hfc_female-medium | [Hi-Fi-CAPTAIN](https://ast-astrec.nict.go.jp/en/release/hi-fi-captain/), NICT | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| en_US-hfc_male-medium | [Hi-Fi-CAPTAIN](https://ast-astrec.nict.go.jp/en/release/hi-fi-captain/), NICT | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| en_US-amy-low | [Mycroft mimic3-voices](https://github.com/MycroftAI/mimic3-voices) | Not stated in the model card |
| it_IT-riccardo-x_low | [M-AILABS Speech Dataset](https://www.caito.de/2019/01/03/the-m-ailabs-speech-dataset/) | Not stated in the model card |
| ar_JO-kareem-medium | [arabicttstrain](https://github.com/AliMokhammad/arabicttstrain/) | Not stated in the model card |
| zh_CN-huayan-medium | [HuaYan_TTS](https://github.com/PlayVoice/HuaYan_TTS) | Unknown |

The hfc_male, kareem and huayan voices were fine-tuned from the Piper "lessac" voice, whose dataset is licensed for non-commercial research. The hfc_female voice was fine-tuned from hifi_tts_92 (CC BY 4.0, above).

## Not hosted here

Other Piper voices, including en_US-ryan, en_US-lessac and the Hindi pratham and priyamvada voices (CC BY-NC-SA 4.0), are not hosted.
