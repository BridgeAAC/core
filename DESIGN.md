---
name: BridgeAAC website
description: The laminated core-word communication book whose picture cards really speak.
colors:
  desk: "#1b2747"
  desk-deep: "#131c35"
  desk-ink: "#e9edf7"
  desk-dim: "#b8c2dc"
  desk-border: "#4a5a85"
  desk-rule: "#26314f"
  desk-link: "#c8d6ff"
  desk-dark: "#0f1628"
  desk-deep-dark: "#0a0f1d"
  sheet: "#fbfaf5"
  sheet-edge: "#e7e3d6"
  sheet-dark: "#ecebe4"
  sheet-edge-dark: "#d4d1c4"
  ring-rim: "#b9b3a2"
  ring-lip: "#d8d3c4"
  ink: "#1c2333"
  body: "#3a4255"
  dim: "#5b6375"
  rule: "#e3dfd2"
  rule-dark: "#d6d2c4"
  link: "#1f4fbf"
  strip: "#ffffff"
  strip-edge: "#d9d4c3"
  clear-edge: "#c9c4b4"
  people: "#f6d34a"
  people-edge: "#c99a00"
  action: "#8fd18a"
  action-edge: "#3c8f37"
  action-ink: "#1f3d1c"
  thing: "#f7b067"
  thing-edge: "#d26f12"
  describe: "#9fc4ee"
  describe-edge: "#3b78c4"
  social: "#f5a9cb"
  social-edge: "#c84d89"
  stop: "#f19a92"
  stop-edge: "#c4352b"
  question: "#c7b3f1"
  question-edge: "#7a55cf"
  folder: "#8fd8cd"
  folder-edge: "#2a9488"
  people-tint: "#fcf0c1"
  action-tint: "#d9efd7"
  thing-tint: "#fce4cb"
  describe-tint: "#deebf9"
  social-tint: "#fce2ed"
  stop-tint: "#faddda"
  question-tint: "#ece5fa"
  folder-tint: "#d9f2ee"
  describe-frame: "#e2edfa"
  thing-frame: "#fde7d1"
  question-toggle: "#e9e1f9"
  people-speaking: "#fbebae"
  action-speaking: "#cdeaca"
  describe-speaking: "#d4e4f7"
  stop-speaking: "#f9d2ce"
  velcro: "#2b2f38"
  velcro-strip: "#4a4f5b"
  velcro-hook: "#3a3f4a"
  velcro-text: "#e6e8ee"
  note: "#ffe873"
  note-dark: "#f2db62"
  note-ink: "#3b3210"
  note-strong: "#241d05"
  note-link: "#23409a"
typography:
  display:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "clamp(2.75rem, 6.2vw, 5.25rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.03em"
  headline:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "clamp(2rem, 3.6vw, 3rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  title-picture:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "1.6rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  title-word:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "1.45rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  title:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "1.2rem"
    fontWeight: 700
    lineHeight: 1.25
  lead:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "1.3rem"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.6
  label-action:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "1.35rem"
    fontWeight: 700
    lineHeight: 1.1
  label-card:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "1.05rem"
    fontWeight: 700
    lineHeight: 1.1
  label-tab:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1
  label-chip:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "0.9rem"
    fontWeight: 700
    lineHeight: 1.1
  fine:
    fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif'
    fontSize: "0.95rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  tick: "3px"
  focus: "8px"
  tool: "10px"
  tab: "0 12px 12px 0"
  tab-phone: "12px 12px 0 0"
  mini: "12px"
  card: "14px"
  strip: "16px"
  photo: "16px"
  sheet: "18px"
  sheet-phone: "14px"
  note: "2px 2px 14px 2px"
spacing:
  hair: "4px"
  xs: "6px"
  sm: "8px"
  card-gap: "12px"
  md: "14px"
  lg: "22px"
  xl: "28px"
  xxl: "34px"
  hero-gap: "56px"
  ring-gutter: "104px"
  sheet-pad: "56px 64px 60px 104px"
  sheet-pad-phone: "36px 22px 40px 50px"
