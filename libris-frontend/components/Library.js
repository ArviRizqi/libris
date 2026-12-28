"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getBooks } from "@/lib/api";
import Detail from "./Detail";

const Ctx = createContext(null);
export const useLibrary = () => useContext(Ctx);

export default function Library({ children }) {
  const [books, setBooks] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const path = usePathname();
  const reading = path.startsWith("/baca/");

  const refresh = useCallback(async () => {
    try {
      setBooks((await getBooks()).filter(b => b.gutenbergId));
      setError("");
    } catch (e) {
      setError("Rak belum bisa dimuat. Periksa koneksi lalu coba lagi.");
    }
  }, []);
  useEffect(() => { if (!reading && !books) refresh(); }, [refresh, reading, books]);

  useEffect(() => { setOpen(null); }, [path]);
  const openBook = (book, el) => setOpen({ id: book.id, from: el.getBoundingClientRect() });

  return (
    <Ctx.Provider value={{ books, openBook, refresh }}>
      {!reading && <header className="shell flex items-center justify-between py-5">
        <Link href="/" className="font-display text-3xl font-extrabold">Libris</Link>
        <nav className="flex gap-3 text-sm sm:gap-6 font-medium">
          {[["/", "Beranda"], ["/katalog", "Jelajahi"], ["/rak", "Rak Saya"]].map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={`border-b-[3px] ${path === href ? "border-accent" : "border-transparent text-muted"}`}>
              {label}
            </Link>
          ))}
        </nav>
      </header>}
      {path.startsWith("/baca/") || books?.length ? (
        children
      ) : (
        <div className="shell min-h-[50vh] py-16 text-center" role="status">
          <p>{error || (books ? "Belum ada buku digital." : "Mengambil buku dari rak…")}</p>
          {(error || books) && <button className="ghost mt-4" onClick={refresh}>Coba lagi</button>}
        </div>
      )}
      {!reading && <footer className="shell endnotes">
        <Link href="/" className="font-display text-3xl font-extrabold">Libris.</Link>
        <span>Teks dari <a href="https://www.gutenberg.org/">Project Gutenberg</a></span>
        <nav aria-label="Navigasi bawah">
          <Link href="/katalog">Jelajahi</Link>
          <Link href="/rak">Rak Saya</Link>
          {path === "/" && <a href="#awal" onClick={e=>{e.preventDefault();window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});document.querySelector("header a")?.focus({preventScroll:true});}}>Ke atas ↑</a>}
        </nav>
      </footer>}
      {open && (
        <Detail book={books.find((b) => b.id === open.id)} from={open.from} onClose={() => setOpen(null)} />
      )}
    </Ctx.Provider>
  );
}
