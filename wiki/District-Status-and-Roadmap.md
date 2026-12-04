# Status and Roadmap

[← BridgeAAC for School Districts](BridgeAAC-for-School-Districts)

BridgeAAC Cloud is **in development and not available to buy yet**. This page shows exactly what's built, what's left before launch, and what comes after. It's kept honest on purpose, so your district can plan with real information.

## Built and tested

**Dashboard**
- District sign-in with Google Workspace, Microsoft Entra ID and other OpenID Connect services
- Aide, SLP and district admin roles, enforced by the database
- Tablets page with battery, check-ins, app version, offline voice and sync status
- Pairing tablets with a one-time QR code
- Board editor: buttons, pictures, colors, actions, hidden buttons, multiple boards
- Import and export in Open Board Format (`.obf`, `.obz`)
- Locks, published versions, comparing versions, and restoring
- Duplicating and archiving board sets
- Activity record with an integrity check
- Staff management
- Download all district data, and delete all district data

**App and sync**
- Joining and leaving a district from the free app, with a PIN required
- Two-way board and picture sync that works offline first
- Tablet check-ins
- Personal-use voices turned off on district tablets

**Privacy and security**
- Row-level security on every database table
- Data inventory enforced by a test
- Hardware-bound tablet keys and short-lived tokens
- Server-side sign-out and session limits
- Over 150 automated security, privacy and accessibility checks

## Before launch

| Item | Status |
|---|---|
| Choose and set up US hosting for the server, database and backups | To do |
| Publish the final privacy policy, terms of service and subprocessor list | Drafts written |
| Data privacy agreement (DPA), with the Student Data Privacy Consortium's National DPA as the goal | To do |
| Independent penetration test | Planned |
| Manual screen-reader review and accessibility conformance report (VPAT) for the dashboard | To do |
| Pilot with one or more districts | Looking for pilot districts |
| Pricing | Not set |

## After launch

| Item | Status |
|---|---|
| Bulk enrollment through MDM (Jamf, Intune, Google Admin) | Server side built; app side to do |
| 1EdTech TrustEd Apps data privacy certification | Planned |
| Independent security audit (such as SOC 2) | Long-term goal |
| Your district's requests | [Tell me](mailto:hello@kashcotton.com) |

## Pilots

If your district wants to try BridgeAAC Cloud early and help shape it, email [hello@kashcotton.com](mailto:hello@kashcotton.com). Tell me roughly how many students use AAC, which devices you use, and what's hardest about managing them today.

## What won't change

- The free app stays free, with every feature, on every device.
- Nothing is taken out of the free app to sell to districts.
- Student identity stays out of BridgeAAC Cloud.
- No ads, no data sales, no AI.

Updates are posted in the [changelog](https://github.com/BridgeAAC/core/blob/main/CHANGELOG.md) and on this page.
