# Motor access and switch scanning

BridgeAAC has settings for people who find tapping hard: timing filters for tremors or a resting hand, dwell for eye gaze and head pointers, switch scanning with one or two switches, and partner-assisted scanning. All of them are in **Settings** → **Access**.

Switches work if they type a key, which most Bluetooth and USB switch interfaces do. Eye trackers and head mice work if they move the pointer.

---

## 1. Touch timing

### Hold Duration (0 to 1200 ms)

The finger has to stay on a button this long before it counts. This helps with tremors, spasms and brushing across the screen. Try 250 ms to start, and go higher if stray taps still get through.

### Ignore Repeat (0 to 2000 ms)

After a button is tapped, more taps on it are ignored for this long. This helps when a tap bounces or repeats. Try 400 ms.

### Activate button on release instead of press

The button acts when the finger lifts, not when it touches. Someone can rest their hand on the screen, slide to the word they want and lift. This is on by default.

---

## 2. Pointer Dwell (eye gaze and head pointers)

For eye trackers and head mice that move the pointer:

1. Open **Settings** → **Access**.
2. Set **Pointer Dwell** to 300 ms or more. 0 turns it off.
3. Resting the pointer on a button shows a ring that fills up. When it's full, the button acts, with no click needed.

---

## 3. Switch scanning

Switch scanning is for people who can't reliably touch the screen or aim a pointer, but can press one or two switches. Set **Access Method** to **Switch Scanning**.

### Scan Mode

| Mode | Switches | How it works |
| :--- | :---: | :--- |
| **Automatic Timer** | 1 | The highlight moves on its own. Press the switch (Space) when it's on what you want. |
| **Two-Switch Step** | 2 | One switch (Enter) moves the highlight. The other (Space) chooses. |

### Scan Pattern

- **Row then Column** (the default): rows light up one at a time. Choosing a row lights up each button in it.
- **Column then Row**: the same, starting with columns.
- **Linear (Button by Button)**: each button in turn. Best for small grids.

Photo scenes always scan spot by spot.

### Other settings

- **Scan Speed** (400 to 3500 ms, default 1200): how long the highlight stays on each item in Automatic Timer mode.
- **Scan Loops** (default 3): how many times it goes around before stopping. 0 means it keeps going.
- **Scan Highlight Color**: pick a color the person can see well.
- **Auditory scanning**: the device says each button as it's highlighted. Useful for people with low vision or CVI, with headphones if needed.

---

## 4. Connecting a switch

1. Pair the switch interface with the tablet or computer over Bluetooth, or plug it in.
2. Set it to send **Space** for choosing and **Enter** for moving on. Most interfaces can be set to these; check the interface's manual.
3. In BridgeAAC, set **Access Method** to **Switch Scanning**. The bar under the board shows which keys it's listening for.
4. Press the switch and watch the highlight.

If iOS Switch Control is on, it takes the switch presses first. Turn it off to use BridgeAAC's own scanning.

---

## 5. Partner-Assisted Scanning

Partner-assisted scanning is for communicators who can't touch the screen, use a pointer or press a switch, but can signal "yes" in some reliable way: a look, a sound, a nod, a smile or a hand movement. A communication partner does the stepping, and the communicator does the choosing.

### Setting It Up
1. Open **Settings** → **Access**.
2. Set **Access Method** to **Partner-Assisted Scanning**.
3. Pick a **Scan Pattern** (Row then Column is a good start) and a **Scan Highlight Color**.
4. Optional: turn on **The device says each button as it lights up**, so the app reads each choice aloud instead of the partner.

### Using It
A bar with four large buttons appears under the board:

| Button | What it does |
| :--- | :--- |
| **Start** / **Next one** | Lights up the first row, then each following row (or button) in turn. Read each one aloud. |
| **Yes, this one** | Chooses what's lit. Choosing a row moves on to the buttons in that row; choosing a button speaks it or opens its folder, just like a tap. |
| **Back one** | Goes back to the previous row or button, if you went past it. |
| **Start over** | Clears the highlight so you can begin again. |

- Agree on the "yes" signal before you start, and give the communicator time to respond to each choice.
- If you reach the end of a row without a "yes", **Next one** returns to the rows.
- On a **photo scene**, each spot lights up in turn.
- The communicator can still touch the screen directly at any time.
- Combine it with **Modeling** to show where words are, and with the **word use log** to see which words the communicator chose. Words chosen this way are counted as the communicator's own.
