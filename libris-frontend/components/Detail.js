"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import Cover from "./Cover";

export default function Detail({ book, from, onClose }) {
  const dialog = useRef(null);
  const key = "libris:saved:" + book.id;
  const [saved,setSaved] = useState(false);
  const [started,setStarted] = useState(false);
  const [error,setError] = useState("");
  useGSAP(()=>{
    const el = dialog.current;
    el.showModal();
    try {
      setSaved(!!localStorage.getItem(key));
      setStarted(!!localStorage.getItem("libris:chunk:"+book.id));
    } catch { setError("Penyimpanan browser tidak tersedia."); }
    if (!calm()) gsap.from(el,{y:(from.top-innerHeight/2)*.1,scale:.94,opacity:0,duration:.32,ease:"power3.out"});
    return ()=>el.close();
  },{scope:dialog});
  function toggle(){
    try {
      if(saved) localStorage.removeItem(key);
      else localStorage.setItem(key,"1");
      setSaved(!saved);
      window.dispatchEvent(new Event("libris:shelf"));
    } catch { setError("Rak tidak dapat disimpan di browser ini."); }
  }
  return <dialog ref={dialog} aria-labelledby="book-title" onCancel={onClose} onClick={e=>{if(e.target===dialog.current) onClose();}}
    className="m-auto max-h-[90dvh] w-[min(92vw,720px)] bg-panel text-ink backdrop:bg-black/60">
    <div className="relative grid items-center gap-7 p-7 sm:grid-cols-[36%_1fr] sm:p-12">
      <button className="absolute top-2 right-4 text-3xl" aria-label="Tutup" onClick={onClose}>×</button>
      <div className="mx-auto w-28 sm:w-full"><Cover book={book}/></div>
      <div>
        <p className="label">{book.category}</p>
        <h2 className="my-3 font-display text-3xl" id="book-title">{book.title}</h2>
        <p>{book.author}</p>
        <p className="my-5 max-h-[24dvh] overflow-auto text-muted">{book.description}</p>
        <div className="flex flex-wrap gap-2">
          {book.audioOnly ? <a className="btn" href={`https://www.gutenberg.org/ebooks/${book.gutenbergId}`}>Dengarkan di Gutenberg ↗</a> : <Link className="btn" href={`/baca/${book.id}`} onClick={onClose}>{started?"Lanjutkan":"Mulai"} membaca ↗</Link>}
          <button className="ghost" onClick={toggle} aria-pressed={saved}>{saved?"Hapus dari rak":"Simpan ke rak"}</button>
        </div>
        <p role="status">{error}</p>
        <a className="mt-5 inline-block text-sm underline" href={`https://www.gutenberg.org/ebooks/${book.gutenbergId}`}>Project Gutenberg ↗</a>
      </div>
    </div>
  </dialog>;
}
