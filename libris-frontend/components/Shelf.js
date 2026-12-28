"use client";
import { useRef, useState } from "react";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import { useLibrary } from "./Library";

function shuffle(books, previous = []) {
  const pool = [...books];
  const count = Math.min(16, pool.length);
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(Math.random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (count > 1 && pool[0].id === previous[0]?.id) {
    [pool[0], pool[1]] = [pool[1], pool[0]];
  }
  return pool.slice(0, count);
}

export default function Shelf() {
  const { books, openBook } = useLibrary();
  const [shelf, setShelf] = useState(() => shuffle(books));
  const root = useRef(null);
  const row = useRef(null);
  const shuffled = useRef(false);
  const { contextSafe } = useGSAP(() => {
    if (!calm()) gsap.from(".spine", { scrollTrigger: { trigger: root.current, start: "top 85%", once: true }, y: 32, rotation: -3, opacity: 0, duration: 0.7, stagger: 0.05, ease: "power3.out", clearProps: "transform,opacity" });
  }, { scope: root });

  useGSAP(() => {
    if (!shuffled.current) return;
    row.current.scrollLeft = 0;
    if (!calm()) gsap.fromTo(".spine", { y: 26, rotation: -3, opacity: 0 },
      { y: 0, rotation: 0, opacity: 1, duration: .38, stagger: .025, ease: "power3.out", overwrite: true });
  }, { scope: root, dependencies: [shelf], revertOnUpdate: true });

  const lean = contextSafe((i) => {
    if (calm()) return;
    root.current.querySelectorAll(".spine").forEach((el, j) => {
      const d = j - i;
      gsap.to(el, { y: d === 0 ? -22 : 0, rotation: Math.abs(d) === 1 ? d * 4 : 0, duration: 0.35, ease: "back.out(2)", overwrite: "auto" });
    });
  });

  return (
    <section ref={root} aria-label="Rak buku" className="mt-8">
      <p className="label mt-16 text-accent">02 / Susuri rak</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-4xl">Tarik satu cerita.</h2>
        {books.length > 1 && <button className="ghost flex items-center gap-2 text-sm hover:bg-ink hover:text-bg" onClick={() => {
          shuffled.current = true;
          setShelf(shuffle(books, shelf));
        }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-3.5M14 9c1-2 2-3 4-3h3m-3-3 3 3-3 3"/>
          </svg>
          Acak rak
        </button>}
      </div>
      <div ref={row} className="flex items-end gap-1 overflow-x-auto px-3 pt-12" onMouseLeave={() => lean(-9)}>
        {shelf.map((b, i) => (
          <button key={b.id} className="spine" style={{ "--cloth": b.color, height: 230 + ((i * 37) % 80), width: 50 + ((i * 13) % 22) }} onMouseEnter={() => lean(i)} onFocus={() => lean(i)} onClick={(e) => openBook(b, e.currentTarget)} aria-label={`${b.title}, ${b.author}`}>
            <span className="max-h-full overflow-hidden font-display text-sm font-medium text-ellipsis whitespace-nowrap [writing-mode:vertical-rl]">{b.title}</span>
          </button>
        ))}
      </div>
      <div className="h-[18px] rounded-sm bg-wood shadow-xl" />
    </section>
  );
}
