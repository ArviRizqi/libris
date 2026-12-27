"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import { useLibrary } from "./Library";
import Cover from "./Cover";

const lines = [["Tarik", "satu", "buku,"], ["mulai", "satu", "cerita."]];

export default function Hero() {
  const { books, openBook } = useLibrary();
  const [i, setI] = useState(0);
  const root = useRef(null);
  const stage = useRef(null);
  const tilt = useRef(null);
  const float = useRef(null);
  const book = books[i];
  const free = books.reduce((n, b) => n + b.available, 0);

  const { contextSafe } = useGSAP(() => {
    if (calm()) return;
    gsap.from(".word", { yPercent: 115, rotation: 6, duration: 0.8, stagger: 0.08, ease: "power4.out" });
    const num = root.current.querySelector(".free");
    const count = { v: 0 };
    gsap.to(count, { v: free, duration: 1.4, ease: "power2.out", onUpdate: () => (num.textContent = Math.round(count.v)) });
    gsap.set(".book3d", { rotationY: -26, rotationX: 4 });
    tilt.current = { x: gsap.quickTo(".book3d", "rotationY", { duration: 0.5 }), y: gsap.quickTo(".book3d", "rotationX", { duration: 0.5 }) };
    float.current = gsap.to(".float", { y: -14, duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut" });
    // tombol utama sedikit tertarik ke arah kursor
    const magnet = root.current.querySelector(".magnet");
    const mx = gsap.quickTo(magnet, "x", { duration: 0.3 });
    const my = gsap.quickTo(magnet, "y", { duration: 0.3 });
    const pull = (e) => {
      const r = magnet.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const near = Math.hypot(dx, dy) < 130;
      mx(near ? dx * 0.2 : 0);
      my(near ? dy * 0.2 : 0);
    };
    window.addEventListener("pointermove", pull);
    return () => window.removeEventListener("pointermove", pull);
  }, { scope: root });

  const move = (e) => {
    const r = stage.current.getBoundingClientRect();
    tilt.current?.x(-26 + ((e.clientX - r.left) / r.width - 0.5) * 50);
    tilt.current?.y(4 - ((e.clientY - r.top) / r.height - 0.5) * 24);
  };
  const shuffle = contextSafe(() => {
    const next = (i + 1 + Math.floor(Math.random() * (books.length - 1))) % books.length;
    if (calm()) return setI(next);
    gsap.timeline()
      .to(".spin", { rotationY: 90, duration: 0.25, ease: "power2.in", overwrite: true })
      .call(() => setI(next))
      .fromTo(".spin", { rotationY: -90 }, { rotationY: 0, duration: 0.5, ease: "back.out(1.8)", immediateRender: false });
  });

  return (
    <section ref={root} className="grid items-center gap-6 md:grid-cols-[1.5fr_1fr]">
      <div className="min-w-0">
        <h1 className="mt-10 mb-4 font-display text-[clamp(38px,7vw,78px)] leading-[1.04] font-extrabold">
          {lines.map((words, l) => (
            <span key={l} className={`block ${l ? "font-medium text-accent italic" : ""}`}>
              {words.map((w) => (
                <span key={w} className="mr-[.25em] inline-block overflow-hidden pb-[.1em] align-bottom"><span className="word inline-block">{w}</span></span>
              ))}
            </span>
          ))}
        </h1>
        <p className="mb-5">{books.length} judul klasik, <span className="free tabular-nums">{free}</span> eksemplar siap dipinjam hari ini. Tanpa daftar akun.</p>
        <Link href="/katalog" className="magnet btn">Jelajahi katalog</Link>
      </div>
      <div ref={stage} onPointerMove={move} className="relative flex flex-col items-center gap-7 overflow-hidden pt-8 pb-2 [perspective:1100px]" style={{ "--cloth": book.color }}>
        <div className="pointer-events-none absolute inset-0 opacity-30" style={{ background: `radial-gradient(closest-side, ${book.color}, transparent)` }} />
        <div className="float relative [transform-style:preserve-3d]" onPointerEnter={() => float.current?.pause()} onPointerLeave={() => float.current?.play()}>
          <div className="spin [transform-style:preserve-3d]">
            <button className="book3d" onClick={(e) => openBook(book, e.currentTarget)} aria-label={`Buka ${book.title}`}>
              <span className="back" /><span className="pages" />
              <Cover book={book} />
            </button>
          </div>
        </div>
        <button className="ghost relative" onClick={shuffle}>Acak buku lain</button>
      </div>
    </section>
  );
}
