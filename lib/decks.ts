// Types for a deck's content/decks/<slug>/deck.ts. No runtime imports on purpose:
// scripts/sync-cards.ts loads deck.ts files directly with Node.

/** One decklist entry. */
export interface DeckEntry {
  /** The card's name, as Scryfall knows it (punctuation and case don't matter). */
  scryfallQuery: string;
  /** Group the card is shown under in the gallery, e.g. "Creature". */
  type: string;
}

/** Everything about a deck except its primer text. */
export interface DeckInfo {
  /** URL name: the primer lives at /decks/<slug>. Lowercase letters, digits and dashes. */
  slug: string;
  /** Commander's name, shown on the home page. */
  commander: string;
  /** Big hero title, e.g. "PHYREXIAN PERFECTION". */
  title: string;
  /** Line under the hero title. */
  byline: string;
  /** Browser tab title and search-result title. */
  metaTitle: string;
  /** Search-result and link-preview description. */
  description: string;
  /** Hero background image under /public, e.g. "/decks/krrik/hero.webp". */
  heroImage: string;
  heroAlt: string;
  /**
   * Optional: which part of heroImage the home page banner slice shows, as CSS object-position
   * ("x% y%"). "50% 50%" is the centre (the default); a lower x shows more of the art's left side,
   * which moves the subject right in the slice. E.g. "0% 30%".
   */
  bannerFocus?: string;
  /** Commander bracket, 1 to 5. Shown on the home page and in the primer's tags line. */
  bracket: 1 | 2 | 3 | 4 | 5;
  /** Short tags, e.g. ["Budget", "Life Gain"]. Shown on the home page and in the primer. */
  tags: string[];
  /** One sentence about the deck, shown on the home page. */
  oneLiner: string;
  /** Total cards excluding the commander (99 for Commander). Cards not listed are counted as basic lands. */
  deckSize: number;
  /** The decklist, without the commander and without basic lands. */
  cards: DeckEntry[];
}
