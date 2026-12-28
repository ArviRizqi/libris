"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import { useLibrary } from "./Library";

const places = [
  { id: 2701, x: 21, y: 37, name: "Paus putih", clue: "Sampai ke ujung laut, Ahab hanya mencari satu paus." },
  { id: 120, x: 52, y: 56, name: "Kapal layar", clue: "Di dalam peti pelaut tua, Jim menemukan peta yang diincar para perompak." },
  { id: 345, x: 88, y: 31, name: "Kastel", clue: "Tamu boleh masuk ke kastel sang Count. Keluar adalah perkara lain." },
];

const maps = [
  { title: "Laut & legenda", image: "/atlas.png", places },
  { title: "Kebun ajaib", image: "/garden.png", places: [
    { id:11, x:16, y:51, name:"Kelinci", clue:"Seekor kelinci memeriksa jam sakunya. Alice pun melupakan segalanya." },
    { id:113, x:47, y:47, name:"Pintu", clue:"Sepuluh tahun terkunci, sebuah taman menunggu Mary menemukan kuncinya." },
    { id:55, x:87, y:38, name:"Kota Zamrud", clue:"Dorothy menyusuri jalan bata kuning demi menemukan jalan pulang." },
  ] },
  { title: "London ganjil", image: "/london.png", places: [
    { id:1661, x:11, y:42, name:"Lup", clue:"Bagi Holmes, noda kecil di lengan baju bisa mengubah seluruh perkara." },
    { id:35, x:44, y:44, name:"Mesin waktu", clue:"Tahun 802.701. Manusia masih ada, tetapi tak lagi seperti yang kita kenal." },
    { id:36, x:85, y:23, name:"Tripod", clue:"Sebuah silinder jatuh di Inggris. Tak lama kemudian, London mulai berlari." },
  ] },
];

export default function Hero() {
  const { books, openBook } = useLibrary();
  const root = useRef(null);
  const [selected, setSelected] = useState(120);
  const [slide,setSlide] = useState(0);
  const touch = useRef(null);
  const atlas = maps[slide];
  function turn(n) {
    const next = (n + maps.length) % maps.length;
    setSlide(next);
    setSelected(maps[next].places[1].id);
  }
  const routes = atlas.places.map(p => ({ ...p, book: books.find(b => b.gutenbergId === p.id) })).filter(p => p.book);
  const active = routes.find(p => p.id === selected) || routes[0];
  const book = active?.book || books[0];

  useGSAP(() => {
    if (calm()) return;
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(".atlas-title h1", { y: 22, opacity: 0, duration: .65 })
      .from(".panorama", { clipPath: "inset(0 49% 0 49%)", duration: 1.05 }, .05)
      .from(".waypoint", { scale: 0, stagger: .1, duration: .38, ease: "back.out(1.6)" }, .7);
    gsap.to(".compass", { rotation: 120, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: .7 } });
  }, { scope: root });
  useGSAP(() => {
    if (!calm()) gsap.from(".log-entry", { opacity: 0, y: 8, duration: .36 });
  }, { scope: root, dependencies: [selected], revertOnUpdate: true });

  return <section className="atlas" ref={root}>
    <div className="atlas-title">
      <span className="label">Vol. 0{slide+1} <br/>Peta bacaan</span>
      <h1>Atlas <em>Cerita</em></h1>
      <button className="lucky" onClick={e=>openBook(books[Math.floor(Math.random()*books.length)],e.currentTarget)}>
        <span className="compass" aria-hidden="true">✵</span> Acak buku
      </button>
    </div>
    <div role="region" aria-roledescription="karusel" aria-label="Peta cerita"
      onKeyDown={e=>{
        if(e.key==="ArrowRight") turn(slide+1);
        if(e.key==="ArrowLeft") turn(slide-1);
      }}>
    <div className="panorama" onTouchStart={e=>{touch.current=e.touches[0];}}
      onTouchEnd={e=>{
        if (!touch.current) return;
        const dx=e.changedTouches[0].clientX-touch.current.clientX;
        const dy=e.changedTouches[0].clientY-touch.current.clientY;
        if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) turn(slide+(dx<0?1:-1));
        touch.current=null;
      }}>
      {maps.map((map,i)=><Image key={map.image} src={map.image} width={1942} height={809}
        sizes="(max-width: 1100px) 100vw, 1068px" alt={map.places.map(p=>p.name).join(", ")}
        aria-hidden={slide!==i} loading="eager" fetchPriority={i===0?"high":"low"}
        className={slide===i?"visible-map":""}/>)}
      {routes.map((p,i)=><button key={p.id} className="waypoint" style={{left:p.x+"%",top:p.y+"%"}}
        aria-label={p.name+": "+p.book.title} aria-pressed={active===p}
        onClick={()=>setSelected(p.id)}><span>0{i+1}</span></button>)}
    </div>
    <div className="map-nav">
      <button onClick={()=>turn(slide-1)} aria-label="Peta sebelumnya">←</button>
      <div aria-live="polite">{maps.map((map,i)=><button key={map.title} aria-pressed={i===slide} onClick={()=>turn(i)}>
        <span>0{i+1}</span> <strong>{map.title}</strong>
      </button>)}</div>
      <button onClick={()=>turn(slide+1)} aria-label="Peta berikutnya">→</button>
    </div>
    </div>
    <div className="shiplog">
      <div className="chart-key">
        <p className="label">Pilih titik di peta</p>
        <div>{routes.map(p=><button key={p.id} aria-pressed={active===p} onClick={()=>setSelected(p.id)}>{p.name}</button>)}</div>
      </div>
      <div aria-live="polite" className="log-entry">
        <button onClick={e=>openBook(book,e.currentTarget)}>{book.title} ↗</button>
        <p>{active?.clue || book.author}</p>
      </div>
      <Link className="btn" href={`/baca/${book.id}`}>Baca sekarang →</Link>
    </div>
  </section>;
}