components:
  sheet:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.body}"
    rounded: "{rounded.sheet}"
    padding: "{spacing.sheet-pad}"
  sheet-dark:
    backgroundColor: "{colors.sheet-dark}"
    textColor: "{colors.body}"
    rounded: "{rounded.sheet}"
  tab:
    backgroundColor: "{colors.people}"
    textColor: "{colors.ink}"
    typography: "{typography.label-tab}"
    rounded: "{rounded.tab}"
    padding: "13px 16px 13px 22px"
  tab-phone:
    rounded: "{rounded.tab-phone}"
    padding: "10px 14px 16px"
  strip:
    backgroundColor: "{colors.strip}"
    rounded: "{rounded.strip}"
    padding: "12px 14px 12px 22px"
    height: "104px"
  strip-tray:
    backgroundColor: "{colors.velcro-strip}"
    textColor: "{colors.velcro-text}"
    rounded: "{rounded.tool}"
    height: "76px"
  chip:
    backgroundColor: "{colors.strip}"
    textColor: "{colors.ink}"
    typography: "{typography.label-chip}"
    rounded: "{rounded.tool}"
    padding: "6px 4px 5px"
    width: "72px"
  chip-speaking:
    backgroundColor: "{colors.action-speaking}"
    textColor: "{colors.ink}"
  tool-speak:
    backgroundColor: "{colors.action}"
    textColor: "{colors.ink}"
    typography: "{typography.label-tab}"
    rounded: "{rounded.tool}"
    padding: "0 16px"
    height: "44px"
  tool-clear:
    backgroundColor: "{colors.strip}"
    textColor: "{colors.ink}"
    typography: "{typography.label-tab}"
    rounded: "{rounded.tool}"
    padding: "0 16px"
    height: "44px"
  card-word:
    backgroundColor: "{colors.action-tint}"
    textColor: "{colors.ink}"
    typography: "{typography.label-card}"
    rounded: "{rounded.card}"
    padding: "10px 6px 8px"
  card-action:
    backgroundColor: "{colors.action}"
    textColor: "{colors.ink}"
    typography: "{typography.label-action}"
    rounded: "{rounded.card}"
    padding: "14px 26px 14px 16px"
  page-card-face:
    backgroundColor: "{colors.action-tint}"
    textColor: "{colors.ink}"
    typography: "{typography.title-word}"
    rounded: "{rounded.card}"
    padding: "10px 18px 10px 10px"
  picture-card-photo:
    backgroundColor: "{colors.describe-frame}"
    rounded: "{rounded.photo}"
    padding: "10px"
  sticky-note:
    backgroundColor: "{colors.note}"
    textColor: "{colors.note-ink}"
    rounded: "{rounded.note}"
    padding: "22px 24px 18px"
  schedule:
    backgroundColor: "{colors.velcro-strip}"
    rounded: "{rounded.strip}"
    padding: "18px"
  schedule-step:
    backgroundColor: "{colors.strip}"
    textColor: "{colors.body}"
    rounded: "{rounded.mini}"
    padding: "20px 20px 18px"
  mini:
    backgroundColor: "{colors.action-tint}"
    rounded: "{rounded.mini}"
    size: "76px"
  back-cover:
    backgroundColor: "{colors.desk-deep}"
    textColor: "{colors.desk-dim}"
    padding: "72px 60px 40px"
  cover-link:
    textColor: "{colors.desk-ink}"
    rounded: "{rounded.mini}"
    padding: "10px 16px"
---

# Design System: BridgeAAC website

## Overview

**Creative North Star: "The Communication Book That Talks"**

bridgeaac.org is built as the laminated core-word communication book that families, SLPs and classrooms already keep on the table. Every section is a warm white laminated sheet punched with three ring holes down its left edge and lit by one soft diagonal glare. The sheets lie on a deep navy binder cover, which is the page background and returns at the bottom as the back cover. Colored divider tabs stick out of the right edge and work as the main menu. A velcro sentence strip runs across the top of the first sheet. The picture cards on it really speak: tapping one presses it into the velcro, a copy lands on the strip, and the browser says the word.

The world is warm, tactile and plainly physical, but never cute. Its color comes only from the modified Fitzgerald Key word-type system that AAC users already read, and from the yellow sticky note. Its pictures are only BridgeAAC's own symbols (the `site/symbols/` SVGs come straight from the app's symbol set) and real app screenshots. The site's Fitzgerald fills and edges are tuned siblings of the app's `WORD_CLASS` palette in `src/data/palette.ts`. The categories and hues match the app, including its purple questions and teal folders extension. The values are retuned so the fills hold on the sheet, the edges read as borders, and ink text passes AA on both. The app's own UI in `src/` is outside this document.

