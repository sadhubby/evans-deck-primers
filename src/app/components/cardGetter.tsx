import React from "react";
import Image from "next/image";
import { getCard } from "../../../lib/cards";

// Server component: card data and image come from the repo (npm run sync-cards), not from Scryfall.
export default function CardDisplay({
  query,
  linkOverride
}: {
  query: string;
  linkOverride?: string
}) {
  const card = getCard(query);
  const href = linkOverride ?? card.scryfallUri;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block"
    >
      <Image
        src={card.image}
        alt={card.name}
        width={200}
        height={280}
        sizes="(min-width: 768px) 200px, 130px"
        className="w-[130px] md:w-[200px] h-auto rounded-lg shadow-lg hover:scale-110 transition-transform duration-300"
      />
    </a>
  );
}
