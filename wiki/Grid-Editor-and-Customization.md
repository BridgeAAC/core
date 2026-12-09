# Grid Editor & Customization Guide

BridgeAAC includes an intuitive on-device grid editor. Therapists, educators, and parents can customize every button, add personal family photos, change vocabulary grids, search the built-in symbols, and manage page hierarchies directly on the device.

![Grid and Customization](images/02-calm-sensory-mode.png)

> [!NOTE]
> **Safe Visual Editing**: Every change is saved automatically to local IndexedDB with continuous **60-step Undo/Redo history**. You can safely experiment with layouts without risking lost work.

---

## 1. Entering Edit Mode

1. Tap the **Edit** icon (pencil icon) in the top toolbar.
2. If **PIN Protection** is enabled in Settings, enter your 4-digit caregiver PIN.
3. The interface will switch to Edit Mode:
   - Cells display editable outlines and dashed drop targets.
   - The top toolbar displays **Done Editing**, **Undo**, **Redo**, **Page Settings**, and **New Page**.

---

## 2. Editing a Button

Tap any cell on the board to open the **Button Editor Modal**:

### Label & Spoken Message
- **Button Label**: The text displayed visually on the button face (e.g., `bathroom`).
- **Spoken Vocalization**: The actual phrase spoken by the text-to-speech engine when the button is tapped (e.g., `I need to use the restroom, please.`). If left blank, BridgeAAC speaks the button label.

### Visual Appearance & Colors
BridgeAAC supports standard **Fitzgerald Key** color-coding conventions used across speech pathology:

| Category | Recommended Color | Fitzgerald Key Significance |
| :--- | :---: | :--- |
| **People / Pronouns** | Yellow (`#FEF08A`) | *I, you, he, she, mom, teacher* |
| **Verbs / Actions** | Green (`#BBF7D0`) | *want, go, eat, play, help, stop* |
| **Nouns / Objects** | Orange (`#FED7AA`) | *water, apple, ball, iPad, book* |
| **Descriptors / Feelings** | Blue (`#BFDBFE`) | *happy, sad, big, cold, more* |
| **Social / Prepositions** | Pink / Magenta (`#FBCFE8` / `#E9D5FF`) | *hello, goodbye, yes, no, thank you* |
| **Miscellaneous / Grammar** | White / Slate (`#FFFFFF` / `#E2E8F0`) | Articles, conjunctions, punctuation |

You can also customize the **Border Color**, **Text Color**, and **Border Radius** (squared vs rounded pill).

### Multi-Cell Spanning
Buttons can span multiple grid cells:
- **Columns (Width)**: Set from 1 to 4 columns.
- **Rows (Height)**: Set from 1 to 4 rows.
- *Clinical application*: Make high-priority communication buttons (e.g., `HELP`, `STOP`, `BATHROOM`) twice as large as standard vocabulary tiles for quick motor access.

---

## 3. Adding Symbols & Custom Photography

BridgeAAC provides four ways to add visuals to any button:

### Method 0: Built-in Symbols (Automatic)
BridgeAAC ships with more than 600 original symbols for core words, people, food, feelings, places, actions, body parts, animals, school, home and the outdoors. When you type a label such as `drink`, `school` or `good`, the matching symbol is used automatically. Nothing is downloaded and nothing leaves the device, so these symbols work completely offline.

![Built-in BridgeAAC symbols](images/symbols.png)

If a button shows the wrong picture, open it in the Button Editor and choose a different symbol, emoji or photo.

### Method 1: Symbol Search
1. In the Button Editor, open the **Symbols** tab. It starts with symbols that match the button's label.
2. Type any word (e.g., `drink`, `swing`, `school`, `dog`). Results show BridgeAAC's own symbols first, then more than 3,200 [Mulberry Symbols](https://mulberrysymbols.org) by Steve Lee (CC BY-SA 4.0). Words in the app's other languages work for the starter vocabulary too, and French names work for Mulberry.
3. Tap a symbol to use it. Search runs on the device, so nothing is sent anywhere and it works offline.

### Method 2: Custom Photo Upload
For personal nouns (family members, pets, specific toys, classroom aides):
1. In the Button Editor, tap **Upload Image** or **Camera**.
2. Select a photo from your device's photo gallery or take a new picture using the device camera.
3. BridgeAAC automatically scales and optimizes the image to keep vocabulary file sizes compact.

### Method 3: Emoji Picker
1. In the Button Editor, tap **Emoji**.
2. Pick any standard Unicode emoji for instant, colorful representation.

