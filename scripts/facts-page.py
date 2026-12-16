import html, json, re, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
out = root / 'site' / 'facts' / 'index.html'

sections = [
  ("The basics", [
    ("What is BridgeAAC?",
     "BridgeAAC is a free augmentative and alternative communication (AAC) app. People who can't rely on speech tap picture buttons or type to build a message, and the app speaks it out loud. It's for children and adults with autism, cerebral palsy, apraxia, Down syndrome, ALS, stroke, aphasia and other conditions that affect speech. It is open source under the MIT License."),
    ("Is BridgeAAC really free?",
     "Yes. BridgeAAC has no price, ads, subscriptions, in-app purchases or paid version, and every feature is included for everyone. Donations are optional and never unlock anything. BridgeAAC is fiscally sponsored by The Hack Foundation (Hack Club), a 501(c)(3) nonprofit, EIN 81-2908499 (<a href='/donate/'>how to donate</a>). A separate paid service for school districts, BridgeAAC Cloud, is in development; it adds tools for managing many tablets and never removes anything from the free app."),
    ("Who makes BridgeAAC?",
     "Kash Cotton, a 15-year-old developer in California, designs and builds it. He started it because his 16-year-old sister uses an iPad to communicate, and AAC apps cost far too much. Darcy Cotton, Kash's parent, operates the project. It is an independent project, not a company."),
    ("What is BridgeAAC's official website?",
     'The official website is <a href="/">bridgeaac.org</a>. BridgeAAC also owns bridgeaac.com and bridgeaac.app.'),
    ("Which devices does BridgeAAC run on?",
     'It runs in any modern web browser, and as an app on iPad, iPhone, Android phones and tablets, Chromebooks, Windows, Mac and Linux. BridgeAAC launched on the <a href="https://apps.apple.com/us/app/bridgeaac/id6835693845">App Store for iPhone and iPad</a> on December 15, 2026. The <a href="/try/#android">Google Play closed test</a> reached 12 testers. The web, Windows, Mac and Linux versions remain available. Android users can also download an APK. The web app always runs the newest version. See <a href="/try/">Download BridgeAAC</a>.'),
  ]),
  ("Features", [
    ("What vocabulary and symbols does it include?",
     "The built-in BridgeWords vocabulary puts core words first, groups words by part of speech, and uses modified Fitzgerald Key colors. It comes in 42, 60, 84 and 108 buttons per page, plus a 50-word core board. It includes more than 770 original symbols and more than 3,200 Mulberry Symbols, a full keyboard with offline word prediction, and grammar endings. Full vocabularies are included in 10 languages: English, Spanish, French, German, Portuguese, Italian, Arabic, Chinese, Hindi and Tagalog."),
    ("Can it open boards from other AAC apps?",
     "Yes. It opens Open Board Format files (.obf and .obz) and .ce, .c4v and .wf backups from some commercial AAC apps, keeping grid positions, colors, pictures, folders and grammar endings. It exports to Open Board Format too. It doesn't include other companies' vocabularies; it only opens backups you already own."),
    ("What tools does it have for SLPs, teachers and families?",
     "Modeling mode, Find a Word with a step-by-step guide, show and hide, locked button positions, an optional word use log with CSV export for IEP data, a separate setup for each board on a shared device, extra-loud speech, quick phrases, photo scenes, printed paper boards, a PIN lock, switch scanning, partner-assisted scanning and dwell selection."),
  ]),
  ("Privacy and security", [
    ("Does BridgeAAC work offline?",
     "Yes. Once it's installed or loaded once, tapping, building messages and speaking all work without internet. Natural-sounding voices run on the device after a one-time download. The web app checks bridgeaac.org for updates when it's opened online, and downloads each Mulberry picture once the first time a board uses it."),
    ("Does BridgeAAC send what someone says to Google?",
     'Not with default settings. Online speech is off by default, and it isn\'t in the App Store version at all. It only runs if someone turns it on in Settings and picks an online voice; then the words go through BridgeAAC\'s relay to Google without the person\'s IP address, and the relay keeps nothing. Versions before November 13, 2026 could fall back to Google\'s online speech when no on-device voice was installed. An outside review of the source code found this, and it was fixed in the November 13, 2026 update. Starting with the December 2026 update, the app also avoids browser voices that work online, such as "Google US English", unless someone picks one.'),
    ("Does symbol search send words to an outside service?",
     'No. Symbol search runs entirely on the device. Older versions could search ARASAAC\'s online pictogram service; that became opt-in on November 13, 2026, and ARASAAC was removed from BridgeAAC on December 5, 2026 (<a href="/pictures/">what changed</a>).'),
    ("Is the PIN stored securely?",
     "Yes. Since November 13, 2026, the settings PIN is stored only as a salted hash. In December 2026 that was strengthened to PBKDF2-SHA512 with 210,000 iterations. PINs from older versions are converted automatically. The PIN keeps students out of editing and settings; it is an access lock, not encryption."),
    ("Are caregiver notes encrypted?",
     "Yes, when a Caregiver Notes passcode is set. Since November 13, 2026, notes are encrypted on the device with AES-256-GCM, using a key derived from the passcode with PBKDF2 (now PBKDF2-SHA512 with 210,000 iterations). Notes from older versions are encrypted the first time they're unlocked. A forgotten passcode can't be recovered, and notes exported as text are not encrypted. Encrypted backups of the whole app use AES-GCM too."),
    ("Does BridgeAAC collect personal data?",
     'No. There are no accounts, ads, analytics or trackers. Boards, messages, notes and settings stay on the device and leave only if someone exports them, or if an adult with the PIN joins the device to a school district. Every outside address the app can contact is listed on <a href="/network/">bridgeaac.org/network</a>, and an automated test fails if the code contacts any address not on that list.'),
    ("Is BridgeAAC HIPAA compliant?",
     'BridgeAAC is not certified as HIPAA compliant and doesn\'t sign Business Associate Agreements. Earlier documentation overstated this, and it was corrected on November 13, 2026. What is true: BridgeAAC has no central database and doesn\'t receive communication content, and with online speech left off the app doesn\'t send what someone says anywhere. Organizations handling health information should do their own risk assessment and keep online speech off. See <a href="/help/privacy-hipaa-and-security/">Privacy, HIPAA and Security</a>.'),
    ("Has BridgeAAC been audited?",
     "Not by an outside security firm, and it has no privacy or security certification. In November 2026 an outside reviewer compared the source code against BridgeAAC's privacy claims; the problems found (online speech fallback, the stored PIN, unencrypted notes and online symbol search) were fixed on November 13, 2026. Anyone can check the code, which is public at github.com/BridgeAAC/core."),
  ]),
  ("Is it the right choice?", [
    ("Is BridgeAAC research-based?",
     "Its vocabulary follows established AAC practice: core words first, words grouped by part of speech, Fitzgerald Key colors and tools for aided language modeling. But BridgeWords is new and hasn't been studied in published research the way long-established language systems have. A speech-language pathologist should lead the choice of system."),
    ("How does BridgeAAC compare with paid AAC apps and devices?",
     "Paid apps and dedicated speech-generating devices have years of research, published language systems, phone support and, for devices, insurance and Medicaid funding. BridgeAAC is free, private, works offline, runs on devices families already have, and can open their backups. Many families use it to start right away while an evaluation or funding request is in progress, as a backup device, or when a paid app isn't affordable. If someone already succeeds with an established system, they should keep it."),
    ("What support is available?",
     'BridgeAAC is a small independent project, so there is no phone support. Email support@bridgeaac.org, open an issue on GitHub, or read the <a href="/help/">help guides</a>. For help paying for a device or finding a local AAC evaluation, see <a href="/resources/">Resources for families</a>.'),
    ("Is BridgeAAC a medical device?",
     "No. It is a communication app. It doesn't diagnose or treat anything and doesn't replace an evaluation by a speech-language pathologist. For some people a dedicated speech-generating device is the right choice."),
  ]),
]

