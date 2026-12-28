"use client";
import {useEffect, useRef, useState} from "react";

import {gsap, calm} from "@/lib/gsap";

const rooms = {study:"Saffron", night:"Kobalt", rain:"Lavender", forest:"Pistachio", plain:"Monokrom"};

export function Rhythm({position,total,chapters,marks,jump,minutes}) {
  const [preview,setPreview]=useState(null);
  const value=preview??position;
  const ratio=(value-1)/Math.max(1,total-1);
  const chapter=chapters.filter(c=>c<=value).length;
  return <aside className="rhythm" aria-label="Navigasi bacaan">
    <div><strong>{Math.round(ratio*100)}%</strong><small>{preview!==null?"Lompat ke "+value:chapter?"Bagian "+chapter:"Pembuka"}</small></div>
    <div className="signal">
      {Array.from({length:81},(_,i)=>{
        const at=Math.round((total-1)*i/80)+1;
        const near=c=>Math.abs(c-at)<=Math.max(.5,total/160);
        const level=chapters.some(near)?95:18+Math.abs(Math.sin(i*.47)*Math.cos(i*.14))*48;
        return <i key={i} className={marks.some(m=>near(m.c))?"saved":i<=ratio*80?"passed":""} style={{"--level":level+"%"}}/>;
      })}
      <input type="range" aria-label="Posisi bacaan" min="1" max={total} value={value}
        onChange={e=>setPreview(+e.target.value)}
        onPointerUp={e=>{jump(+e.currentTarget.value);setPreview(null);}}
        onPointerCancel={()=>setPreview(null)}
        onKeyUp={e=>{if(preview!==null){jump(preview);setPreview(null);}}}
        onBlur={()=>setPreview(null)}/>
    </div>
    <small>±{minutes} mnt</small>
  </aside>;
}

export function Controls({room,choose,mode,changeMode}) {
  const sound=useRef(null);
  const [playing,setPlaying]=useState(false);
  const [failed,setFailed]=useState(false);
  return <div className="preferences">
    <p className="label">Cara membaca</p>
    {["Buku","Gulir","Zen"].map(m=><button key={m} aria-pressed={mode===m} onClick={()=>changeMode(m)}>{m==="Buku"?"Kolom":m}</button>)}
    <p className="label">Suasana</p>
    {Object.entries(rooms).map(([id,title])=><button key={id} aria-pressed={room===id} onClick={()=>choose(id)}>{title}</button>)}
    <audio loop preload="none" src="/rain.wav" ref={sound} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}/>
    <p className="label">Suara latar</p>
    <button aria-pressed={playing} onClick={async()=>{
      const audio=sound.current;
      audio.volume=.28;
      if(!audio.paused) return audio.pause();
      try {await audio.play();setFailed(false);} catch {setFailed(true);}
    }}>{playing?"Matikan hujan":"Putar hujan"}</button>
    {failed && <small>Audio tidak bisa diputar.</small>}
  </div>;
}

function Contents({meta, jump}) {
  const entries = meta.chapters.filter(c=>c>meta.contents);
  const numbered = entries.filter(c=>/^chapter\s+\d+\b/i.test(meta.titles[c]));
  const first = numbered[0] ?? entries[0];
  return <nav className="reading-index" aria-label="Daftar isi buku" lang="id">
    <div className="index-head">
      <h2>Daftar isi</h2>
      <button onClick={()=>jump(first)}>{numbered.length ? "Mulai Bab 1" : "Mulai membaca"} →</button>
    </div>
    <ol>{entries.map(c=>{
      const title=meta.titles[c].replace(/\s+/g," ").trim();
      const parts=title.match(/^chapter\s+(\d+)[.:]?\s*(.*)$/i);
      return <li key={c}><button onClick={()=>jump(c)}>
        <span>{parts ? parts[1].padStart(2,"0") : "—"}</span>
        <strong>{parts?.[2] || title}</strong><i aria-hidden="true">↗</i>
      </button></li>;
    })}</ol>
  </nav>;
}

