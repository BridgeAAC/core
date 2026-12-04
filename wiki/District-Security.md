# Security

[← BridgeAAC for School Districts](BridgeAAC-for-School-Districts)

BridgeAAC Cloud is designed so **the most sensitive information never reaches the server**: no student names, IDs, voice recordings, or anything a student says. This page explains how the information that does reach it is protected, and is open about what isn't in place yet.

> **Who runs it.** BridgeAAC Cloud is designed, built and run by one person. There's no separate security team and no 24/7 on-call staff. The [last section](#what-isnt-in-place-yet) lists what that means.

---

## Keeping districts apart

- **Row-level security on every table.** The database itself refuses to return or change another district's rows, even if the app's code had a bug.
- Records are linked by district as well as by ID, so one district's records can't point to another's.
- The server connects to the database with a restricted role and **refuses to start** if that role could bypass these rules.
- 50 automated database checks test cross-district isolation, role limits and the activity record on every change.

## Staff sign-in

- Sign-in through the district's own Google, Microsoft or OpenID Connect service, with PKCE, state and nonce checks. BridgeAAC never sees or stores passwords.
- Multi-factor authentication is enforced by the district's sign-in service.
- Roles are checked against the database on **every request**, so turning off someone's access takes effect immediately.
- Sessions end after 30 minutes without activity and within 8 hours at most.
- Signing out ends the session on the server and every earlier session for that person, so a copied cookie stops working.
- Session cookies are `HttpOnly`, `Secure` and `SameSite`, and changes must come from the dashboard's own address.

See [Staff Sign-In and Roles](District-Staff-Sign-In-and-Roles).

## Tablets

- Each tablet creates its own cryptographic key (P-256), which can't be exported from the device. The server only stores the public half.
- Tablets get **15-minute access tokens**, renewed by signing a request with that key. Each renewal can only be used once. No long-lived password or token is stored on a tablet.
- Pairing codes work once, expire after 10 minutes, and are stored only as one-way hashes.
- Staff can remove a tablet at any time, and it's cut off immediately.
- The app only joins servers that use HTTPS.
- A PIN is required on the tablet before it can join, so students can't leave the district or change settings.

## Encryption

- **In transit:** HTTPS everywhere. Browsers are told to always use HTTPS (HSTS, 2 years, preload).
- **At rest:** the database, backups and stored pictures are encrypted by the hosting providers (AES-256).
- Pictures are bound to a SHA-256 fingerprint when uploaded. Storage rejects any file that doesn't match.

## The dashboard website

- A strict Content Security Policy: the dashboard runs only its own code, loads **no third-party scripts**, and has no inline code. Every automated browser test fails if the policy is ever broken.
- No analytics, trackers or third-party fonts.
- Search words never go into web addresses.
- Source maps aren't published.

## The server

- Every request is checked against a strict schema, and unknown fields are rejected.
- Request size limits, and stricter rate limits on sign-in, pairing and token routes, protect against guessing and abuse.
- Errors look the same whether a token is wrong, expired or revoked, so attackers can't learn anything from them.
- The server runs as a non-root user, on a read-only filesystem, with all extra Linux capabilities removed.
- Logs contain only a request ID, method, route, status and timing. **No IP addresses, browser details, request contents or tokens.** A test checks this.
- Dependencies are pinned to exact versions, and Dependabot proposes security updates.

## The activity record

- Sign-ins, pairing, removals, publishes, locks, restores and data downloads are written to an **append-only, hash-chained** record.
- Each entry is linked to the one before it, so changing or deleting a past entry is detectable. The dashboard can check that the record is intact.
- The server's own database role can't edit or delete activity entries.

## Testing

Each change runs more than 150 automated checks:

- 50 database security checks (isolation, roles, the activity record, deletion)
- end-to-end API tests, including "logs contain no tokens or personal details" and "unknown fields are rejected"
- dashboard tests, and real-browser tests with accessibility checks
- the data inventory test, which fails if the database gains an undocumented field

## Backups and recovery

- Encrypted backups are kept for 35 days, then overwritten.
- The tablets work **fully offline**, so if BridgeAAC Cloud is down, students keep communicating and edits sync when it's back.
- Recovery targets (best effort): lose no more than 24 hours of data, and restore service within one business day of a major outage. These will be confirmed once hosting is final.

## If something goes wrong

If unauthorized access to district data is discovered, I'll:

1. contain it and preserve evidence
2. notify affected districts without unreasonable delay, and **no later than 7 calendar days** after discovery
3. explain what happened, what data was involved, and what I'm doing about it
4. support the district's notices to families and authorities
5. fix the root cause and share a summary afterward

## Reporting a security problem

Follow the [security policy](https://github.com/BridgeAAC/core/blob/main/SECURITY.md), or email [hello@kashcotton.com](mailto:hello@kashcotton.com). Please don't include real student or staff information. Good-faith research that follows the policy is welcome, and you'll be credited if you'd like.

## What isn't in place yet

So districts can decide with full information, BridgeAAC Cloud does **not** have these yet:

- an independent audit or certification, such as SOC 2 or ISO 27001
- an independent penetration test (planned before launch)
- 24/7 monitoring or on-call response
- a dedicated security team
- 1EdTech TrustEd Apps certification (planned)

## What districts can do

- Require multi-factor authentication in your sign-in service, especially for admins.
- Turn off staff access promptly when people leave.
- Set a PIN on every tablet, and remove lost tablets right away.
- Label tablets by room, not by student, and keep student names out of boards.
- Review the Activity page now and then.
