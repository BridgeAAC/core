# Languages

BridgeAAC has starter boards in 10 languages, with keyboards and word prediction for each. Arabic runs right to left. Starter boards, keyboards and word lists are part of the app, so you can switch languages offline.

---

## Supported languages

| Language | Code | Direction | Keyboard | Piper voices |
| :--- | :---: | :---: | :--- | :--- |
| **English** | `en` | Left to right | QWERTY | US and UK English |
| **Spanish** (*Español*) | `es` | Left to right | QWERTY plus a row with `ñ`, accents, `¿` and `¡` | Mexico and Spain |
| **French** (*Français*) | `fr` | Left to right | QWERTY plus a row with `é`, `è`, `ê`, `à`, `ç` and more | France |
| **German** (*Deutsch*) | `de` | Left to right | QWERTY plus a row with `ä`, `ö`, `ü` and `ß` | Germany |
| **Portuguese** (*Português*) | `pt` | Left to right | QWERTY plus a row with `ã`, `õ`, `ç` and accents | Brazil |
| **Italian** (*Italiano*) | `it` | Left to right | QWERTY plus a row with accented vowels | Italy |
| **Arabic** (*العربية*) | `ar` | Right to left | Arabic letters and Arabic numerals | Formal Arabic (ClArTTS) |
| **Chinese** (*中文*) | `zh` | Left to right | QWERTY for pinyin | Mandarin (Chaowen) |
| **Hindi** (*हिन्दी*) | `hi` | Left to right | Devanagari letters and vowel signs | Hindi (Rohan) |
| **Tagalog** (*Filipino*) | `tl` | Left to right | QWERTY | None yet. Uses the device's voices. |

For which Piper voices you can download, see [Speech and offline voices](Speech-and-Offline-Audio).

---

## Arabic and right-to-left layout

When an Arabic board is open:

- The grid runs right to left, so the first column is on the right.
- Words in the message bar run right to left, and deleting removes the last word, at the left end.
- The keyboard has the Arabic letters, `لا`, `ة`, `ى`, hamza forms and Arabic numerals.
- The ClArTTS voice adds vowel marks to board words before speaking them, so words written without them still sound right. It has a formal reading style. The device's Arabic voice works too.

---

## The keyboard

- Tap **Keyboard** to type without leaving the board.
- Word suggestions appear as you type, based on common words, the letters so far, the previous word and words the person uses often.
- **Letter** deletes one letter and **Word** deletes the last word.

---

## Switching languages and bilingual boards

Many AAC users switch between a home language and a school language.

1. Tap the vocabulary button in the top bar.
2. Under **Starter board language**, pick a language, then **+ Add Starter Board**.
3. You can keep several boards, for example a Spanish board for home and an English board for school, and switch between them from the same list.

---

## Help translate BridgeAAC

Anyone can help translate BridgeAAC's menus and buttons, with no coding and nothing to install. Translations are on Weblate:

**[hosted.weblate.org/projects/bridgeaac](https://hosted.weblate.org/projects/bridgeaac/)**

1. Open the link and sign in with a free Weblate account or with GitHub.
2. Pick a language to improve, or start a new one.
3. Translate as many or as few strings as you like. Even a few help.

How it works:

- **Every change is reviewed** before it goes into the app.
- **A new language shows up in the app** once at least 80% of it is translated. Anything not translated yet shows in English.
- **Right-to-left languages** such as Arabic, Hebrew, Persian and Urdu switch the layout direction automatically.
- **Leave placeholders alone.** Text like `{0}` or `{1}` is filled in by the app.

These are the words people tap and hear when they communicate, so translate the meaning in natural, everyday language rather than word for word.

Weblate covers the app's menus, buttons and messages. Starter board words, the Phrases soundboard and voices are handled separately. If you'd like to help with those, open an issue on [GitHub](https://github.com/BridgeAAC/core/issues).
