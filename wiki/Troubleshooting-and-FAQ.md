# Troubleshooting and FAQ

Answers to common questions about sound, voices, importing boards and access.

> [!TIP]
> **No sound on an iPad?** Check that Silent mode is off in Control Center, then tap any button once. Safari doesn't play sound until the page has been touched.

---

## Sound and voices

### There's no sound when I tap a button on an iPad or iPhone

1. **Silent mode.** On iPads with a side switch, make sure the orange mark isn't showing. On newer devices, open Control Center and turn off the bell.
2. **Where the sound is going.** In Control Center, check the audio output. If it shows AirPods, hearing aids or a Bluetooth speaker, disconnect them or pick the iPad's speaker.
3. **Touch the page once.** In Safari, sound only starts after the first tap.
4. **Save the board's audio.** In Settings → Speech → **Offline audio**, tap **Save Vocabulary Audio**. Buttons then play saved audio, which is faster and more reliable.

### A voice download fails or stops partway

1. **Private browsing.** Safari and Chrome block the storage voices need in private windows. Use a normal window or the installed app.
2. **School Wi-Fi filters.** Voices download from `voices.bridgeaac.org`, with `huggingface.co`, `raw.githubusercontent.com`, `cdn.jsdelivr.net`, `cdnjs.cloudflare.com` and `unpkg.com` as backups. Ask IT to allow those, or download the voice (about 60 MB) on home Wi-Fi or a phone hotspot. Once it's downloaded, it works without internet. A school can also host the voices itself. See [voices-server](https://github.com/BridgeAAC/core/tree/main/voices-server).
3. **Storage.** Make sure the device has at least 100 MB free.

---

## Boards and files

### Can I move a board from an iPad AAC app to an Android tablet or Chromebook?

Yes. Export the vocabulary from the other app as a `.ce` file and save it somewhere the other device can reach, like Files, AirDrop or Google Drive. Then open BridgeAAC on the new device, tap the vocabulary button, then **Import a board**, and choose the file. Button positions, colors, folders and your own pictures carry over. See [Moving boards in and out](Open-Board-and-Backup-Migration).

### An imported `.ce` file won't open

Files from before about 2012 may use an older database format. Open the vocabulary in a current version of the original app, save a copy, and export it again.

### Will clearing Safari's history delete my boards?

It can, if BridgeAAC is running in a normal Safari tab. To protect your boards:

- Use the App Store app, or add BridgeAAC to the Home Screen (**Share** → **Add to Home Screen**).
- Make backups. Use **Export .bridge** for a board, or the encrypted full backup in Settings for everything, and keep the file in iCloud, Google Drive or on a USB drive.

---

## Access

### Does BridgeAAC work with eye gaze or a head pointer?

Yes, with pointer dwell.

1. Open **Settings** → **Access**.
2. Set **Pointer Dwell** to a time, for example 800 ms. 0 turns it off.
3. When the pointer rests on a button, a circle fills in. When it's full, the button is pressed. No click is needed.

See [Motor access and switch scanning](Motor-Access-and-Switch-Scanning) for switches and partner-assisted scanning.

### How do I keep a student from leaving BridgeAAC?

- **iPad:** turn on Guided Access in Settings → Accessibility → Guided Access, set a passcode, and triple-click the top button while BridgeAAC is open.
- **Android:** turn on app pinning in Settings (usually under Security), then pin BridgeAAC from the recent apps screen.
- **In BridgeAAC:** set a PIN in Settings → Privacy → **PIN lock** so editing and Settings need the PIN.

---

## About BridgeAAC

### Is it really free?

Yes. BridgeAAC is free and open source under the MIT License. There are no subscriptions, paid features, in-app purchases, ads or tracking. It was built by a 15-year-old for his 16-year-old sister, who needed an AAC app the family could afford.

BridgeAAC is fiscally sponsored by The Hack Foundation (Hack Club), a 501(c)(3) nonprofit. Donations are never required. If you'd like to help with app store fees and hosting, you can [donate through HCB](https://hcb.hackclub.com/donations/start/bridgeaac). In the U.S., donations are tax-deductible to the extent the law allows.

### I have an urgent problem. Who do I contact?

Email **[support@bridgeaac.org](mailto:support@bridgeaac.org?subject=BridgeAAC%20help)**. Problems that stop someone from communicating get fixed first.

### How do I report a bug or help out?

- Open an issue or a pull request at [github.com/bridgeaac/core](https://github.com/bridgeaac/core).
- Speech-language pathologists, teachers and AAC users: your feedback on vocabulary and layout is especially welcome.
- See the [legal and medical disclaimer](Legal-and-Medical-Disclaimer).
