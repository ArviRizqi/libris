"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLibrary } from "./Library";
import { gsap, useGSAP, calm } from "@/lib/gsap";

function latest(books) {
  let last = null;
  for (const book of books) {
    try {
      const progress = JSON.parse(localStorage.getItem("libris:progress:" + book.id));
      if (progress?.time > (last?.time ?? 0) && progress.chunk >= 1 && progress.chunk < progress.pages) {
        last = { book, time: progress.time, percent: Math.floor(100 * progress.chunk / progress.pages) };
      }
    } catch { /* Riwayat tidak tersedia atau rusak. */ }
  }
  return last;
}

export default function ReadingPass() {
  const { books } = useLibrary();
  const [last, setLast] = useState(null);
  const root = useRef(null);
  useEffect(() => {
    const refresh = () => setLast(latest(books));
    refresh();
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [books]);

  useGSAP(() => {
    if (calm()) return;
    gsap.from(".postmark", {
      scrollTrigger: { trigger: root.current, start: "top 75%", once: true },
      opacity: 0, scale: 1.45, rotation: 10, duration: .45, ease: "power3.out",
    });
  }, { scope: root });

  const book = last?.book ?? books.find(b => b.gutenbergId === 120) ?? books[0];
  return <section className="farewell" ref={root} aria-labelledby="farewell-title">
    <div>
      <p className="label">Atlas Cerita &nbsp; / &nbsp; Epilog</p>
      <h2 id="farewell-title">{last ? <>Kembali ke<br/><em>ceritamu.</em></> : <>Mulai dari<br/><em>satu halaman.</em></>}</h2>
      <Link className="collection-link" href="/katalog">Jelajahi semua buku ↗</Link>
    </div>
    <div className="reading-pass">
      <div className="ticket-body">
        <p className="label">{last ? "Terakhir dibaca" : "Pilihan untukmu"}</p>
        <h3>{book.title}</h3>
        <p>{book.author}</p>
        {last && <div className="ticket-progress">
          <progress max="100" value={last.percent} aria-label="Progres membaca"/>
          <span>{last.percent}%</span>
        </div>}
        <Link className="btn" href={"/baca/"+book.id}>{last ? "Lanjutkan" : "Mulai"} membaca →</Link>
      </div>
      <div className="stub" aria-hidden="true">
        <span className="label">LIBRIS</span>
        <svg className="postmark" viewBox="0 0 100 100" fill="none" stroke="currentColor">
          <circle cx="50" cy="50" r="47" strokeWidth="2"/>
          <circle cx="50" cy="50" r="42" strokeDasharray="1 3"/>
          <circle cx="50" cy="50" r="29"/>
          <path d="M50 10 56 43 90 50 56 57 50 90 44 57 10 50 44 43Z"/>
          <path fill="currentColor" d="M50 10 50 50 44 43ZM90 50 50 50 56 43ZM50 90 50 50 56 57ZM10 50 50 50 44 57Z"/>
          <path d="M26 26 74 74M26 74 74 26"/>
        </svg>
        <span className="label">Nº {String(book.gutenbergId).padStart(5,"0")}</span>
      </div>
    </div>
  </section>;
}
