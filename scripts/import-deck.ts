// Turns an Archidekt or Moxfield text export into a new deck on the site.
//
//   npm run import-deck -- <slug> <export.txt>
//   npm run import-deck -- <slug> -                  (paste the list, then press Ctrl+D)
//
// Options:
//   --commander "Name"   who the commander is (repeat for partners). Without it: the export's
//                        [Commander] category or "Commander" heading, else the first or last
//                        card if it can be a commander.
//   --no-sync            skip running npm run sync-cards at the end
//
// It creates content/decks/<slug>/deck.ts (decklist with card types from Scryfall) and a starter
// primer.tsx, downloads the commander's art to public/decks/<slug>/hero.jpg, adds the deck to
// content/decks/index.ts, then runs npm run sync-cards. Afterwards, fill in the TODOs it lists.
//
// Runs directly on Node (>= 22.18 / 23.6, which strip TypeScript types); no build step.

import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { normalizeCardName } from "../lib/cardName.ts";
import { determineCardType } from "../lib/cardType.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));
// Scryfall requires a descriptive User-Agent and an Accept header on every request.
const HEADERS = { "User-Agent": `${pkg.name}/${pkg.version}`, Accept: "application/json" };
const DELAY_MS = 100;
const COLLECTION_LIMIT = 75;

// Gallery groups appear in this order; within a group, cards keep the export's order.
const TYPE_ORDER = ["Creature", "Instant", "Sorcery", "Artifact", "Enchantment", "Planeswalker", "Land", "Other"];
const BASICS = new Set(["plains", "island", "swamp", "mountain", "forest", "wastes"]);

function fail(message: string): never {
  console.error(`\n${message}`);
  process.exit(1);
}

// ---- 1. Arguments ----
const args = process.argv.slice(2);
const commanderFlags: string[] = [];
const positional: string[] = [];
let sync = true;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--commander") commanderFlags.push(args[++i] ?? fail("--commander needs a card name."));
  else if (args[i] === "--no-sync") sync = false;
  else positional.push(args[i]);
}
const [slug, source] = positional;
if (!slug || !source) {
  fail(
    "Usage: npm run import-deck -- <slug> <export.txt>\n" +
      "       npm run import-deck -- <slug> -    (paste the list, then Ctrl+D)\n" +
      'Options: --commander "Name" (repeat for partners), --no-sync',
  );
}
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  fail(`"${slug}" can't be a slug: use lowercase letters, digits and dashes, e.g. "atraxa" or "atraxa-superfriends".`);
}
const deckDir = join(ROOT, "content/decks", slug);
const exists = (p: string) => access(p).then(() => true, () => false);
if (await exists(deckDir)) fail(`content/decks/${slug}/ already exists. Pick another slug or delete that folder first.`);

const text = source === "-" ? await readStdin() : await readFile(source, "utf8").catch(() => fail(`Can't read ${source}.`));

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) console.log("Paste the decklist, then press Ctrl+D on a new line:");
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

// ---- 2. Parse the export ----
// Handles lines like:
//   1 Sol Ring                                      plain
//   1 Sol Ring (CMM) 400 *F*                         Moxfield
//   1x Sol Ring (cmm) 400 [Ramp] ^Have,#37d67a^      Archidekt
//   1x K'rrik, Son of Yawgmoth (c19) 1 [Commander{top}]
// and headings: "Commander", "Sideboard", "Maybeboard" are special; any other heading
// (Archidekt's "Draw", "Ramp", "Land" ... or "Deck") starts a normal main-deck section.
interface Line { qty: number; name: string; commander: boolean }

const lines: Line[] = [];
type Section = "main" | "commander" | "excluded";
let section: Section = "main";