The world rejects the app-landing template: no split hero with a device screenshot above rows of identical feature cards. Density is generous. Sheets are large and calm, with a single strong h1 or h2 each, and every interactive or labeled object uses one label grid: picture, word, word-type color edge.

**Key Characteristics:**
- Navy desk, warm laminated sheets, three ring holes, one diagonal glare per sheet.
- Fitzgerald word-type color is the only accent system: pale fill plus strong edge, always paired.
- One label grid for every card: symbol, word, color edge.
- Three card states: resting, picked, speaking.
- Only the sentence strip breaks a sheet's margin.
- Atkinson Hyperlegible Next for every word on the page.
- Velcro press-and-settle motion with exponential ease-out, and nothing animates on scroll.

## Colors

A desk-and-paper neutral base under a full, documented AAC word-type palette, where every hue means a part of speech before it means decoration.

### Primary
The Fitzgerald word-type pairs. Each is a pale **fill** and a saturated **edge**; they are never used apart. Cards wash the fill at 34% over white (see Word-type tints) and carry the full edge as a 3px border. Tabs, the Speak tool and the Open BridgeAAC card use the fill at full strength.
- **Pronoun Yellow / Mustard Edge** (people, people-edge): people and pronoun words; the Home tab; the maker's portrait frame; text selection.
- **Verb Green / Leaf Edge** (action, action-edge): actions; the Open BridgeAAC card; the Speak tool; the strip's speaking ring; checklist ticks. Its dark ink (action-ink) sets the small line inside the action card.
- **Noun Orange / Burnt Edge** (thing, thing-edge): things and nouns; the Get started tab.
- **Describing Blue / Cobalt Edge** (describe, describe-edge): describing words; the Voices tab.
- **Social Pink / Magenta Edge** (social, social-edge): social words; the Who makes it tab.
- **Stop Red / Brick Edge** (stop, stop-edge): stop, no and finished; never used as a tab or as an error color.
- **Question Purple / Violet Edge** (question, question-edge): the app's documented extension for question words; the Questions tab and the FAQ plus marker.
- **Folder Teal / Deep Teal Edge** (folder, folder-edge): the app's documented extension for folders and navigation; the Devices tab and the privacy card.

### Word-type tints
Card faces never use a raw fill. They use the fill mixed over white in sRGB (`color-mix(in srgb, fill N%, #ffffff)`), and the mix percentage is fixed by the object:
- **34%, the card tint** (people-tint, action-tint, thing-tint, describe-tint, social-tint, stop-tint, question-tint, folder-tint): word cards, page-card faces, mini cards in the schedule and the maker's portrait frame. One tint exists for each of the eight word types.
- **30%, the frame tint** (describe-frame, thing-frame): the lighter mat around a picture card's screenshot, so the photo stays the brightest thing in the frame.
- **40%, the toggle tint** (question-toggle): the FAQ plus tile.
- **45%, the speaking tint** (people-speaking, action-speaking, describe-speaking, stop-speaking): a chip on the strip while it is being spoken. Only the word types on the board need one.
- **100%, the full fill:** tabs, the Speak tool, the Open BridgeAAC card and tick marks.

A new word type or new tinted object takes its tint from this ladder. It does not get a new percentage.

### Secondary
- **Binder Navy** (desk): the page background, the desk the sheets rest on, and the color punched through the ring holes. Also the `theme-color`.
- **Back Cover Navy** (desk-deep): the footer back cover and the scrollbar track.
- **Cover Ink** (desk-ink) and **Cover Dim** (desk-dim): headings and body text on navy.
- **Cover Seam** (desk-border, desk-rule): the outlined "Open the app" link and the back cover divider.
- **Cover Link** (desk-link): ordinary links on the back cover.

### Tertiary
- **Sticky Yellow** (note): the one sticky note, the skip link, and the focus ring on navy surfaces. Its text runs in **Note Brown** (note-ink) and **Note Umber** (note-strong), with links in **Note Navy** (note-link).
- **Velcro Charcoal** (velcro): the round velcro dots that hold picture cards.
- **Velcro Strip Gray** (velcro-strip with velcro-hook dots): the hook-side tray of the sentence strip and the visual schedule, drawn as a 6px dot texture. Its empty-state text is **Velcro Fog** (velcro-text).

