"use client";
import { useState, useRef } from "react";
import { useLibrary } from "./Library";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import Cover from "./Cover";

const trails = [
  ["Di balik cermin", "Tiga wajah yang tak lagi dikenali pemiliknya.", [
    [174,"Sebuah potret menanggung semua dosa yang tak terlihat di wajah Dorian."],
    [43,"Seorang dokter mencoba memisahkan dua sisi dirinya di laboratorium."],
    [5200,"Gregor terbangun dengan tubuh asing. Yang ia cemaskan justru kereta ke kantor."],
  ]],
  ["Surat yang mengubah segalanya", "Baca tiga kisah ini dengan memperhatikan siapa yang memegang pena.", [
    [1342,"Surat Darcy membuat Elizabeth membaca ulang kesan pertamanya."],
    [1260,"Sebuah surat yang terlambat sampai mengubah masa depan Jane."],
    [345,"Susun sendiri jejak sang Count dari surat, telegram, dan buku harian."],
  ]],
  ["Ketika sains lepas kendali", "Dari meja percobaan hingga langit London.", [
    [84,"Victor berhasil menciptakan kehidupan. Siapa yang harus merawatnya?"],
    [35,"Melompat jauh ke depan membuat sang penjelajah meragukan arti kemajuan."],
    [36,"Teknologi manusia tampak sederhana dari balik mesin perang Mars."],
  ]],
];

export function Curator(){
  const {books,openBook}=useLibrary();
  const [index,setIndex]=useState(0);
  const root=useRef(null);
  const options=trails.filter(t=>t[2].some(([id])=>books.some(b=>b.gutenbergId===id)));
  const trail=options[index];
  useGSAP(()=>{
    if(trail && !calm()) gsap.from(".trail-book",{y:22,opacity:0,stagger:.08,duration:.48,scrollTrigger:{trigger:root.current,start:"top 84%",once:true}});
  },{scope:root,dependencies:[index],revertOnUpdate:true});
  if(!trail) return null;
  return <section className="curator" ref={root}>
    <div>
      <p className="label">03 / Meja kurator</p>
      <h2>Satu tema,<br/><em>tiga cerita.</em></h2>
      {options.map(([name],i)=><button className="trail" key={name} aria-pressed={i===index} onClick={()=>setIndex(i)}>{name}<span>↗</span></button>)}
    </div>
    <div aria-live="polite">
      <p className="trail-caption">{trail[1]}</p>
      <div className="trail-list">{trail[2].map(([id,why])=>{
        const book=books.find(b=>b.gutenbergId===id);
        return book && <button className="trail-book" key={id} onClick={e=>openBook(book,e.currentTarget)}>
          <Cover book={book}/><span><strong>{book.title}</strong>{why}</span>
        </button>;
      })}</div>
    </div>
  </section>;
}
