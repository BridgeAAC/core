# BridgeAAC voice server: licenses

This server hosts unchanged copies of voice models and speech engine files for the free BridgeAAC app. Every file is listed in `files.tsv` with its source and SHA-256 checksum. Each voice folder also contains the original `MODEL_CARD`.

All files here may be used commercially. Attribution is given below.

## Voices

Voice models are from [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices), commit `9642c3d66c983be64ac78d7c95eaa30aee17f638`, made for [Piper](https://github.com/rhasspy/piper).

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

Base models the voices were fine-tuned from:

- **rdh** (joe, ald, davefx, thorsten): one Flemish speaker, CC0.
- **hifi_tts_92** (alba, siwis, faber, paola): the voice of Cori Samuel, reader 92 of the [Hi-Fi Multi-Speaker English TTS Dataset](https://www.openslr.org/109/) by NVIDIA Corporation, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Speech engine files

| File | Project | License |
|---|---|---|
| ort-wasm-simd.wasm | [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.18.0, Microsoft | MIT |
| piper_phonemize.wasm, piper_phonemize.data | [@diffusionstudio/piper-wasm](https://github.com/diffusionstudio/piper-wasm) 1.0.0, built from [piper-phonemize](https://github.com/rhasspy/piper-phonemize) and [eSpeak NG](https://github.com/espeak-ng/espeak-ng) | MIT for the package; eSpeak NG is [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html), and its source is at the eSpeak NG link |

## Not hosted here

Voices whose licenses are non-commercial or unclear are not hosted: en_US-amy, en_US-hfc_female, en_US-hfc_male, en_US-ryan, it_IT-riccardo, ar_JO-kareem, zh_CN-huayan and the Hindi voices.