### Neutral
- **Laminate White** (sheet) with **Laminate Edge** (sheet-edge): every sheet and its 1px bottom lip.
- **Ring Rim** and **Ring Lip** (ring-rim, ring-lip): the two rings drawn around each punched hole.
- **Book Ink** (ink): headings, card words, tab labels, all text on Fitzgerald fills.
- **Body Slate** (body): running text. **Dim Slate** (dim): secondary text.
- **Sheet Rule** (rule): 2px rules between device rows, FAQ items and the maker block.
- **Link Blue** (link): links and the focus ring on sheets, with 2px underlines that thicken to 3px on hover.
- **Strip White** (strip) with **Strip Edge** and **Clear Edge** (strip-edge, clear-edge): the sentence strip, chips, schedule steps and the Clear tool.

### Dark scheme
Under `prefers-color-scheme: dark` only the material changes: the desk deepens (desk-dark, desk-deep-dark), the laminate dims to an off-white (sheet-dark, sheet-edge-dark, rule-dark), and the note softens (note-dark). Ink, Fitzgerald pairs, strip and chips keep their light values, because a laminated book does not invert.

### Named Rules
**The Paired Color Rule.** A Fitzgerald fill never appears without its edge, and a hue is never chosen for looks. Every tinted object declares a word type, and the type sets both the fill and the edge.

**The Tint Ladder Rule.** Word-type backgrounds come only from the 34, 30, 40, 45 and 100 percent steps over white. The 34% card tint is the default for anything a person can tap or read as a card.

**The Part-of-Speech Rule.** Red means stop or finished, never error. Purple means question and teal means folder or navigation. These meanings come from the app and cannot be repurposed on the site.

**The Material, Not Inversion Rule.** Dark mode darkens the desk and dims the laminate. It never flips the sheet to dark or the ink to light.

## Typography

**Display Font:** Atkinson Hyperlegible Next (full stack `"Atkinson Hyperlegible Next", system-ui, sans-serif`), self-hosted as a 200 to 800 variable font in Latin and Latin Extended subsets, `font-display: swap`, with the Latin file preloaded.
**Body Font:** the same family.

**Character:** One legibility-first family does everything. It is heavy and tightly tracked in headlines, plain and open in body text, and bold on every label a person would tap, the way words print on a real AAC card.

### Hierarchy
- **Display** (800, clamp 2.75rem to 5.25rem, 0.98, -0.03em): the single h1 on the first sheet. Balanced wrap.
- **Headline** (800, clamp 2rem to 3rem, 1.05, -0.025em): one h2 per sheet and on the back cover.
- **Title / Picture** (700, 1.6rem, -0.015em): picture card captions.
- **Title / Word** (800, 1.45rem, -0.01em): the big word on a page card's face.
- **Title** (700, 1.2rem, 1.25): h3 inside sheets; 1rem for back cover column heads.
- **Lead** (400, 1.3rem, 1.5, max 44ch; 1.18rem on phones): the one line of offer under a heading, and the closing line on the back cover.
- **Body** (400, 1.125rem, 1.6, max 65ch; 1.0625rem on phones): all running text.
- **Label / Action** (700, 1.35rem): the Open BridgeAAC card, with a 600 0.95rem second line.
- **Label / Card** (700, 1.05rem, 1.1; 0.92rem on phones): word cards.
- **Label / Tab** (700, 1rem): divider tabs, strip tools, the cover link.
- **Label / Chip** (700, 0.9rem, 1.1): chips on the sentence strip.
- **Fine** (400, 0.95rem): the back cover disclaimer.

### Named Rules
**The One Family Rule.** Atkinson Hyperlegible Next sets every glyph on the site. No second display face and no monospace.

**The Printed Label Rule.** Any word a person can tap is set bold (700 or 800) in Book Ink, never in body weight and never uppercase.

## Layout

The desk is centered at a 1340px maximum width with 20px side padding (12px on phones). Inside it the binder is a two-column grid: the sheets (fluid) and a 168px tab column on the right. Sheets stack in one column with 28px between them (20px at 980px and below).

Each sheet pads 56px top, 64px right, 60px bottom and 104px left. The wide left gutter is the ring-hole binding. Holes sit 30px from the left edge at 140px, 270px and 400px down. On phones the padding drops to 36px, 22px, 40px and 50px, and the holes move to 12px from the edge.

