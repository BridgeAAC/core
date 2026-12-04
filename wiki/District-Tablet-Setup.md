# Tablet Setup for Districts

[← BridgeAAC for School Districts](BridgeAAC-for-School-Districts)

This page covers getting a student's tablet into your district, and what changes on the tablet afterward.

## What you need

- A tablet, phone, Chromebook or computer with the free BridgeAAC app. See [Installation Guide](Getting-Started). iPad, Android, Chromebook (in the browser), Windows, Mac and Linux all work.
- An internet connection for pairing. After that, the tablet works offline and syncs when it can.
- A staff member signed in to the dashboard as an SLP or district admin.

## Step 1: Set a PIN on the tablet

On the tablet, open **Settings** and set a **PIN**. A tablet can't join a district without one.

The PIN keeps students from changing settings, leaving the district, or editing boards by accident. Use a PIN the student doesn't know, and keep it where your team can find it.

## Step 2: Make a pairing code in the dashboard

1. In the dashboard, open **Tablets** and choose **Pair a tablet**.
2. Type a **tablet name**, such as `Room 104 - Tablet 3`.
3. Optionally choose which **board set** the tablet should get.
4. Choose **Show pairing code**.

The code works once and expires after 10 minutes, so make it when you're next to the tablet. The dashboard shows how much time is left.

**Naming rules.** Tablet names are for finding the tablet, not the student. Names can't contain `@` or a run of 5 or more digits, and can be at most 48 characters. This keeps student emails and ID numbers out by accident. Use a room and number instead of a student's name.

## Step 3: Scan the code on the tablet

1. On the tablet, open **Settings → School district** and choose **Join a district**.
2. Choose **Scan pairing code** and take one photo of the code on the staff screen. The photo is read on the tablet and not kept. You can also choose **Paste a pairing link instead**.
3. Check the district name and choose **Join district**.

The tablet downloads its boards and shows **This tablet is managed by** your district.

## What changes on the tablet

| | Before joining | After joining |
|---|---|---|
| Boards | Only on this tablet | Synced with the district |
| Pictures added to buttons | Only on this tablet | Uploaded to the district, with location data removed |
| Speech, messages, "About me", notes | Only on this tablet | **Still only on this tablet** |
| Voices | All voices | Only voices licensed for school use. See [Pictures and Voices Licensing](District-Pictures-and-Voices-Licensing) |
| ARASAAC symbol search | Available if turned on | Existing ARASAAC pictures still show on the tablet |
| Settings | Protected by the PIN | Protected by the PIN |

The **School district** section in Settings always shows what's shared, the tablet's name, the server, the last check-in, when boards last updated, and how many changes are waiting to upload. Staff can tap **Sync boards now** to sync right away.

## If a student's tablet uses a personal-use voice

Some voices in the free app are licensed for personal use only. When a tablet joins a district, those voices are hidden and can't play. If the tablet was using one, it switches to its default voice. Pick a new voice in **Settings → Speech** after joining. See [Pictures and Voices Licensing](District-Pictures-and-Voices-Licensing).

## Removing or leaving

- **Remove a tablet from the dashboard** (SLP or admin): the tablet stops syncing immediately and shows that the district removed it. Its boards stay on it, so the student still has words. An adult can then choose **Forget district** on the tablet.
- **Leave from the tablet**: an adult with the PIN opens **Settings → School district → Leave district**. The boards stay on the tablet.
- **Moving a tablet to another student or room**: rename it or change its board set in the dashboard. You don't need to pair it again.

## Bulk enrollment (planned)

Pairing many tablets at once through your device management system (MDM, such as Jamf, Intune or Google Admin) is planned. The server side is built. The app doesn't read MDM settings yet. Until then, pair each tablet with a QR code. If bulk enrollment matters to your district, [tell me](mailto:hello@kashcotton.com).

## Troubleshooting

| Message on the tablet | What to do |
|---|---|
| "This pairing code has expired or was already used." | Make a new code in the dashboard and scan it within 10 minutes. |
| "No pairing code was found in that photo." | Take the photo again with the whole code in view and the screen bright. |
| "Couldn't reach the district server." | Check the internet connection. Ask IT to allow the addresses in the [IT and Network Guide](District-IT-and-Network-Guide). |
| "This pairing code points to a server that isn't secure." | The code isn't from a real BridgeAAC Cloud dashboard. The app only joins servers that use HTTPS. |
| "Too many tries. Wait a minute and try again." | Wait a minute. This limit protects against guessing. |
| "Set a PIN above before joining a district." | Set a PIN in Settings first. |

## Next

- [Dashboard Guide](District-Dashboard-Guide)
- [IT and Network Guide](District-IT-and-Network-Guide)
