# BridgeAAC for school districts

**BridgeAAC Cloud** is a service in development that helps school districts run BridgeAAC on many tablets at once. Speech-language pathologists (SLPs) and teachers edit boards from a web dashboard, and the changes reach students' tablets automatically.

It's still being built and isn't available to buy yet. If your district is interested, has questions, or wants to help shape it, email me at **[hello@kashcotton.com](mailto:hello@kashcotton.com)**.

This page is also at [bridgeaac.org/districts](https://bridgeaac.org/districts). **For the full details, see the [district section of the wiki](https://github.com/BridgeAAC/core/wiki/BridgeAAC-for-School-Districts)**: how it works, tablet setup, the dashboard, roles, privacy, security, licensing, IT requirements, the roadmap and an FAQ.

---

## The free app stays free

BridgeAAC Cloud doesn't change the app. The BridgeAAC app is free forever, on every device, with every feature, no ads and no paid version. It stays open source under the MIT License.

Families, teachers, therapists and schools can all use the free app without BridgeAAC Cloud. Nothing is ever taken out of the free app to sell to districts. BridgeAAC Cloud only adds tools for managing many tablets from one place.

| | Free app | BridgeAAC Cloud |
|---|---|---|
| Price | Free forever | Paid, for districts (pricing not set yet) |
| Source code | Open source (MIT) | Closed source |
| Who it's for | Anyone | School districts |
| Boards, speech, offline use | Everything | Uses the same free app on each tablet |
| Edit boards from a web dashboard | No | Yes |
| Manage many tablets at once | No | Yes |
| District sign-in and staff roles | No | Yes |

---

## What BridgeAAC Cloud does

- **Edit boards from anywhere.** SLPs and teachers edit a student's boards in a web browser, and the changes sync to the tablet. Edits made on the tablet sync back.
- **Pair tablets in seconds.** Staff show a pairing QR code in the dashboard, and the tablet scans it from **Settings → School district**. Bulk enrollment through device management (MDM) is planned.
- **See every tablet at a glance.** The dashboard shows each tablet's battery, last check-in, app version, and whether its voice is ready to work offline, so staff can fix problems before class.
- **Lock boards.** An SLP can lock a board so a classroom can't change it by accident.
- **Undo mistakes.** Every published board keeps its history, so staff can preview an earlier version and restore it.
- **Import and export.** Bring in existing boards, including Open Board Format files, and export them at any time.
- **District sign-in and roles.** Staff sign in with the district's own Google Workspace, Microsoft Entra ID or other OpenID Connect account. District admins choose who is an admin, an SLP or an aide.
- **Activity log.** Sign-ins, pairings, publishes, locks, restores and exports are recorded in a tamper-evident log.

---

## Privacy: built for students

BridgeAAC Cloud is designed so a district never has to give it a student's identity.

- **No student names or accounts.** Students never sign in or make an account. A tablet is known by a label such as "Room 104 – Tablet 3" and a random ID.
- **Only what's needed.** The district server receives boards, pictures added to buttons, and tablet health such as battery level. **Speech, messages, and the "About me" page always stay on the tablet.**
- **No ads, tracking, analytics or data sales.** BridgeAAC Cloud has no advertising, tracking pixels or analytics tools, and it never sells or shares data for marketing.
- **No AI.** BridgeAAC Cloud uses no generative AI and sends no data to AI companies. The voices run on the tablet itself.
- **Each district is walled off.** Every table in the database has row-level security, so one district's data can't be read by another, even through a bug in the app's code.
- **The district stays in control.** District admins can export everything stored for their district at any time, and delete all of it when they stop using the service.
- **Logs without personal details.** Server logs don't record IP addresses, browser details or what anyone typed.

The service is designed to help districts meet FERPA, COPPA and common state student-privacy laws. It hasn't been certified or audited by an outside organization yet, and I won't claim it has until it is. A data privacy agreement (DPA) will be available before launch.

## Security

- Staff sign-in uses the district's own identity provider, so the district's password rules and multi-factor authentication apply.
- Staff sessions sign out after 30 minutes without activity and after 8 hours at most. Signing out ends the session on the server too.
- Each tablet has its own device key that can't be copied off it, and a district can remove a tablet instantly.
- All traffic is encrypted with HTTPS, and pictures are checked against their checksum when they're uploaded.
- The free app's PIN lock keeps students from leaving the district or changing settings. A tablet must have a PIN before it can join a district.

## Licensing of pictures and voices

BridgeAAC Cloud only uses pictures and voices that districts are allowed to use:

- **Pictures:** the dashboard uses BridgeAAC's own 770+ symbols (MIT License) and pictures your staff upload. It doesn't search, download or show ARASAAC symbols, which are licensed for non-commercial use only. Boards from the free app can keep their ARASAAC pictures, and the tablet loads those itself.
- **Voices:** voices with non-commercial or unclear licenses are turned off automatically on district tablets. District tablets use voices that allow any use, plus the tablet's own built-in voices.

## Devices

District tablets run the same free BridgeAAC app: iPad, Android tablets, Chromebooks (in the browser), Windows, Mac and Linux. Boards, speech and voices keep working offline. Changes sync whenever the tablet is back online.

---

## Who makes BridgeAAC

BridgeAAC is an independent project built by Kash Cotton, not a company. I started it because my sister uses an iPad to communicate, and AAC apps cost far too much. I'm building BridgeAAC Cloud to help schools support students like her, and to help pay for keeping the free app going.

Since BridgeAAC Cloud is still in development, now is the best time to tell me what your district needs.

## Contact

For anything about BridgeAAC Cloud, the free app, pilots, privacy questions or district paperwork, email me directly:

**[hello@kashcotton.com](mailto:hello@kashcotton.com)**

I read every email myself. For a security problem, please follow [SECURITY.md](SECURITY.md).
