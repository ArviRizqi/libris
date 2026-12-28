"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Cover from "@/components/Cover";
import { useLibrary } from "@/components/Library";

export default function Rack() {
  const {books,openBook}=useLibrary();
  const [items,setItems]=useState(null);
  useEffect(()=>{
    function load(){
      setItems(books.flatMap(book=>{
        try {
          const progress=JSON.parse(localStorage.getItem("libris:progress:"+book.id));
          const saved=localStorage.getItem("libris:saved:"+book.id);
          return progress || saved ? [{book,progress,saved}] : [];
        } catch { return []; }
      }).sort((a,b)=>(b.progress?.time||0)-(a.progress?.time||0)));
    }
    load();
    window.addEventListener("storage",load);
    window.addEventListener("libris:shelf",load);
    return ()=>{
      window.removeEventListener("storage",load);
      window.removeEventListener("libris:shelf",load);
    };
  },[books]);
  return <main className="shell min-h-[65vh] py-12">
    <h1 className="font-display text-6xl">Rak Saya</h1>
    <p className="my-6">Buku dan posisi baca tersimpan di browser ini.</p>
    {items?.length===0 && <Link href="/katalog" className="btn">Temukan buku pertama ↗</Link>}
    <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
      {items?.map(({book,progress,saved})=><article key={book.id}>
        <button className="w-full text-left" onClick={e=>openBook(book,e.currentTarget)}>
          <Cover book={book}/><strong className="mt-4 block">{saved?"♥ ":""}{book.title}</strong>
        </button>
        {progress && <progress className="w-full accent-accent" value={progress.chunk} max={progress.pages} aria-label="Posisi baca"/>}
        <Link className="block text-accent underline" href={`/baca/${book.id}`}>{progress?"Lanjutkan":"Mulai"} membaca ↗</Link>
      </article>)}
    </div>
  </main>;
}
