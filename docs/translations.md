# Translations

BridgeAAC's interface ships in English, Spanish, French, German, Portuguese, Italian, Arabic, Chinese (Mandarin), Hindi and Tagalog. Anyone can add another language or fix an existing one through Weblate, without touching code.

## Help translate

Translations are managed on [Hosted Weblate](https://hosted.weblate.org/projects/bridgeaac/app-interface/). Sign in, pick a language (or start a new one), and translate. Weblate sends the work back to this repository as a pull request, and a maintainer reviews it before it ships.

These words end up on screen and in the app's spoken output for people who rely on it to communicate, so please translate meaning, not word for word, and keep `{0}`, `{1}` and similar placeholders exactly as they are.

## How it works

Interface text goes through `t()` from `src/i18n/t.ts`. The English text is the key:

```tsx
<h2>{t('Settings')}</h2>
toast(t('Opened "{0}" ({1} pages)', name, count));
```

`{0}`, `{1}` and so on are replaced by the extra arguments.

Each language is a flat JSON file in `src/locales/<code>.json` that maps English text to the translation. `src/locales/en.json` is the template: every string the app uses, with each key equal to its value. A language file is loaded only when that language is in use, and is cached for offline use like the rest of the app. A missing or empty translation shows in English.

The interface follows the language picked in Settings > Display > App Interface Language. With no choice made, it follows the board's language, then the device language.

### When a new language appears

- A language shows up in the Settings picker, and is chosen automatically from the device language, once at least 80% of its strings are translated (`MIN_COVERAGE` in `src/i18n/t.ts`). Coverage is counted at build time.
- A language below 80% is still used if someone has already picked it, or if the board is in that language, with English for whatever is missing.
- Language names in the picker come from the browser, so a new language needs no extra code. Right-to-left languages (Arabic, Hebrew, Persian, Urdu and others) switch the layout direction automatically.
- File names use the codes Weblate uses: `es`, `pt`, `zh`, `pt_BR`, `zh_Hant` and so on.

### What lives elsewhere

- The short top-bar labels (Home, Back, Speak, Clear and so on) for the 10 built-in languages are in `UI_TRANSLATIONS` in `src/i18n.ts`, because they need to be shorter than the same words elsewhere. Community languages use their JSON file for these.
- Board words live in `src/data/multilingual.ts`, the Phrases soundboard in `src/data/soundboard-i18n.ts`, and the starting-board picker in `src/ui/pageset-i18n.ts`. These are not on Weblate.
- Built-in content that is spoken (planner tasks, moods, games, About Me defaults) is kept in English in `src/ui/ToolsModal.tsx` and translated where it's shown or spoken, so `t(task.title)` works for the built-in tasks and leaves the user's own tasks as typed. For the Sentence Builder game, the translation of a target sentence is written as space-separated words with no punctuation, one tile per word.

## Adding or changing text (developers)

1. Wrap new interface text in `t()`.
2. Run `npm run i18n:extract` to update `src/locales/en.json`, and commit it. Weblate picks up the new strings from there.
3. Run `npm run i18n:check` to see how complete each language is.

You don't have to translate new strings yourself. Until a translator does, they show in English.

`npm test` fails if `en.json` is out of date, if a translation isn't a string, or if a translation drops a `{0}` placeholder.

## Weblate setup (maintainers)

The Weblate component uses these settings:

| Setting | Value |
| :--- | :--- |
| Repository | `https://github.com/BridgeAAC/core.git`, branch `main` |
| Push | GitHub pull requests |
| File format | JSON file |
| File mask | `src/locales/*.json` |
| Monolingual base language file | `src/locales/en.json` |
| Template for new translations | `src/locales/en.json` |
| Source language | English |
| License | MIT |
