import React from "react";
import Image from "next/image";
import { getDeck, type DeckCard } from "../../../lib/cards";

// Server component: the decklist and its images come from the repo (npm run sync-cards), not from Scryfall.
export default function CardGallery() {
  // Group cards by their type from data/cards.ts, in decklist order
  const grouped = getDeck().reduce((acc: Record<string, DeckCard[]>, card) => {
    if (!acc[card.type]) acc[card.type] = [];
    acc[card.type].push(card);
    return acc;
  }, {});

  return (
    <div className="space-y-16 mt-10">
      {Object.entries(grouped).map(([type, group]) => (
        <div key={type} className="text-center">
          <h2 className="text-3xl font-bold text-white mb-6">{type}</h2>
          <div className="flex justify-center">
            {group.map((card, idx) => (
              <div
                key={`${card.id}-${idx}`}
                className={`relative transition-transform duration-300 hover:scale-125 hover:z-20 ${idx > 0 ? "-ml-16" : ""}`}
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
                    className="rounded-lg shadow-lg"
                  />
                </a>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