The first sheet splits into copy and board, with 56px between them and the board side slightly wider (1fr to 1.02fr). The board is a fixed 4 by 3 grid of square cards with 12px gaps (8px on phones). Page-card grids run three columns with 22px gaps. Picture pages run two columns with 32px gaps. The schedule runs three steps across, and the devices list runs two columns with rules between rows.

### Responsive rules
- **At 1100px and below:** page-card grids drop to two columns, and the three-card trust grid drops to one.
- **At 980px and below:** the tab column becomes a sticky horizontal row above the sheets, with tabs hanging down into the sheet. It scrolls sideways without a scrollbar. The hero stacks to one column (40px gap), and picture pages stack.
- **At 720px and below:** the sheet adopts phone padding and an outer radius of 14px. The strip wraps, its tools sit side by side at full width, and chips narrow to 62px. Page cards, the schedule, devices and the maker block all go to one column. The "Open the app" cover link hides, because the first sheet already holds the action card. Back cover columns go to two.

### Named Rules
**The Margin Rule.** Only the sentence strip breaks a sheet's margin. It pulls out with negative margins (-74px top, -40px right, -132px left on desktop; -50px, -14px and -58px on phones) so it covers the ring gutter and overhangs the sheet. Everything else inside a sheet stays inside the padding. Tabs live outside the sheet, so this rule does not apply to them.

**The One Sentence Rule.** The strip holds at most 8 chips. A new card pushes out the oldest, so the strip always reads as one sentence.

## Elevation & Depth

Depth is physical, the way objects sit on a desk. It comes from soft navy-tinted drop shadows (rgba(3, 8, 22, x) and rgba(5, 10, 25, x)) that suggest paper and laminate lying on a binder. There are no glows, glass effects or colored halos, except the green ring around the strip while it speaks. Cards carry a second, solid "ledge" shadow in their own edge color, so they read as thick laminated tiles sitting on velcro. The sheet's glare is a soft-light diagonal gradient (118deg, white at up to 55% between 38% and 60%), not a shadow.

### Shadow Vocabulary
- **Sheet** (`0 1px 0 sheet-edge, 0 14px 30px -12px rgba(3,8,22,0.55)`): every laminated sheet.
- **Strip** (`0 10px 24px -10px rgba(3,8,22,0.45)`): the sentence strip lifted above the sheet.
- **Strip speaking** (`0 0 0 4px rgba(60,143,55,0.25)` plus the strip shadow): the strip while it speaks, with its border switching to the green edge.
- **Card ledge** (`0 5px 0 -1px edge at 45%, 0 8px 14px -8px rgba(3,8,22,0.45)`): word cards and the action card at rest. Page-card faces use the same ledge with a 0.35 drop.
- **Card pressed** (`0 1px 0 0 edge at 45%, 0 2px 4px -2px rgba(3,8,22,0.4)`): a card pressed into the velcro.
- **Tab** (`0 2px 6px rgba(5,10,25,0.35)`): divider tabs.
- **Photo** (`0 10px 20px -12px rgba(3,8,22,0.4)`): picture card frames.
- **Note** (`0 12px 18px -12px rgba(3,8,22,0.55)`): the sticky note.
- **Chip newest** (`0 4px 10px -4px rgba(3,8,22,0.6)`): the last chip added to the strip.

### Named Rules
**The Velcro Ledge Rule.** A tappable card shows its thickness with a solid ledge in its own edge color. Pressing it removes the ledge. Nothing else on the page gets a colored ledge.

**The One Glare Rule.** Each sheet gets exactly one diagonal glare, drawn above its content with soft-light blending. Glare is never added to cards, the strip or the back cover.

## Shapes

The book is made of rounded laminated objects with clear corner sizes: sheets 18px (14px on phones), strip, schedule tray and picture frames 16px, cards 14px, mini cards 12px, tools and chips 10px. Tabs round only on their free end: right corners on the desktop rail, top corners on the phone row. The sticky note is the one irregular silhouette, with sharp 2px corners and a 14px curled bottom-right, turned -1.6deg. Borders are thick and meaningful: 3px Fitzgerald edges on cards (2.5px on phones), 2px on the strip, tools and rules. Ring holes are radial gradients punched through to the desk color, and velcro is a dot texture (6px grid on trays, 4px on dots).

