import React from "react";
import Image from "next/image";
import ScrollIndicator from "./scrollIndicator";
import type { DeckInfo } from "../../../lib/decks";

// Full-screen hero at the top of every deck page: art, title and byline from the deck's deck.ts.
export default function DeckHero({ deck }: { deck: DeckInfo }) {
  return (
    <section id="hero" className="relative w-full">
      <div className="h-screen w-full relative">
        <Image
          src={deck.heroImage}
          alt={deck.heroAlt}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A0A0A]/100 via-[#0A0A0A]/70 to-transparent"></div>
        <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center">
          <h1 className="text-white text-4xl md:text-6xl lg:text-7xl xl:text-[120px] font-bold px-4">
            {deck.title}
          </h1>
          <p className="italic text-base md:text-xl mt-4 max-w-2xl">
            {deck.byline}
          </p>
        </div>
      </div>
      <ScrollIndicator />
    </section>
  );
}
