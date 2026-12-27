import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useGSAP } from "@gsap/react";
import { books as seed } from "./data.js";
import { HeroBook, Marquee, Mood, Guess } from "./Extras.jsx";

gsap.registerPlugin(Flip, useGSAP);
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const viewFromHash = () => (location.hash === "#katalog" ? "katalog" : "beranda");

function Cover({ book }) {
  return (
    <div className="cover" data-cat={book.category} style={{ "--cloth": book.color }}>
      {book.coverUrl ? (
        <img src={book.coverUrl} alt="" />
      ) : (
        <>
          <span className="cover-title">{book.title}</span>
          <span className="emblem" />
          <span className="cover-author">{book.author}</span>
        </>
      )}
    </div>
  );
}

function Home({ books, onOpen }) {
  const root = useRef(null);
  useGSAP(() => {
    if (calm()) return;
    gsap.from(".line > span", { yPercent: 110, duration: 0.9, stagger: 0.12, ease: "power4.out" });
    gsap.from(".spine", { y: -90, rotation: -8, opacity: 0, duration: 0.7, stagger: 0.05, delay: 0.25, ease: "bounce.out", clearProps: "transform,opacity" });
  }, { scope: root });

  const lean = (i) => {
    if (calm()) return;
    root.current.querySelectorAll(".spine").forEach((el, j) => {
      const d = j - i;
      gsap.to(el, { y: d === 0 ? -34 : 0, rotation: Math.abs(d) === 1 ? d * 4 : 0, duration: 0.35, ease: "back.out(2)", overwrite: true });
    });
  };

  const free = books.reduce((n, b) => n + b.available, 0);
  return (
    <main ref={root}>
      <section className="hero">
      <div>
        <h1>
          <span className="line"><span>Tarik satu buku,</span></span>
          <span className="line"><span><em>mulai satu cerita.</em></span></span>
        </h1>
        <p>{books.length} judul klasik, {free} eksemplar siap dipinjam hari ini. Tanpa daftar akun.</p>
        <a className="btn" href="#katalog">Jelajahi katalog</a>
      </div>
        <HeroBook books={books} Cover={Cover} onOpen={onOpen} />
      </section>
      <section className="shelf-wrap" aria-label="Rak buku">
        <div className="shelf" onMouseLeave={() => lean(-9)}>
          {books.map((b, i) => (
            <button
              key={b.id}
              className="spine"
              style={{ "--cloth": b.color, height: 230 + ((i * 37) % 80), width: 50 + ((i * 13) % 22) }}
              onMouseEnter={() => lean(i)}
              onFocus={() => lean(i)}
              onClick={(e) => onOpen(b, e.currentTarget)}
              aria-label={`${b.title}, ${b.author}`}
            >
              <span>{b.title}</span>
            </button>
          ))}
        </div>
        <div className="plank" />
      </section>
      <Marquee books={books} />
      <Mood books={books} Cover={Cover} onOpen={onOpen} />
      <Guess books={books} onOpen={onOpen} />
    </main>
  );
}

function Catalog({ books, onOpen }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Semua");
  const [onlyFree, setOnlyFree] = useState(false);
  const grid = useRef(null);
  const flip = useRef(null);
  const cats = ["Semua", ...new Set(books.map((b) => b.category))];

  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return new Set(
      books
        .filter((b) => (cat === "Semua" || b.category === cat) && (!onlyFree || b.available > 0) && `${b.title} ${b.author}`.toLowerCase().includes(k))
        .map((b) => b.id)
    );
  }, [books, q, cat, onlyFree]);

  // simpan posisi sebelum filter berubah, lalu animasikan ke posisi baru
  const change = (setter, value) => {
    if (!calm()) flip.current = Flip.getState(grid.current.children);
    setter(value);
  };
  useLayoutEffect(() => {
    if (!flip.current) return;
    Flip.from(flip.current, {
      duration: 0.55,
      ease: "power2.inOut",
      absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.4 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.8, duration: 0.3 }),
    });
    flip.current = null;
  }, [shown]);

  return (
    <main className="catalog">
      <h2>Katalog</h2>
      <div className="tools">
        <input id="cari" type="search" placeholder="Cari judul atau penulis" aria-label="Cari judul atau penulis" value={q} onChange={(e) => change(setQ, e.target.value)} />
        <label className="check">
          <input id="tersedia" type="checkbox" checked={onlyFree} onChange={(e) => change(setOnlyFree, e.target.checked)} />
          Hanya yang tersedia
        </label>
      </div>
      <div className="chips">
        {cats.map((c) => (
          <button key={c} aria-pressed={c === cat} onClick={() => change(setCat, c)}>{c}</button>
        ))}
      </div>
      <p className="count" aria-live="polite">{shown.size} buku</p>
      <div className="grid" ref={grid}>
        {books.map((b) => (
          <button key={b.id} className="card" style={{ display: shown.has(b.id) ? "" : "none" }} onClick={(e) => onOpen(b, e.currentTarget.querySelector(".cover"))}>
            <Cover book={b} />
            <strong>{b.title}</strong>
            <span className={b.available ? "ok" : "out"}>{b.available ? `${b.available} tersedia` : "Sedang dipinjam"}</span>
          </button>
        ))}
      </div>
      {shown.size === 0 && <p className="empty">Tidak ada buku yang cocok. Coba kata lain atau pilih kategori Semua.</p>}
    </main>
  );
}

