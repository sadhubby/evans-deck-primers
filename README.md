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

1. Export the deck as text. On Archidekt: Export → Text (keep the categories, so the commander is marked). On Moxfield: Export → Copy as text.
2. Save it to a file, then run, with the slug you want as the web address:
   ```bash
   npm run import-deck -- atraxa decklist.txt
   ```
   Or run `npm run import-deck -- atraxa -`, paste the list, and press Ctrl+D.
   If the export doesn't mark the commander (Moxfield's usually doesn't), add `--commander "Atraxa, Praetors' Voice"`. Repeat the flag for partners.
3. It looks every card up on Scryfall and then:
   - writes `content/decks/<slug>/deck.ts` with the decklist and card types filled in
   - writes a starter `content/decks/<slug>/primer.tsx`
   - saves the commander's art as `public/decks/<slug>/hero.jpg`
   - adds the deck to `content/decks/index.ts`
   - runs `npm run sync-cards`
   Basic lands are counted in `deckSize` and not listed; sideboard and maybeboard cards are left out. A misspelled card stops the import and is named, so nothing is half-written.
4. Fill in the TODOs in `deck.ts` (title, bracket, tags, one-liner, description), write the primer, check it with `npm run dev`, and commit.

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
