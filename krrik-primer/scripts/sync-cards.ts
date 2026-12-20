// Fetches card data and images from Scryfall once, and saves them into the repo:
//   data/generated/cards.json   card details used by the site
//   public/cards/<id>.jpg       card images, served and optimized by Next.js
// Visitors then never contact Scryfall.
//
// Run it whenever a deck.ts card list or a <CardGetter query="..."> changes:
//   npm run sync-cards            fetch data, download missing images
//   npm run sync-cards -- --prune also delete images no card uses any more
//
// Runs directly on Node (>= 22.18 / 23.6, which strip TypeScript types); no build step.

import { readFile, writeFile, readdir, mkdir, access, unlink } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { pathToFileURL } from "node:url";
import { normalizeCardName } from "../lib/cardName.ts";
import type { DeckInfo } from "../lib/decks.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_JSON = join(ROOT, "data/generated/cards.json");
const IMG_DIR = join(ROOT, "public/cards");
const SRC_DIRS = [join(ROOT, "src"), join(ROOT, "content")];
const DECKS_DIR = join(ROOT, "content/decks");

const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));
// Scryfall requires a descriptive User-Agent and an Accept header on every request.
const HEADERS = { "User-Agent": `krrik-primer/${pkg.version}`, Accept: "application/json" };
const DELAY_MS = 100; // Scryfall asks for 50-100 ms between requests
const COLLECTION_LIMIT = 75; // max identifiers per /cards/collection request

const prune = process.argv.includes("--prune");
let requests = 0;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---- Scryfall's response shape (only the fields we read) ----
interface ScryfallFace {
  name: string;
  mana_cost?: string;
  image_uris?: { normal: string };
}
interface ScryfallCard {
  id: string;
  name: string;
  cmc: number;
  type_line: string;
  mana_cost?: string;
  scryfall_uri: string;
  image_uris?: { normal: string };
  card_faces?: ScryfallFace[];
}

// ---- What we save ----
export interface StoredCard {
  id: string;
  name: string;
  cmc: number;
  typeLine: string;
  manaCost: string;
  scryfallUri: string;
  image: string; // path under /public
  imageWidth: number;
  imageHeight: number;
}

// 1. Collect every card name the site uses: every deck's list, plus every <CardGetter query="...">.
async function loadDecks(): Promise<DeckInfo[]> {
  const decks: DeckInfo[] = [];
  for (const entry of await readdir(DECKS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = join(DECKS_DIR, entry.name, "deck.ts");
    if (!(await access(file).then(() => true, () => false))) continue;
    const mod = (await import(pathToFileURL(file).href)) as { deck: DeckInfo };
    decks.push(mod.deck);
  }
  return decks;
}

async function findCardGetterNames(dir: string): Promise<string[]> {
  const names: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) names.push(...(await findCardGetterNames(path)));
    else if (entry.name.endsWith(".tsx")) {
      const text = await readFile(path, "utf8");
      for (const m of text.matchAll(/<CardGetter\b[^>]*?\bquery="([^"]+)"/g)) names.push(m[1]);
    }
  }
  return names;
}

const decks = await loadDecks();
const getterNames = (await Promise.all(SRC_DIRS.map(findCardGetterNames))).flat();
const requested = [...decks.flatMap((d) => d.cards.map((c) => c.scryfallQuery)), ...getterNames];
// Unique by normalized name, keeping the first spelling seen.
const unique = new Map<string, string>();
for (const n of requested) if (!unique.has(normalizeCardName(n))) unique.set(normalizeCardName(n), n);
console.log(`${decks.length} deck(s): ${decks.map((d) => d.slug).join(", ")}`);
console.log(`${requested.length} card references, ${unique.size} unique cards`);

// 2. Resolve names with as few requests as possible.
async function scryfall(url: string, init?: RequestInit): Promise<Response> {
  if (requests > 0) await sleep(DELAY_MS);
  requests++;
  return fetch(url, { ...init, headers: { ...HEADERS, ...(init?.headers ?? {}) } });
}

