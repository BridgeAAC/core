# Speech and offline voices

BridgeAAC has more than one way to speak, so if one voice isn't available it uses the next. Most of them work with no internet.

![Speech and Customization Settings](images/06-offline-voices-customization.png)

> [!NOTE]
> **Speech stays on the device by default.** Piper voices, the built-in voice and your device's own voices all run on the device. BridgeAAC doesn't send what you say anywhere.
>
> **Online voices** are the exception. They're off until you turn on Settings → Speech → **Allow online speech**, and then the text being spoken is sent to Google's text-to-speech service. See [Privacy & Security](Privacy-HIPAA-and-Security).

---

## How BridgeAAC picks a voice

1. **Saved audio.** If you saved audio for your board (see below), a button plays its saved recording right away.
2. **Piper voice.** If you downloaded a Piper voice and picked it, it speaks. Piper runs on the device.
3. **Your device's voice.** iPhone, iPad and Mac use Apple's voices, Android uses its text-to-speech engine, and Windows uses its own voices.
4. **The built-in voice.** If the device voice doesn't start within about 1.5 seconds, BridgeAAC switches to its built-in voice so the person isn't left silent. It ships with the app, so there's nothing to download. It sounds robotic, but it always works.

---

## Saved audio

In Settings → Speech → **Offline audio**, tap **Save Vocabulary Audio**. BridgeAAC records every button on the current board with your chosen voice and keeps it on the device. Buttons then speak instantly, which helps on older or slower tablets. **Clear** deletes the saved audio.

---

## Piper voices

Piper voices sound more natural than the built-in voice and run on the device once they're downloaded. Each one is about 60 MB. There's no Piper voice for Tagalog yet, so Tagalog uses your device's voices.

| Language | Voice |
| :--- | :--- |
| English (US) | `en_US-ljspeech-medium`, `en_US-kristin-medium`, `en_US-joe-medium` |
| English (UK) | `en_GB-alba-medium` |
| Spanish (Mexico) | `es_MX-ald-medium` |
| Spanish (Spain) | `es_ES-davefx-medium` |
| French | `fr_FR-siwis-medium` |
| German | `de_DE-thorsten-medium` |
| Portuguese (Brazil) | `pt_BR-faber-medium` |
| Italian | `it_IT-paola-medium` |
| Arabic | `ar_JO-clartts-medium`, a formal reading voice. The Arabic voice also downloads a 5 MB file that adds vowel marks to the text. |
| Hindi | `hi_IN-rohan-medium` |
| Chinese (Mandarin) | `zh_CN-chaowen-medium` |

Some older Piper voices can no longer be downloaded while we review their licenses. If one is already on your device, it keeps working. If you remove it, you can't download it again for now. School devices can't use these voices.

To download a voice:

1. Open **Settings** → **Speech** and scroll to **Piper voices**.
2. Tap **Download** next to a voice. The button shows the progress.
3. Tap **Use Voice** when it finishes, or **Preview** to hear it first.

**Personal Voice:** on an iPhone or iPad where you've made a Personal Voice, Settings → Speech has **Use my Personal Voice**. First turn on BridgeAAC in iOS Settings → Accessibility → Personal Voice.

---

## Adjusting the voice

In Settings → Speech:

- **Rate** goes from 0.4x to 1.8x. A slower rate can help early communicators and listeners who need more time.
- **Pitch** goes from 0.5 to 1.6.
- **Volume** sets BridgeAAC's speech volume. It can't go louder than the device volume.
- **Extra-loud speech** makes Piper voices and the built-in voice louder. Your device's own voices can't be boosted, so pick a Piper voice if you need it loud.
- **When speaking** has these options:
  - **Speak each button when tapped.**
  - **Speak sentence when message bar is tapped.**
  - **Clear message bar after speaking.**
  - **Return to Home page after adding a word.**
  - **Highlight words as they are spoken.**

---

## Pronunciations

Voices sometimes get names, places or abbreviations wrong. To fix one:

1. Open **Settings** → **Speech** → **Pronunciations**.
2. Type the word as it's written, for example `Kayleigh`.
3. Type how it should sound, for example `Kay-lee`.
4. Tap **Add**, then **Test** to hear it.

The button still shows the real spelling. Only the speech changes. You can also set a pronunciation for one button in the Button Editor.

---

## Fixing sound problems

### Too quiet

1. Turn up the device volume. On iPhone and iPad, a yellow bar on the board warns you when it's low.
2. Turn on **Extra-loud speech** and use a Piper voice or the built-in voice.
3. Each board keeps its own volume. If you switched boards, check Settings → Speech on that board.
4. In a big or noisy room, a small Bluetooth speaker helps more than any setting.

### No sound on iPhone or iPad

1. Check that the device isn't in Silent mode, using the switch on the side or the bell in Control Center.
2. If Bluetooth headphones or hearing aids were connected recently, the sound may still be going to them. Check the audio output in Control Center.
3. In Safari, tap any button once. Safari doesn't play sound until you've touched the page.

### A voice won't download

1. Private browsing blocks the storage voices need. Use a normal window, or install the app.
2. Check that the device has at least 100 MB free.

---

## Hosting voices yourself

A school or clinic with limited internet can serve the Piper voice files from its own server.

1. Copy the `.onnx` and `.onnx.json` files to your server.
2. Make the server send `Access-Control-Allow-Origin: *`.
3. In BridgeAAC, open **Settings** → **Speech** → **Voice download server**, enter the address and tap **Test Connection**.
4. BridgeAAC tries your server first, then its own servers. **Reset** goes back to the default servers.

See the [District IT guide](District-IT-and-Network-Guide#hosting-voices-yourself) for the full file list.
