# Features & Architecture Review

A review of the K'rrik primer site as it stands (v0.1.1). It lists what the site does today, what is tied to the K'rrik deck, and what would need to change to host several deck primers in this one repository. The UI is kept as is.

**How this was checked (second pass, 2026-12-20):** code read in full; `tsc --noEmit` (passes) and `next lint` (1 warning); the site run locally with `next dev` and loaded in headless Chromium at desktop (1440×900) and phone (390×844) sizes, in light and dark mode, recording every Scryfall request, console errors and layout measurements. Findings marked **[verified]** were seen in the running site; the rest come from reading the code.

---

## 1. Stack

| Piece | Version / detail |
|---|---|
| Framework | Next.js 15.4 (App Router, Turbopack in dev) |
| UI | React 19.1, Tailwind CSS v4 |
| Language | TypeScript 5 |
| Card data source | [Scryfall API](https://scryfall.com/docs/api), called from the browser |
| Images | `next/image`, remote host `cards.scryfall.io` allowed in [next.config.ts](krrik-primer/next.config.ts) |
| Fonts | Geist / Geist Mono via `next/font`, Bebas Neue via a Google Fonts CSS import |

The app lives in the `krrik-primer/` subfolder. The repo root holds only this file and a one-line `README.md`.

```
krrik-primer/
├── data/cards.ts                  # the decklist (68 cards, no basics, no commander)
├── lib/scryfall.ts                # fetch helper + type classifier, used by ManaCurve only
├── public/                        # krrik.webp (hero), post.jpg (Why K'rrik image), Next.js starter svgs
└── src/app/
    ├── layout.tsx                 # root layout, fonts, default metadata
    ├── page.tsx                   # the entire primer (all text and sections)
    ├── globals.css                # theme variables, dark background
    ├── scrollIndicator.tsx        # unused duplicate (see issues)
    └── components/
        ├── cardGallery.tsx
        ├── cardGetter.tsx
        ├── manaCurve.tsx
        └── scrollIndicator.tsx
```

---

## 2. Feature inventory

### 2.1 Page sections ([page.tsx](krrik-primer/src/app/page.tsx))

A single long page. Every section's text is written straight into the JSX.

| # | Section (`id`) | What it shows | Dynamic? |
|---|---|---|---|
| 1 | `hero` | Full-screen commander art (`/krrik.webp`) with gradient, title "PHYREXIAN PERFECTION", byline, scroll indicator | Scroll indicator only |
| 2 | `Introduction` | Deck intro paragraph, then a tags line (Bracket 3, cEDH, Budget, Self-Damage, Life Gain) | No |
| 3 | `WhyK'rrik` | Personal write-up, quote, side image (`/post.jpg`) | No |
| 4 | `gameplan` | Two columns: "Goal of the Deck" and "Goal in Pods" | No |
| 5 | `deck` | **Card Gallery**: the whole decklist grouped by type | Yes, Scryfall |
| 6 | `curve` | **Mana Curve** chart, stats and on-curve odds | Yes, Scryfall |
| 7 | `setupscombosstrats` | 5 blocks, each pairing a paragraph with a row of card images (**CardGetter**) | Yes, Scryfall |
| 8 | `cardupgrades` | Placeholder text ("to be filled") | No |
| 9 | `cardupgrades` (duplicate id) | "Future Builds": 4 commander cards, shown at `scale-150` | Yes, Scryfall |

### 2.2 Components

#### `ScrollIndicator` ([components/scrollIndicator.tsx](krrik-primer/src/app/components/scrollIndicator.tsx))
- Client component. Shows "Start reading below" and a bouncing arrow 2 seconds after load.
- Hides for good on the first scroll.
- Not tied to any deck, so it can be reused as is.

#### `CardGallery` ([components/cardGallery.tsx](krrik-primer/src/app/components/cardGallery.tsx))
- Client component. Imports `cardData` directly from `data/cards.ts`.
- Fetches every card with `GET /cards/named?exact=…`, one request per card, all at once (`Promise.all`).
- Handles double-faced cards by falling back to `card_faces[0].image_uris`.
- Groups cards by the **hand-written** `type` field in `cards.ts`, not by Scryfall's type line.
- Shows cards as an overlapping fan (`-ml-16`). Hovering zooms a card (`scale-125`), and clicking opens its Scryfall page.
- If a fetch or image fails, it shows a grey placeholder with the card name. One bad card does not break the gallery.

#### `CardGetter` ([components/cardGetter.tsx](krrik-primer/src/app/components/cardGetter.tsx))
- Client component. Props: `query` (exact card name) and an optional `linkOverride` (custom link target, added in `6b86dad`).
- Fetches one card, shows a 200×280 image with hover zoom, and links to Scryfall or to the override.
- Shows "Loading …" text while fetching and a grey placeholder on error.
- Not tied to any deck, so it can be reused as is.

#### `ManaCurve` ([components/manaCurve.tsx](krrik-primer/src/app/components/manaCurve.tsx))
- Client component. Imports `cardData` directly and fetches each card through `lib/scryfall.ts` (`?fuzzy=` lookup).
- **Bar chart** of card count by CMC. Each bar has a tooltip listing the cards, and clicking a bar selects that CMC. The highest CMC is selected by default.
- **On-curve chance**: a hypergeometric probability of having at least *N* lands by turn *N*, with draws = 7 + (N − 1), so it assumes you are on the draw. Mana rocks are not counted as sources.
- **Stat tiles**: total cards, average CMC (non-basic cards only), total lands.
- **Type distribution** tiles, using `determineCardType()` on Scryfall's type line.
- **Basic land inference**: `DECK_SIZE = 99`. Anything not in `cards.ts` is assumed to be a basic land: 99 − 68 = **31 inferred Swamps**, plus the 4 listed non-basic lands = **35 lands**. **[verified]** The running site shows: 99 total cards, average CMC 3.19, 35 lands, curve 0:4 · 1:10 · 2:15 · 3:11 · 4:11 · 5:7 · 6:7 · 7:1 · 8:2, and 6.42% for the default 8-drop.
- If **any** card fetch fails, the whole component shows "Error loading mana curve data", because `Promise.all` rejects.

#### `lib/scryfall.ts` ([lib/scryfall.ts](krrik-primer/lib/scryfall.ts))
- `fetchCardDetails(card)` returns `{ id, name, cmc, type_line, colors, color_identity, mana_cost }`.
- `determineCardType(typeLine)` returns the first match in this order: Creature, Instant, Sorcery, Enchantment, Artifact, Planeswalker, Land, Other. An artifact creature counts as a Creature.

### 2.3 Data model ([data/cards.ts](krrik-primer/data/cards.ts))

```ts
export interface Card { scryfallQuery: string; type: string; }
export const cardData = [ { id: 1, scryfallQuery: "Bolas's Citadel", type: "Artifact" }, ... ];
```

- 68 entries: 18 Creature, 15 Instant, 12 Sorcery, 10 Enchantment, 9 Artifact, 4 Land. (The first review said 69 because its count also matched the `scryfallQuery` line in the interface.)
- The commander and the basic lands are **not** listed. The mana curve fills in the basics.
- `id` is not part of the `Card` interface, and `cardData` is not typed as `Card[]`.

### 2.4 Global styling ([globals.css](krrik-primer/src/app/globals.css))
- Dark background `#0A0A0A` under `prefers-color-scheme: dark`. In light mode the background is white, while sections assume white text.
- Accent purple `#4B0082` (selected mana-curve bar). Panels use `#2D2D2D` / `#3D3D3D`.
- A `--font-title` (Bebas Neue) variable is defined, but no class uses it.

---

## 3. What is tied to K'rrik

To host more decks, each of these needs to come from per-deck data instead of being hard-coded:

| Where | What is hard-coded |
|---|---|
| `page.tsx` metadata | `"K'rrik Primer by: moonberry"` |
| `layout.tsx` metadata | Still the starter default, `"Create Next App"` (overridden by the page) |
| Hero | Image `/krrik.webp`, title, byline |
| Introduction / tags | All text, tag list |
| Why / Goals sections | All text, image `/post.jpg`, section headings ("WHY K'RRIK?") |
| Setups & Combos | 5 blocks of text, each with its own list of card names |
| Upgrades / Future builds | Text and card list |
| `CardGallery`, `ManaCurve` | Both `import { cardData }` directly, so they can only ever show this one list |
| `ManaCurve` | `DECK_SIZE = 99` (Commander only) and the "missing cards are Swamps" assumption (mono-black only) |
| `public/` | Deck images sit loose at the root with no per-deck folder |

The parts that work for any deck: `ScrollIndicator`, `CardGetter`, the Scryfall helpers, the hypergeometric math, and the section layouts and styling.

---

## 4. Issues found during review

Ordered roughly by how much they matter. No fixes have been applied.

### 4.1 Card images fail through `next/image` (Scryfall rejects the request) **[verified]**
While the site ran locally, **every card image loaded through `next/image` failed**. The dev server logged `upstream image response failed for https://cards.scryfall.io/... 400` for each card.

- **Cause:** Next.js's image optimizer downloads the remote image on the server using Node's built-in `fetch` with no headers, so the User-Agent is the library default. Scryfall now rejects that with `400 {"rule": "generic_user_agent", "details": "Your User-Agent string is currently a default value supplied by your HTTP library..."}`. The same image URL returns 200 from a browser, from curl, and from Node `fetch` with a custom User-Agent. Only the optimizer's request fails.
- **What visitors see:**
  - **Gallery:** every card turns into a grey box with the card name, because its `onError` swaps in the placeholder.
  - **Combos / Future Builds (`CardGetter`):** a browser broken-image icon with the alt text. `CardGetter` has no image `onError` fallback.
- **Production:** not checked, because I don't know the deployed URL. On Vercel, image optimization runs on Vercel's own service, which may send a different User-Agent. Open the live site and look at the gallery to confirm.
- **Likely fix:** serve Scryfall images directly, skipping the optimizer. Add the `unoptimized` prop to the card `<Image>`s, or set a custom `loader` that returns the original URL. Scryfall's images are already sized JPGs on a CDN, so little is lost.

### 4.2 Too many Scryfall requests on every visit **[verified]**
- One cold page load sent **161 requests** to `api.scryfall.com` from the browser in **4.9 seconds**, about 33 per second. Scryfall asks for at most ~10 per second ([rate limits](https://scryfall.com/docs/api/rate-limits)).
- The 161 requests break down as 68 (gallery) + 68 (mana curve, the same cards again) + 25 (`CardGetter`s).
- They all succeeded on the first load. After two more test loads within a couple of minutes, three `CardGetter` cards (Gray Merchant of Asphodel, Power Word Kill, Kaya's Ghostform) showed the "failed to load" placeholder. Those names had loaded fine the first time, so this was most likely rate limiting. During the first review, direct API checks were rate-limited (HTTP 429) after a few dozen sequential calls.
- **Effect:** a few visitors at once, or one visitor refreshing, can trigger 429s. The gallery degrades card by card, but **one failed request makes the whole mana curve show "Error loading mana curve data"**, because it uses `Promise.all`. Every deck you add multiplies the requests.

### 4.3 Gallery rows are wider than the screen and get clipped **[verified]**
> **Correction (after roadmap item 3):** these widths were measured while card images were failing and the gallery showed fixed-size placeholder boxes. With real images, a row that doesn't fit makes its cards **shrink** instead (Creature cards are 132px wide at 1440px), so nothing is clipped on desktop. ROADMAP.md item 4 has the corrected measurements and the fix.

- Each type's cards sit in one non-wrapping row (`flex justify-center`, `-ml-16` overlap). Measured widths at desktop 1440px, inside a 1,280px area:

  | Row | Cards | Row width |
  |---|---|---|
  | Creature | 18 | 1,896px |
  | Instant | 15 | 1,692px |
  | Sorcery | 12 | 1,488px |
  | Enchantment | 10 | 1,352px |
  | Artifact | 9 | 1,284px |

- A centred row that overflows spills off **both** edges, and the page root has `overflow-x-hidden`. So the first and last few cards of the wider rows are cut off and can't be scrolled to. In the screenshot the first Creature and the first Instant are cut off at the left edge.
- **Phone (390px):** each row has 230px but needs 419–1,371px, so only about 3 cards per type are visible.
- Future Builds (`scale-150`) is also wider than the page: 1,728px on a 1,440px page.
- You said the UI is fine as is. This is about cards being unreachable rather than about style. A one-line fix such as `flex-wrap` or `overflow-x-auto` on the row would keep the look.

### 4.4 Light mode hides text **[verified]**
The dark background only applies under `prefers-color-scheme: dark`. In light mode the page is white, while the gallery type headings, the mana-curve labels and parts of the hero use `text-white`, so they disappear. Either always use the dark background, or drop the media query.

### 4.5 Two fetch paths and two type sources (code)
- The gallery and `CardGetter` use `?exact=`, while the mana curve uses `?fuzzy=` (via `lib/scryfall.ts`).
- The gallery groups by the hand-typed `type` in `cards.ts`, while the curve uses Scryfall's `type_line`. They agree today (both show 9/18/15/10/12/4), but can drift apart, for example with artifact creatures or a typo in `type`.

### 4.6 Card names (corrected from the first review) **[verified]**
All names currently resolve. Scryfall's lookup accepts minor differences in punctuation, and no gallery card failed on the first load. For tidiness, a few names still differ from the official Oracle names:
- `"Gray, Merchant of Asphodel"` should be *Gray Merchant of Asphodel*.
- `"Kaya's Ghost Form"` should be *Kaya's Ghostform*.
- `"Yshtola, Night's Blessed"` should be *Y'shtola, Night's Blessed*.

### 4.7 Code hygiene
- **Unused duplicate:** `src/app/scrollIndicator.tsx` is an unused copy of the component and lacks `'use client'`. Delete it.
- **Duplicate section id [verified]:** both "Card Upgrades" and "Future Builds" use `id="cardupgrades"`, which breaks anchor links.
- **Lint warning [verified]:** `ScryfallCard` is imported but unused in `manaCurve.tsx`.
- **Types:** the `Card` interface has no `id`, and `cardData` is untyped. `ScryfallCard` is declared three separate times (gallery, getter, lib).
- **Small things:** there is a typo `md:justify-ceter` in Future Builds. `console.log` runs for every API response in the gallery. Both READMEs are still boilerplate, and the Next.js starter SVGs in `public/` are unused.

### 4.8 Local environment note **[verified]**
`next lint` warns: *"Found multiple lockfiles. Selecting /home/evandg/package-lock.json."* A stray `package-lock.json` in your home folder makes Next.js treat your home folder as the workspace root. This affects your machine only, not the repo. Deleting that stray file, or setting `outputFileTracingRoot` in `next.config.ts`, silences it.

---

## 5. Path to a multi-deck site (no UI changes)

A suggested shape, kept small enough to grow into:

**Routes**
- `/` lists the decks, using the existing card/hero styling.
- `/decks/[slug]` is today's page, made generic. `generateStaticParams()` builds one static page per deck.

**Content per deck**
```
content/decks/krrik/
├── deck.ts        # meta + decklist
└── primer.tsx     # (or .mdx) the long-form sections
public/decks/krrik/hero.webp, post.jpg
```

```ts
// deck.ts (sketch)
export const deck: Deck = {
  slug: "krrik",
  commander: "K'rrik, Son of Yawgmoth",
  title: "PHYREXIAN PERFECTION",
  byline: "A primer for K'rrik Son of Yawgmoth, by: moonberry",
  tags: ["Bracket 3", "cEDH", "Budget", "Self-Damage", "Life Gain"],
  format: { deckSize: 99, basics: { Swamp: 30 } },   // explicit instead of inferred
  heroImage: "/decks/krrik/hero.webp",
  cards: [ { name: "Bolas's Citadel" }, ... ],         // type comes from Scryfall
};
```

**Component changes (behaviour only)**
- `CardGallery` and `ManaCurve` take `cards` (and `deckSize` / `basics`) as props instead of importing `cardData`.
- Replace `DECK_SIZE` and the Swamp inference with the deck's `format`. For multicolour decks, list basics explicitly.
- Use one card type (`ScryfallCard`) and one fetch helper in `lib/scryfall.ts`.

**Fetch once, at build time** (this fixes 4.2 and 4.5, and makes 4.1 easy to handle in one place)
- Resolve each deck's cards on the server with Scryfall's `POST /cards/collection` (up to 75 cards per request), so a deck takes 1–2 requests instead of ~160.
- Pass the resolved data (name, image, cmc, type_line, scryfall_uri) down to the client components. The gallery and curve then share one result, and visitors never call Scryfall themselves.
- `CardGetter` can read from the same resolved map, with a single-card fetch as a fallback.

**Optional checks**
- A small script (`npm run check-cards`) that runs a deck through `/cards/collection` and lists `not_found` names. It would catch name typos before they reach the site.
