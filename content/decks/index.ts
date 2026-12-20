// Every deck on the site. To add one: create content/decks/<slug>/deck.ts and primer.tsx
// (copy K'rrik's as a starting point), then add it to this list. Order here = order on the home page.

import type { ComponentType } from "react";
import type { DeckInfo } from "../../lib/decks";

import { deck as krrik } from "./krrik/deck";
import KrrikPrimer from "./krrik/primer";

export interface Deck extends DeckInfo {
  Primer: ComponentType;
}

export const decks: Deck[] = [
  { ...krrik, Primer: KrrikPrimer },
];

export function getDeckBySlug(slug: string): Deck | undefined {
  return decks.find((d) => d.slug === slug);
}
