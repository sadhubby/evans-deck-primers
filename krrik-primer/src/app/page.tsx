import Image from "next/image";
import Link from "next/link";
import { decks } from "../../content/decks";
import { site } from "../../content/site";
import IndexHero from "./components/indexHero";

// Home page: a banner, then one row per deck in content/decks/index.ts, linking to /decks/<slug>.
export default function Home() {
  return (
    <div className="font-sans min-h-screen overflow-x-hidden">
      <IndexHero
        title={site.title}
        image={site.heroImage}
        arts={decks.map((d) => ({ src: d.heroImage, alt: d.heroAlt }))}
      />

      <main className="max-w-6xl mx-auto px-5 pt-10 pb-24 md:pt-16 md:pb-32">
        <ul className="border-t border-white/15">
          {decks.map((deck) => (
            <li
              key={deck.slug}
              className="group relative grid gap-5 md:gap-8 py-6 md:py-8 border-b border-white/15 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_minmax(0,1fr)] md:items-center transition-colors hover:bg-white/[0.03] focus-within:bg-white/[0.03]"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-sm">
                <Image
                  src={deck.heroImage}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 240px, 100vw"
                  className="object-cover brightness-90 transition-[filter] duration-300 group-hover:brightness-110"
                />
              </div>

              <div>
                <h2 className="font-display text-3xl md:text-4xl leading-tight text-[#EDEDED]">
                  <Link
                    href={`/decks/${deck.slug}`}
                    className="rounded-sm outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-white"
                  >
                    {deck.commander}
                  </Link>
                </h2>
                <Bracket level={deck.bracket} />
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Tags">
                  {deck.tags.map((tag) => (
                    <li key={tag} className="rounded-full border border-white/25 px-3 py-0.5 text-sm text-[#C8C8C8]">
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="font-display italic text-xl md:text-2xl leading-snug text-[#BDBDBD] max-w-[32ch] [text-wrap:balance]">
                {deck.oneLiner}
              </p>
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
    <p className="mt-3 flex items-center gap-3 text-sm text-[#9A9A9A]">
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
