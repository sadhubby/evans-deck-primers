# Evan's Deck Primers

A Next.js site of Commander deck primers. The home page (`/`) lists every deck, and each primer lives at `/decks/<slug>`, for example `/decks/krrik`.

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build; fails if a card name isn't synced (see below)
```

## How it's organised

```
content/site.ts           # site name, description, home page banner setting
content/decks/
├── index.ts              # the list of decks (order = order on the home page)
└── krrik/
    ├── deck.ts           # title, commander, hero image, deck size, decklist
    └── primer.tsx        # the primer's sections below the hero
public/decks/krrik/       # that deck's images (hero art, other pictures)
public/cards/             # card images, shared by all decks   ┐ written by
data/generated/cards.json # card details, shared by all decks  ┘ npm run sync-cards
```

The site never calls Scryfall while someone is visiting. Card data and images are fetched once by `npm run sync-cards` and committed to the repo.

## Adding a deck from Archidekt or Moxfield (quickest)

### 1. Copy the decklist as text

- **Archidekt:** open the deck → **Export** → choose **Text**, and keep "Include categories" ticked, so the commander is marked → **Copy**.
- **Moxfield:** open the deck → **More** (or **Export**) → **Export** → **Copy for plain text**, or download the `.txt`.

Either one gives lines like these. Any of these formats works, mixed or not:

```
1x K'rrik, Son of Yawgmoth (c19) 1 [Commander{top}]
1x Sol Ring (cmm) 400 [Ramp]
1 Dark Ritual (STA) 30 *F*
31 Swamp
```

### 2. Give it to the import command

In a terminal, in this folder, pick a **slug**: a short lowercase name that becomes the web address, e.g. `teysa` for `/decks/teysa`. Then choose one way:

**Paste it (easiest):**
```bash
npm run import-deck -- teysa -
```
It says "Paste the decklist…". Paste, press **Enter** so the cursor is on an empty line, then press **Ctrl+D**.

**Or from a file:** save the list as a text file anywhere, e.g. `~/Downloads/teysa.txt`, then:
```bash
npm run import-deck -- teysa ~/Downloads/teysa.txt
```
Keep the file outside this folder, so it isn't committed by accident.

### 3. How it finds the commander

In this order:
1. `--commander "Card Name"`, if you give it. It always wins. Repeat it for partners:
   `npm run import-deck -- tymna-thrasios - --commander "Tymna the Weaver" --commander "Thrasios, Triton Hero"`
2. The export marks it: Archidekt's `[Commander]` category, or a `Commander` heading line above it.
3. Neither: it uses the **first card** in the list, or else the **last** one, if that card can be a commander (a legendary creature, or a card that says "can be your commander"). It prints which card it picked, so check that line.
4. Still none: it stops and lists the cards in your list that could be the commander, with the exact command to rerun.

### 4. What it does

It looks every card up on Scryfall, then:
- writes `content/decks/<slug>/deck.ts` with the decklist and each card's type filled in
- writes a starter `content/decks/<slug>/primer.tsx` (introduction, commander card, decklist, mana curve)
- saves the commander's art as `public/decks/<slug>/hero.jpg`, which shows on the home page and in the banner
- adds the deck to `content/decks/index.ts`
- runs `npm run sync-cards` to download the card images

Basic lands (snow-covered included) are counted in `deckSize`, not listed. Sideboard and maybeboard cards are left out.

It stops before writing anything if:
- a card name is misspelled (it names the card)
- the slug is taken
- the commander can't be found

Lines that aren't cards, such as a deck name, are skipped and listed at the end.

### 5. Finish it

1. Fill in the TODOs it prints, in `deck.ts`: `title`, `bracket`, `tags`, `oneLiner`, `description`.
2. Write the primer in `primer.tsx`.
3. Run `npm run dev` and check http://localhost:3000 and `/decks/<slug>`.
4. Commit everything, including `data/generated/`, `public/cards/` and `public/decks/<slug>/`.

To start over, delete `content/decks/<slug>/` and `public/decks/<slug>/`, remove its two lines from `content/decks/index.ts`, and run the import again.

## Adding a deck by hand

1. **Make the folder.** Copy `content/decks/krrik/` to `content/decks/<slug>/`. The slug becomes the URL, so use lowercase letters, digits and dashes, for example `atraxa`.
2. **Edit `deck.ts`:**
   - `slug`: the same name as the folder.
   - `commander`, `title`, `byline`, `metaTitle`, `description`.
   - `heroImage`: put the art in `public/decks/<slug>/` and use `/decks/<slug>/hero.webp` (any image type works).
   - `bracket` (1–5), `tags` and `oneLiner`: shown in the deck's cell on the home page.
   - `deckSize`: 99 for Commander. Cards not listed are counted as basic lands in the mana curve.
   - `cards`: every card except the commander and basic lands. `type` is the gallery group it appears under.
3. **Rewrite `primer.tsx`** with the new primer's sections. It works the same way as K'rrik's: plain JSX with `<CardGetter query="Card Name" />` for card images, `<CardGallery deck={deck} />` for the decklist, and `<ManaCurve … />` for the curve.
4. **Register it** in `content/decks/index.ts`: import its `deck` and `Primer`, and add `{ ...deck, Primer }` to the `decks` list.
5. **Fetch its cards:** run `npm run sync-cards`. It reads every deck and every `<CardGetter>`, and downloads only images it doesn't have yet.
6. **Check it:** run `npm run build`, open `/` and `/decks/<slug>`, then commit everything, including `data/generated/` and `public/cards/`.

## Home page banner

The banner has four slanted, blurred slices: the first four decks' `heroImage`s, in the order of `content/decks/index.ts`. Until there are four decks, the empty slices are grey placeholders. To use your own picture instead, put it in `public/` and set `heroImage` in `content/site.ts`, for example `"/home-hero.webp"`. A wide image (about 2400 × 1300) works best; the title sits over its lower left.

If a commander sits awkwardly in its slanted slice, set `bannerFocus` in that deck's `deck.ts`. It picks which part of the art the slice shows, as `"x% y%"`: `"50% 50%"` is the centre (the default), and a lower x shows more of the art's left side, which moves the subject right. Flubs uses `"18% 30%"`.

## Changing a deck

Edit its `deck.ts` card list or a `<CardGetter>`, then run `npm run sync-cards` and commit the result. After removing cards, `npm run sync-cards -- --prune` deletes images that no deck uses any more.

If you misspell a card name, `npm run build` stops with `Card "…" is not in data/generated/cards.json`. Fix the spelling and run `npm run sync-cards` again.
