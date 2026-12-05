---
version: 1
slug: "site-index-html"
primary_target: "site/index.html"
related_targets: ["site/site.css"]
---

# Surface: bridgeaac.org homepage

Scope: the marketing homepage at `/` (site/index.html, site/site.css, site/home.js). Mode: Persuade.
Audience: families, AAC users, SLPs and teachers equally; districts link to /districts.
Action: Open BridgeAAC (/app/), secondary Get it on your device (/try/).
Proof: the real app symbols, the real screenshots, the cards actually speaking in the browser. No testimonials or numbers exist; none invented.
Constraints: works on every current browser and older Safari/Android (no color-mix, flex-gap-only layouts or other recent-only CSS for anything structural), static HTML/CSS, CSP allows same-origin scripts only, WCAG 2.2 AA, light and dark, go.js stays first in head.

## Direction contract

THESIS: bridgeaac.org is a calm, trustworthy product site for a free AAC app, and its picture board really speaks. The user rejected the earlier laminated-binder world (ring holes and velcro dots read as clutter); professionalism and clarity now lead, and the app's own symbols and word-type colors carry the personality.

OWN-WORLD: white and soft blue-gray (#f5f7fb) alternating sections, a sticky white top bar, navy (#1b2747) for primary actions and headings, a dark navy footer; modified Fitzgerald Key colors only on the demo cards, chips and small icon tiles (yellow people, green actions, orange things, blue describing, pink social, red stop, purple questions, teal folders); Atkinson Hyperlegible Next for all type; BridgeAAC's own symbols and real screenshots as the only imagery. Full dark mode.

STORY: the visitor sees a free AAC app, makes it talk with one tap, believes it is real and private and honest about its limits, learns it is made by a student, and opens it or gets it for their device.

FIRST VIEWPORT: top bar with brand, section links and Open the app; left half carries the h1 "Everyone deserves a voice.", one line of offer, Open BridgeAAC (navy) and Get it on your device (outline), and four check-mark facts; right half is a white demo panel with a sentence strip (Speak, Clear) above a 4 by 3 grid of core-word cards; below, a quiet note tells existing users the app moved.

FORM: conventional product-site rhythm chosen for trust: hero, feature cards, screenshot showcase rows, three numbered steps, device cards, about and pledges, FAQ, footer CTA. Signature interaction: tap a card, it presses, its chip lands in the strip and the browser speaks; Speak lights each chip in turn. Motion: short ease transitions, nothing on scroll, all off under reduced motion.

FINISH: verified in Chromium, WebKit (iPhone, iPad, Mac) and Firefox at 320 to 1440px, light and dark; DESIGN.md describes this design; every shipping raster carries its provenance.