for (const raw of text.split(/\r?\n/)) {
  const line = raw.trim();
  if (!line || line.startsWith("//") || line.startsWith("#")) continue;

  const m = line.match(/^(\d+)\s*x?\s+(.+)$/i);
  if (!m) {
    // A heading. Archidekt puts its category names ("Draw", "Ramp", "Tokens" ...) above each group,
    // sometimes with a count, e.g. "Draw (16)". Anything not listed here is such a category: main deck.
    const header = line.replace(/\s*\(\d+\)\s*$/, "").replace(/[:\s]+$/, "").toLowerCase();
    if (/^commanders?$/.test(header)) section = "commander";
    else if (/^(sideboard|maybeboard|maybe|considering|companion|about)$/.test(header) || header.startsWith("name ")) section = "excluded";
    else section = "main"; // cards outside the deck are still caught by Archidekt's {noDeck} below
    continue;
  }
  if (section === "excluded") continue;

  let rest = m[2];
  // Archidekt categories: [Ramp], [Commander{top}], [Maybeboard{noDeck}{noPrice}]
  const category = rest.match(/\[([^\]]*)\]/)?.[1] ?? "";
  if (/\{noDeck\}/i.test(category) || /^(maybeboard|sideboard)/i.test(category)) continue;
  rest = rest
    .replace(/\[[^\]]*\]/g, "")   // categories
    .replace(/\^[^^]*\^/g, "")    // Archidekt colour tags
    .replace(/\*[A-Z]+\*/gi, "")  // foil / etched markers
    .replace(/\s+\([A-Za-z0-9]{2,6}\)(\s+\S+)?\s*$/, "") // (SET) collector number
    .trim();
  lines.push({
    qty: Number(m[1]),
    name: rest,
    commander: section === "commander" || /(^|,)\s*commander/i.test(category),
  });
}

if (lines.length === 0) fail("No cards found. Each line should look like \"1 Sol Ring\" or \"1x Sol Ring (cmm) 400\".");

// --commander overrides whatever the export says.
if (commanderFlags.length) {
  const wanted = new Set(commanderFlags.map(normalizeCardName));
  for (const l of lines) l.commander = wanted.has(normalizeCardName(l.name));
  const missing = commanderFlags.filter((c) => !lines.some((l) => normalizeCardName(l.name) === normalizeCardName(c)));
  // A commander not in the list (some exports leave it out) is still the commander.
  for (const name of missing) lines.push({ qty: 1, name, commander: true });
}

const isBasic = (name: string) => BASICS.has(normalizeCardName(name.replace(/^snow-covered\s+/i, "")));

// ---- 3. Look the cards up on Scryfall (official names, types, commander art) ----
interface ScryfallCard {
  name: string;
  type_line: string;
  oracle_text?: string;
  card_faces?: { name: string; oracle_text?: string; image_uris?: { art_crop: string } }[];
  image_uris?: { art_crop: string };
}
let requests = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function scryfall(url: string, init?: RequestInit): Promise<Response> {
  if (requests++ > 0) await sleep(DELAY_MS);
  return fetch(url, { ...init, headers: { ...HEADERS, ...(init?.headers ?? {}) } });
}

const wanted = lines.filter((l) => !isBasic(l.name));
const found = new Map<string, ScryfallCard>();
for (let i = 0; i < wanted.length; i += COLLECTION_LIMIT) {
  const batch = wanted.slice(i, i + COLLECTION_LIMIT);
  const res = await scryfall("https://api.scryfall.com/cards/collection", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifiers: batch.map((l) => ({ name: l.name })) }),
  });
  if (!res.ok) fail(`Scryfall /cards/collection failed: HTTP ${res.status} ${await res.text()}`);
  for (const card of ((await res.json()) as { data: ScryfallCard[] }).data) {
    found.set(normalizeCardName(card.name), card);
    if (card.card_faces?.[0]) found.set(normalizeCardName(card.card_faces[0].name), card);
  }
}
// Anything not matched exactly (a typo, or "A // B" spelled differently) gets one fuzzy lookup.
const notFound: string[] = [];
for (const l of wanted) {
  const key = normalizeCardName(l.name);
  if (found.has(key)) continue;
  const res = await scryfall(`https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(l.name)}`);
  if (res.ok) {
    const card = (await res.json()) as ScryfallCard;
    if (normalizeCardName(card.name) !== key) console.log(`  "${l.name}" → ${card.name}`);
    found.set(key, card);
  } else notFound.push(l.name);
}
if (notFound.length) {
  fail(`Scryfall couldn't find ${notFound.length} card(s). Fix them in the export and run again:\n` + notFound.map((n) => `  - ${n}`).join("\n"));
}
const card = (l: Line) => found.get(normalizeCardName(l.name))!;

// Commander: marked in the export or given with --commander. If neither, many exports simply put
// the commander first (or last), so use that card if it is allowed to be a commander.
const canBeCommander = (c: ScryfallCard) =>
  (/\bLegendary\b/.test(c.type_line) && /\bCreature\b/.test(c.type_line.split("//")[0])) ||
  [c.oracle_text, ...(c.card_faces ?? []).map((f) => f.oracle_text)].some((t) => t?.includes("can be your commander"));
