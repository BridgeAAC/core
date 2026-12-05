# IT and Network Guide

[← BridgeAAC for School Districts](BridgeAAC-for-School-Districts)

For district IT and network staff: what BridgeAAC needs from your network and devices.

## Supported devices

District tablets run the free BridgeAAC app:

| Platform | How to install |
|---|---|
| iPad and iPhone | App Store version in progress. For now, add [bridgeaac.org/app](https://bridgeaac.org/app/) to the Home Screen from Safari. |
| Android | Google Play version in testing, or the APK from [GitHub Releases](https://github.com/BridgeAAC/core/releases). Or install from [bridgeaac.org/app](https://bridgeaac.org/app/) in Chrome. |
| Chromebook | Open [bridgeaac.org/app](https://bridgeaac.org/app/) in Chrome and install it. |
| Windows, Mac, Linux | Installers from [GitHub Releases](https://github.com/BridgeAAC/core/releases). |

See [Installation Guide](Getting-Started).

Use a current browser and operating system. Each natural voice uses about 60 MB of storage once downloaded.

## Network requirements

- **Outgoing HTTPS (port 443) only.** Nothing needs to connect in to your network.
- **Tablets don't need to be online to work.** They need a connection to pair, to sync, and to download voices once.
- The whole school usually shares one public IP address. The server allows plenty of requests from one address (3,000 tablet requests a minute), so a building full of tablets is fine.

## Addresses to allow

Allow these through your web filter and firewall:

| Address | Used for | Who needs it |
|---|---|---|
| `bridgeaac.org` | The website, the web app (at `/app/`) and app updates | Tablets using the web app |
| `voices.bridgeaac.org` | Natural voice downloads | Tablets |
| `huggingface.co`, `raw.githubusercontent.com`, `cdn.jsdelivr.net`, `cdnjs.cloudflare.com`, `unpkg.com` | Backup sources for voice downloads | Tablets, if the voice server can't be reached |
| Your district's BridgeAAC Cloud server address | Pairing, sync and check-ins | Tablets and staff computers |
| Your district's picture storage address | Uploading and downloading button pictures | Tablets and staff computers |
| Your district's sign-in service (Google, Microsoft, etc.) | Staff sign-in | Staff computers |

The exact server and storage addresses will be listed here before launch. The complete list of every address the app can contact is in [docs/network.md](https://github.com/BridgeAAC/core/blob/main/docs/network.md), and an automated test keeps it complete. The pairing QR code contains the server address, and the app refuses any server that doesn't use HTTPS.

Optional features in the free app use other services if someone turns them on: ARASAAC symbol search (`api.arasaac.org`, `static.arasaac.org`) and online voices (sent through `bridgeaac.org`). Both are off by default, and the online voices are hidden in the app store versions.

## Device management (MDM)

- **Lock the device to BridgeAAC** with Guided Access (iPad), screen pinning or kiosk mode (Android), or kiosk apps (Chromebook), so the student stays in the app.
- **Set a PIN in BridgeAAC** on every tablet. It's required to join a district.
- **Bulk enrollment through MDM is planned.** The server already makes enrollment codes for managed fleets. Once the app supports it, your MDM will push a managed configuration with these keys:

| Key | Value |
|---|---|
| `com.bridgeaac.api_base` | Your district's server address |
| `com.bridgeaac.tenant_id` | Your district's ID |
| `com.bridgeaac.provisioning_token` | An enrollment code from the dashboard (limited uses, expires) |
| `com.bridgeaac.label_hint` | A starting tablet name |

Until then, pair tablets with the QR code. See [Tablet Setup](District-Tablet-Setup).

## Hosting voices yourself

If your network blocks outside downloads, you can host the voice files on your own server. The [`voices-server`](https://github.com/BridgeAAC/core/tree/main/voices-server) folder is a small, locked-down web server (Caddy in Docker). It downloads every voice from a fixed source, checks each file's checksum, and serves them read-only with no logs of who downloads.

1. Run it with Docker or Coolify, following its [README](https://github.com/BridgeAAC/core/blob/main/voices-server/README.md). It needs about 1 GB of disk and very little memory.
2. On each tablet, open **Settings → Speech → Voice download server** and enter your server's address.

## Single sign-on setup

Staff sign in with your Google Workspace, Microsoft Entra ID or other OpenID Connect service. Setup takes a few minutes: register BridgeAAC as an app, choose the allowed email domains, and share the app's ID and secret securely. See [Staff Sign-In and Roles](District-Staff-Sign-In-and-Roles).

## Security reviews

For vendor security questionnaires (such as HECVAT or your state's), see [Security](District-Security) and [Privacy and Student Data](District-Privacy-and-Student-Data), or email [hello@kashcotton.com](mailto:hello@kashcotton.com) and I'll fill it out with you.
