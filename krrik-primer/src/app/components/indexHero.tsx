import Image from "next/image";

type Art = { src: string; alt: string };

const SLICES = 4;
// How far each seam leans, in % of the banner width (top end sits this far right of centre).
const SLANT = 7;
// When there are fewer decks than slices, repeated art gets a different zoom per slice,
// so the banner reads as one picture seen through broken glass rather than four copies.
const ZOOMS = ["scale(1.15)", "scale(1.45) translateX(-4%)", "scale(1.25) translateY(-3%)", "scale(1.6) translateX(5%)"];

// Home page banner: commander art in slanted, blurred slices with a title over it.
// Pass `image` to show a single ready-made banner instead of building the slices.
export default function IndexHero({ title, arts, image }: { title: string; arts: Art[]; image?: string | null }) {
  const seams = Array.from({ length: SLICES - 1 }, (_, i) => ((i + 1) * 100) / SLICES);
  const edges = [-SLANT * 2, ...seams, 100 + SLANT * 2];

  return (
    <header className="relative h-[70vh] min-h-[420px] max-h-[760px] w-full overflow-hidden bg-[#0A0A0A]">
      {image ? (
        <Image src={image} alt="" fill priority sizes="100vw" className="object-cover" />
      ) : (
        arts.length > 0 &&
        Array.from({ length: SLICES }, (_, i) => {
          const art = arts[i % arts.length];
          const repeated = arts.length < SLICES;
          const [l, r] = [edges[i], edges[i + 1]];
          return (
            <div
              key={i}
              className="absolute inset-0"
              style={{
                clipPath: `polygon(${l + SLANT}% 0, ${r + SLANT}% 0, ${r - SLANT}% 100%, ${l - SLANT}% 100%)`,
              }}
            >
              <Image
                src={art.src}
                alt=""
                fill
                priority={i === 0}
                sizes="100vw"
                className="object-cover blur-[3px] brightness-[0.55] saturate-[0.85]"
                style={{ transform: repeated ? ZOOMS[i] : "scale(1.08)" }}
              />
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
            <line
              key={x}
              x1={x + SLANT}
              y1={0}
              x2={x - SLANT}
              y2={100}
            />
          ))}
        </svg>
      )}

      {/* Fade into the page so the title reads and the banner has no hard bottom edge. */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/40 to-transparent" />

      <div className="absolute inset-x-0 bottom-0">
        <div className="max-w-6xl mx-auto px-5 pb-10 md:pb-16">
          <h1 className="font-display text-[#EDEDED] text-5xl leading-[0.95] sm:text-7xl md:text-8xl lg:text-[8.5rem] tracking-[-0.01em] max-w-[11ch]">
            {title}
          </h1>
        </div>
      </div>
    </header>
  );
}
