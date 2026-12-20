# Roadmap: fixes and wanted features

The planned work, one branch per item. Background and evidence for each problem are in [FEATURES.md](FEATURES.md) §4.

Status key: `[ ]` not started · `[~]` in progress · `[x]` merged

| # | Item | Branch | Depends on | Status |
|---|---|---|---|---|
| 0 | Upgrade Next.js (Vercel deploys failing) | `fix/upgrade-nextjs` | none | [~] |
| 1 | Always dark (remove light mode) | `fix/always-dark` | none | [~] |
| 2 | Dotted-journal background | `feat/dotted-background` | 1 merged | [ ] |
| 3 | Local card data and images | `feat/local-card-data` | none | [ ] |
| 4 | Gallery rows wrap | `fix/gallery-wrap` | 3 merged | [ ] |
| 5 | Mobile layout | `feat/mobile-layout` | 4 merged | [ ] |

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
`krrik-primer/src/app/globals.css` only:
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
Pure CSS on `body` in `krrik-primer/src/app/globals.css`, with no images, no extra elements and no JavaScript.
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
- [ ] Dots are visible from just below the hero to the bottom of the page, on desktop and on phones.
- [ ] Dots never appear on top of text, card images or panels. Spot-check the gallery, curve and combos by zooming in on screenshots.
- [ ] The dots are subtle: body text contrast is unchanged and the dots don't compete with it. Final opacity is set by eye from screenshots.
- [ ] Scrolling stays smooth, since there are no extra elements or animations.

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

**a) Sync script: `krrik-primer/scripts/sync-cards.ts`** (runs on Node 26 with no extra tooling: `node scripts/sync-cards.ts`)
- **Inputs:**
  - The decklist from `data/cards.ts`.
  - Every `<CardGetter query="…">` name found by scanning `src/**/*.tsx`, so combo and future-build cards are picked up without keeping a second list.
- **Card data:**
  - Look up the unique names with `POST https://api.scryfall.com/cards/collection`, at most 75 per request, which is 2 requests today.
  - For any name that comes back `not_found` (for example the double-faced Starscream, as written), fall back to `GET /cards/named?exact=…`, one request at a time, 100ms apart.
  - If a name is still missing, the script exits with an error that lists it.
- **Headers on every request:** `User-Agent: krrik-primer/<package.json version>` and `Accept: application/json` (or `*/*` for images).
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

**b) Data access: `krrik-primer/lib/cards.ts`** (new, server-side)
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
- [ ] Loading the site makes **0** requests to `api.scryfall.com` and to `cards.scryfall.io`.
- [ ] All 68 gallery cards and all combo and future-build cards show real images, served through `/_next/image` with status 200.
- [ ] The mana curve shows at once (no loading text) with the same numbers as before: 99 cards, 3.19 average CMC, 35 lands, curve 4/10/15/11/11/7/7/1/2, 6.42% for the 8-drop.
- [ ] The gallery groups and orders cards exactly as before.
- [ ] Running `npm run sync-cards` a second time makes 2 requests and downloads 0 images.
- [ ] A misspelled `CardGetter` name makes `npm run build` fail with the clear message.

---

## 4. Gallery rows wrap: `fix/gallery-wrap`
*Start from `main` after item 3 is merged.*

### Problem
Each type is one non-wrapping row (`flex justify-center`). Wide rows are wider than the screen, for example Creature at 1,896px in a 1,280px space. The page root has `overflow-x-hidden`, so the cut-off cards can't be reached.

### Changes
`krrik-primer/src/app/components/cardGallery.tsx` only:
- **Row:** `flex justify-center` becomes `flex flex-wrap justify-center gap-y-6 pl-16`.
- **Card:** replace the conditional `${idx > 0 ? "-ml-16" : ""}` with `-ml-16` on **every** card.
  - Why: with wrapping, the first card of the 2nd and later lines would otherwise get no overlap and stick out. Putting `-ml-16` on every card, balanced by `pl-16` on the row, makes every line start and centre the same way.
- The hover zoom (`hover:scale-125 hover:z-20`) and the 200×280 size stay as they are.

### Done when
- [ ] At 1440px, 1024px and 768px wide, no row's width is greater than its container, and all 68 cards are fully visible.
- [ ] Rows that already fit (Land, Artifact) look the same as before.
- [ ] Hovering a card still lifts it above its neighbours, including across wrapped lines.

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

Not in scope: tap-to-zoom on touch screens. It stays in **Later**.

### Done when
- [ ] At 360px and 390px wide, `document.documentElement.scrollWidth` equals the window width (no sideways overflow), and every card and paragraph is fully visible.
- [ ] Goal paragraphs are at least about 300px wide on a 390px phone.
- [ ] At 768px and 1440px, screenshots match the screenshots taken on `main` before this branch.
- [ ] "PHYREXIAN PERFECTION" fits on screen at 360px.

---

## Later (not yet planned in detail)
- [ ] Upgrade to Next.js 16. The one remaining audit finding (PostCSS, used only at build time inside Next.js) is fixed only there. It's a major version, so it needs its own branch and testing.
- [ ] Multi-deck structure: `/decks/[slug]` routes and per-deck content folders (FEATURES.md §5). Item 3's sync script and `lib/cards.ts` are built so they can take a deck name later.
- [ ] Use Scryfall's `type_line` for gallery grouping too, so there is one type source.
- [ ] Delete the unused `src/app/scrollIndicator.tsx`. Fix the duplicate `id="cardupgrades"`. Remove the unused `ScryfallCard` import, which item 3 removes anyway.
- [ ] Correct card names to their official spellings: Gray Merchant of Asphodel, Kaya's Ghostform, Y'shtola, Night's Blessed.
- [ ] Tap-to-zoom for cards on touch screens.
- [ ] Set real site metadata in `layout.tsx` and replace the boilerplate READMEs.
