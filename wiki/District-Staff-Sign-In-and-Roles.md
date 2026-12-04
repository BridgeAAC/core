# Staff Sign-In and Roles

[← BridgeAAC for School Districts](BridgeAAC-for-School-Districts)

## Sign in with your district's own accounts

Staff sign in with the account your district already uses. BridgeAAC Cloud has no passwords of its own.

- Works with **Google Workspace**, **Microsoft Entra ID** (Microsoft 365) and other services that support **OpenID Connect**, such as Authentik.
- Your district's password rules, multi-factor authentication and account shutoffs all apply automatically. When someone leaves the district and IT turns off their account, they can no longer sign in to BridgeAAC Cloud.
- BridgeAAC only asks for the person's **name and email address** (the `openid email profile` scopes). It never asks for contacts, calendars, files, rosters or directory data.
- The sign-in uses PKCE, state and nonce checks. BridgeAAC throws away the sign-in service's tokens right after checking who the person is.

### Who can sign in

During setup, your district picks which email domains are allowed, such as `yourdistrict.org`. Anyone with a **verified** email address in an allowed domain can sign in.

The first time someone signs in, they get the **aide** role, which can view but not change anything. A district admin then gives them the role they need. This way, a new account never gets more access than it should.

### Setting it up

Setting up your district's sign-in takes a few minutes with your IT team. I'll walk through it with you: your IT team registers BridgeAAC as an app in Google or Microsoft, and shares the app's ID and secret with me securely. [Email me](mailto:hello@kashcotton.com) to start.

**Tip:** require multi-factor authentication for district admins in your sign-in service.

## Sessions

- Signed out after **30 minutes** without activity. Background updates on an open page don't count as activity.
- Signed out after **8 hours** at most, even if active.
- **Signing out ends the session on the server**, and also ends every earlier session the same person had, on every computer.
- Turning off a person's access in **Staff** signs them out right away.
- The session cookie can't be read by scripts on the page and is only sent over HTTPS.

## Roles

There are three roles. A person has one role.

| What they can do | Aide | SLP | District admin |
|---|:---:|:---:|:---:|
| See tablets, battery, voice and sync status | ✅ | ✅ | ✅ |
| View board sets, boards and published versions | ✅ | ✅ | ✅ |
| Create, edit, import, export, duplicate and archive board sets | | ✅ | ✅ |
| Lock and unlock boards for tablets | | ✅ | ✅ |
| Publish versions and restore earlier versions | | ✅ | ✅ |
| Pair tablets with a QR code | | ✅ | ✅ |
| Rename tablets and change their board set | | ✅ | ✅ |
| Remove tablets from the district | | ✅ | ✅ |
| See the activity record and check that it hasn't been altered | | ✅ | ✅ |
| Manage staff roles and turn access off or on | | | ✅ |
| Set up bulk enrollment (planned) | | | ✅ |
| Download all district data | | | ✅ |
| Delete all district data | | | ✅ |

These rules are enforced by the server and the database, not just hidden in the dashboard. Each request checks the person's current role in the database, so a role change takes effect immediately.

### Choosing roles

- **District admin:** a small number of people, such as the special education director or an IT lead.
- **SLP:** speech-language pathologists, AAC specialists, and teachers who build boards.
- **Aide:** paraprofessionals and staff who check tablets before class but don't edit boards.

## BridgeAAC's own access

BridgeAAC (me) doesn't sign in to your dashboard and has no staff account in your district. Operator access to the database is separate from the app, only used for maintenance or when you ask for help, and recorded. See [Security](District-Security).
