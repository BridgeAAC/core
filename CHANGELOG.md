# Changelog

## Unreleased

- Holding down the Select switch no longer makes a selection on its own. Switches and keyboards that repeat a held key sent extra Select presses, which could choose the first item right after scanning restarted. Each selection now needs a new press. Thanks to @codeman101 for the report ([#39](https://github.com/BridgeAAC/core/issues/39)).
- Updated the glob and minimatch packages used when building the app's offline files.
- The PIN lock now also covers the Install screen. Before, its Voice Settings and Import a board buttons opened Settings and Vocabularies without asking for the PIN.
- Switch scanning pauses while another screen is open, such as Phrases, Tools or Settings. Before, a switch press could select a hidden button on the board underneath.
- When sound is off, a banner says so, with a button to turn it back on. Pressing Speak with sound off now explains why nothing was spoken, and the message isn't saved to history.
- Tapping a saved or recent phrase adds it to the message bar instead of replacing what's there. The message bar keeps its words if the page reloads.
- Boards exported as .obz keep buttons that add their own word and then speak. Before, the word was lost, so the button could say nothing or an older message.
- School district sync: two buttons can no longer end up on top of each other after two people edit a page at the same time, and each word form keeps its own recording after a page is renamed. A tablet also waits at least a minute between check-ins, even if the server's reply is missing the time.
- Opening an .obz file unpacks only the boards, pictures and sounds it uses, with lower size limits, so an oversized file can't freeze the app.
- Erase all data now says that downloaded voices are kept.
- Word suggestions on phones are no longer cut off in longer languages such as Tagalog.
- The privacy page now lists pictures that imported boards load from other websites, and every device health detail a school district receives.

### From testing with AAC users

- **Switch scanning works in every screen.** The keyboard, Phrases, Tools, Settings and PIN entry are now scanned row by row, so switch users can spell, reach Done and close screens on their own. Rows follow the reading direction, so Arabic scans right to left.
- Switch presses go only to scanning. A held switch no longer repeats the focused button, and a press while the keyboard is open no longer speaks the message by accident.
- Scanning picks up where it left off after another screen closes.
- The keyboard works without a mouse: Enter and Space press the focused key, and Shift+Tab no longer turns on the on-screen Shift. A typed "i" becomes "I".
- When a screen opens, keyboard focus moves into it and stays there, and it goes back to the button that opened it when the screen closes.
- Hold Duration and Ignore Repeat now also protect the toolbar and message bar buttons, such as Clear and Home. Ignore Repeat now catches a shaky second tap even when Hold Duration is on.
- The Arabic keyboard keeps the standard key order. On short screens and at 200% zoom the keyboard fits without cutting off the bottom rows.
- Arabic and Hindi words on buttons no longer break in the middle.
- In high contrast, message bar buttons stay easier to see when they're not available yet.
- In dark mode, the keyboard's Clear button matches the theme.
- Voice buttons include the voice's name for screen readers.
- Adding a page when the current page is full now says that no button opens it yet.
- Exported boards keep transparent backgrounds behind pictures.
- **New switch scanning options** in Settings → Access. They start off, so nothing changes until you turn them on:
  - **Late press time:** a press that comes just after the highlight moves picks the button it just left, so a slightly late press on "yes" doesn't become "no".
  - **Speak, Delete Word and Clear** can be scanned as their own row, first or last, so one switch can speak and fix a message.
  - **Keep scanning after a choice** starts the next scan without another press.
  - **Cue sound** can be a beep instead of the button's word, so private requests aren't said aloud before they're chosen, and **Cue volume** makes cues quieter than speech. Rows now get a cue too.
  - **Scan quick phrases first** puts urgent phrases like "Stop" and "Help" ahead of everything else, so they take one or two presses.
  - **Use recommended one-switch settings** turns these on, including quick phrases first, in one tap.

## 1.1.4 (December 29, 2026)

- BridgeAAC is coming to [Google Play](https://play.google.com/store/apps/details?id=org.bridgeaac.app) for Android phones and tablets. Thank you to our 12 closed test testers.

### Voices

- Three new offline voices: ClArTTS for Arabic, Rohan for Hindi and Chaowen for Chinese. Each is about 60 MB and can be used on school devices.
- Arabic text gets its vowel marks before it's spoken, so board words without them sound right. The last word before a pause drops its final short vowel, the way people say it out loud.
- Chinese text is read with the right tones, including characters with more than one reading, and numbers are read out in Chinese.
- In Hindi, the danda (।) now ends a sentence.
- Voices you already downloaded haven't changed.

### Buttons and keyboard

- Long words on buttons break at a natural point with a hyphen, like "Ques-tions" and "Fee-lings", instead of getting cut off. Short words and words with accents stay whole.
- Laptops, Chromebooks and desktop windows show bigger pictures and labels on wide buttons. Each board's label size setting still applies. Phones and iPads look the same as before.
- On a sideways phone, a label next to its picture can use two lines, so it stays larger.
- The phone keyboard's number keys are wider. The extra ⌫ in the number row is gone, because the Letter key does the same thing and now shows ⌫.
- On phones, Shift shows ⇧ and Caps Lock shows ⇪ instead of a cut-off word.
- Page headers wrap onto a second line when the edit buttons don't fit.

### Toolbar and screens

- The top toolbar stays on one row on phones, iPads and laptops. When space runs short, the labels shrink first, then only the icons show.
- Close buttons, tabs, word type chips and the "Show all device voices" link are bigger and easier to tap.
- In edit mode on a phone, every edit tool fits on screen in one even row.
- The button editor's color swatches fit on every screen size, and its options have more room.

### Tools and Phrases

- The planner, moods, games and soundboard use BridgeAAC pictures instead of emoji. New steps and sounds pick a matching picture from their name.
- Word tiles in the Sentence Builder show the same pictures as the board.
- Emotion Match always includes the right answer.
- New pictures for gift, idea and jar. "Talk", "speak" and "tell me" use the say picture.
- Symbol suggestions for a button match whole words, so "she" no longer suggests sheep.

### Languages

- Every screen is fully translated in all ten languages.

### Caregiver PIN

- Adding a page, adding a photo scene or dropping a board file onto the app asks for the caregiver PIN when one is set.
- Wrong PIN guesses count across every open tab.
- Exported settings files leave out the PIN.

### Fixes

- Picking a different board size or language during first-time setup no longer leaves an extra board behind.
- The Android back button closes the full-screen Show message.
- Screen readers read the message without a stray "." at the end.
- Opening a second backup while the first is still loading no longer mixes them up.
- Fixed a warning that Chrome logged on every page.

### District tablets

- Edits made while a tablet was offline are kept when the district server makes it sync from the start. Before, they could be lost.
- Pictures and sync files only download over secure connections.
- On school devices with a voice policy, a voice the school hasn't allowed falls back to the device's own voice instead of the robotic one. Nothing changes on other devices, and voices you've already downloaded stay as they are.

### Files and pictures

- Board files, backups and pictures are checked before they open. A small file that would unpack into gigabytes, or a board file with an extreme number of files inside, is refused instead of freezing the app.
- A damaged caregiver notes file or PIN can't freeze the app. Existing PINs and notes still open.
- Pictures and sounds saved on the device only load as pictures and sounds.

### iPhone, iPad and Mac

- Links to websites, email and phone numbers open in Safari, Mail or the right app only when you tap them. Other kinds of links are blocked.
- The app blocks scripts that aren't part of BridgeAAC.
- Files you open must be under 512 MB, and old temporary copies are deleted.
- A damaged speech rate setting falls back to normal speed.

### Desktop app

- Files opened from the computer must be a board or backup file under 512 MB.
- Broken links can't get past the app's link check.
- Opening a file no longer imports it twice.

### Wear OS

- Other apps on the watch can't make it say whatever they want. It only speaks its own core words, using the labels you've set. Tiles already on your watch keep working.
- Synced phrases and labels have length limits, and a damaged speech rate falls back to normal speed.

### Android beta signup

- The signup page no longer shows whether an email is already a tester.
- Each internet connection gets a few tries a minute, and oversized requests are refused.

## 1.1.3 (December 15, 2026)

- BridgeAAC is available free on the [App Store for iPhone and iPad](https://apps.apple.com/us/app/bridgeaac/id6835693845). Use the direct link while search catches up.
- The [Google Play closed test](https://bridgeaac.org/try/#android) reached 12 testers. Please stay opted in for 14 consecutive days and keep using the app.
- Offline voice downloads retry from a backup source. BridgeAAC checks that a voice can speak before marking it ready.

## 1.1.2 (December 2026)

### Pictures

- **ARASAAC is no longer part of BridgeAAC.** ARASAAC pictograms are licensed for non-commercial use only. Online ARASAAC symbol search and "Add ARASAAC pictures" are gone, and the app no longer contacts `arasaac.org`.
- Boards that already had ARASAAC pictures get the matching BridgeAAC symbol the next time they're opened. Buttons with no match show their label badge, and you can pick a new picture in the Button Editor. A board named "ARASAAC Core 50" is renamed "Core 50" and gets the new Core 50 Mulberry pictures. On district tablets the change syncs like any other edit.
- ARASAAC pictures saved on the device are deleted.
- **Mulberry Symbols:** more than 3,200 Mulberry Symbols by Steve Lee (CC BY-SA 4.0) are now part of the app. When a word has no BridgeAAC symbol, its Mulberry symbol is used automatically, and they show up in symbol search. The installed apps include them all; the web app downloads each one from bridgeaac.org the first time it's needed and then keeps it.
- **Core 50** is back as a starting board, with a Mulberry symbol on every button of every page, color-coded by word type.
- New **Symbols** tab in the Button Editor. It searches BridgeAAC's own symbols on the device, starting from the button's label, so nothing is sent anywhere. The "Symbol search" switch in Settings → Privacy is gone, since there's nothing left to turn on.

### Easier to use

- **Back button on the board:** every page of a new starter board, except Home, has a Back button in the top-left corner. Because it's a button on the board, switch scanning reaches it. Core 50 uses a Mulberry arrow for it. To add one to an existing board, go to Edit → Page settings → Back button, for one page or for every page that doesn't have one. The Back button goes in the top-left corner, or in the first empty space if that corner is taken.
- **Setup asks for a layout** after you pick a starting board.
- **Layouts:** Settings → Display → Layout has five ways to arrange the screen. Boards, words and settings don't change.
  - **Standard:** the BridgeAAC layout.
  - **Picture message:** each word in the message shows its picture, in a larger message bar.
  - **Toolbar at the bottom:** Home, Back and the other tools sit in a bar along the bottom.
  - **Side controls:** Speak, Delete and Clear sit in a column beside the board.
  - **Focus:** only Home, Back, the message, Speak, Delete and Clear, with everything else in a More menu.
  - **Show a picture with each word in the message:** works with any layout. Words take the picture from their button on the board, or from BridgeAAC's symbols when no button has one.
- **Show:** a new button on the message bar shows your message in big text, filling the screen, so someone across the table or in a noisy room can read it. **Flip** turns it upside down for the person facing you.
- **Now and Next** in the Planner: big cards show the current activity and the one after it. Tap them to hear "Now …, then …", and tap **Done** to move on. Reordering, removing and adding activities now sit behind **Edit Plan**, so the everyday view is just the list.
- **Settings** is laid out in clear cards with even spacing on every tab. Speech starts with the voice, then what happens when speaking, then the advanced voice options. Display is grouped into Look, Language, Size and spacing, and Buttons.
- **Privacy** has one Help and contact card, with Email Support and Copy Address for devices with no mail account set up, plus links to the Privacy Policy and Terms of Use.
- **Soundboard:** every tile is one big button that speaks when tapped. A small + adds the phrase to the message bar. Categories are easier to tap.
- **Tools:** the extra theme menu is gone (it's in Settings → Display). About me's Speak buttons no longer wrap, and caregiver notes are filtered from the Saved notes card.

### Phones and tablets

- **Message buttons:** Speak, Word, Letter, Clear, Save and Show fit in one row with the icon above the word, and Speak is the biggest. Nothing is cut off on small phones.
- **Word suggestions** fit the screen instead of running off the edge.
- **Button labels** shrink to fit their button, so long words like "Questions" and "Keyboard" show in full instead of being cut short. Two-word labels wrap onto two lines.
- **Sideways phones:** each button shows its picture beside the word, so pictures are bigger.
- **Panels** (Settings, Phrases, Tools, Keyboard, Vocabularies and the rest) slide up from the bottom and use the full width, and their tabs stay on one row. The bottom of each panel clears the iPhone home bar.
- **Phrases** shows two tiles per row, **Now and Next** sits side by side with a full-width Done button, and the on-screen keyboard's bottom row fits.
- **Edit mode:** the edit buttons stay in one row that you can swipe.
- **Tablets:** the toolbar shows icons only between phone and laptop widths, so it stays on one line.

### For families, teachers and therapists

- **Modeling:** tap **Model** in the toolbar, or in the More menu in the Focus layout, and a partner can show words on the person's own board. Each tap lights up the button and speaks it, but doesn't add anything to the message. Folders, Home and Back still work, so you can show the whole path to a word. A purple bar shows that modeling is on, and **Stop modeling** turns it off.
- **Word use log:** Settings → Privacy → Word use log. When it's on, it counts which board buttons and quick phrases are used each day, how many messages are spoken, and which words a partner modeled. The report shows the last 7, 30 or 90 days, or everything: words used, different words, days with use, a bar for each day, and every word ranked by use. **Export CSV** saves it for progress notes. It's off unless you turn it on, it stays on the device, it's kept for about 13 months, and it's in encrypted backups. Typing on the keyboard isn't counted.
- **Hide words and show them over time:** in Edit mode, tap **Show & hide**, then tap any button to hide or show it. Hidden buttons leave a blank space, so every other button stays where it was. **Hide all words** hides everything except folders and controls, so you can start small and show words as they're learned.
- **Print boards:** Pages → All Pages → **Print**, or **Print** in Vocabularies. Print this page or every page as a paper communication book, one page per sheet, with buttons in the same places as on screen. Choose landscape or portrait, with or without pictures and page names. Works in browsers, on Windows, Mac and Linux, and on iPhone and iPad. The Android app can't print yet; use the web app in Chrome.
- **Lock button positions:** Settings → Privacy. When it's on, buttons can't be moved or resized and grids can't change size, so the places a person has learned stay the same. You can still add buttons in empty spaces, change words and pictures, and hide or show buttons.
- **Quick phrases:** Settings → Display → Quick phrases. A row of urgent phrases stays on screen on every page and in every layout. Tapping one speaks it right away without changing the message. It starts with Stop, Help, I need a break, Bathroom, Yes and No, and you can change, reorder, add (up to 8) and remove them.
- **Choose which toolbar buttons show:** Settings → Display → Toolbar buttons. Turn off any button in the top bar or the message bar, and word suggestions too, so the screen only has what the person uses. **Just the basics** keeps Home, Back, Keyboard, Phrases, Edit, Speak, Delete word, Clear and suggestions. **Show everything** brings it all back. It works in every layout, including the Focus layout's More menu. Nothing is deleted. Settings is never hidden. Edit comes back while you're editing, so you can always finish, and **Edit the board** in the same section opens Edit mode when its button is hidden. Speak can only be hidden when tapping the message bar speaks the message.
- **Photo scenes:** Pages → All Pages → **+ Add Photo Scene** makes a page from a photo, such as the kitchen, a classroom or a family picture. In Edit mode, drag across the photo to draw a spot, then pick what it says, like any button. Drag a spot to move it, or its corner to resize it. Spots work with modeling, hiding, scanning, the word use log, printing, `.bridge` backups and district sync. In other apps, a scene opens as a grid of its spots. Page settings can change the photo or turn the scene into a grid page.
- **Partner-assisted scanning:** Settings → Access → Access Method → Partner-Assisted Scanning, for someone who can't touch the screen or use a switch. A partner taps **Next one** to light up one row (or button) at a time and reads it aloud, and taps **Yes, this one** when the person signals yes. **Back one** and **Start over** are there too. Turn on "The device says each button" to have the app say each one instead.

### Security

- The PIN lock and the caregiver notes passcode keep their lockout after the app is closed or reloaded. Before, reloading reset the count. Lockouts now grow to 15 minutes.
- PINs, caregiver notes and encrypted backups now use PBKDF2 with HMAC-SHA-512 (210,000 rounds, the OWASP recommendation for SHA-512) and AES-256-GCM. These are the symmetric algorithms in the NSA's CNSA 2.0 suite for resisting future quantum computers. BridgeAAC has no public-key cryptography of its own, so nothing needed ML-KEM or ML-DSA. Existing PINs and notes are upgraded the next time they're unlocked, and older backups still open. New backups are version 2 and need this version of the app to open.
- An old-style PIN could be unlocked by typing its stored fingerprint instead of the PIN. Fixed, and all PIN checks now take the same time whether they're right or wrong.
- Every ID is made with the secure random generator. Fixes code scanning alert #22.
- **Desktop:** the app has the same Content Security Policy and security headers as the website, every window is sandboxed, embedded web views are blocked, and the spellchecker no longer downloads dictionaries from Google.
- Online speech now always goes through BridgeAAC's relay. Before, if the relay failed, the device could contact Google's speech service directly, which showed Google your IP address. Now it uses an offline voice instead.
- New: [docs/network.md](docs/network.md) lists every address the app can contact, when and what it sends, and a test fails if the code ever contacts an address that isn't listed. The privacy policy now also lists the GitHub and unpkg backup sources for voice downloads, and the website's Android beta form.

- **Each board keeps its own setup:** for a therapist or teacher who works with several people on one device. Give each person their own board (Vocabularies → **Rename** names it after them). When you switch boards, their layout, voice, speed, volume, toolbar buttons, quick phrases, access method and scanning, and button and text sizes switch too. Settings starts with a **Board** menu for switching quickly, so it sits behind the PIN if one is set. Turn off "Each board keeps its own setup" to use one setup for every board. A board with no saved setup starts from the current one. Setups are in encrypted backups.

### Voices

- New natural voices that allow any use: "LJ" and "kristin" (US English, female, public domain), "joe" (US English, male, CC0) and "paola" (Italian, female, CC0).
- The "amy", "hfc female", "hfc male", "riccardo", "kareem" and "huayan" voices stay in the free app for personal use. Their licenses are non-commercial or unclear, so they're turned off on devices that join a school district. If one of them was selected, the device switches to its default voice.
- Voices now download from BridgeAAC's own server, `voices.bridgeaac.org`, so a tablet doesn't need to contact a third party. Hugging Face and public CDNs are used only if it can't be reached. Every file on the server is pinned to an exact checksum.
- **Setup asks for a voice.** After you pick a starting board, you can listen to each natural voice before downloading it, and to the best voices already on the device. Previews of the natural voices play instantly from short clips that come with the app. The voice you see selected is the one that's saved.
- **Preview** buttons in Settings → Speech play a voice before you download it.
- **Extra-loud speech:** Settings → Speech. Makes the natural voices and the built-in voice much louder (about 8 dB in our tests) without clipping, for noisy rooms and caregivers across the room. It can't go past the device volume, and voices that come from the device itself can't be boosted. Settings says so when one of those is selected.
- When no voice is picked, BridgeAAC now chooses one that runs on the device. Before, Chrome and Edge could choose an online voice such as "Google US English" or "Microsoft … Online", which sends what's said to Google or Microsoft. Online system voices are now labeled in the voice list, and only used if you pick one or turn on online speech.

### Website

- bridgeaac.org is now a website about BridgeAAC, and the web app moved to **[bridgeaac.org/app](https://bridgeaac.org/app/)**.
- Nothing changes for people who already use it. Opening BridgeAAC from your home screen or as an installed app goes straight to the app, with all your boards, voices and settings. It still works offline. In a regular browser tab, bridgeaac.org now always shows the website, even after you've used the app; **Open the app** at the top goes to it.
- **[Press kit](https://bridgeaac.org/press/):** quick facts, the story, descriptions reporters can use as written, logos, screenshots, past coverage and a media contact.
- **[Donate](https://bridgeaac.org/donate/):** how individuals and organizations can give, with The Hack Foundation's 501(c)(3) details and EIN, the fiscal sponsorship letter, how to request the W-9 and certificate of status, and how to mail a check.
- **[BridgeAAC facts](https://bridgeaac.org/facts/):** straight, dated answers about cost, devices, offline use, privacy, the PIN, caregiver notes, HIPAA and audits, including what was fixed after an outside review of the code in November 2026. The site also has an llms.txt summary for AI tools.
- **Search:** every page has a unique description and a canonical address, help and resource pages have breadcrumbs, the sitemap has real update dates, and the web app points search engines to the home page instead of competing with it.
- **[Resources for families](https://bridgeaac.org/resources/):** how to get and pay for a communication device (school, Medicaid, Medicare, insurance, early intervention and vocational rehabilitation), device makers' funding teams, grants for families, help and advocacy groups, the free assistive technology program in every U.S. state and territory, and where to start in the UK, Canada, Australia, Ireland and New Zealand.
- **[Find help near you](https://bridgeaac.org/resources/near/):** type any U.S. city, town or ZIP code (about 32,000 places and 33,000 ZIP codes from the Census Bureau) to see your state's free assistive technology program, the nearest of 59 AAC clinics and regional centers we checked, map searches for speech therapy, children's hospitals, early intervention and disability services, and the national finders for SLPs, Parent Centers and legal help. The search runs in the browser.
- **[A letter about BridgeAAC](https://bridgeaac.org/resources/letter/):** a signed letter explaining what BridgeAAC is, who makes it and why, for families and professionals to send to schools, grant programs and organizations. It can be printed or downloaded as a PDF.
- **[A letter for SLPs and teachers](https://bridgeaac.org/resources/letter/professionals/):** a signed letter for speech-language pathologists, teachers and AAC teams covering where BridgeAAC fits, how the vocabulary is built, modeling, data and access tools, working with existing systems, privacy and limits. Also printable or downloadable as a PDF.

### iPhone and iPad

- **Low volume warning:** when the device volume is below 30%, often because the iPad was turned down for schoolwork, a bar on the board says so and asks you to turn it up. It goes away when the volume goes up, or tap **Dismiss**. Settings → Speech shows the device volume too.
- **Personal Voice:** if you made a Personal Voice on your device, Settings → Speech → "Use my Personal Voice" lets BridgeAAC speak with it.
- **Siri and Shortcuts:** "Say a phrase with BridgeAAC" speaks a saved phrase without opening the app. "Speak with BridgeAAC" says any text, and "Type with BridgeAAC" opens the keyboard. They can also go on the Action button.
- **Quick actions:** touch and hold the app icon to say one of your top three saved phrases, or open the keyboard.
- **iPad keyboard and menu bar:** a Board menu with Speak (⌘↩), Clear Message (⌘K), Home (⇧⌘H), Back (⌘[), Keyboard (⌘T) and Phrases (⇧⌘P). ⌘, opens Settings.
- Pinch zoom and link previews are off, so the board no longer zooms or pops up previews by accident.
- The offline speech engine now ships inside the app. Only voice data is ever downloaded, never code.
- Settings in the App Store version no longer shows GitHub links, and Privacy describes what the app itself does: it only goes online to download a voice you pick, and updates come from the App Store.
- The App Store version no longer shows links to other platforms or beta programs, and hides the school district and online speech settings, which aren't available there yet.
- New sample board for trying an import: [snack-time.obf](https://bridgeaac.org/samples/snack-time.obf).

### Fixed

- **Settings → Voice download server → Test** checked for a file no voice server has, so it always failed. It now checks the same paths the app downloads from.
- "Too many tries" and "That's not the passcode" in caregiver notes were shown in English on every board. They're translated now.

### Legal

- New [Terms of Use](https://bridgeaac.org/terms), trademark guidelines, third-party notices and contribution guidelines, including how AI-assisted contributions are accepted.
- BridgeAAC is now fiscally sponsored by The Hack Foundation (doing business as Hack Club), a 501(c)(3) nonprofit, EIN 81-2908499. Donations go through [HCB](https://hcb.hackclub.com/donations/start/bridgeaac) instead of Ko-fi and are tax-deductible in the U.S. to the extent the law allows. The Terms of Use, README and website say so.

## 1.1.1 (December 2026)

BridgeAAC is free forever, with no paywalls, ads or paid version. A separate, paid service for school districts, BridgeAAC Cloud, is in development. It never takes anything away from the free app.

### Fixed

- **Switch scanning:** choosing the wrong row no longer traps you in it. After one pass through the row's buttons, scanning goes back to the rows.
- **Switch scanning:** after moving to another board, guided paths, click sounds and the repeat-press filter work again. New switch keys apply as soon as you set them.
- **Italian:** automatic capitals no longer change the article "i" to "I". The pronoun "I" is now capitalized only on English boards.
- **Erase all data** works after iOS drops the database connection in the background. Before, it could finish without erasing anything.
- Deleting a board or picture after the app was in the background could fail silently, and the board came back.
- Copying the message now says so if copying isn't allowed.
- **Desktop:** a board opened by double-click while the app was starting could be lost. It now opens once the app is ready.
- **Desktop (Windows, Linux):** opening a board while BridgeAAC is running opens it in the running app instead of a second copy.
- **Desktop (Mac):** clicking the Dock icon after closing the window opens it again.
- **Desktop:** photos and sounds are served with the right file types.

### Security

- The desktop app now runs on Electron 45.6.1 (was 35.0.0), with current Chromium security fixes.
- The online voice relay accepts requests only from BridgeAAC itself.
- Dependency updates: sql.js 1.17, Vite 8.4, Vitest 5.1.2. `npm audit` reports no known vulnerabilities.

## 1.1.0 (November 2026)

### New

- **Encrypted backup** (Settings → Privacy). One locked file with everything: boards, photos, recordings, phrases, planner, moods, About me, notes and settings. Keep it in your own cloud storage and open it on any device with your recovery code. Adding a backup never deletes anything, and keeps both copies of a board that changed on two devices. Nothing is sent to BridgeAAC. See [docs/encrypted-backup.md](docs/encrypted-backup.md).
- **District board sync.** A tablet that joined a district now receives its boards, and edits made on the tablet go back to staff. It works offline and catches up later. Two people editing different buttons never conflict; for the same button the later edit wins.
- **Locked boards.** Pages or boards a district locked can't be changed on the tablet, and the app says why.
- **Settings → Privacy → School district** shows when boards last updated, how many changes are waiting, and a **Sync boards now** button.
- All new text is translated into all 10 languages, including PIN messages that were only in English.

### Fixed

- Editing a board and quickly switching to another could lose the edit.
- Closing the app right after an edit could lose it. Unsaved changes are now written when the app goes to the background.
- A failed save was silent. The app now warns you.
- After iOS dropped the database connection in the background, saves failed until the app restarted. The app now reconnects.
- Undo stayed available after switching boards.
- Word prediction crashed after words such as "constructor".
- Words from one language showed up in another language's predictions.

### Faster

- Boards are stored once instead of twice, so saving no longer blocks the screen and startup no longer parses a second copy.
- Pictures are no longer all kept in memory.
- Less code to load at startup: settings, tools and editors load just after the board appears. They're still available offline.
- The speech cache and learned words are capped. They used to grow forever.
- Pictures that failed to download are retried once a minute, not on every redraw.