function Detail({ book, from, loans, onBorrow, onClose }) {
  const dlg = useRef(null);
  const [loan, setLoan] = useState(null);
  const [error, setError] = useState("");

  useGSAP(() => {
    dlg.current.showModal();
    if (calm()) return;
    const cover = dlg.current.querySelector(".cover");
    const to = cover.getBoundingClientRect();
    gsap.from(cover, { x: from.left - to.left, y: from.top - to.top, scaleX: from.width / to.width, scaleY: from.height / to.height, transformOrigin: "top left", duration: 0.65, ease: "power3.inOut" });
    gsap.from(".info > *", { opacity: 0, y: 18, stagger: 0.07, delay: 0.3, duration: 0.4 });
  }, { scope: dlg });

  useGSAP(() => {
    if (!loan || calm()) return;
    gsap.from(".ticket", { rotationX: -80, transformOrigin: "top", opacity: 0, duration: 0.6, ease: "back.out(1.6)" });
    gsap.from(".stamp", { scale: 3, opacity: 0, rotation: 20, delay: 0.5, duration: 0.3, ease: "power4.in" });
  }, { scope: dlg, dependencies: [loan] });

  const submit = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const email = form.get("email").trim().toLowerCase();
    if (loans.filter((l) => l.email === email).length >= 3) return setError("Email ini sudah meminjam 3 buku. Kembalikan satu dulu.");
    const due = new Date(Date.now() + 14 * 864e5).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    const next = { code: "LB-" + Math.random().toString(36).slice(2, 7).toUpperCase(), name: form.get("name").trim(), email, due, bookId: book.id };
    onBorrow(next);
    setLoan(next);
  };

  return (
    <dialog ref={dlg} onClose={onClose} aria-labelledby="detail-title">
      <button className="close" onClick={() => dlg.current.close()}>Tutup</button>
      <div className="detail">
        <Cover book={book} />
        <div className="info">
          <h3 id="detail-title">{book.title}</h3>
          <p className="by">{book.author} · {book.category}</p>
          <p>{book.description}</p>
          <p className={book.available ? "ok" : "out"}>{book.available} dari {book.total} eksemplar tersedia</p>
          {loan ? (
            <div className="ticket">
              <span>Kartu pinjam</span>
              <b>{loan.code}</b>
              <span>{loan.name}, kembali sebelum {loan.due}</span>
              <i className="stamp">Dipinjam</i>
            </div>
          ) : book.available > 0 ? (
            <form onSubmit={submit}>
              <input id="nama" name="name" required pattern=".*\S.*" placeholder="Nama" aria-label="Nama" />
              <input id="email" name="email" type="email" required placeholder="Email" aria-label="Email" />
              <button className="btn">Pinjam 14 hari</button>
              {error && <p className="out" role="alert">{error}</p>}
            </form>
          ) : (
            <p>Semua eksemplar sedang dipinjam. Cek lagi nanti.</p>
          )}
          <a href={book.readUrl} target="_blank" rel="noreferrer">Baca di Project Gutenberg</a>
        </div>
      </div>
    </dialog>
  );
}

export default function App() {
  const [view, setView] = useState(viewFromHash);
  const [loans, setLoans] = useState([]);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    const sync = () => { setView(viewFromHash()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const books = seed.map((b) => ({ ...b, available: b.available - loans.filter((l) => l.bookId === b.id).length }));
  const openBook = (b, el) => setOpen({ id: b.id, from: el.getBoundingClientRect() });
  const Page = view === "katalog" ? Catalog : Home;

  return (
    <div className="page">
      <header>
        <a className="logo" href="#beranda">Libris</a>
        <nav>
          <a href="#beranda" aria-current={view === "beranda" ? "page" : undefined}>Beranda</a>
          <a href="#katalog" aria-current={view === "katalog" ? "page" : undefined}>Katalog</a>
        </nav>
      </header>
      <Page books={books} onOpen={openBook} />
      <footer>Prototipe. Stok dan peminjaman adalah data contoh.</footer>
      {open && <Detail book={books.find((b) => b.id === open.id)} from={open.from} loans={loans} onBorrow={(l) => setLoans((x) => [...x, l])} onClose={() => setOpen(null)} />}
    </div>
  );
}
