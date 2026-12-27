"use client";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useLibrary } from "./Library";
import Cover from "./Cover";

// Layar lebar: bagian ini tertahan dan scroll menggeser tahun. Ponsel: digeser dengan jari.
export default function Timeline() {
  const { books, openBook } = useLibrary();
  const pin = useRef(null);
  const view = useRef(null);
  const track = useRef(null);
  const sorted = books.filter((b) => b.year).sort((a, b) => a.year - b.year).slice(0, 20);

  useGSAP(() => {
    if (sorted.length < 2) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)", () => {
      view.current.scrollLeft = 0;
      gsap.set(view.current, { overflowX: "hidden" });
      const distance = () => track.current.scrollWidth - view.current.clientWidth;
      const move = gsap.to(track.current, { x: () => -distance(), ease: "none", scrollTrigger: { trigger: pin.current, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 0.5, invalidateOnRefresh: true } });
      gsap.utils.toArray(".era", pin.current).forEach((el) => {
        gsap.from(el, { y: 80, rotation: 8, opacity: 0.2, ease: "none", scrollTrigger: { trigger: el, containerAnimation: move, start: "left 100%", end: "left 70%", scrub: true } });
      });
    });
  }, { scope: pin });

  if (sorted.length < 2) return null;

  return (
    <section>
      <div ref={pin} className="flex min-h-[560px] flex-col justify-center gap-8 py-10 md:h-screen">
        <h2 className="shell font-display text-[clamp(28px,5vw,44px)] font-extrabold">Satu abad cerita, {sorted[0].year}–{sorted.at(-1).year}</h2>
        <div ref={view} className="overflow-x-auto">
          <ol ref={track} className="flex w-max gap-8 px-[max(16px,calc((100vw-1100px)/2+16px))] pt-2 pb-12">
            {sorted.map((b) => (
              <li key={b.id} className="era w-40">
                <p className="mb-3 border-b-2 border-ink pb-1 font-display text-3xl font-medium italic">{b.year}</p>
                <button className="block w-full text-left transition-transform hover:-translate-y-2" onClick={(e) => openBook(b, e.currentTarget)} aria-label={`${b.title}, ${b.year}`}>
                  <Cover book={b} />
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
