# Application Settings & Configuration Guide

BridgeAAC provides a comprehensive, client-side Settings panel that gives communicators, parents, special education teachers, and Speech-Language Pathologists (SLPs) fine-grained control over speech synthesis, motor access, visual layouts, and administrative security.

To open Settings, tap the **Settings** gear icon in the top navigation bar. If a PIN lock is enabled, enter your 4-digit code to access the settings options.

---

## Refresh the web app

In a browser or the installed web app, choose **Settings → Refresh app** while online. BridgeAAC checks for an update and reloads once the latest version is ready. Your saved boards, settings and downloaded voices stay on the device. If there is a message in the sentence bar, you can cancel the refresh to keep it. Closing Settings while the check runs cancels the reload.

## Each board keeps its own setup

At the top of Settings, the **Board** menu switches boards, and **Each board keeps its own setup** is on by default. When one device is shared, for example by a therapist who works with several people, give each person their own board and name it after them (Vocabularies → **Rename**). Switching boards then also switches:

- Voice, speed, pitch, volume and extra-loud speech
- Layout, toolbar buttons and quick phrases
- Access method, touch timing and switch scanning
- Theme, colors, fonts, and button, picture and text sizes
- What happens when speaking (speak each button, clear after speaking, return Home)

The PIN, language, online speech, word use log and pronunciations stay the same for every board. A board with no saved setup starts from the current one. Turn the setting off to use one setup for every board.

---

## 1. Speech & Voice Settings

The **Speech & Voice** tab governs how BridgeAAC vocalizes words and sentences.

| Setting | Options / Range | Description |
| :--- | :---: | :--- |
| **Voice Selection** | System, Piper Neural, meSpeak | Choose between system TTS voices, built-in instant offline voices, or downloaded Piper neural models. |
| **Speech Rate** | `0.5x` to `2.0x` (default `1.0x`) | Adjusts the speaking speed. Slower speeds (0.8x–0.9x) assist emergent communicators with auditory processing. |
| **Speech Pitch** | `0.5x` to `2.0x` (default `1.0x`) | Customizes voice pitch to match the user's age, gender, or personal preference. |
| **Volume** | `10%` to `100%` | BridgeAAC's speech volume. It can't be louder than the device volume, so keep that turned up. On iPhone and iPad, a bar on the board warns when the device volume is below 30%. |
| **Extra-loud speech** | Toggle (On / Off) | Makes the natural voices and the built-in voice louder and easier to hear in a noisy room. Voices that come from the device itself can't be boosted. |
| **Highlight Spoken Words** | Toggle (On / Off) | Synchronously highlights the border and background of each button or message bar word as it is being spoken. |
| **Sensory Calm Voice Mode** | Toggle (On / Off) | Automatically lowers speech volume, reduces pitch variation, and filters audio frequencies for sound-sensitive communicators. |
| **Pre-Cache Audio for Active Vocab** | One-Click Action | Pre-synthesizes and saves spoken audio clips for every button in the active board into local IndexedDB for zero-latency offline speech. |
| **Offline Neural Voice Models (Piper VITS)** | 10+ Languages | Download high-quality, human-sounding ONNX neural voices for English (US/UK), Spanish, French, German, Portuguese, Italian, Arabic, and Chinese that run 100% offline. |
| **Clear Audio Cache** | One-Click Action | Deletes cached spoken WAV buffers to free up device storage without affecting custom boards. |

---

## 2. Touch & Scanning Access Settings

The **Touch & Scanning** tab configures motor filters and assistive switch controls for users with physical, motor, or neurological differences.

### Touch Timing Filters
- **Hold Duration (`0–1200 ms`)**: Requires the user to hold their finger or pointer on a button for a designated duration before activation occurs. Useful for individuals with involuntary spasms or tremors.
- **Ignore Repeat / Debounce (`0–2000 ms`)**: Prevents duplicate taps by ignoring subsequent presses on the same button within the configured interval.
- **Activate on Release**: Activates the button only when the user lifts their finger off the screen, allowing communicators to explore the grid tactilely without triggering premature speech.
- **Pointer Dwell Time (`0–2500 ms`)**: For eye-gaze trackers, head-mice, and trackballs. Hovering the pointer over a button displays a visual countdown ring and triggers activation upon timer completion.

### Switch Scanning Controls
- **Scan Mode**:
  - **1-Switch Automatic**: The scanner cycles through buttons automatically; pressing your single switch (`Space`) selects the item.
  - **2-Switch Step**: Switch 1 (`Enter`) advances the highlight box to the next item; Switch 2 (`Space`) activates the selected item.
- **Scan Pattern**: Choose between **Row-then-Column**, **Column-then-Row**, or **Linear (Button-by-Button)** scan traversals.
- **Scan Speed (`0.5s` to `5.0s`)**: Customizes scanning progression pace for automatic timer mode.
- **Audio Prompts / Beeps**: Plays an auditory click or spoken cue when advancing across scan groups.

### Partner-Assisted Scanning
Set **Access Method** to **Partner-Assisted Scanning** when a communication partner steps through the board for someone who can't touch the screen or use a switch. Large **Start/Next one**, **Yes, this one**, **Back one** and **Start over** buttons appear under the board. Options: **Scan Pattern**, **Scan Highlight Color**, and **The device says each button as it lights up**. See [Partner-Assisted Scanning](Motor-Access-and-Switch-Scanning#5-partner-assisted-scanning).