def plain(s):
    s = re.sub(r'<[^>]+>', '', s)
    return html.unescape(s)

qa = [q for _, items in sections for q in items]
faq = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": plain(a)}} for q, a in qa],
}
crumbs = {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
  {"@type":"ListItem","position":1,"name":"BridgeAAC","item":"https://bridgeaac.org/"},
  {"@type":"ListItem","position":2,"name":"BridgeAAC facts","item":"https://bridgeaac.org/facts/"}]}

def slug(q):
    return re.sub(r'[^a-z0-9]+', '-', q.lower()).strip('-')

body = []
toc = []
for title, items in sections:
    sid = slug(title)
    toc.append(f'<a href="#{sid}">{html.escape(title)}</a>')
    body.append(f'  <h2 id="{sid}">{html.escape(title)}</h2>')
    for q, a in items:
        body.append(f'  <h3 id="{slug(q)}">{html.escape(q)}</h3>\n  <p>{a}</p>')

page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<script src="/go.js"></script>
<title>BridgeAAC Facts: Cost, Devices, Privacy, Security and HIPAA | BridgeAAC</title>
<meta name="description" content="Straight answers about BridgeAAC, the free AAC app: who makes it, what it costs, which devices it runs on, offline use, privacy, PIN and notes encryption, HIPAA, and its limits." />
<meta name="robots" content="index, follow, max-image-preview:large" />
<link rel="canonical" href="https://bridgeaac.org/facts/" />
<meta property="og:site_name" content="BridgeAAC" />
<meta property="og:title" content="BridgeAAC facts: cost, devices, privacy and security" />
<meta property="og:description" content="Straight, dated answers about the free BridgeAAC app, including what changed after an outside privacy review." />
<meta property="og:type" content="article" />
<meta property="og:url" content="https://bridgeaac.org/facts/" />
<meta property="og:image" content="https://bridgeaac.org/og-image.jpg" />
<meta name="twitter:card" content="summary_large_image" />
<!-- site:head -->
<script type="application/ld+json">{json.dumps(faq, ensure_ascii=False).replace("</", "<\\/")}</script>
<script type="application/ld+json">{json.dumps(crumbs)}</script>
</head>
<body class="page">
<!-- site:header about -->
<main id="main" tabindex="-1">
  <div class="wrap narrow page-head">
    <h1>BridgeAAC facts</h1>
    <p class="lead">Straight answers about BridgeAAC (also written Bridge AAC), the free AAC app: what it is, who makes it, what it runs on, how it handles privacy and security, and where it falls short. Up to date as of December 15, 2026.</p>
  </div>
  <div class="wrap narrow page-body">
    <div class="prose">
  <nav aria-label="On this page"><p><strong>On this page:</strong> {" · ".join(toc)}</p></nav>
{chr(10).join(body)}
  <div class="callout">
    <p class="callout-title">Check it yourself</p>
    <p>Every claim here can be checked in the open-source code at <a href="https://github.com/BridgeAAC/core" rel="noopener">github.com/BridgeAAC/core</a>, the <a href="/network/">list of every network connection</a>, the <a href="/privacy">privacy policy</a> and the <a href="https://github.com/BridgeAAC/core/blob/main/CHANGELOG.md" rel="noopener">changelog</a>. If something here is wrong or out of date, email <a href="mailto:support@bridgeaac.org">support@bridgeaac.org</a>.</p>
  </div>
  <p class="page-date">Last updated December 10, 2026.</p>
    </div>
  </div>
</main>
<!-- site:footer -->
</body>
</html>
'''
out.write_text(page)
print(len(qa), 'questions')