**The One Crooked Note Rule.** The sticky note is the only rotated object in the world. Cards, sheets and tabs stay square to the page.

## Components

### Sheet
The laminated page that holds every section.
- **Material:** Laminate White, 18px corners, sheet shadow, a 1px Laminate Edge lip and `isolation: isolate`.
- **Ring holes:** three 26px punched holes at 30px from the left edge, drawn as radial gradients. Each has a desk-colored center (9px), a Ring Rim ring and a Ring Lip ring.
- **Glare:** one `::after` diagonal soft-light gradient over the whole sheet, with pointer events off.
- **Content:** one heading per sheet. An optional lead follows, then the sheet's object (board, page cards, picture pages, schedule, devices, FAQ).

### Divider tabs (navigation)
The main menu, made of colored tabs that stick out of the right edge of the book.
- **Style:** a full Fitzgerald fill, Book Ink 700 1rem label, tab shadow, rounded on the free end only. Each tab declares a word type: Home people, What it does action, Voices describe, Get started thing, Devices folder, Who makes it social, Questions question.
- **States:** at rest a tab is tucked 10px under the sheet and muted (saturate 0.7, brightness 0.9). On hover it slides out to -4px at full color. The current tab (`aria-current`, set by an IntersectionObserver as sheets cross the middle of the viewport) sits fully out at full color, so it alone stands clear of the others. Motion is 0.45s with the house ease.
- **Phone:** a sticky row above the sheets on the desk color. Tabs hang 8px down, lift to 4px on hover and sit at 0 when current.
- **Focus:** a Sticky Yellow ring on the navy desk.

### Sentence strip
The velcro sentence strip. It is the signature object and the only one that breaks the sheet margin.
- **Structure:** a Strip White bar (2px Strip Edge border, 16px corners, minimum 104px tall) that holds a velcro tray (Velcro Strip Gray with a hook-dot texture, 10px corners, minimum 76px tall) and a column of two tools.
- **Empty:** the tray reads "Tap a picture to start a sentence." in Velcro Fog, 700 1.15rem. Speak and Clear are disabled at 45% opacity.
- **Chips:** small 72px label-grid copies of the tapped cards (40px symbol, 0.9rem word, 3px edge, white face). Each new chip lands from 14px above at 1.08 scale over 0.5s. Older chips settle back to 72% opacity at saturate 0.6. The newest chip is fully opaque and gets a small lift shadow, so it reads as the boldest.
- **Speaking:** the strip border turns Leaf Edge and gains a 4px soft green ring. Chips light up one at a time every 420ms: the lit chip rises 4px over 0.25s, takes its speaking tint (45%), and gains a 3px edge ring.
- **Tools:** Speak (green fill, Leaf Edge border) and Clear (white, Clear Edge border). Both are 44px tall with 10px corners, a 700 1rem label and a 22px stroked inline SVG glyph. On hover the tool brightens 5% and lifts 1px.
- **Announcements:** a visually hidden polite live region reads the message aloud to screen readers.

### Word cards
The core-word board, a 4 by 3 grid of real BridgeAAC symbols on velcro.
- **Label grid:** square (aspect-ratio 1), with a symbol at 66% width over a bold word label. The face is the word-type card tint (34%), with a 3px edge border and 14px corners.
- **Resting:** card ledge shadow. Hover lifts 2px over 0.35s.
- **Picked:** on press, and for 320ms after a tap, the card drops 4px and scales to 0.97, and its ledge collapses to the pressed shadow over 0.12s. It reads as being pushed into the velcro.
- **Speaking:** a card's speaking state is shown by its twin chip on the strip, not on the board.
- **Action card:** Open BridgeAAC is the same card as a horizontal label grid. It uses a full green fill, a 58px go symbol, a 1.35rem label and a smaller 600 line in Verb Ink. It is the largest card on the page and appears only on the first sheet and the back cover.

### Page cards
The feature grid, written as pages of the book instead of generic feature tiles.
- **Face:** a horizontal label grid with a 64px symbol and one big word (800, 1.45rem). The face uses the word-type card tint (34%), a 3px edge, 14px corners and a ledge shadow.
- **Below the face:** an h3 title and one short paragraph (1.02rem). There is no border or background around the text.

