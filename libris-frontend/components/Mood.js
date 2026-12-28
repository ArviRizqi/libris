"use client";
import { useRef, useState } from "react";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import { useLibrary } from "./Library";
import Cover from "./Cover";

const moods = [
  { name: "Tegang", color: "#6e2230", ids: [345, 84, 43] },
  { name: "Jatuh cinta", color: "#8a3f63", ids: [1342, 1260, 113] },
  { name: "Berpetualang", color: "#1d5a6b", ids: [120, 2701, 55] },
  { name: "Berkhayal", color: "#33357a", ids: [11, 35, 36] },
];

export default function Mood() {
  const { books, openBook } = useLibrary();
  const [m, setM] = useState(0);
  const ref = useRef(null);
  useGSAP(() => {
    if (!calm()) gsap.fromTo(".deal button", { x: (i) => (1 - i) * 180, y: 60, rotation: 0, opacity: 0 }, { x: 0, y: (i) => (i === 1 ? -16 : 0), rotation: (i) => (i - 1) * 6, opacity: 1, duration: 0.6, stagger: 0.08, ease: "back.out(1.5)" });
  }, { scope: ref, dependencies: [m] });
  const available = moods.filter(x => x.ids.some(id => books.some(b => b.gutenbergId === id)));
  if (!available.length) return null;
  return (
    <section ref={ref} className="mt-10 overflow-hidden rounded-2xl px-4 pt-8 pb-12 text-center text-paper transition-colors duration-500" style={{ background: available[m].color }}>
      <h2 className="mb-4 font-display text-[clamp(30px,5vw,44px)] font-extrabold">Lagi ingin merasa apa?</h2>
      <div className="flex flex-wrap justify-center gap-2">
        {available.map((x, i) => (
          <button key={x.name} aria-pressed={i === m} onClick={() => setM(i)} className={`rounded-full border-[1.5px] border-paper/60 px-4 py-2 text-sm font-bold ${i === m ? "bg-paper text-[#1c2230]" : ""}`}>{x.name}</button>
        ))}
      </div>
      <div className="deal mt-12 flex justify-center gap-[clamp(8px,3vw,28px)]">
        {available[m].ids.map((id) => {
          const b = books.find((x) => x.gutenbergId === id);
          if (!b) return null;
          return (
            <button key={id} className="max-w-[170px] min-w-0 flex-1 text-left" onClick={(e) => openBook(b, e.currentTarget)} aria-label={`${b.title}, ${b.author}`}>
              <Cover book={b} className="border border-paper/30" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
