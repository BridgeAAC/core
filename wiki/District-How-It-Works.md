# How BridgeAAC Cloud Works

[← BridgeAAC for School Districts](BridgeAAC-for-School-Districts)

BridgeAAC Cloud has three parts:

```
 Staff in a browser            BridgeAAC Cloud              Student tablets
┌──────────────────┐      ┌───────────────────────┐      ┌────────────────────┐
│  Web dashboard   │ ───▶ │  District server      │ ◀──▶ │  Free BridgeAAC app │
│  (SLPs, aides,   │ ◀─── │  boards, tablets,     │      │  boards, speech,    │
│   admins)        │      │  activity log         │      │  voices (offline)   │
└──────────────────┘      └───────────────────────┘      └────────────────────┘
   district sign-in          one walled-off space            no student login
                             per district
```

1. **The dashboard** is a website staff sign in to with their district account. It's where boards are edited, tablets are paired and checked, and admins manage staff.
2. **The district server** keeps each district's boards, tablet list and activity log. Every district's data is walled off from every other district's at the database level.
3. **The tablets** run the same free BridgeAAC app anyone can download. Once a tablet joins a district, it syncs its boards with the server.

## A tablet works offline first

The app on the tablet never depends on the server to talk. Boards, pictures, speech and voices all live on the tablet. If the Wi-Fi drops, the student keeps communicating normally. The tablet catches up the next time it's online.

This matters in schools, where Wi-Fi can be unreliable, tablets go on field trips, and a student may take a tablet home.

## How boards sync

- **Changes go both ways.** An SLP's edit in the dashboard reaches the tablet. A change made on the tablet (if the board isn't locked) reaches the dashboard.
- **Each button syncs on its own.** If an SLP changes one button and a teacher changes a different button on the same board, both changes are kept.
- **The newest edit wins.** If two people change the same button, the most recent change is kept, and the older one is saved in the board's history.
- **Nothing is lost on bad Wi-Fi.** Uploads that get interrupted are retried safely, without creating duplicates.
- **Pictures sync too.** Photos added to buttons are uploaded once and shared with every tablet that uses that board. Location and other hidden photo data are removed on the tablet before upload.

## Locks

An SLP or admin can **lock** a whole board set or a single board. A locked board can still be edited in the dashboard, but tablets can't change it. Use this when a student or classroom keeps changing a board by accident.

## Versions and undo

Staff can **publish** a version of a board set at any time, with a label such as "Before winter break". Later, they can compare that version with the current boards and **restore** it. A restore is a normal change, so it syncs to tablets like any other edit. Publish a version first if you might want to come back to the current boards.

The server also keeps a history of individual changes for about 13 months (400 days).

## Tablet check-ins

Each tablet checks in with the server regularly and reports:

- its label and app version
- the platform (iPad, Android, Chromebook and so on)
- battery level and whether it's charging
- which kind of voice it uses, and whether that voice works offline
- how many changes are waiting to upload
- when it last checked in

It never reports what the student said, typed or tapped. See [Privacy and Student Data](District-Privacy-and-Student-Data).

## Leaving and removing

- **A district can remove a tablet** from the dashboard. It stops syncing right away, and its boards stay on it so the student isn't left without words.
- **A tablet can leave a district** from **Settings → School district**. If the tablet has a PIN (it must, to join), only an adult with the PIN can do this.
- **When a district stops using BridgeAAC Cloud,** an admin can export everything and then delete the district's data. See [Privacy and Student Data](District-Privacy-and-Student-Data#export-and-deletion).

## Next

- [Tablet Setup](District-Tablet-Setup)
- [Dashboard Guide](District-Dashboard-Guide)