export function Flow({jump,focus,meta,start,ensure,chunks,total,size,dark,kindOf,move,notes,paint}) {
  const box=useRef(null);
  const active=useRef(null);
  function spotlight(el){
    if(!el || active.current===el)return;
    active.current?.removeAttribute("data-active");
    el.dataset.active="true";
    active.current=el;
  }
  useEffect(()=>{
    const node=box.current;
    if(calm() || start!==1)return;
    const tween=gsap.from(node.querySelectorAll(".reader-title > *"),{opacity:0,y:18,duration:.6,stagger:.09,ease:"power3.out"});
    return ()=>tween.revert();
  },[]);
  const sections=[...new Set([1,...(meta.chapters||[])])];
  const current=sections.findLastIndex(n=>n<=start);
  const beginning=sections[current];
  const previous=sections[current-1];
  const next=sections[current+1];
  const isIndex=beginning===meta.contents && !!next;
  const limit=next ? next-1 : total;
  const title=c=>meta.titles?.[c] || (c===1?"Pembuka":"Bagian "+(sections.indexOf(c)+1));
  const [range,setRange]=useState([start,start-1]);
  const [failed,setFailed]=useState(false);
  const [retry,setRetry]=useState(0);
  const [first,last]=range;
  useEffect(()=>{
    let dead=false;
    const node=box.current;
    if(isIndex)return;
    if(!active.current)spotlight(node.querySelector("[data-part]"));
    const end=Math.min(limit,last+12);
    async function more(){
      try {
        await ensure(last+1,end);
        if(!dead) setRange([first,end]);
      } catch {if(!dead)setFailed(true);}
    }
    if(last>=limit)return;
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){observer.disconnect();more();}
    },{root:node,rootMargin:"400px"});
    observer.observe(node.lastElementChild);
    return ()=>{dead=true;observer.disconnect();};
  },[first,last,retry,limit,ensure,isIndex]);
  return <article tabIndex={0} lang="en" ref={box} data-focus={focus} className="flow" onClick={e=>spotlight(e.target.closest("[data-part]"))} style={{fontSize:size}}
    onScroll={e=>{
      const node=e.currentTarget;
      const rect=node.getBoundingClientRect();
      const top=rect.top+65;
      const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height*.38);
      spotlight(hit?.closest("[data-part]"));
      const current=Array.from(node.querySelectorAll("[data-chunk]")).find(el=>el.dataset.chunk && el.getBoundingClientRect().bottom>top);
      if(current)move(node.scrollTop+node.clientHeight>=node.scrollHeight-3 && last===limit ? limit : +current.dataset.chunk);
    }}>
    {start===1 && <header className="reader-title">
      <small>LIBRIS &nbsp; / &nbsp; {start===1?"TEKS LENGKAP":title(beginning)}</small>
      <h1>{meta.title}</h1>
      <em>{meta.author}</em>
    </header>}
    {previous && <button className="prev-section" onClick={()=>jump(previous)}>← {title(previous)}</button>}
    {isIndex ? <Contents meta={meta} jump={jump}/> : <>
    {first>beginning && <button onClick={async()=>{
      const prev=Math.max(beginning,first-12);
      try {await ensure(prev,first-1);setRange(([_,end])=>[prev,end]);} catch {setFailed(true);}
    }}>↑ Bagian sebelumnya</button>}
    <div className="manuscript">{Array.from({length:last-first+1},(_,j)=>first+j).map(c=><section key={c} data-chunk={c}>
      {chunks.get(c)?.map((raw,i)=>{
        const [kind,text]=kindOf(raw);
        const Tag=kind==="chap"?"h2":"p";
        return <Tag className={kind||""} key={i} data-part={c+"-"+i}>{paint(text,notes,c+"-"+i)}</Tag>;
      })}
    </section>)}</div>
    <div>{failed?<button onClick={()=>{setFailed(false);setRetry(n=>n+1);}}>Coba lagi</button>:last<limit?"Memuat…":next?<button className="next-section" onClick={()=>jump(next)}><small>Berikutnya →</small>{title(next)}</button>:"✦ Tamat ✦"}</div>
    </>}
  </article>;
}
