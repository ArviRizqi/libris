"use client";
import { useRef, useState } from "react";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import { useLibrary } from "./Library";

const quiz = [
  { line: "Call me Ishmael.", id: 2701, options: [120, 2701, 35] },
  { line: "It was the best of times, it was the worst of times…", id: 98, options: [98, 1260, 174] },
  { line: "It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.", id: 1342, options: [1260, 113, 1342] },
];

export default function Guess() {
  const { books, openBook } = useLibrary();
  const [n, setN] = useState(0);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState(0);
  const ref = useRef(null);
  const find = (id) => books.find((b) => b.gutenbergId === id);
  // lewati soal yang bukunya sudah dihapus admin
  const usable = quiz.filter((item) => item.options.every(find));
  const q = usable[n % usable.length];
  const title = (id) => find(id).title;

  useGSAP(() => {
    if (q && !calm()) gsap.fromTo("blockquote", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top 85%" } });
  }, { scope: ref, dependencies: [n], revertOnUpdate: true });

  const answer = (id) => {
    setPick(id);
    if (id === q.id) setScore((s) => s + 1);
    else if (!calm()) gsap.fromTo(ref.current.querySelector(".answers"), { x: -10 }, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.25)" });
  };

  if (!q) return null;

  return (
    <section ref={ref} className="mt-16 text-center">
      <h2 className="font-display text-[clamp(28px,5vw,40px)] font-extrabold">Tebak dari kalimat pertamanya</h2>
      <blockquote lang="en" className="mx-auto my-6 min-h-[3em] max-w-[28ch] font-display text-[clamp(24px,4vw,36px)] leading-snug font-medium italic">{q.line}</blockquote>
      <div className="answers flex flex-wrap justify-center gap-2">
        {q.options.map((id) => {
          const state = pick === null ? "" : id === q.id ? "border-ok font-bold text-ok" : id === pick ? "border-out text-out line-through" : "";
          return <button key={id} disabled={pick !== null} onClick={() => answer(id)} className={`rounded-sm border-[1.5px] bg-panel px-4 py-3 ${state || "border-line"}`}>{title(id)}</button>;
        })}
      </div>
      <p aria-live="polite" className="mt-4">
        {pick === null ? "Pilih satu judul." : pick === q.id ? "Benar!" : `Belum tepat. Jawabannya ${title(q.id)}.`} Skor {score}.
      </p>
      {pick !== null && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button className="btn" onClick={(e) => openBook(find(q.id), e.currentTarget)}>Lihat bukunya</button>
          <button className="ghost" onClick={() => { setN(n + 1); setPick(null); }}>Soal berikutnya</button>
        </div>
      )}
    </section>
  );
}
