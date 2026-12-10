import { useLanguage } from "@shared/contexts/LanguageContext";
import DragCarousel from "@/components/brand/DragCarousel";
import { useHomeCopy } from "./copy";
import { FieldWipe, RiseHeadline } from "./motion";
import { ThreadPiece } from "./thread";

// Real moments shared by people in the movement (crops of photos already on the site), in the order of copy.stories.cards.
const photos = import.meta.glob<string>("../../assets/home/story-*.webp", { eager: true, import: "default", query: "?url" });
const STORY_SRC = Object.keys(photos)
  .sort()
  .map((k) => photos[k]);
const STORY_ALT = [
  "Ada Monzón holding a Pásalo Pa'lante kindness card",
  "A mayor holding a Pásalo Pa'lante kindness card",
  "A university mascot helping someone cross the street",
  "A reporter showing a Pásalo Pa'lante card at a TV studio",
  "Chef Gary Rodríguez with a kindness card",
  "Andrew Wong supporting Pásalo Pa'lante",
  "A university office team supporting the movement",
  "Volunteers together at a community gathering",
];
// The studio photo also leads the Kindness Champions card above, so it is left out here.
const SKIP = new Set([3]);
const BLOCKS = [
  "bg-pkf-sky text-pkf-navy",
  "bg-pkf-orange text-pkf-navy",
  "bg-white text-pkf-navy",
  "bg-pkf-magenta text-white",
];

// The one named testimonial.
const QUOTE = {
  en: "I joined Pásalo Pa'lante because I believe in the power of collective momentum. Puerto Rico raised me with pride, and returning as an adult reminded me how much strength lives on this island and in its people. When we support each other, we all move forward.",
  es: "Me uní a Pásalo Pa'lante porque creo en el poder del impulso colectivo. Puerto Rico me crió con orgullo, y regresar como adulto me recordó cuánta fuerza vive en esta isla y en su gente. Cuando nos apoyamos unos a otros, todos avanzamos.",
  author: "Adianice Correa",
  title: { en: "Puerto Rico resident and founder of Selva Boutique Hotel", es: "Residente de Puerto Rico y fundadora de Selva Boutique Hotel" },
};

/**
 * Real stories (#stories): a carousel of real people you can drag, swipe or step through with the arrows, starting
 * at the text margin, each photo on a block of brand colour with a name and a line, and one named testimonial on a
 * bright magenta card (no navy blocks on this page).
 */
export default function RealStories() {
  const { lang } = useLanguage();
  const c = useHomeCopy().stories;
  const es = lang === "es";

  const cards = c.cards
    .map((card, i) => ({ ...card, src: STORY_SRC[i], alt: STORY_ALT[i], i }))
    .filter((card) => card.src && !SKIP.has(card.i));

  const items = [
    <figure key="quote" className="flex h-[min(76vh,640px)] w-[min(84vw,520px)] flex-col justify-between rounded-[4px] bg-pkf-magenta p-7 text-white shadow-[0_34px_60px_-40px_rgba(14,35,75,0.7)] md:p-10">
      <span className="giant block text-[7rem] leading-[0.6] text-pkf-gold" aria-hidden="true">
        &ldquo;
      </span>
      <blockquote className="text-[1.15rem] font-semibold leading-snug md:text-[1.4rem]">{es ? QUOTE.es : QUOTE.en}</blockquote>
      <figcaption className="mt-6">
        <span className="tag-bar tag-bar--white text-lg font-extrabold">{QUOTE.author}</span>
        <span className="mt-2 block text-base font-semibold">{es ? QUOTE.title.es : QUOTE.title.en}</span>
      </figcaption>
    </figure>,
    ...cards.map((card, k) => (
      <figure key={card.i} className="flex w-[min(72vw,400px)] flex-col overflow-hidden rounded-[4px] shadow-[0_34px_60px_-40px_rgba(14,35,75,0.7)]">
        <div className="relative aspect-[3/4] bg-pkf-navy">
          <img src={card.src} alt={card.alt} loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
        </div>
        <figcaption className={`px-5 pb-5 pt-4 md:px-6 ${BLOCKS[k % BLOCKS.length]}`}>
          <span className="block text-xl font-extrabold leading-tight md:text-2xl">{card.name}</span>
          <span className="mt-1 block text-base font-semibold leading-snug">{card.line}</span>
        </figcaption>
      </figure>
    )),
  ];

  return (
    <section id="stories" className="relative isolate scroll-mt-[72px] overflow-hidden bg-white pb-16 pt-20 md:pb-24 md:pt-28">
      {/* a gold field wipes in from the left after the white press part (a white card takes the gold card's place) */}
      <FieldWipe tone="bg-pkf-gold" from="left" />
      {/* the page's long ribbon (thread.tsx, piece 11) */}
      <ThreadPiece k={11} />
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <p className="tag-bar tag-bar--sky tag-tilt-l text-base font-extrabold md:text-lg">{c.eyebrow}</p>
        <RiseHeadline
          className="display-xl mt-6 text-pkf-navy"
          lines={[
            { className: "hl-light", segs: [{ text: c.line1 }] },
            { className: "hl-heavy", segs: [{ text: c.line2 }] },
          ]}
        />
      </div>
      <DragCarousel className="mt-8 md:mt-12" items={items} label={`${c.line1} ${c.line2}`} prevLabel={c.prev} nextLabel={c.next} hint={c.drag} />
    </section>
  );
}
