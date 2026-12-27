"use client";
import { useRef } from "react";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import { useLibrary } from "./Library";

export default function Shelf() {
  const { books, openBook } = useLibrary();
  const root = useRef(null);
  const { contextSafe } = useGSAP(() => {
    if (!calm()) gsap.from(".spine", { y: -90, rotation: -8, opacity: 0, duration: 0.7, stagger: 0.05, delay: 0.25, ease: "bounce.out", clearProps: "transform,opacity" });
  }, { scope: root });

  const lean = contextSafe((i) => {
    if (calm()) return;
    root.current.querySelectorAll(".spine").forEach((el, j) => {
      const d = j - i;
      gsap.to(el, { y: d === 0 ? -34 : 0, rotation: Math.abs(d) === 1 ? d * 4 : 0, duration: 0.35, ease: "back.out(2)", overwrite: "auto" });
    });
  });

  return (
    <section ref={root} aria-label="Rak buku" className="mt-8">
      <div className="flex items-end gap-1 overflow-x-auto px-3 pt-12" onMouseLeave={() => lean(-9)}>
        {books.slice(0, 16).map((b, i) => (
          <button key={b.id} className="spine" style={{ "--cloth": b.color, height: 230 + ((i * 37) % 80), width: 50 + ((i * 13) % 22) }} onMouseEnter={() => lean(i)} onFocus={() => lean(i)} onClick={(e) => openBook(b, e.currentTarget)} aria-label={`${b.title}, ${b.author}`}>
            <span className="max-h-full overflow-hidden font-display text-sm font-medium text-ellipsis whitespace-nowrap [writing-mode:vertical-rl]">{b.title}</span>
          </button>
        ))}
      </div>
      <div className="h-[18px] rounded-sm bg-wood shadow-xl" />
    </section>
  );
}
