// Shared by scripts/sync-cards.ts (run by Node directly) and lib/cards.ts (used by the site).
// Keep this file free of imports so both can load it.

/**
 * Turns a card name into the key used in data/generated/cards.json:
 * lowercase, accents removed, everything except letters and digits dropped.
 * So "Gray, Merchant of Asphodel" and "Gray Merchant of Asphodel" find the same card,
 * just as Scryfall's own name lookup tolerates punctuation differences.
 */
export function normalizeCardName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
