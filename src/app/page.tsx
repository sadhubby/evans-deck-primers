import Image from "next/image";
import Link from "next/link";
import { decks } from "../../content/decks";
import { site } from "../../content/site";
import IndexHero from "./components/indexHero";

// Home page: a banner, then a 3-column grid with one cell per deck in content/decks/index.ts, linking to /decks/<slug>.
export default function Home() {
  return (
    <div className="font-sans min-h-screen overflow-x-hidden">
      <IndexHero
        title={site.title}
        image={site.heroImage}
        arts={decks.map((d) => ({ src: d.heroImage, alt: d.heroAlt, focus: d.bannerFocus }))}
      />

      <main className="max-w-6xl mx-auto px-5 pt-10 pb-24 md:pt-16 md:pb-32">
        <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 md:grid-cols-3">
          {decks.map((deck) => (
            <li key={deck.slug} className="group relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
                <Image
                  src={deck.heroImage}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 360px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <h2 className="mt-4 text-2xl font-bold text-white">
                <Link
                  href={`/decks/${deck.slug}`}
                  className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-white"
                >
                  {deck.commander}
                </Link>
              </h2>
              <Bracket level={deck.bracket} />
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Tags">
                {deck.tags.map((tag) => (
                  <li key={tag} className="rounded-full border border-white/25 px-3 py-0.5 text-sm text-gray-300">
                    {tag}
                  </li>
                ))}
              </ul>
              <p className="mt-3 italic text-gray-400 [text-wrap:pretty]">{deck.oneLiner}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

// "Bracket 3" with five pips, filled up to the level, so decks compare at a glance.
function Bracket({ level }: { level: number }) {
  return (
    <p className="mt-2 flex items-center gap-3 text-sm text-gray-400">
      <span className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-2 w-2 rounded-full border border-[#EDEDED]/70 ${n <= level ? "bg-[#EDEDED]" : ""}`}
          />
        ))}
      </span>
      Bracket {level}
    </p>
  );
}
