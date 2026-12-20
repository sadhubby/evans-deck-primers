import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DeckHero from "../../components/deckHero";
import { decks, getDeckBySlug } from "../../../../content/decks";

// One static page per deck, built ahead of time; any other /decks/<slug> is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return decks.map((deck) => ({ slug: deck.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const deck = getDeckBySlug((await params).slug);
  if (!deck) return {};
  return { title: deck.metaTitle, description: deck.description };
}

export default async function DeckPage({ params }: Props) {
  const deck = getDeckBySlug((await params).slug);
  if (!deck) notFound();
  const { Primer } = deck;

  return (
    <div className="font-sans min-h-screen gap-16 overflow-x-hidden">
      <main className="flex flex-col ">
        <DeckHero deck={deck} />
        <Primer />
      </main>
    </div >
  );
}
