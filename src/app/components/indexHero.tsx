import Image from "next/image";

type Art = { src: string; alt: string; focus?: string };

const SLICES = 4;
// How far each seam leans, in % of the banner width (top end sits this far right of centre).
const SLANT = 7;
// Placeholder slices until there are 4 decks: slightly different greys so the cuts still show.
const PLACEHOLDER_TONES = ["#1c1c1c", "#141414", "#202020", "#181818"];

// Labels sit 18% down; at that height each seam has shifted right by SLANT * (1 - 2 * 0.18).
const LABEL_Y = 0.18;
function labelLeft(l: number, r: number) {
  const shift = SLANT * (1 - 2 * LABEL_Y);
  return (Math.max(l + shift, 0) + Math.min(r + shift, 100)) / 2;
}

// Home page banner: one slanted, blurred slice of commander art per deck (the first 4 decks),
// with placeholder slices for the rest. Pass `image` to show one ready-made banner instead.
export default function IndexHero({ title, arts, image }: { title: string; arts: Art[]; image?: string | null }) {
  const seams = Array.from({ length: SLICES - 1 }, (_, i) => ((i + 1) * 100) / SLICES);
  const edges = [-SLANT * 2, ...seams, 100 + SLANT * 2];

  return (
    <header className="relative h-[70vh] min-h-[420px] max-h-[760px] w-full overflow-hidden bg-[#0A0A0A]">
      {image ? (
        <Image src={image} alt="" fill priority sizes="100vw" className="object-cover" />
      ) : (
        Array.from({ length: SLICES }, (_, i) => {
          const art = arts[i];
          const [l, r] = [edges[i], edges[i + 1]];
          return (
            <div
              key={i}
              className="absolute inset-0"
              style={{
                clipPath: `polygon(${l + SLANT}% 0, ${r + SLANT}% 0, ${r - SLANT}% 100%, ${l - SLANT}% 100%)`,
                backgroundColor: art ? undefined : PLACEHOLDER_TONES[i],
              }}
            >
              {art ? (
                // The art fills only its own slice's width, so each commander sits centred in their slice.
                <div
                  className="absolute inset-y-0"
                  style={{ left: `${Math.max(l - SLANT, 0)}%`, right: `${100 - Math.min(r + SLANT, 100)}%` }}
                >
                  <Image
                    src={art.src}
                    alt=""
                    fill
                    priority={i === 0}
                    sizes="(min-width: 768px) 40vw, 60vw"
                    className="object-cover blur-[1.5px] brightness-[0.55] saturate-[0.85] scale-[1.04]"
                    style={{ objectPosition: art.focus }}
                  />
                </div>
              ) : (
                <span
                  className="absolute top-[18%] -translate-x-1/2 whitespace-nowrap text-[11px] sm:text-sm text-white/25"
                  style={{ left: `${labelLeft(l, r)}%` }}
                >
                  Commander {i + 1}
                </span>
              )}
            </div>
          );
        })
      )}

      {!image && (
        <svg
          className="hero-seams absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {seams.map((x) => (
            <line key={x} x1={x + SLANT} y1={0} x2={x - SLANT} y2={100} />
          ))}
        </svg>
      )}

      {/* Fade into the page so the title reads and the banner has no hard bottom edge. */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/40 to-transparent" />

      {/* Centred like the deck pages' hero title. */}
      <div className="absolute inset-0 flex items-center justify-center p-5 text-center">
        <h1 className="text-white font-bold text-4xl md:text-6xl lg:text-7xl xl:text-[120px] leading-[1.05] px-4">
          {title}
        </h1>
      </div>
    </header>
  );
}
