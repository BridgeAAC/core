# Moving boards in and out of BridgeAAC

BridgeAAC can open boards made in other AAC apps and save boards in open formats, so a person's words aren't locked into one app. Files are read on your device and never uploaded.

> [!NOTE]
> **About the names on this page:** names such as **AAC Backup** (`.ce`), **Saltillo NovaChat®** (`.c4v`) and **WordPower™** are used only to describe which files BridgeAAC can open, for files you created or own. BridgeAAC is an independent open-source project. It isn't affiliated with, endorsed by or authorized by PRC-Saltillo, Prentke Romich Company or Inman Innovations, Inc. BridgeAAC doesn't include any commercial vocabularies or licensed symbol sets.

---

## Files BridgeAAC can open

| File | What it is |
| :---: | :--- |
| `.bridge` | A BridgeAAC board, with its pictures and sounds. |
| `.obf` / `.obz` | Open Board Format, the open standard many AAC tools use. `.obz` is a zipped set of boards. |
| `.ce` | A backup from a compatible iPad AAC app. It holds the boards and the personal pictures and sounds you added. |
| `.c4v` | The board database from inside a `.ce` file. |
| `.wf` | A WordPower™ vocabulary file. |

---

## Getting a backup out of an iPad AAC app

The menu names vary by app and version, but it usually goes like this:

1. In the other app, open its vocabulary menu and choose **Import/Export Vocab**.
2. Choose **Export to Files** or **Share**, and pick the vocabulary you made.
3. Save the file to the Files app, AirDrop it, or upload it to Dropbox or Google Drive.
4. The file ends in `.ce`.

---

## Opening the file in BridgeAAC

1. Open BridgeAAC: [bridgeaac.org/app](https://bridgeaac.org/app/), the app, or the desktop app.
2. Tap the vocabulary button in the top bar.
3. Tap **Import a board** and choose the file, or drag the file onto that box.
4. BridgeAAC shows how many pages, buttons, pictures and sounds it found. The board is saved on the device and works offline.

### What carries over

- The grid size and where each button sits, so motor patterns stay the same.
- Button colors, including Fitzgerald Key and Goossens' color coding.
- Word endings and tense changes from the original buttons.
- Personal photos and recorded sounds stored in the backup.

Commercial symbol sets such as SymbolStix® or PCS® aren't stored inside backups, so those buttons show their words without a picture. You can add a free symbol or a photo to any button in the Button Editor.

---

## Saving a board from BridgeAAC

1. Tap the vocabulary button in the top bar.
2. Find the board and pick a format:
   - **Export .bridge** keeps everything. Use it for backups and for moving a board to another BridgeAAC device.
   - **Export .obz** saves an Open Board file that other open AAC tools can read.
   - **Export .ce** saves a file for apps that use the `.ce` format.

To back up every board, photo and note at once, use the encrypted full backup in Settings. See [Settings](Settings-and-Configuration).

---

## Problems opening a file

- **Very old backups.** Files from before about 2012 can use an older database format. Open the vocabulary in a current version of the original app, save a copy, and export again.
- **Buttons with words but no pictures.** The original pictures came from a commercial symbol set that isn't stored in backups. Add pictures in the Button Editor.
- **"Import Error".** Check that the file ends in one of the formats above and isn't still downloading or zipped inside another file.