---

## 3. Display & Visual Ergonomics

The **Display** tab tailors the visual appearance to accommodate cortical visual impairment (CVI), low vision, or sensory sensitivities.

### Layout
Five ways to arrange the screen: **Standard**, **Picture message**, **Toolbar at the bottom**, **Side controls** and **Focus**. **Show a picture with each word in the message** works with any layout. Boards, words and settings don't change when you switch.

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

### Toolbar buttons
Turn off any button the person doesn't need, so the screen stays calm and there's less to tap by mistake. Hidden buttons only leave the toolbar. Nothing is deleted, and the choice applies in every layout, including the **More** menu in the Focus layout.

- **Top bar:** Home, Back, Page name and word finder, Vocabularies, Keyboard, Phrases, Tools, Model, Edit and Install. **Settings** can't be hidden.
- **Message bar:** Speak, Delete last word, Delete last letter, Clear, Save message to phrases, Show message in large text, and Word suggestions.
- **Just the basics** hides the finder, Vocabularies, Tools, Model, Install, Delete last letter, Save and Show. **Show everything** brings every button back.

Safety rules:
- **Edit** always comes back while you're in Edit mode, so you can finish. If Edit is hidden, **Edit the board** in this section opens Edit mode.
- **Speak** can only be hidden when **Speak sentence when message bar is tapped** is on (Speech tab). Then tapping the message bar speaks the message.
- Set a PIN on the **Privacy** tab so these choices can't be undone by accident.

### Quick phrases
**Show quick phrases** adds a row of urgent phrases above the board on every page and in every layout. Tapping one speaks it right away without changing the message. It starts with Stop, Help, I need a break, Bathroom, Yes and No. Type in a box to change a phrase, use the arrows to reorder, **×** to remove, and **Add** for a new one (up to 8, 40 characters each). **Use the starting phrases** brings back the original six.

| Feature | Range / Options | Purpose |
| :--- | :---: | :--- |
| **Color Theme** | Light, Dark, High Contrast, Calm Sensory | Adjusts background and card contrast. Calm Sensory mode uses warm cream tones to reduce visual overstimulation. |
| **Button Text Position** | Auto, Always Above Symbol, Always Below Symbol | Dictates where labels appear relative to icons. |
| **Button Text Size** | `70%` to `160%` | Scales text label typography across all grid buttons. |
| **Symbol Size** | `60%` to `140%` | Adjusts pictogram and emoji bounding box dimensions. |
| **Message Bar Font Size** | `80%` to `180%` | Adjusts the text size of the top message display strip. |
| **Button Spacing** | `1px` to `14px` | Sets the gap between adjacent buttons for motor accuracy. |
| **Corner Roundness** | `0px` to `28px` | Toggles between sharp rectangular tiles and soft rounded pill buttons. |
| **Accent Color** | 5 Presets + Custom Hex Picker | Sets the theme highlight color across focus rings, tab bars, and message action buttons. |
| **Visual Elements** | Toggles | Independent checkboxes to toggle button symbols, button borders, auditory press clicks, and reduced animations. |

---

## 4. PIN lock

The **Privacy** tab provides administrator security to prevent accidental vocabulary deletion, unwanted modifications, or tampering by students in classroom and therapy settings.

### How It Works:
1. Open **Settings** &rarr; **Privacy**.
2. Type a PIN in **New PIN** and tap **Set PIN**.
3. Once set, the following administrative actions are instantly secured:
   - Tapping the **Edit Mode** pencil icon in the top bar.
   - Tapping the **Vocab** manager icon to switch, import, or delete boards.
   - Tapping the **Settings** gear icon.
4. When a communicator attempts to access an administrative feature, a secure PIN keypad modal appears requiring the passcode.
5. To turn the lock off, open **Settings** &rarr; **Privacy**, leave **New PIN** blank and tap **Remove PIN**.

### Lock button positions
**Settings** &rarr; **Privacy** &rarr; **Lock button positions**. When it's on, buttons can't be dragged, moved, resized or sent to another page, page grids can't change size, and photo scene spots can't be moved or resized. Adding buttons in empty spaces, changing words and pictures, and hiding or showing buttons still work. A **Positions locked** label shows in the Edit toolbar.

### Word use log
**Settings** &rarr; **Privacy** &rarr; **Word use log** &rarr; **Keep a word use log** counts the board buttons and quick phrases used each day, which words a partner modeled, and how many messages were spoken. **Open word use report** shows totals, a bar for each day and every word ranked by use, for the last 7, 30 or 90 days or all time, with **Export CSV** and **Clear log**. It's off by default, stays on the device, is kept for about 13 months and is included in encrypted backups.

---

## 5. Settings Backup, Portability & Reset

At the bottom of the Settings panel:
- **Export Settings JSON**: Downloads your exact configuration (voices, timing filters, display sizes, scan parameters) as a `bridgeaac-settings.json` file.
- **Import Settings JSON**: Restores a previously saved configuration file across new devices or student tablets in seconds.
- **Erase All Local Data**: A secure reset function that completely wipes all locally stored custom boards, cached audio clips, and settings from device storage.
