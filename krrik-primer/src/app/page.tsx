import Image from "next/image";
import Link from "next/link";
import { decks } from "../../content/decks";

// Home page: every deck in content/decks/index.ts, linking to /decks/<slug>.
export default function Home() {
  return (
    <div className="font-sans min-h-screen overflow-x-hidden">
      <main className="max-w-6xl mx-auto px-5 py-24 md:py-32">
        <header className="text-center mb-16 md:mb-24">
          <h1 className="text-white text-5xl md:text-7xl lg:text-8xl font-bold">PRIMERS</h1>
          <p className="italic text-base md:text-xl mt-4 text-gray-300">
            Commander deck primers by: moonberry
          </p>
        </header>

        <ul className="flex flex-wrap justify-center gap-8">
          {decks.map((deck) => (
            <li key={deck.slug} className="w-full sm:w-80">
              <Link
                href={`/decks/${deck.slug}`}
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl shadow-lg"
              >
                <Image
                  src={deck.heroImage}
                  alt={deck.heroAlt}
                  fill
                  sizes="(min-width: 640px) 320px, 100vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/50 to-transparent"></div>
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <h2 className="text-white text-2xl md:text-3xl font-bold">{deck.title}</h2>
                  <p className="text-gray-300 mt-2">{deck.commander}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
