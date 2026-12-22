import React from "react";
import CardGallery from "../../../src/app/components/cardGallery";
import ManaCurve from "../../../src/app/components/manaCurve";
import CardGetter from "../../../src/app/components/cardGetter";
import { getDeck } from "../../../lib/cards";
import { deck } from "./deck";

// Flubs's primer: every section below the hero (the hero comes from deck.ts).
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
          {/* TODO: introduce the deck. */}
          Flubs is an incredibly funny commander. In a normal commander, deck you want to make sure that when you build it you get to have a few good pieces of card draw
          and maybe even an effect that allows you to not have a maximum hand size. Flubs, however, wants you to remove your entire hand, and then you will draw and do one-offs, top decks, play from exile, or just generally somewhere not your hand.
          
        </p>
      </div>
      <div className="flex justify-center">
        <CardGetter query="Flubs, the Fool" />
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
