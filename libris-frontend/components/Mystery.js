"use client";
import { useRef } from "react";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import { useLibrary } from "./Library";

const clues = [
  [84,"Sesosok makhluk. Seorang pencipta. Siapa monster sebenarnya?"],
  [1342,"Dua kepala keras dan kesan pertama yang keliru."],
  [11,"Seekor kelinci terlambat. Sebuah lubang tanpa dasar."]
];

export default function Mystery() {
  const { books, openBook } = useLibrary();
  const root = useRef(null);
  const picks = clues.map(([id, text]) => [books.find(b=>b.gutenbergId===id),text]).filter(([b])=>b);
  const { contextSafe } = useGSAP(()=>{
    if (root.current && !calm()) gsap.from(".parcel", { scrollTrigger:{trigger:root.current,start:"top 78%",once:true}, y:32, opacity:0, stagger:.12, duration:.65, ease:"power3.out" });
  },{scope:root});
  const reveal = contextSafe((book, el)=>{
    if (calm()) return openBook(book,el);
    gsap.fromTo(el.querySelector("b"),{scale:1},{scale:1.35,rotation:12,yoyo:true,repeat:1,duration:.16,overwrite:true,onComplete:()=>openBook(book,el)});
  });
  if (!picks.length) return null;
  return <section className="mystery" ref={root}>
    <p className="label">01 / Kencan buta dengan buku</p>
    <h2>Pilih tanpa melihat judul.</h2>
    <div className="flex flex-wrap justify-center gap-6">
      {picks.map(([book,text],i)=><button className="parcel" key={book.id} onClick={e=>reveal(book,e.currentTarget)}>
        <b>0{i+1}</b>{text}<small>Buka bungkus ↗</small>
      </button>)}
    </div>
  </section>;
}
