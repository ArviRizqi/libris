"use client";
import { useRef, useState } from "react";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import { api, formatDate } from "@/lib/api";
import { saveCode } from "@/lib/loans";
import Link from "next/link";
import Cover from "./Cover";

export default function Detail({ book, from, onBorrowed, onClose }) {
  const dlg = useRef(null);
  const [loan, setLoan] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useGSAP(() => {
    if (!dlg.current.open) dlg.current.showModal();
    if (calm()) return;
    const cover = dlg.current.querySelector(".cover");
    const to = cover.getBoundingClientRect();
    gsap.from(cover, { x: from.left - to.left, y: from.top - to.top, scaleX: from.width / to.width, scaleY: from.height / to.height, transformOrigin: "top left", duration: 0.65, ease: "power3.inOut" });
    gsap.from(".info > *", { opacity: 0, y: 18, stagger: 0.07, delay: 0.3, duration: 0.4 });
  }, { scope: dlg });

  useGSAP(() => {
    if (!loan || calm()) return;
    gsap.from(".ticket", { rotationX: -80, transformOrigin: "top", opacity: 0, duration: 0.6, ease: "back.out(1.6)" });
    gsap.from(".stamp", { scale: 3, opacity: 0, delay: 0.5, duration: 0.3, ease: "power4.in" });
  }, { scope: dlg, dependencies: [loan] });

  const submit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    setBusy(true);
    setError("");
    try {
      const { data } = await api("/loans", { method: "POST", body: { book_id: book.id, name: form.get("name").trim(), email: form.get("email").trim() } });
      saveCode(data.code);
      setLoan(data);
      onBorrowed();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog ref={dlg} onClose={onClose} aria-labelledby="detail-title" className="m-auto w-[min(720px,calc(100%-24px))] rounded-md bg-panel p-5 text-ink backdrop:bg-black/70">
      <button className="ml-auto block text-sm text-muted" onClick={() => dlg.current.close()}>Tutup</button>
      <div className="grid items-start gap-7 pt-2 sm:grid-cols-[220px_minmax(0,1fr)]">
        <Cover book={book} className="mx-auto max-w-[150px] sm:max-w-none" />
        <div className="info space-y-3">
          <h3 id="detail-title" className="font-display text-3xl leading-tight font-extrabold">{book.title}</h3>
          <p className="text-muted">{[book.author, book.category, book.year].filter(Boolean).join(" · ")}</p>
          <p>{book.description}</p>
          <p className={book.available ? "text-ok" : "text-out"}>{book.available} dari {book.total} eksemplar tersedia</p>
          {loan ? (
            <div className="ticket relative flex flex-col gap-1 border-2 border-dashed border-line p-4">
              <span>Kartu pinjam. Tersimpan di Pinjaman Saya di perangkat ini.</span>
              <b className="font-display text-3xl tracking-wider">{loan.code}</b>
              <span>{loan.name}, kembali sebelum {formatDate(loan.dueAt)}</span>
              <i className="stamp absolute top-3 right-3 -rotate-12 border-[3px] border-accent px-2 font-display font-extrabold text-accent uppercase not-italic">Dipinjam</i>
            </div>
          ) : book.available > 0 ? (
            <form onSubmit={submit} className="grid gap-2">
              <input className="field" id="nama" name="name" required pattern=".*\S.*" placeholder="Nama" aria-label="Nama" />
              <input className="field" id="email" name="email" type="email" required placeholder="Email" aria-label="Email" />
              <button className="btn disabled:opacity-60" disabled={busy}>{busy ? "Memproses…" : "Pinjam 14 hari"}</button>
              {error && <p className="text-out" role="alert">{error}</p>}
            </form>
          ) : (
            <p>Semua eksemplar sedang dipinjam. Cek lagi nanti.</p>
          )}
          {loan && book.gutenbergId ? (
            <Link href={`/baca/${loan.code}`} className="btn" onClick={() => dlg.current.close()}>Baca sekarang</Link>
          ) : (
            book.gutenbergId && <p className="text-sm text-muted">Pinjam dulu untuk membaca di Libris.</p>
          )}
        </div>
      </div>
    </dialog>
  );
}
