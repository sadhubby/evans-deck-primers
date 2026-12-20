// The site's single source of card data: data/generated/cards.json, written by `npm run sync-cards`.
// Nothing here calls Scryfall; visitors only ever load files from this site.

import generated from "../data/generated/cards.json";
import { cardData } from "../data/cards";
import { normalizeCardName } from "./cardName";

export interface CardInfo {
  id: string;
  name: string;
  cmc: number;
  typeLine: string;
  manaCost: string;
  scryfallUri: string;
  image: string; // path under /public, e.g. /cards/<id>.jpg
  imageWidth: number;
  imageHeight: number;
}

/** A decklist entry joined with its card data. `type` is the hand-written type from data/cards.ts. */
export interface DeckCard extends CardInfo {
  type: string;
}

const lookup: Record<string, string> = generated.lookup;
const cards: Record<string, CardInfo> = generated.cards;

/**
 * Card data by name. Punctuation and case don't matter.
 * Throws if the card was never synced, so `npm run build` fails instead of shipping a broken card.
 */
export function getCard(name: string): CardInfo {
  const id = lookup[normalizeCardName(name)];
  const card = id ? cards[id] : undefined;
  if (!card) {
    throw new Error(
      `Card "${name}" is not in data/generated/cards.json. Run \`npm run sync-cards\` (and check the spelling).`,
    );
  }
  return card;
}

/** The decklist from data/cards.ts, in its original order, each entry with its card data. */
export function getDeck(): DeckCard[] {
  return cardData.map((entry) => ({ ...getCard(entry.scryfallQuery), type: entry.type }));
}
