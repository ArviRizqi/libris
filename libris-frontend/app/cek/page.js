"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { api, formatDate } from "@/lib/api";
import { gsap, useGSAP, calm } from "@/lib/gsap";

export default function Cek() {
  const [loan, setLoan] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const root = useRef(null);

  useGSAP(() => {
    if (loan && !calm()) gsap.from(".result", { rotationX: -70, transformOrigin: "top", opacity: 0, duration: 0.6, ease: "back.out(1.5)" });
  }, { scope: root, dependencies: [loan] });

  const submit = async (e) => {
    e.preventDefault();
    const code = new FormData(e.target).get("code").trim();
    setBusy(true);
    setError("");
    setLoan(null);
    try {
      setLoan((await api(`/loans/${encodeURIComponent(code)}`)).data);
    } catch (err) {
      setError(err.message === "Data tidak ditemukan." ? "Kode tidak ditemukan. Periksa lagi kartu pinjammu." : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main ref={root} className="shell min-h-[60vh] max-w-xl">
      <h1 className="my-6 font-display text-5xl font-extrabold">Cek pinjaman</h1>
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <input id="kode" name="code" required pattern="\s*[A-Za-z0-9\-]+\s*" className="field flex-[1_1_200px] uppercase" placeholder="LB-XXXXXXXX" aria-label="Kode pinjam" />
        <button className="btn disabled:opacity-60" disabled={busy}>{busy ? "Mencari…" : "Cek"}</button>
      </form>
      {error && <p role="alert" className="mt-4 text-out">{error}</p>}
      {loan && (
        <div className="result mt-6 space-y-2 border-2 border-dashed border-line bg-panel p-5">
          <b className="font-display text-3xl tracking-wider">{loan.code}</b>
          <p className="font-display text-xl">{loan.book.title}</p>
          <p className="text-muted">{loan.name}, dipinjam {formatDate(loan.loanedAt)}</p>
          <p>{loan.returnedAt ? `Dikembalikan ${formatDate(loan.returnedAt)}` : `Jatuh tempo ${formatDate(loan.dueAt)}`}</p>
          <p className={loan.status === "terlambat" ? "text-out" : "text-ok"}>
            Status: {loan.status}{loan.fine > 0 && `, denda Rp${loan.fine.toLocaleString("id-ID")}`}
          </p>
          {loan.status === "dipinjam" && <Link href={`/baca/${loan.code}`} className="btn">Baca buku</Link>}
        </div>
      )}
    </main>
  );
}