function keysFor(card: ScryfallCard): string[] {
  // A double-faced card can be found by its full name or by its front face's name.
  const keys = [normalizeCardName(card.name)];
  if (card.card_faces?.[0]) keys.push(normalizeCardName(card.card_faces[0].name));
  return keys;
}

const found = new Map<string, ScryfallCard>(); // normalized requested name -> card
const names = [...unique.values()];
for (let i = 0; i < names.length; i += COLLECTION_LIMIT) {
  const batch = names.slice(i, i + COLLECTION_LIMIT);
  const res = await scryfall("https://api.scryfall.com/cards/collection", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifiers: batch.map((name) => ({ name })) }),
  });
  if (!res.ok) throw new Error(`Scryfall /cards/collection failed: HTTP ${res.status} ${await res.text()}`);
  const body = (await res.json()) as { data: ScryfallCard[] };
  for (const card of body.data) {
    for (const key of keysFor(card)) if (unique.has(key)) found.set(key, card);
  }
}

// Anything the batch lookup didn't match (for example a double-faced card written as "A // B")
// gets one exact-name lookup each.
const missing: string[] = [];
for (const [key, name] of unique) {
  if (found.has(key)) continue;
  const res = await scryfall(`https://api.scryfall.com/cards/named?exact=${encodeURIComponent(name)}`);
  if (res.ok) found.set(key, (await res.json()) as ScryfallCard);
  else missing.push(name);
}
if (missing.length) {
  console.error(`\nScryfall could not find ${missing.length} card(s). Check the spelling:`);
  for (const n of missing) console.error(`  - ${n}`);
  process.exit(1);
}

// 3. Download images we don't have yet.
await mkdir(IMG_DIR, { recursive: true });
const exists = (p: string) => access(p).then(() => true, () => false);
let downloaded = 0;
const stored: Record<string, StoredCard> = {};
const lookup: Record<string, string> = {};

for (const [key, card] of [...found.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  const imageUrl = card.image_uris?.normal ?? card.card_faces?.[0]?.image_uris?.normal;
  if (!imageUrl) throw new Error(`No image for ${card.name}`);
  const file = join(IMG_DIR, `${card.id}.jpg`);
  if (!(await exists(file))) {
    const res = await scryfall(imageUrl, { headers: { Accept: "image/*" } });
    if (!res.ok) throw new Error(`Image download failed for ${card.name}: HTTP ${res.status}`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
    downloaded++;
  }
  stored[card.id] = {
    id: card.id,
    name: card.name,
    cmc: card.cmc,
    typeLine: card.type_line,
    manaCost: card.mana_cost ?? card.card_faces?.[0]?.mana_cost ?? "",
    scryfallUri: card.scryfall_uri,
    image: `/cards/${card.id}.jpg`,
    imageWidth: 488, // Scryfall "normal" size
    imageHeight: 680,
  };
  lookup[key] = card.id;
  for (const k of keysFor(card)) lookup[k] ??= card.id; // also findable by its official name
}

// 4. Write the JSON in a stable order, so git diffs only show real changes.
const sortKeys = <T,>(o: Record<string, T>) =>
  Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
await mkdir(dirname(OUT_JSON), { recursive: true });
await writeFile(
  OUT_JSON,
  JSON.stringify({ note: "Generated by npm run sync-cards. Do not edit by hand.", lookup: sortKeys(lookup), cards: sortKeys(stored) }, null, 2) + "\n",
);

// 5. Optionally remove images no card uses any more.
let pruned = 0;
if (prune) {
  const used = new Set(Object.keys(stored).map((id) => `${id}.jpg`));
  for (const f of await readdir(IMG_DIR)) {
    if (f.endsWith(".jpg") && !used.has(f)) {
      await unlink(join(IMG_DIR, f));
      pruned++;
    }
  }
}

console.log(
  `Done: ${Object.keys(stored).length} cards, ${requests} Scryfall request(s), ` +
    `${downloaded} image(s) downloaded` + (prune ? `, ${pruned} unused image(s) removed` : "") + ".",
);
