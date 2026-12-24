# BridgeAAC voice server

A small, locked-down web server that hosts the offline voices for the BridgeAAC app at `https://voices.bridgeaac.org`. The app tries this server first for every voice and speech engine file, and falls back to Hugging Face and the public CDNs if it can't be reached. When it's running, students' tablets don't need to contact any third party to get a voice.

## What makes it safe

- **Pinned and checked.** Every file is listed in `files.tsv` with its exact size and SHA-256 checksum, from a fixed upstream commit. The image build downloads each file over HTTPS only and stops if any byte differs. A tampered or corrupted voice can't reach a tablet.
- **Licenses are tracked.** `LICENSES.md`, also served at `/LICENSES.md`, lists every voice's license. Voices licensed for personal use only are marked, and the app turns them off on school devices.
- **Read-only and unprivileged.** Caddy runs as `nobody`, with the admin API turned off. Files are owned by root and can't be changed by the server. Only `GET`, `HEAD` and `OPTIONS` are accepted.
- **No logs of who downloads.** Access logging is off in Caddy. Keep it off in the reverse proxy too (see below).
- **Locked-down headers.** The responses carry HSTS, `nosniff`, a deny-all Content-Security-Policy, `no-referrer` and `DENY` framing. CORS is open (`*`) so the app works from the website, iPhone, Android and desktop, and no cookies or credentials are ever used.

## Deploy on Coolify

1. **DNS.** Add an `A` record for `voices.bridgeaac.org` pointing to the VPS (and `AAAA` if it has IPv6). If the domain uses Cloudflare, either set the record to **DNS only** (grey cloud), or keep the proxy on and set SSL/TLS to **Full (strict)**.
2. **New resource.** In Coolify: **Projects → your project → + New → Public Repository** (or **Private Repository (with GitHub App)**). Repository `https://github.com/BridgeAAC/core`, branch `main`.
3. **Build pack.** Choose **Dockerfile**. Set **Base Directory** to `/voices-server`, and **Dockerfile Location** to `/Dockerfile`.
4. **Network.** **Ports Exposes** `8080`. **Domains** `https://voices.bridgeaac.org`. Coolify's proxy gets the TLS certificate automatically.
5. **Health check.** Turn on the health check with path `/healthz`, port `8080`.
6. **Deploy.** The first build downloads about 1.2 GB and verifies it. That takes a few minutes, depending on the VPS's connection. Later builds reuse the cached layer unless `files.tsv` changes.
7. **Check it.** All of these should work:
   - `https://voices.bridgeaac.org/healthz` shows `ok`.
   - `https://voices.bridgeaac.org/LICENSES.md` shows the licenses.
   - `curl -I https://voices.bridgeaac.org/en/en_US/joe/medium/en_US-joe-medium.onnx` returns `200` with `access-control-allow-origin: *`.

## Keep the proxy from logging visitors

Coolify's proxy is Traefik. Its access log is off unless someone turned it on. To make sure, open **Servers → your server → Proxy** and check that the configuration has no `--accesslog=true` line. If Cloudflare sits in front, its standard logs are covered by Cloudflare's privacy policy and aren't retained in detail on free plans.

## Resources

The server needs very little CPU and memory: Caddy uses about 20 MB of memory. The image is about 1.2 GB. Each first-time voice download sends about 60 MB to a tablet, and after that the app keeps the voice offline.

In Coolify, under **Advanced**, you can set a memory limit of `128m` and a CPU limit of `0.5`.

## Updating

To add or update a voice:

1. Check its `MODEL_CARD`. If its license doesn't allow commercial use (public domain, CC0, CC BY, MIT, Apache-2.0 or Unlicense), mark it `personalOnly: true` in the app so school devices can't use it.
2. Add lines to `files.tsv` for its `.onnx`, `.onnx.json` and `MODEL_CARD`, with the exact size and SHA-256. For `.onnx` files, Hugging Face shows the SHA-256 in the `x-linked-etag` response header.
3. Add it to `LICENSES.md`, to `THIRD-PARTY-NOTICES.md` in the repository root, and to `NEURAL_OFFLINE_MODELS` in `src/engine/speech.ts`.
4. Run `npm test`. Tests check that every voice the app offers is in `files.tsv` and `LICENSES.md`.
5. Push, then redeploy in Coolify.

## Run it locally

```sh
docker build -t bridgeaac-voices voices-server
docker run --rm -p 8080:8080 --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges bridgeaac-voices
```

Then set **Settings → Speech → Voice download server** in the app to `http://localhost:8080`.
