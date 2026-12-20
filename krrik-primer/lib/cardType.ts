// No imports on purpose: used by the client-side ManaCurve, so it must not pull in the card data.

/** The main card type from a Scryfall type line, e.g. "Artifact Creature — Golem" -> "Creature". */
export function determineCardType(typeLine: string): string {
  if (typeLine.includes("Creature")) return "Creature";
  if (typeLine.includes("Instant")) return "Instant";
  if (typeLine.includes("Sorcery")) return "Sorcery";
  if (typeLine.includes("Enchantment")) return "Enchantment";
  if (typeLine.includes("Artifact")) return "Artifact";
  if (typeLine.includes("Planeswalker")) return "Planeswalker";
  if (typeLine.includes("Land")) return "Land";
  return "Other";
}
