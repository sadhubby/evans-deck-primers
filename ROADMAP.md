# Roadmap: fixes and wanted features

The planned work, one branch per item. Background and evidence for each problem are in [FEATURES.md](FEATURES.md) §4.

Status key: `[ ]` not started · `[~]` in progress · `[x]` merged

| # | Item | Branch | Depends on | Status |
|---|---|---|---|---|
| 0 | Upgrade Next.js (Vercel deploys failing) | `fix/upgrade-nextjs` | none | [x] |
| 1 | Always dark (remove light mode) | `fix/always-dark` | none | [x] |
| 2 | Dotted-journal background | `feat/dotted-background` | 1 merged | [x] |
| 3 | Local card data and images | `feat/local-card-data` | none | [x] |
| 4 | Gallery rows wrap | `fix/gallery-wrap` | 3 merged | [x] |
| 5 | Mobile layout | `feat/mobile-layout` | 4 merged | [x] |
| 6 | Multi-deck structure | `feat/multi-deck` | 5 merged | [x] |
| 7 | Upgrade to Next.js 16 | `chore/upgrade-nextjs-16` | 6 merged | [x] |
| 8 | Update Tailwind CSS | `chore/update-tailwind` | 7 merged | [x] |
| 9 | Rename to Evan's Decks' Primers, new home page | `feat/index-redesign` | 8 merged | [x] |
| 10 | Move the app to the repo root | `chore/move-app-to-root` | 9 merged | [x] |
| 11 | Import a deck from an Archidekt/Moxfield export | `feat/import-deck` | 10 merged | [x] |
| 12 | Import: guess an unmarked commander; README steps | `feat/import-deck-commander-guess` | 11 merged | [~] |

**Why this order:** items 1 and 2 are small and touch only `globals.css`. Item 2 starts after item 1 is merged, because both edit the same `:root` / `body` rules. Item 3 rewrites `cardGallery.tsx` and `cardGetter.tsx`, so items 4 and 5, which change those same files, start from `main` *after* item 3 is merged. That way the branches never conflict.

## Branch workflow (same for every item)
1. `git switch main && git pull` to start from the latest `main`.
2. `git switch -c <branch>`.
3. Implement only that item's plan. Anything else noticed goes in **Later**, not into the branch.
4. Verify:
   - `npx tsc --noEmit`, `npm run lint` and `npm run build` all pass.
   - The item's own "Done when" checks pass, run in headless Chromium against `next dev` and screenshotted.
5. Commit with a conventional message (`fix: …` / `feat: …`), push, and open a pull request against `main` listing what was checked.
6. **You review and merge.** Then tick the status in this table.

---

## 0. Upgrade Next.js: `fix/upgrade-nextjs`
*Added after the plan was written: urgent, because nothing can deploy.*

### Problem
Every Vercel deploy has failed since at least commit `3dc4a08`, including a docs-only commit and production `main`. `next 15.4.6` has critical advisories, among them a remote-code-execution flaw in React Server Components (GHSA-9qr9-h5gf-34mp), and Vercel blocks deploys of affected versions.

### Changes
- `next` 15.4.6 → **15.5.31**, `react` / `react-dom` 19.1.0 → **19.1.10**, `eslint-config-next` → **15.5.31**. Pinned exactly, as before.
- `npm audit fix` (non-breaking, lockfile only) for packages Next.js pulls in: `sharp`, `nanoid`, `source-map-js`, `semver`.
- No source code changes.

