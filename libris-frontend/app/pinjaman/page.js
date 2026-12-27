"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, clothFor, formatDate } from "@/lib/api";
import { forgetCode, saveCode, savedCodes, setCodes } from "@/lib/loans";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import { useLibrary } from "@/components/Library";

const order = { terlambat: 0, dipinjam: 1, dikembalikan: 2 };

export default function Pinjaman() {
  const { refresh } = useLibrary();
  const [loans, setLoans] = useState(null);
  const [error, setError] = useState("");
  const [sure, setSure] = useState(null);
  const [busy, setBusy] = useState(false);
  const [codeError, setCodeError] = useState("");
  const root = useRef(null);

  const load = useCallback(async () => {
    const codes = savedCodes();
    if (!codes.length) return setLoans([]);
    try {
      const { data } = await api("/loans/lookup", { method: "POST", body: { codes } });
      // kode yang tidak dikenal server lagi dibuang dari perangkat
      setCodes(codes.filter((c) => data.some((l) => l.code === c)));
      setLoans([...data].sort((a, b) => order[a.status] - order[b.status]));
      setError("");
    } catch (e) {
      setError(e.message);
      setLoans((x) => x ?? []);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  useGSAP(() => {
    if (loans?.length && !calm()) gsap.from(".loan", { y: 30, opacity: 0, stagger: 0.07, duration: 0.45, ease: "power2.out", clearProps: "transform,opacity" });
  }, { scope: root, dependencies: [loans === null] });

  const giveBack = async (code) => {
    if (sure !== code) return setSure(code);
    setBusy(true);
    try {
      await api(`/loans/${encodeURIComponent(code)}/return`, { method: "POST" });
      setSure(null);
      await Promise.all([load(), refresh()]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const addCode = async (e) => {
    e.preventDefault();
    const code = new FormData(e.target).get("code").trim();
    setCodeError("");
    try {
      await api(`/loans/${encodeURIComponent(code)}`);
      saveCode(code);
      e.target.reset();
      await load();
    } catch (err) {
      setCodeError(err.message === "Data tidak ditemukan." ? "Kode tidak ditemukan. Periksa lagi kartu pinjammu." : err.message);
    }
  };

  const active = loans?.filter((l) => l.status !== "dikembalikan").length ?? 0;

  return (
    <main ref={root} className="shell max-w-3xl min-h-[60vh]">
      <h1 className="my-6 font-display text-5xl font-extrabold">Pinjaman saya</h1>
      <p className="text-muted">Daftar ini tersimpan di browser ini. Tidak perlu login. Kamu sedang meminjam {active} dari 3 buku.</p>

      {error && <p role="alert" className="mt-4 text-out">{error} <button className="underline" onClick={load}>Coba lagi</button></p>}
      {loans === null && <p className="mt-6" role="status">Mengambil daftar…</p>}
      {loans?.length === 0 && !error && (
        <div className="mt-8 border-2 border-dashed border-line p-8 text-center">
          <p className="font-display text-2xl">Belum ada buku yang dipinjam.</p>
          <Link href="/katalog" className="btn mt-4">Pilih buku di katalog</Link>
        </div>
      )}

      <ul className="mt-6 space-y-4">
        {loans?.map((l) => {
          const done = l.status === "dikembalikan";
          return (
            <li key={l.code} className="loan flex gap-4 border border-line bg-panel p-4" style={{ borderLeft: `8px solid ${clothFor(l.book.id)}` }}>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-display text-xl leading-tight font-extrabold">{l.book.title}</p>
                <p className="text-sm text-muted">{l.code} · dipinjam {formatDate(l.loanedAt)}</p>
                <p className={l.status === "terlambat" ? "text-out" : done ? "text-muted" : "text-ok"}>
                  {done ? `Dikembalikan ${formatDate(l.returnedAt)}` : l.status === "terlambat" ? `Terlambat sejak ${formatDate(l.dueAt)}` : `Kembali sebelum ${formatDate(l.dueAt)}`}
                  {l.fine > 0 && `, denda Rp${l.fine.toLocaleString("id-ID")}`}
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  {l.status === "dipinjam" && <Link href={`/baca/${l.code}`} className="btn">Baca</Link>}
                  {!done && <button className="ghost disabled:opacity-60" disabled={busy} onClick={() => giveBack(l.code)}>{sure === l.code ? "Yakin kembalikan?" : "Kembalikan"}</button>}
                  {sure === l.code && <button className="px-2 text-sm text-muted underline" onClick={() => setSure(null)}>Batal</button>}
                  {done && <button className="ghost" onClick={() => { forgetCode(l.code); load(); }}>Hapus dari daftar</button>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <form onSubmit={addCode} className="mt-10 border-t border-line pt-6">
        <label htmlFor="kode" className="font-medium">Punya kode dari perangkat lain?</label>
        <div className="mt-2 flex flex-wrap gap-2">
          <input id="kode" name="code" required pattern="\s*[A-Za-z0-9\-]+\s*" className="field flex-[1_1_200px] uppercase" placeholder="LB-XXXXXXXX" />
          <button className="ghost">Tambahkan</button>
        </div>
        {codeError && <p role="alert" className="mt-2 text-out">{codeError}</p>}
      </form>
    </main>
  );
}