---

## 4. Configuring Button Actions

Every button can execute one or multiple actions in sequence:

| Action Type | Behavior | Example Use Case |
| :--- | :--- | :--- |
| **Insert Text** | Appends the word to the message bar with automatic spacing. | Core words (`I`, `want`, `go`) |
| **Speak Vocalization** | Immediately speaks the word aloud. | Quick soundboard tiles, alarms |
| **Navigate to Page** | Opens another folder page in the vocabulary. | Tapping `Food` opens the Food & Drink page |
| **Back** | Returns to the previous page in the navigation stack. | `Back` button on sub-pages |
| **Home** | Returns directly to the root Home communication page. | `Home` button |
| **Clear** | Erases the entire message bar. | `Clear` button |
| **Backspace** | Deletes the last word or character from the message bar. | Editing typed sentences |
| **Grammar Inflection** | Modifies the preceding word with a grammatical ending (`-s`, `-ing`, `-ed`). | Verb conjugation |

---

## 5. Managing Pages & Grid Dimensions

Tap **Page Settings** while in Edit Mode to manage grid structure:

- **Grid Dimensions (`Cols x Rows`)**: Set grid dimensions from `1x1` up to `30x30`.
  - Common therapeutic sizes: `3x3` (9 buttons for emerging communicators), `4x4` (16 buttons), `6x6` (36 buttons), `8x10` (80 buttons for robust vocabulary).
  - **Shrinking a grid** removes the buttons that no longer fit. Tap **Undo** right away to get them back.
- **New Page**: Create a new blank page or duplicate an existing template.
- **Set as Home**: Designate any page as the initial root landing board.
- **Back button**: add a Back button to this page, or to every page that doesn't have one.

### Photo Scenes
A photo scene is a page made from a photo with spots that speak, instead of a grid.

1. Tap the page name &rarr; **All Pages** &rarr; **+ Add Photo Scene** and pick a photo (PNG, JPEG, WebP or GIF).
2. In Edit mode, **drag across the photo** to draw a spot. The Button Editor opens so you can set its label, what it says, its picture and its action, like any button.
3. **Drag a spot** to move it, or drag its **blue corner** to resize it. **Tap a spot** to edit or delete it.
4. **Page settings** on a scene has **Change photo** (spots stay where they are) and **Turn into a grid page** (spots become ordinary buttons).

Behind each scene is a small grid that holds its spots, so other AAC apps that open an exported board show the spots as a grid.

### Show & Hide Words
Tap **Show & hide** in the Edit toolbar, then tap buttons to hide or show them. Hidden buttons leave a blank space on the board, so nothing else moves. **Hide all words** hides everything except folders and controls; **Show all** brings back every button on the page. Tap **Done hiding** when you're finished.

![A board with most words hidden and the rest in their usual places](images/start-small.jpg)

### Lock Button Positions
When **Settings &rarr; Privacy &rarr; Lock button positions** is on, buttons can't be dragged, moved or resized, grids can't change size, and photo scene spots stay put. **Move** and the size controls are hidden in the Button Editor. Everything else still works.

### Printing
**All Pages &rarr; Print** prints this page or every page as a paper communication book, one page per sheet, with buttons in the same places as on screen. Choose landscape or portrait, pictures on or off, and page names on or off. Hidden buttons print as blank spaces.

---

## 6. Undo, Redo & Safety History

Accidents happen during editing. BridgeAAC records a continuous **60-step Undo / Redo history**:
- Tap **Undo** (or press `Ctrl+Z` / `Cmd+Z`) to reverse any accidental deletion, color change, or move.
- Tap **Redo** (or press `Ctrl+Y` / `Cmd+Shift+Z`) to restore changes.
- All modifications are committed to local IndexedDB automatically.

---

## 7. The Word Finder (Pathfinder) Tool

In large vocabularies with hundreds of words spread across sub-folders, it can be challenging for communicators, parents, or teachers to locate specific vocabulary words.

BridgeAAC includes an intelligent **Word Finder**:
1. Tap the **Search / Pathfinder** icon (magnifying glass) in the top bar.
2. Type the word you are looking for (e.g., `banana`).
3. BridgeAAC shows the exact visual navigation path from the Home page:
   ```
   [Home] ──> [Food & Drink] ──> [Fruits] ──> [banana (Row 2, Col 3)]
   ```
4. Tap **Guide Me**: BridgeAAC takes you to the Home page and highlights the next folder button with a pulsing golden ring, guiding the user step-by-step through the motor pathway to reach the target word.