### Done when
- [x] `npm audit --omit=dev` shows no critical advisories. 6 went down to 2, and the 2 left are the PostCSS issue below.
- [x] Type check and build pass. Screenshots are pixel-identical to `main`.
- [x] The Vercel preview deploy for the PR passes (PR #3).

---

## 1. Always dark: `fix/always-dark`

### Problem
`globals.css` sets `--background: #ffffff` on `:root`, and switches to `#0A0A0A` only inside `@media (prefers-color-scheme: dark)`. Visitors whose device is in light mode get a white page, and the white text (gallery type headings, curve labels, hero subtitle) disappears.

### Changes
`src/app/globals.css` only:
```css
:root {
  --background: #0A0A0A;
  --foreground: #ededed;
  color-scheme: dark;          /* dark scrollbars and form controls */
}
/* delete the whole @media (prefers-color-scheme: dark) { … } block */
```
Nothing else changes. No component or font changes.

### Done when
- [x] Screenshots with the browser set to light mode and to dark mode are identical, at desktop and phone sizes.
- [x] Dark mode looks the same as before this branch.

---

## 2. Dotted-journal background: `feat/dotted-background`
*Start from `main` after item 1 is merged.*

### Goal
A dot grid like a dotted journal page, across the whole site. Layers, from bottom to top:
1. the background colour (`#0A0A0A`)
2. the dots, directly on top of it
3. all content: text, images, panels

### Approach
Pure CSS on `body` in `src/app/globals.css`, with no images, no extra elements and no JavaScript.
- A `body` background is painted beneath all page content by definition, so the dots can never cover text or images, and no `z-index` is needed.
- Because the body background fills the whole canvas, the dots cover the full page height, not just the first screen.

```css
:root {
  --background: #0A0A0A;
  --foreground: #ededed;
  color-scheme: dark;
  --dot-color: rgb(255 255 255 / 0.14);  /* subtle; tune by eye */
  --dot-size: 1.2px;                      /* dot radius */
  --dot-gap: 24px;                        /* spacing, like 5 mm journal dots */
}

body {
  background-color: var(--background);                       /* layer 1 */
  background-image: radial-gradient(                          /* layer 2 */
    circle,
    var(--dot-color) var(--dot-size),
    transparent calc(var(--dot-size) + 0.5px)                 /* soft edge, so dots stay round on any screen */
  );
  background-size: var(--dot-gap) var(--dot-gap);
  background-position: center top;                           /* grid centred horizontally */
  /* the dots scroll with the page, like paper (default) */
}
```
- This replaces the current `background: var(--background);` shorthand on `body`. The shorthand would reset `background-image`.
- The three `--dot-*` variables are the tuning knobs: colour and opacity, dot size, and spacing.

### How it interacts with existing sections (no changes planned, check visually)

| Section | What happens |
|---|---|
| Hero | The full-screen K'rrik art covers the dots, so no dots show there. Dots begin below the hero |
| Mana curve panel | Has its own `bg-[#0A0A0A]`, so it shows as a solid black card sitting on the dotted page |
| Stat tiles / combo blocks | Tiles (`#2D2D2D`) sit on top of the dots. Combo blocks have no background, so dots show behind their text |
| Text and card images | Always above the dots |

**Decision for review:** if the mana-curve panel should show dots too, remove its `bg-[#0A0A0A]` in this branch. The default is to keep it solid.

### Done when
- [x] Dots are visible from just below the hero to the bottom of the page, on desktop and on phones.
- [x] Dots never appear on top of text, card images or panels. Spot-check the gallery, curve and combos by zooming in on screenshots.
- [ ] The dots are subtle: body text contrast is unchanged and the dots don't compete with it. Final opacity is set by eye from screenshots.
- [x] Scrolling stays smooth, since there are no extra elements or animations.

---

## 3. Local card data and images: `feat/local-card-data`

Fixes **image optimization** and **the Scryfall request load** together.

### Problem
- Each visit sends about 161 requests to Scryfall from the visitor's browser, about 33 per second against Scryfall's limit of about 10. When rate limiting hits (429), gallery cards become placeholders, and one failed request breaks the whole mana curve.
- `next/image` can't optimize Scryfall images: its server-side download uses Node's default User-Agent, which Scryfall rejects with a 400 (`generic_user_agent`).

### Design
```
Scryfall ──(npm run sync-cards, run by you when the deck changes)──▶ data/generated/cards.json  ┐ committed
                                                                └──▶ public/cards/<id>.jpg      ┘ to git
                                                                              │
page.tsx (server) ── lib/cards.ts reads the JSON ──▶ CardGallery / CardGetter / ManaCurve ──▶ next/image optimizes local files
```
Visitors only ever load files from our own site. Scryfall is called only when you run the sync script.

### Changes

**a) Sync script: `scripts/sync-cards.ts`** (runs on Node 26 with no extra tooling: `node scripts/sync-cards.ts`)
- **Inputs:**
  - The decklist from `data/cards.ts`.
  - Every `<CardGetter query="…">` name found by scanning `src/**/*.tsx`, so combo and future-build cards are picked up without keeping a second list.
- **Card data:**
  - Look up the unique names with `POST https://api.scryfall.com/cards/collection`, at most 75 per request, which is 2 requests today.
  - For any name that comes back `not_found` (for example the double-faced Starscream, as written), fall back to `GET /cards/named?exact=…`, one request at a time, 100ms apart.
  - If a name is still missing, the script exits with an error that lists it.