if (!lines.some((l) => l.commander)) {
  const cardLines = lines.filter((l) => !isBasic(l.name));
  const guess = [cardLines[0], cardLines[cardLines.length - 1]].find((l) => l && canBeCommander(card(l)));
  if (guess) {
    guess.commander = true;
    const where = guess === cardLines[0] ? "first" : "last";
    console.log(`No commander marked in the export: using the ${where} card, ${card(guess).name}.`);
    console.log(`  If that's wrong, run again with --commander "Card Name".`);
  } else {
    const options = cardLines.filter((l) => canBeCommander(card(l))).map((l) => card(l).name);
    fail(
      "Couldn't tell who the commander is: the export doesn't mark it, and neither its first nor last card can be a commander.\n" +
        `Run it again with --commander "Card Name", e.g.\n  npm run import-deck -- ${slug} ${source} --commander "${options[0] ?? "K'rrik, Son of Yawgmoth"}"` +
        (options.length ? `\nCards in this list that can be commanders: ${options.slice(0, 8).join("; ")}` : ""),
    );
  }
}
const commanders = lines.filter((l) => l.commander);
if (commanders.length > 2) {
  fail(
    `The export marks ${commanders.length} cards as the commander (${commanders.slice(0, 4).map((l) => card(l).name).join("; ")}...).\n` +
      `Run it again with --commander "Card Name" (twice for partners).`,
  );
}
for (const c of commanders) {
  if (!canBeCommander(card(c))) console.log(`Note: ${card(c).name} isn't a legendary creature, so it can't normally be a commander. Imported anyway.`);
}

// Merge duplicates and split off basic lands, which the site counts but doesn't list.
const main = new Map<string, Line>();
let basics = 0;
for (const l of lines) {
  if (l.commander) continue;
  if (isBasic(l.name)) { basics += l.qty; continue; }
  const key = normalizeCardName(l.name);
  const prev = main.get(key);
  if (prev) prev.qty += l.qty; else main.set(key, { ...l });
}
const deckSize = [...main.values()].reduce((n, l) => n + l.qty, 0) + basics;

// ---- 4. Write the files ----
const commanderCards = commanders.map(card);
const commanderName = commanderCards.map((c) => c.name).join(" & ");
const shortName = commanderCards.map((c) => c.name.split(",")[0]).join(" & ");

const entries = [...main.values()]
  .map((l) => ({ name: card(l).name, type: determineCardType(card(l).type_line), qty: l.qty }))
  .sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type));
const extraCopies = entries.filter((e) => e.qty > 1);

// Commander art: Scryfall's art crop of the (first) commander.
const art = commanderCards[0].image_uris?.art_crop ?? commanderCards[0].card_faces?.[0]?.image_uris?.art_crop;
const publicDir = join(ROOT, "public/decks", slug);
await mkdir(publicDir, { recursive: true });
let heroImage = `/decks/${slug}/hero.jpg`;
if (art) {
  const res = await scryfall(art, { headers: { Accept: "image/*" } });
  if (!res.ok) fail(`Couldn't download the commander's art: HTTP ${res.status}`);
  await writeFile(join(publicDir, "hero.jpg"), Buffer.from(await res.arrayBuffer()));
} else {
  heroImage = "/decks/krrik/hero.webp"; // no art on Scryfall: use K'rrik's until you add one
}

const q = (s: string) => JSON.stringify(s);
const deckTs = `import type { DeckInfo } from "../../../lib/decks";

// Imported by npm run import-deck. Replace every TODO, then delete these TODO comments.
export const deck: DeckInfo = {
  slug: ${q(slug)},
  commander: ${q(commanderName)},
  title: ${q(shortName.toUpperCase())}, // TODO: the big hero title, e.g. "PHYREXIAN PERFECTION"
  byline: ${q(`A primer for ${commanderName}, by: moonberry`)},
  metaTitle: ${q(`${shortName} Primer by: moonberry`)},
  description: ${q(`${commanderName} Commander primer: decklist, strategy and statistics.`)}, // TODO
  heroImage: ${q(heroImage)},
  heroAlt: ${q(shortName)},
  bracket: 3, // TODO: 1 to 5
  tags: [], // TODO: e.g. ["Budget", "Combo"]
  oneLiner: "TODO: one sentence about the deck.",
  deckSize: ${deckSize},
  // Not listed: the commander, and basic lands (deckSize minus this list = ${basics} basics).
  cards: [
${entries.map((e) => `    { scryfallQuery: ${q(e.name)}, type: ${q(e.type)} },`).join("\n")}
  ],
};
`;

