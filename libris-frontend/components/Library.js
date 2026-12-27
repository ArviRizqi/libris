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
      setBooks(await getBooks());
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const openBook = (book, el) => setOpen({ id: book.id, from: el.getBoundingClientRect() });

  return (
    <Ctx.Provider value={{ books, openBook, refresh }}>
      {!reading && <header className="shell flex items-center justify-between py-5">
        <Link href="/" className="font-display text-3xl font-extrabold">Libris</Link>
        <nav className="flex gap-5 font-medium">
          {[["/", "Beranda"], ["/katalog", "Katalog"], ["/pinjaman", "Pinjaman Saya"]].map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={`border-b-[3px] ${path === href ? "border-accent" : "border-transparent text-muted"}`}>
              {label}
            </Link>
          ))}
        </nav>
      </header>}
      {path === "/pinjaman" || path.startsWith("/baca/") || books?.length ? (
        children
      ) : (
        <div className="shell min-h-[50vh] py-16 text-center" role="status">
          <p>{error || (books ? "Belum ada buku. Jalankan `php artisan migrate:fresh --seed`." : "Mengambil buku dari rak…")}</p>
          {(error || books) && <button className="ghost mt-4" onClick={refresh}>Coba lagi</button>}
        </div>
      )}
      {!reading && <footer className="shell py-10 text-xs text-muted">Libris, proyek portofolio.</footer>}
      {open && (
        <Detail book={books.find((b) => b.id === open.id)} from={open.from} onBorrowed={refresh} onClose={() => setOpen(null)} />
      )}
    </Ctx.Provider>
  );
}