- **Headers on every request:** `User-Agent: <package.json name>/<package.json version>` and `Accept: application/json` (or `*/*` for images).
- **Images:**
  - For each card, take `image_uris.normal`, or `card_faces[0].image_uris.normal` for double-faced cards.
  - Download it to `public/cards/<scryfall-id>.jpg` (488×680), **skipping files that already exist**, 100ms between downloads.
  - Never resize or crop: Scryfall's guidelines ask that the artist and copyright line stay intact.
- **Output: `data/generated/cards.json`**, written in a stable order so git diffs stay readable:
  ```json
  { "generatedAt": "…", "cards": { "<normalized name>": {
      "id": "…", "name": "Gray Merchant of Asphodel", "cmc": 5, "typeLine": "Creature — Zombie",
      "manaCost": "{3}{B}{B}", "scryfallUri": "https://scryfall.com/card/…", "image": "/cards/<id>.jpg" } } }
  ```
  The **normalized name** is lowercase with spaces and punctuation removed. That way `"Gray, Merchant of Asphodel"` and `"Gray Merchant of Asphodel"` both find the same card, as Scryfall's lookup does today.
- **`--prune` flag:** deletes images in `public/cards/` that no card uses any more, for example after a card is cut from the deck.
- Add `"sync-cards": "node scripts/sync-cards.ts"` to `package.json`.
- Run it once and commit the results: about 85 images, about 6 MB.

**b) Data access: `lib/cards.ts`** (new, server-side)
- `type CardInfo` is the one card type, replacing the three `ScryfallCard` interfaces.
- `getCard(name)` reads the generated JSON by normalized name. If the card is missing, it **throws** `Card "X" is not in data/generated/cards.json, run npm run sync-cards`, so `npm run build` fails instead of shipping a broken card.
- `getDeck()` returns the decklist entries from `data/cards.ts`, each joined with its `CardInfo`. The hand-written `type` is kept for gallery grouping, so the gallery groups exactly as it does today.

**c) Components**

| File | Before | After |
|---|---|---|
| `components/cardGetter.tsx` | Client component, fetches in `useEffect`, loading and error states | **Server component**: `getCard(query)` and a plain `<a><Image src="/cards/…"></a>`. Same size, hover zoom and `linkOverride` |
| `components/cardGallery.tsx` | Client component, fetches all cards, `innerHTML` error fallback | **Server component**: `getDeck()`, then groups by type, same markup and classes. Fallback code removed |
| `components/manaCurve.tsx` | Fetches every card (`?fuzzy=`), loading and error screens | Stays a **client component** (bar selection needs state), but receives `cards: {name, cmc, typeLine}[]` as a prop from `page.tsx`. Curve, stats and odds are computed with `useMemo`. Loading and error screens removed. Same math and markup |
| `lib/scryfall.ts` | `fetchCardDetails` + `determineCardType` | Only `determineCardType` stays (move it into `lib/cards.ts`). File deleted |
| `next.config.ts` | `remotePatterns` for `cards.scryfall.io` | Remove `remotePatterns`: no remote images any more |
| `page.tsx` | `<ManaCurve />` | `<ManaCurve cards={…} />`. No other changes |

### Done when
- [x] Loading the site makes **0** requests to `api.scryfall.com` and to `cards.scryfall.io`.
- [x] All 68 gallery cards and all combo and future-build cards show real images, served through `/_next/image` with status 200.
- [x] The mana curve shows at once (no loading text) with the same numbers as before: 99 cards, 3.19 average CMC, 35 lands, curve 4/10/15/11/11/7/7/1/2, 6.42% for the 8-drop.
- [x] The gallery groups and orders cards exactly as before.
- [x] Running `npm run sync-cards` a second time makes 2 requests and downloads 0 images.
- [x] A misspelled `CardGetter` name makes `npm run build` fail with the clear message.

---

## 4. Gallery rows wrap: `fix/gallery-wrap`
*Start from `main` after item 3 is merged.*