const primerTsx = `import React from "react";
import CardGallery from "../../../src/app/components/cardGallery";
import ManaCurve from "../../../src/app/components/manaCurve";
import CardGetter from "../../../src/app/components/cardGetter";
import { getDeck } from "../../../lib/cards";
import { deck } from "./deck";

// ${shortName}'s primer: every section below the hero (the hero comes from deck.ts).
// Started by npm run import-deck. Write your sections here; see content/decks/krrik/primer.tsx for more examples.
export default function Primer() {
  return (
    <>
    <section id="Introduction" className="py-16 md:py-24 lg:py-32 px-5 flex flex-col items-center justify-center mt-24 md:mt-80 gap-8">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-8 text-center">
          INTRODUCTION
        </h2>
        <p className="text-lg md:text-xl lg:text-xl text-gray-300 text-justify">
          TODO: introduce the deck.
        </p>
      </div>
      <div className="flex justify-center">
${commanderCards.map((c) => `        <CardGetter query=${q(c.name)} />`).join("\n")}
      </div>
      <div className="max-w-4xl mx-auto">
        <p className="text-lg md:text-xl lg:text-xl text-gray-300 text-justify font-bold">TAGS: Bracket {deck.bracket}, {deck.tags.join(", ")}</p>
      </div>
    </section>
    <section id="deck" className="py-16 px-4 md:px-20 mt-16 md:mt-40">
      <h2 className="text-4xl md:text-6xl font-bold mb-18 text-center">
        THE DECK
      </h2>
      <CardGallery deck={deck} />
    </section>
    <section id="curve" className="py-16 mt-16 md:mt-40">
      <h2 className="text-4xl md:text-6xl font-bold mb-18 text-center">
        MANA CURVE
      </h2>
      <ManaCurve
        cards={getDeck(deck.cards).map(({ name, cmc, typeLine }) => ({ name, cmc, typeLine }))}
        deckSize={deck.deckSize}
      />
    </section>
    </>
  );
}
`;

// Register in content/decks/index.ts: one import pair after the last deck import, one list entry.
const indexPath = join(ROOT, "content/decks/index.ts");
let index = await readFile(indexPath, "utf8");
const camel = slug.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const ident = /^[0-9]/.test(camel) ? `deck${camel}` : camel;
const pascal = ident[0].toUpperCase() + ident.slice(1);
const imports = `import { deck as ${ident} } from "./${slug}/deck";\nimport ${pascal}Primer from "./${slug}/primer";\n`;
const lastImport = [...index.matchAll(/^import .* from "\.\/[^"]+\/primer";\n/gm)].pop();
const listEnd = index.indexOf("\n];");
if (!lastImport || listEnd < 0) fail("Couldn't find where to add the deck in content/decks/index.ts. Add it by hand (see the README).");
const at = lastImport.index! + lastImport[0].length;
index = index.slice(0, at) + imports + index.slice(at);
const end = index.indexOf("\n];");
index = index.slice(0, end) + `\n  { ...${ident}, Primer: ${pascal}Primer },` + index.slice(end);

await mkdir(deckDir, { recursive: true });
await writeFile(join(deckDir, "deck.ts"), deckTs);
await writeFile(join(deckDir, "primer.tsx"), primerTsx);
await writeFile(indexPath, index);

console.log(`
Imported ${commanderName}: ${entries.length} card${entries.length === 1 ? "" : "s"} listed + ${basics} basic lands = ${deckSize} (plus the commander).
  content/decks/${slug}/deck.ts
  content/decks/${slug}/primer.tsx
  ${art ? `public/decks/${slug}/hero.jpg (commander art from Scryfall)` : "no commander art found: add public/decks/" + slug + "/hero.jpg and update heroImage"}
  content/decks/index.ts (deck added at the end of the list)`);
if (extraCopies.length) console.log(`\nNote: more than one copy of: ${extraCopies.map((e) => `${e.name} (${e.qty})`).join(", ")}. The list shows each card once; deckSize counts every copy.`);
if (deckSize !== 99 && commanders.length === 1) console.log(`\nNote: the deck has ${deckSize} cards besides the commander, not 99. Check the export.`);

if (sync) {
  console.log("\nRunning npm run sync-cards ...");
  const r = spawnSync("npm", ["run", "--silent", "sync-cards"], { cwd: ROOT, stdio: "inherit" });
  if (r.status !== 0) fail("sync-cards failed; fix the problem above and run npm run sync-cards again.");
}

console.log(`
Next:
  1. Fill in the TODOs in content/decks/${slug}/deck.ts (title, bracket, tags, one-liner, description).
  2. Write the primer in content/decks/${slug}/primer.tsx.
  3. npm run dev, and check http://localhost:3000 and http://localhost:3000/decks/${slug}
  4. Commit everything, including data/generated/ and public/.`);
