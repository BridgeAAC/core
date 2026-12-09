# Privacy and Student Data

[← BridgeAAC for School Districts](BridgeAAC-for-School-Districts)

BridgeAAC Cloud is designed so a district never has to give it a student's identity. This page lists exactly what's stored, what's never collected, who can see it, how long it's kept, and how the district stays in control.

> **Honest status.** BridgeAAC Cloud is in development. It's designed to help districts meet FERPA, COPPA and common state student-privacy laws, but it hasn't been certified or audited by an outside organization yet. The final privacy policy, data privacy agreement (DPA) and list of hosting providers will be published before launch. See [Status and Roadmap](District-Status-and-Roadmap).

---

## What's never collected

The database has no place for these, and the server rejects any upload that contains them:

- student names, birthdates, email addresses, student or state ID numbers, grade level, disability or IEP information
- voice or audio recordings of any kind
- **what a student says, types or taps**: no messages, sentences, usage logs or word counts
- IP addresses (stored), location, advertising IDs, serial numbers, MAC addresses or browser details
- staff contacts, rosters, calendars, files or directory data

Speech is made on the tablet and never leaves it. The "About me" page, caregiver notes, the planner, moods and the word use log also stay on the tablet.

**This list is enforced by a test.** The test fails if the database ever gains a field that isn't documented in the data inventory. Collecting something new can't happen by accident.

## What is stored

### About the district
The district's name, its sign-in page address, its sign-in settings (which email domains may sign in), and its contract dates.

### About staff (adults only)
Name and email from the district's sign-in service, role, when they last signed in, and whether their access is turned off.

### About tablets (no student identity)
- A random ID and a classroom label, such as "Room 104 – Tablet 3". Labels with `@` or long digit runs are rejected, to keep out emails and ID numbers.
- Which board set it uses.
- The tablet's public key for signing in. The private key never leaves the tablet.
- Health from check-ins: platform, operating system version, app version, battery level, charging, voice type, whether the voice works offline, changes waiting to upload, and last check-in time.

### Boards (district education records)
Board sets, boards, buttons, the history of changes, published versions, and pictures added to buttons and photo scenes.

Boards are made by staff and families, so they **can** contain personal information by accident, such as a button that says "My name is …" or a photo of the student. BridgeAAC treats all board content as **district education records**:

- only that district's staff and its paired tablets can see it
- it's used only to deliver boards to the district's tablets
- it's included in the district's export and fully deleted when the district deletes its data

Tablets remove hidden photo data (EXIF and XMP, including GPS location) before uploading. Pictures must be PNG, JPEG, WebP or GIF, at most 5 MB. SVG files are refused.

### The activity record
Sign-ins, pairings, removals, publishes, locks, restores, exports and other changes, with the time and who did it.

## Who can see it

| Data | Aides | SLPs | Admins | The tablet | BridgeAAC |
|---|:---:|:---:|:---:|:---:|:---:|
| Staff names, emails and roles | ✅ | ✅ | ✅ | | Only when needed |
| Tablet labels and health | ✅ | ✅ | ✅ | Its own | Only when needed |
| Boards and pictures | ✅ | ✅ | ✅ | Its assigned set | Only when needed |
| Activity record | | ✅ | ✅ | | Only when needed |

"Only when needed" means I (the operator) can reach the database for maintenance or when a district asks for help, through access that's separate from the app. I don't look at district data otherwise.

## How long it's kept

| Information | How long |
|---|---|
| District account, staff accounts, boards, published versions, pictures, activity record | Until the district deletes them |
| Tablet health history | 30 days |
| Board change history | 400 days |
| Deleted board items (kept so offline tablets learn about the deletion) | 90 days |
| Upload retry records | 7 days |
| Expired pairing codes (stored only in scrambled form) | 30 days after expiry |
| Application logs (no IP addresses or personal details) | 30 days |
| Encrypted backups | Up to 35 days |
| Deletion receipt (dates and record counts only, no content) | 7 years, as proof of deletion |

## Export and deletion

**Export.** A district admin can choose **District data → Download all data** at any time. The download contains everything stored for the district, including the result of the activity record's integrity check. Each download is itself recorded in the activity record. Use it to answer records requests.

**Deletion.** A district admin can choose **Delete all data**. In one step, the server removes every board, tablet, staff account, activity entry and picture for the district. A receipt with only dates and record counts is kept as proof. Copies in encrypted backups expire within 35 days, and a deleted district is never restored from backup. I'll confirm the deletion in writing if asked.

## How the laws apply

This is how BridgeAAC Cloud is designed to support the laws districts ask about. It isn't legal advice, and each district's DPA is what makes these commitments binding.

### FERPA
- The district designates BridgeAAC as a **school official** with a legitimate educational interest, under the district's direct control.
- Data is used only to provide the service and isn't disclosed to anyone else, apart from hosting providers.
- Access to records is restricted by role and recorded in the activity record.
- **Parents and eligible students** use their rights through the district. If a parent contacts me directly, I'll refer them to the district and help the district respond. The district can export everything to answer the request.

### COPPA
Students, including children under 13, never create accounts, and BridgeAAC Cloud collects no personal information from them. Any information about a child is processed at the school's direction, for the school's educational use only, so the school can consent on parents' behalf as the FTC allows.

### State laws
- **California (SOPIPA, AB 1584):** no targeted ads, profiling or sale; the district owns and controls its records; deletion at the end of the agreement.
- **New York (Education Law § 2-d):** encryption in transit and at rest, a Parents' Bill of Rights supplement in the DPA, and breach notice within 7 days.
- **Illinois (SOPPA):** the list of data elements is on this page, with deletion on request.
- **Other states:** commitments go in each district's DPA. The plan is to offer the Student Data Privacy Consortium's National DPA.

## What BridgeAAC never does

- No advertising, tracking pixels, analytics, session recording or marketing emails to staff.
- No selling or renting data.
- No profiling of students.
- **No AI:** no generative AI, no machine learning on district data, and nothing sent to AI companies.
- No using district data to build other products.

## If something goes wrong

If unauthorized access to district data is discovered, BridgeAAC will contain it, notify affected districts without unreasonable delay and **within 7 calendar days** at most, explain what happened and what data was involved, and help with the district's notices to families.

## Questions

Privacy officers and records officers can email **[hello@kashcotton.com](mailto:hello@kashcotton.com)** for the full data inventory, draft policies, or to fill out a vendor privacy questionnaire.
