# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The website speaks to everyone around AAC at once, with no single primary audience:

- families and caregivers of children and adults who can't rely on speech, who are often looking for an option they can afford;
- people who use AAC, including teens and adults who choose their own app;
- speech-language pathologists and special-education teachers deciding whether to trial or recommend it;
- school districts, which have their own page (`/districts`).

The app itself is used by children and adults who use AAC, including autistic people and people with cerebral palsy, apraxia, ALS or aphasia, and by the partners who model language for them.

## Product Purpose

BridgeAAC is a free AAC (augmentative and alternative communication) app. The user taps picture buttons to build a sentence and the app speaks it aloud. It exists because most AAC apps cost hundreds of dollars and many people go without. Success means anyone who needs a voice can have one on a device they already own, today, at no cost.

## Positioning

- Free forever: no ads, subscriptions, in-app purchases or paid version. A separate paid service for school districts is in development, and it never takes anything away from the free app.
- Works fully offline, including natural neural voices that run on the device.
- Private: no accounts, analytics or trackers. Every network address the app can contact is listed publicly in `docs/network.md`, enforced by a test.
- Open source (MIT) on GitHub.
- Made by Kash Cotton, a 15-year-old developer, for his 16-year-old sister who uses an iPad as her AAC device (the README's "Why I built this", approved for the site), with a parent (Darcy Cotton) as legal operator. An independent project, not a company.

## Operating Context

- The web app runs at bridgeaac.org; on the `website` branch the marketing site is at `/` and the app moves to `/app/`. Visitors who already use the app are sent to `/app/` by `site/go.js`.
- Help center at `/help/`: built from the repo's `wiki/` folder by `scripts/site-build.mjs`; the same folder is pushed to the GitHub wiki by `.github/workflows/wiki-sync.yml`. Edit `wiki/`, never the GitHub wiki web editor.
- Native apps: iPad/iPhone (App Store review in progress), Android (Google Play testing, APK), Windows/Mac/Linux desktop, Chromebook via Chrome install.
- Families and schools often find it while searching for a free AAC app; SLPs evaluate it against established systems.

## Capabilities and Constraints

- BridgeWords core vocabulary in 42, 60, 84 and 108 buttons, plus Core 50 with a Mulberry symbol on every button, modified Fitzgerald Key colors, word endings, keyboard with offline word prediction, Find a Word guide, hidden buttons, 60-step undo.
- 770+ original symbols with offline search, emoji, own photos and recordings.
- Imports `.ce`, `.c4v`, `.wf` backups and Open Board (`.obf`, `.obz`); exports `.ce` and Open Board (`.obz`).
- Switch scanning, dwell, hold time and repeat filters.
- Visual planner with rewards, mood check-ins, calm mode, About me, caregiver notes, PIN lock, encrypted backups.
- 10 languages: English, Spanish, French, German, Portuguese, Italian, Arabic (right to left), Chinese, Hindi, Tagalog.
- Static site, no framework: plain HTML/CSS in `site/`, served by Cloudflare. The CSP allows only same-origin scripts (no inline scripts) and inline styles.
- BridgeWords is new and hasn't been studied in published research. BridgeAAC is not a medical device and does not replace an SLP. The site must say so and never claim clinical outcomes.

## Brand Commitments

- Name: BridgeAAC. Logo: `public/icon.svg`. Trademarks owned by Darcy Cotton.
- Voice: plain, warm, honest, short sentences. No overstated claims (no staff, certifications or outcomes that don't exist).
- Contact: hello@kashcotton.com. Donations through HCB (hcb.hackclub.com/donations/start/bridgeaac), never required. Fiscally sponsored by The Hack Foundation (Hack Club), a 501(c)(3) nonprofit, EIN 81-2908499.

## Evidence on Hand

- Real app screenshots: `site/images/board.jpg`, `site/images/voices.jpg`, `site/images/planner.jpg` (1180×820), `site/og-image.jpg` (1200×630).
- Public facts: open-source repo, network list, privacy policy, terms, wiki.
- No testimonials, user numbers, press or photos of people yet. Do not fabricate any.

## Product Principles

1. A voice is a right, not a product tier: nothing is ever paywalled.
2. Honesty over hype: say what is true, including limits.
3. Works where people are: offline, on devices they already own.
4. Privacy you can check, not just trust.
5. Built in the open, by a person, not a company.

## Accessibility & Inclusion

The audience includes disabled people and their supporters, so the site must meet WCAG 2.2 AA at minimum: strong contrast, large tap targets, full keyboard use, visible focus, reduced-motion support, plain language, and screen-reader friendly structure. Works in light and dark mode.