### Picture cards
Real app screenshots, mounted like photos velcroed into the book.
- **Frame:** 10px padding, the word-type frame tint (30%), a 3px edge, 16px corners and the photo shadow.
- **Velcro tabs:** two 22px Velcro Charcoal dots with a 4px hook texture, sitting 10px above the frame's top edge, 28px in from each side.
- **Caption:** a 1.6rem title, a paragraph and a tick list. Each tick is a 12px green square with a Leaf Edge border and 3px corners.

### Sticky note
One yellow note for one message, telling existing users that the app moved.
- **Style:** Sticky Yellow, Note Brown text, Note Umber bold lead-in and Note Navy links. Padding is 22px, 24px and 18px; the maximum width is 400px; corners are 2px with a 14px curled bottom-right. It is turned -1.6deg with the note shadow.
- **Use:** at most one per page. It is reserved for a real notice to a specific group.

### Visual schedule
Get started, laid out as an AAC first/then schedule.
- **Tray:** the same velcro tray as the strip (Velcro Strip Gray hook texture), 18px padding, 16px corners and three columns with 16px gaps.
- **Steps:** white 12px-corner cards with 20px padding. Each holds a 76px mini card (word-type card tint at 34%, 3px edge, 12px corners, 52px symbol), an h3 starting "First" or "Then", and one line of text.

### Questions
- **Rows:** 2px Sheet Rule lines between items. Each summary is 700 1.15rem Book Ink with a 30px plus tile in the question toggle tint (40%, Violet Edge border, 8px corners) that rotates 45deg when open, over 0.35s.

### Cover and back cover
- **Cover:** the brand (40px icon with 10px corners, 800 1.35rem in Cover Ink) and an outlined "Open the app" link (2px Cover Seam border, 12px corners, brightening to Cover Ink on hover).
- **Back cover:** Back Cover Navy, bleeding to the desk edges, with 72px top padding. It holds a centered close (headline, line, the action card, a Ko-fi text link in Sticky Yellow), then four link columns and the fine-print disclaimer. Focus rings are Sticky Yellow.

### Motion
- **Ease:** `cubic-bezier(0.16, 1, 0.3, 1)`, an exponential ease-out, for every transition.
- **Durations:** 0.12s press, 0.25s chip lift, 0.35s card and FAQ, 0.4s strip and chip fade, 0.45s tabs, 0.5s chip landing. Timing beats in script: a 320ms picked hold and a 420ms speaking step.
- **Scroll:** nothing animates as you scroll. The only scroll-linked change is the current tab sliding out. Anchor jumps use smooth scrolling with 24px top padding.
- **Reduced motion:** every animation and transition is cut to 0.01ms and scroll behavior returns to auto. States still change instantly.

## Do's and Don'ts

### Do:
- **Do** give every tinted object a word type and draw it with both its fill and its edge (cards at the 34% card tint with a 3px edge).
- **Do** build every card from the one label grid: BridgeAAC symbol, bold word, word-type color edge.
- **Do** keep the three card states (resting with a ledge, picked pressed 4px into the velcro, speaking lit on the strip) and no others.
- **Do** keep the ring holes, the 104px binding gutter and one diagonal glare on every sheet.
- **Do** use only BridgeAAC's own symbols from the app and real app screenshots as pictures.
- **Do** set all type in Atkinson Hyperlegible Next, with taps labeled in 700 or 800 Book Ink.
- **Do** move with the exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`) as velcro press and settle, and honor reduced motion by cutting durations to 0.01ms.
- **Do** keep dark mode material: a darker desk and dimmer laminate, with the same ink and Fitzgerald pairs.

### Don't:
- **Don't** let anything except the sentence strip break a sheet's margin.
- **Don't** add kickers or eyebrow labels above headings; each sheet opens on its heading.
- **Don't** use emoji or icon-font glyphs as icons; pictures are BridgeAAC symbols, and the only drawn glyphs are the stroked Speak, Clear and plus SVGs.
- **Don't** use red for errors or warnings, or reuse purple or teal for anything but questions and folders.
- **Don't** build a split hero with a device screenshot over rows of identical feature cards.
- **Don't** animate anything on scroll, or add parallax, reveal-on-scroll or looping motion.
- **Don't** rotate anything except the one sticky note, and don't put more than one sticky note on a page.
- **Don't** introduce a second typeface, uppercase labels or a color outside the word-type, desk, laminate, velcro and note families.
