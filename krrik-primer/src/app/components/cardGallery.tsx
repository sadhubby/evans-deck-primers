import React from "react";
import Image from "next/image";
import { getDeck, type DeckCard } from "../../../lib/cards";
import type { DeckInfo } from "../../../lib/decks";

// Server component: the decklist and its images come from the repo (npm run sync-cards), not from Scryfall.
export default function CardGallery({ deck }: { deck: DeckInfo }) {
  // Group cards by their type from the deck's deck.ts, in decklist order
  const grouped = getDeck(deck.cards).reduce((acc: Record<string, DeckCard[]>, card) => {
    if (!acc[card.type]) acc[card.type] = [];
    acc[card.type].push(card);
    return acc;
  }, {});

  return (
    <div className="space-y-16 mt-10">
      {Object.entries(grouped).map(([type, group]) => (
        <div key={type} className="text-center">
          <h2 className="text-3xl font-bold text-white mb-6">{type}</h2>
          {/*
            Cards are inline blocks in a centred line box so `text-wrap: balance` can spread them
            evenly over the lines (9 cards -> 5 + 4, not 8 + 1). text-[0px] makes the spaces between
            cards zero-width while keeping them as wrap points. pl-10/md:pl-16 offsets each line's first -ml-10/md:-ml-16,
            and -my-3 cancels the cards' my-3 at the top and bottom, so only gaps between lines remain.
          */}
          <div className="text-center text-[0px] leading-none [text-wrap:balance] pl-10 md:pl-16 -my-3">
            {group.map((card, idx) => (
              <React.Fragment key={`${card.id}-${idx}`}>
                {idx > 0 && " "}
                <div
                  className="relative inline-block align-top my-3 -ml-10 md:-ml-16 transition-transform duration-300 hover:scale-125 hover:z-20"
                >
                  <a
                    href={card.scryfallUri}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Image
                      src={card.image}
                      alt={card.name}
                      width={200}
                      height={280}
                      sizes="(min-width: 768px) 200px, 130px"
                      className="w-[130px] md:w-[200px] h-auto rounded-lg shadow-lg"
                    />
                  </a>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
