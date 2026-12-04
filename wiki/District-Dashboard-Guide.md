# Dashboard Guide

[← BridgeAAC for School Districts](BridgeAAC-for-School-Districts)

The dashboard is the website where district staff manage boards and tablets. It works in any current browser on a computer, Chromebook, tablet or phone, in light or dark mode.

It has five areas. Which ones you see depends on your [role](District-Staff-Sign-In-and-Roles).

| Area | What it's for | Who sees it |
|---|---|---|
| **Tablets** | Health and sync status for every tablet | Everyone |
| **Boards** | Build and edit vocabulary board sets | Everyone (aides can view only) |
| **Activity** | The permanent record of what happened | Admins and SLPs |
| **Staff** | Who can sign in, and their roles | Admins |
| **District data** | Download or delete all district data | Admins |

---

## Signing in

Open your district's sign-in page and choose your district's account, such as **Sign in with Google** or **Sign in with Microsoft**. BridgeAAC only asks your district's sign-in service for your name and email address.

You're signed out after 30 minutes without activity, and after 8 hours at most. When you sign out, every earlier session you had is ended too, on every computer.

---

## Tablets

The **Tablets** page shows every tablet in the district, with search and a status filter. Each tablet shows:

- its name, platform and app version
- battery level and whether it's charging, with recent battery history
- when it last checked in
- its voice, and whether that voice works offline
- how many changes are waiting to sync
- which board set it uses

Quick filters help before class: **Tablets whose offline voice is not ready** and **Tablets with changes waiting to sync**.

**Pair a tablet** (SLPs and admins) makes a one-time QR code. See [Tablet Setup](District-Tablet-Setup).

Open a tablet to:

- **rename it** or **change its board set** (SLPs and admins)
- see its battery history
- **Remove from district**, if the tablet is lost, replaced or leaving (SLPs and admins). It stops syncing right away. Its boards stay on it.

Removed tablets are listed under **Revoked tablets**.

---

## Boards

A **board set** is a whole vocabulary: a home board plus the boards it links to. Every tablet that uses a set gets every change to it.

**Name sets by purpose or classroom**, like "Core 60 – Room 104". Don't use a student's name, email or ID.

### Making a board set

Choose **New board set**, then either:

- **start from a blank set**, which begins with one home board, or
- **import boards** from another AAC app, as an Open Board Format file (`.obf` or `.obz`).

### The editor

- Select a button to edit it, or select an empty cell to add one.
- Each button has a **label**, what the tablet **says** if different from the label, a **picture**, colors, and an **action**: speak, open another board, or nothing.
- Buttons can be **hidden on tablets** without deleting them.
- Pictures come from BridgeAAC's 770+ built-in symbols, or upload your own photo. See [Pictures and Voices Licensing](District-Pictures-and-Voices-Licensing).
- Choose the home board size and background, add boards, and set which board is the home board.
- Changes save automatically. The editor shows **All changes saved** or **Unsaved changes**.

Changes reach tablets as you make them. You don't need to publish for tablets to get them.

### Locking

**Lock for tablets** stops tablets from changing a board or the whole set. You can still edit locked boards in the dashboard. Unlock to let tablets change it again.

### Publishing and restoring versions

**Publish** saves a named checkpoint, such as "Before IEP meeting". **Version history** lists published versions, newest first. For any version you can:

- **compare** it with the current boards, and
- **Restore** it.

Restoring creates new edits, so it reaches tablets normally. To undo a restore, restore a later version.

### Other tools

- **Duplicate** a board set to make a copy for another classroom.
- **Export** a set as an Open Board Format file (`.obz`), which most AAC apps can open.
- **Archive** sets you no longer use.

---

## Activity

The **Activity** page (SLPs and admins) is a permanent record of sign-ins, tablet changes, board publishing and data requests. Each entry shows the time, the event and who did it.

Entries are chained together with checksums, so if anyone altered or removed an old entry, the check would fail. The district data export includes the result of that check.

---

## Staff

The **Staff** page (admins) lists everyone who has signed in. People appear after they first sign in with your district's account. Admins can:

- change a person's role (district admin, SLP or aide), and
- **turn off access**. They're signed out right away and can't sign in until access is turned back on. Their past activity stays in the record.

See [Staff Sign-In and Roles](District-Staff-Sign-In-and-Roles).

---

## District data

The **District data** page (admins) has two buttons:

- **Download all data** exports everything stored for your district. Use it for records requests, audits or backups.
- **Delete all data** permanently deletes the district's boards, tablets, staff and activity record, and its pictures. **Download a copy first if you might need it. Nobody can restore this data afterwards.**

See [Privacy and Student Data](District-Privacy-and-Student-Data#export-and-deletion).

---

## Accessibility

The dashboard is built to WCAG 2.2 AA. Every screen is tested automatically with axe-core in light and dark themes and on narrow phone screens, with keyboard and focus tests. A manual screen-reader review and a formal accessibility conformance report (VPAT) are still to do. See [Status and Roadmap](District-Status-and-Roadmap).