### Problem
*(Corrected after item 3. The first review measured this with placeholder boxes, which can't shrink.)*
Each type is one non-wrapping row (`flex justify-center`). With real card images, a row that doesn't fit makes its cards **shrink** rather than overflow. Measured card widths on `main`:

| Width | Artifact (9) | Creature (18) | Instant (15) | Enchantment (10) | Sorcery (12) | Land (4) |
|---|---|---|---|---|---|---|
| 1440px | 199 | **132** | 145 | 186 | 165 | 200 |
| 1024px | 153 | **108** | 117 | 144 | 131 | 200 |
| 768px | 124 | **94** | 100 | 118 | 109 | 200 |

So card sizes differ from type to type, and on smaller screens cards get very small.

### Changes
`src/app/components/cardGallery.tsx` only.

**First attempt, as planned:** `flex flex-wrap` on the row and `-ml-16` on every card. Every card stays 200px, but flexbox can't even out its lines. At 1440px Artifact became **8 + 1** (one card alone), Enchantment 8 + 2, and Creature 8 + 8 + 2.

**Final approach: balanced lines.**
- **Row:** the cards are `inline-block`s in a centred block with `text-wrap: balance`. That is the CSS rule for evening out lines of text, and it works the same on inline boxes. The browser then spreads each type evenly over as few lines as fit, at every screen width.
- **Spacing:** `text-[0px]` makes the spaces between cards zero-width while keeping them as wrap points. `pl-16` offsets each line's first `-ml-16`. `my-3` on the cards, cancelled at the top and bottom by `-my-3` on the row, gives a 24px gap only between lines.
- **Fallback:** browsers without `text-wrap: balance`, or blocks over the browser's line limit (Chrome balances up to 6 lines), fall back to ordinary wrapping, the "first attempt" above. Nothing breaks.
- The hover zoom (`hover:scale-125 hover:z-20`), the overlap (`-ml-16`) and the 200×280 size stay as they are.

Cards per line after this change:

| Width | Artifact | Creature | Instant | Enchantment | Sorcery | Land |
|---|---|---|---|---|---|---|
| 1440px | 5+4 | 6+6+6 | 8+7 | 5+5 | 6+6 | 4 |
| 1024px | 5+4 | 5+5+4+4 | 5+5+5 | 5+5 | 4+4+4 | 4 |
| 768px | 3+3+3 | 4+4+4+3+3 | 4+4+4+3 | 4+3+3 | 4+4+4 | 4 |

### Done when
- [x] At 1440px, 1024px and 768px wide, every card is 200px wide and fully on screen. All 68 cards are visible.
- [x] Lines are balanced (no single leftover card) and centred: measured 0px off-centre on every line.
- [x] Rows that already fit look the same as before: the Land row's positions, size and spacing are identical to `main`.
- [x] Hovering a card still lifts it above its neighbours, including the line below.

---

## 5. Mobile layout: `feat/mobile-layout`
*Start from `main` after item 4 is merged.*

### Problem (measured on a 390px phone)
- **Gallery:** cards are 200px wide with `pr-20 pl-20` section padding, so about 3 per type are visible.
- **Goal paragraphs:** `pr-30 pl-30` at every size leaves a text column about 110px wide.
- **Future Builds:** `scale-150` and `p-16` make the section wider than the screen.
- **Spacing:** `px-12` sections and `mt-40` / `mt-80` gaps waste a phone's screen.

### Changes
Mobile-first Tailwind: each change sets the phone value, and `md:` (768px and up) restores today's value, so **desktop is unchanged**.

| Where (file) | Now | After |
|---|---|---|
| Card images (`cardGallery.tsx`, `cardGetter.tsx`) | `width={200} height={280}` | Same attributes plus `className="w-[130px] md:w-[200px] h-auto"` and `sizes="(min-width: 768px) 200px, 130px"`, so phones also download smaller files |
| Gallery overlap (`cardGallery.tsx`) | `-ml-16` / row `pl-16` | `-ml-10 md:-ml-16` / row `pl-10 md:pl-16` |
| Gallery placeholder size | `w-[200px] h-[280px]` | `w-[130px] h-[182px] md:w-[200px] md:h-[280px]` |
| `#deck` section (`page.tsx`) | `pr-20 pl-20` | `px-4 md:px-20` |
| Goal paragraphs ×2 (`page.tsx`) | `pr-30 pl-30` | `md:px-30` |
| Combos, Upgrades, Future Builds sections (`page.tsx`) | `px-12` | `px-5 md:px-12` |
| Section top margins (`page.tsx`) | `mt-40`, intro `mt-80` | `mt-16 md:mt-40`, intro `mt-24 md:mt-80` |
| Future Builds row (`page.tsx`) | `mt-40 p-16 … scale-150`, typo `md:justify-ceter` | `mt-10 md:mt-40 p-4 md:p-16 … md:scale-150`, typo removed |
| Combo card rows (`page.tsx`) | cards wrap one per line | No class change needed: with 130px cards, 2 fit per line at 390px |

**Changed from the plan while building (measured reasons):**
- **Goal paragraphs:** `xl:px-30` instead of `md:px-30`. Their text was only **106–112px wide at 768px** and 236px at 1024px, not just on phones. Now the 120px side padding returns only from 1280px, where the text is 364px wide. At 1440px it's unchanged (444px).
- **Combo blocks:** `p-4 md:p-6` (was `p-6`), so two 130px cards fit side by side at 360px.
- **Future Builds row:** `gap-4 md:gap-8` too, for the same reason.
- **Why K'rrik text column:** `md:pl-5` (was `pl-5`), so the text isn't off-centre on phones.
- **Placeholder row** in the table above: no longer applies. Item 3 removed the placeholders.

Not in scope: tap-to-zoom on touch screens. It stays in **Later**.

### Done when
- [x] At 360px and 390px wide, `document.documentElement.scrollWidth` equals the window width (no sideways overflow), and every card and paragraph is fully visible.
- [x] Goal paragraphs are at least about 300px wide on a 390px phone (now 318px; were 110px).
- [x] At 1440px, the full-page screenshot is pixel-identical to `main`. At 768px, everything is identical except the Goal section, which is intentionally fixed (see above). Below it there are only 47 single-pixel rows of sub-pixel image-scaling difference.
- [x] "PHYREXIAN PERFECTION" fits on screen at 360px.

---

## 6. Multi-deck structure: `feat/multi-deck`
*Start from `main` after item 5 is merged.*

### Decisions (by you)
- **Home page:** `/` becomes a deck index, and each primer lives at `/decks/<slug>`. K'rrik moves to `/decks/krrik`.
- **Writing primers:** a TSX file per deck, written the same way as K'rrik's page today.
- **Scope:** structure only. K'rrik moves in unchanged, and a README explains how to add the next deck.

### Changes
- **`content/decks/<slug>/deck.ts`:** a deck's metadata: slug, commander, hero title, byline, page title, description, hero image, deck size, and decklist. Its type is `DeckInfo` in `lib/decks.ts`. K'rrik's list moved here from `data/cards.ts`, which is deleted.
- **`content/decks/<slug>/primer.tsx`:** every section below the hero. K'rrik's is today's `page.tsx` content moved over unchanged, except the `post.jpg` path and passing the deck to the gallery and curve.
- **`content/decks/index.ts`:** the list of decks, in home-page order, plus `getDeckBySlug`.
- **`src/app/decks/[slug]/page.tsx`:** one prebuilt static page per deck (`generateStaticParams`, `dynamicParams = false`, so unknown slugs return 404). Title and description come from `deck.ts`.
- **`src/app/components/deckHero.tsx`:** the hero, unchanged markup, fed from `deck.ts`.
- **`src/app/page.tsx`:** the new home page. A "PRIMERS" heading plus one card per deck (hero art, title, commander), in the site's existing style.
- **`CardGallery` / `getDeck`:** take a deck instead of reading K'rrik's list. **`ManaCurve`** takes `deckSize`: "cards not listed are basic lands" replaces the hard-coded 99 and Swamps.
- **`npm run sync-cards`:** loads every `content/decks/*/deck.ts` and scans `src/` and `content/` for `<CardGetter>`. The card pool stays shared: a card used by several decks is stored once.
- **Images:** moved to `public/decks/krrik/hero.webp` and `post.jpg`.
- **Redirect and metadata:** `/decks` redirects to `/`. The site-wide default title and description replace "Create Next App".
- **`README.md`** (then in the app subfolder): rewritten, with an "Adding a deck" how-to.

### Done when
- [x] `/decks/krrik` is pixel-identical to the old `/` at 1440px and 390px (full page), with the same page title.
- [x] `/` lists the decks, and clicking K'rrik's card opens `/decks/krrik`. `/decks/<unknown>` returns 404, and `/decks` redirects to `/`.
- [x] `npm run sync-cards` finds the deck and makes 2 requests, and the card data is unchanged.
- [x] Type check, lint and build pass.

---

## 7. Upgrade to Next.js 16: `chore/upgrade-nextjs-16`
*From the Later list. Clears the last production audit finding (PostCSS inside Next.js).*

### Changes (from the official v16 upgrade guide, checked against this project)
- **Packages:** `next` 15.5.31 → **16.5.3**, `react` / `react-dom` → **19.3.1**, `eslint-config-next` → **16.5.3**, `@types/react` / `@types/react-dom` → latest 19.x. `@eslint/eslintrc` is removed, because nothing uses it any more.
- **`next lint` is removed in v16:**
  - the `lint` script is now `eslint .`
  - `eslint.config.mjs` uses the native flat configs (`eslint-config-next/core-web-vitals` and `/typescript`) instead of `FlatCompat`, and ignores `.next/` and build output
- **Turbopack is the default:** `--turbopack` removed from the `dev` script.
- **`tsconfig.json`:** Next.js itself set `jsx` to `react-jsx` and added `.next/dev/types/**/*.ts` on the first build. Kept, since it would redo them anyway.
- **`AGENTS.md` turned off:** Next.js 16's `next dev` writes `AGENTS.md` (notes for AI coding assistants). Per your decision it isn't committed, and `next.config.ts` sets `agentRules: false` (docs pointer) and `experimental.agentUpgrade: false` (upgrade reminders). Both are needed, and `next dev` no longer creates the file.
- **Not affected here:** async `params` (the deck page already awaits them), default image quality 75 (the only one used), no image query strings, no middleware, webpack config, AMP or runtime config. `devIndicators: false` is still valid.

### Done when
- [x] `npm audit --omit=dev`: **0 vulnerabilities** (was 2).
- [x] `npm run lint` checks all 20 source files with the stricter React Hooks v7 rules active, and passes. Type check and build pass.
- [x] `/` and `/decks/krrik` match the Next.js 15 screenshots at 1440px and 390px: same sizes, under 1% of pixels changed, each by at most 1/255 (rounding noise).
- [x] On `next start`: routes (200 / 200 / 404 / 307), the image optimizer (card and hero 200), click-through and curve all work. 0 Scryfall requests, 0 console errors.

---

## 8. Update Tailwind CSS: `chore/update-tailwind`
*From the Later list. Clears the last development-only audit finding (`tar` inside `@tailwindcss/oxide`).*

### Changes
- `tailwindcss` and `@tailwindcss/postcss` 4.1.12 → **4.3.5**, a minor update within v4 with no migration needed. The ranges are now `^4.3.5`.

### Done when
- [x] `npm audit` (all dependencies) and `npm audit --omit=dev`: **0 vulnerabilities**. `tar` is no longer installed.
- [x] `/` and `/decks/krrik`, full page at 1440px and 390px, built with `next build` and served with `next start`: **pixel-identical** to `main`.
- [x] Generated CSS: 22,839 → 23,064 bytes. The diff is almost all whitespace formatting, plus Tailwind's own base-style tweaks (a longer fallback font list, and the focus ring skipping iframes). Neither applies to this site.
- [x] Type check, lint and build pass.

---

## 9. Rename and new home page: `feat/index-redesign`
*Requested after item 8.*

### Changes
- Site name is now **Evan's Decks' Primers**: home page heading, default tab title, `package.json` name, and the Scryfall User-Agent (now taken from `package.json`). New `content/site.ts` holds the name, description and banner setting.
- **Banner:** 4 slanted, blurred slices with thin seam lines that draw in once on load (none with reduced motion). Each of the first 4 decks fills one slice with its `heroImage`, centred in that slice; slices without a deck yet are grey placeholders labelled "Commander 2", "Commander 3", "Commander 4". Set `site.heroImage` to use a ready-made image instead. Title in Geist bold, the same font as the deck pages.
- **Deck grid:** 3 columns (2 on small tablets, 1 on phones), one cell per deck: commander art, commander name, bracket (5 pips plus "Bracket N"), tags and one-liner. The whole cell links to the primer, with a visible keyboard focus outline.
- `DeckInfo` gains `bracket`, `tags` and `oneLiner`. K'rrik's primer now renders its TAGS line from them, with the same text as before.

### Done when
- [x] `/` at 1440 and 390px: no sideways scroll, 0 console errors; clicking the cell opens `/decks/krrik`. A 3-deck grid checked by copying the cell in the browser.
- [x] `/decks/krrik` text unchanged (TAGS line identical).
- [x] Type check, lint and build pass.

---

## 10. Move the app to the repo root: `chore/move-app-to-root`
*Requested after item 9: the `krrik-primer/` folder held the whole site, not the K'rrik primer, which was confusing.*

### Changes
- Everything in `krrik-primer/` moved up to the repo root (`git mv`, so history follows). Each deck is still its own folder: `content/decks/<slug>/` and `public/decks/<slug>/`.
- The app's README replaces the one-line root README.
- `package.json` name: `evan-deck-primers` → `evans-deck-primers`, to match the wanted Vercel address.
- **Vercel (done in the dashboard, not in code):** Settings → Build and Deployment → Root Directory cleared (was `krrik-primer`). Project renamed to `evans-deck-primers`, and `evans-deck-primers.vercel.app` added under Domains.

### Done when
- [x] Type check, lint and build pass from the repo root; `npm run sync-cards` leaves the card data unchanged.
- [x] Vercel preview passes from the repo root.

---

## 11. Import a deck: `feat/import-deck`
*Requested after item 10, to automate adding decks from Archidekt and Moxfield exports.*

### Changes
- `npm run import-deck -- <slug> <file|->` (`scripts/import-deck.ts`, plain Node like `sync-cards`). Parses Archidekt and Moxfield text exports: quantities with or without `x`, set codes and collector numbers, foil markers, Archidekt categories and colour tags, and section headers (Commander / Deck / Sideboard / Maybeboard).
- Commander from the export (Archidekt `[Commander]` category or a `Commander` header) or `--commander` (repeatable for partners).
- Card names and types from Scryfall (batch lookup, fuzzy fallback for typos and double-faced cards); unknown cards stop the import before any file is written.
- Writes `deck.ts` (cards grouped by type, basics counted in `deckSize`), a starter `primer.tsx`, the commander's art crop as `hero.jpg`, registers the deck, and runs `sync-cards`.

### Done when
- [x] Archidekt-style sample (commander category, maybeboard, foil, tags, snow basics, a double-faced card): correct list, types and deck size. Moxfield-style sample with `--commander`: sideboard left out.
- [x] Misspelled card and missing commander both stop with a clear message and write nothing.
- [x] With two imported test decks: build passes, both primers and the home grid render, banner fills 3 slices. Test decks then removed; card data identical to `main`.
- [x] Type check and lint pass.

---

## 12. Import: unmarked commander: `feat/import-deck-commander-guess`
*Requested after item 11: exports that just list the commander first.*

### Changes
- No `--commander` and nothing in the export marks it: use the first card, or else the last, if it can be a commander (legendary creature, or "can be your commander"). The pick is printed. If neither fits, stop and list the cards that could be the commander.
- `--commander` naming a card that can't normally be a commander: imported, with a note.
- Archidekt category headings ("Burn", "Draw", "Land" ..., optionally with a count like "Draw (16)") now start a main-deck section. Before, every card after a "Commander" heading was taken as a commander. More than 2 commanders now stops with a clear message.
- A heading named "Tokens" is a normal Archidekt category, not a token list: it was skipping 3 real cards of the Flubs deck (96 instead of 99). Cards outside the deck are still caught by Archidekt's `{noDeck}`.
- README: exact steps for copying the list from Archidekt/Moxfield, pasting or using a file, and how the commander is found.

### Done when
- [x] Commander first, commander last (after a blank line), a planeswalker that can be a commander, no candidate at either end (error lists Ayara), Archidekt category, `--commander` override, pasted input, and a real Archidekt export with category headings (Flubs, the Fool + 19 cards): all behave as described. Test decks removed; working tree clean.
- [x] Type check and lint pass.

---

## Later (not yet planned in detail)
- [ ] Use Scryfall's `type_line` for gallery grouping too, so there is one type source.
- [ ] Delete the unused `src/app/scrollIndicator.tsx`. Fix the duplicate `id="cardupgrades"`. Remove the unused `ScryfallCard` import, which item 3 removes anyway.
- [ ] Correct card names to their official spellings: Gray Merchant of Asphodel, Kaya's Ghostform, Y'shtola, Night's Blessed.
- [ ] Tap-to-zoom for cards on touch screens.
- [ ] Tablet (768–1023px): combo cards go 1 per line next to the text in the two-column layout. Consider stacking the text above the cards until `lg:`.
- [x] GitHub repo renamed to `evans-deck-primers` (old URL redirects).
- [x] Replace the one-line root `README.md` (done in item 10).
