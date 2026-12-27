"use client";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap, Flip, calm } from "@/lib/gsap";
import { useLibrary } from "@/components/Library";
import Cover from "@/components/Cover";

export default function Katalog() {
  const { books, openBook } = useLibrary();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Semua");
  const [onlyFree, setOnlyFree] = useState(false);
  const grid = useRef(null);
  const flip = useRef(null);
  // tampilkan 10 kategori dengan buku terbanyak saja
  const count = books.reduce((m, b) => m.set(b.category, (m.get(b.category) ?? 0) + 1), new Map());
  const cats = ["Semua", ...[...count].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([c]) => c)];

  const key = books.filter((b) => {
    const text = `${b.title} ${b.author}`.toLowerCase();
    return (cat === "Semua" || b.category === cat) && (!onlyFree || b.available > 0) && text.includes(q.trim().toLowerCase());
  }).map((b) => b.id).join(",");
  const shown = useMemo(() => new Set(key.split(",").map(Number)), [key]);
  const total = key ? shown.size : 0;

  // simpan posisi sebelum filter berubah, lalu animasikan ke posisi baru
  const change = (setter, value) => {
    if (!calm()) flip.current = Flip.getState(grid.current.children);
    setter(value);
  };
  useLayoutEffect(() => {
    if (!flip.current) return;
    Flip.from(flip.current, {
      duration: 0.55, ease: "power2.inOut", absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.4 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.8, duration: 0.3 }),
    });
    flip.current = null;
  }, [q, cat, onlyFree]);

  return (
    <main className="shell">
      <h1 className="my-6 font-display text-5xl font-extrabold">Katalog</h1>
      <div className="flex flex-wrap items-center gap-4">
        <input id="cari" type="search" className="field flex-[1_1_240px]" placeholder="Cari judul atau penulis" aria-label="Cari judul atau penulis" value={q} onChange={(e) => change(setQ, e.target.value)} />
        <label className="flex items-center gap-2">
          <input id="tersedia" type="checkbox" checked={onlyFree} onChange={(e) => change(setOnlyFree, e.target.checked)} />
          Hanya yang tersedia
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {cats.map((c) => (
          <button key={c} aria-pressed={c === cat} onClick={() => change(setCat, c)} className={`rounded-full border-[1.5px] px-3.5 py-1.5 text-sm font-medium ${c === cat ? "border-ink bg-ink text-bg" : "border-line"}`}>{c}</button>
        ))}
      </div>
      <p className="my-4 text-muted" aria-live="polite">{total} buku</p>
      <div ref={grid} className="relative grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-5 gap-y-7">
        {books.map((b) => (
          <button key={b.id} className="card group flex min-w-0 flex-col gap-1 text-left" style={{ display: shown.has(b.id) ? "" : "none" }} onClick={(e) => openBook(b, e.currentTarget.querySelector(".cover"))}>
            <Cover book={b} className="transition-transform group-hover:-translate-y-1.5 group-hover:-rotate-1" />
            <strong className="mt-2 font-display leading-snug font-medium">{b.title}</strong>
            <span className={`text-xs ${b.available ? "text-ok" : "text-out"}`}>{b.available ? `${b.available} tersedia` : "Sedang dipinjam"}</span>
          </button>
        ))}
      </div>
      {total === 0 && <p className="text-muted">Tidak ada buku yang cocok. Coba kata lain atau pilih kategori Semua.</p>}
    </main>
  );
}
