"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api, formatDate } from "@/lib/api";
import { gsap, calm } from "@/lib/gsap";

const FETCH = 12; // maksimum potongan per permintaan
const SIZES = [14, 26];

// localStorage bisa diblokir, jadi selalu dibungkus
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
};

function useWide() {
  const [wide, setWide] = useState(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return wide;
}

// Server menandai jenis paragraf: \u0001 judul bab, \u0002 baris-baris (puisi, daftar isi)
const kindOf = (t) => (t[0] === "\u0001" ? ["chap", t.slice(1)] : t[0] === "\u0002" ? ["verse", t.slice(1)] : [null, t]);

/* ---------- satu sisi kertas ---------- */
function Face({ cell, side, view, dark, chunks, meta }) {
  const g = view.geo;
  const clip = { left: g.padX, top: g.padT, width: g.W, height: g.H };
  let body = null;
  if (cell?.k === "plate") {
    body = (
      <div className="plate" style={{ fontSize: view.size }}>
        <p className="text-[.7em] tracking-[.3em] uppercase opacity-60">Libris</p>
        <p className="font-display text-[2em] leading-tight font-extrabold">{meta.title}</p>
        <p className="italic">{meta.author}</p>
        <p className="mt-4 text-[.7em] opacity-60">Dipinjam sampai {formatDate(meta.dueAt)}</p>
      </div>
    );
  } else if (cell?.k === "col") {
    const paras = [];
    for (let p = cell.a; p < cell.end; p++) {
      const c = chunks.get(p);
      if (!c) continue;
      c.forEach((t, i) => {
        const [kind, text] = kindOf(t);
        const extra = i === 0 ? { "data-c": p } : {};
        const key = p + "-" + i;
        paras.push(
          kind === "chap" ? <h2 key={key} className="chap" {...extra}>{text}</h2>
            : kind === "verse" ? <div key={key} className="verse" {...extra}>{text}</div>
            : <p key={key} {...extra}>{text}</p>
        );
      });
    }
    body = (
      <div
        className="cols"
        lang="en"
        style={{
          width: g.W, height: g.H, columnWidth: g.W, fontSize: view.size,
          transform: `translateX(${-cell.col * g.W}px)`,
        }}
      >
        {paras}
      </div>
    );
  }
  return (
    <div className={`paper paper-${side === "l" ? "l" : "r"} ${dark ? "paper-dark" : ""}`}>
      {body && <div className="paper-clip" style={clip}>{body}</div>}
    </div>
  );
}

export default function Baca() {
  const { code } = useParams();
  const wide = useWide();

  const [size, setSize] = useState(18);
  const [dark, setDark] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [menu, setMenu] = useState(false);
  const [geo, setGeo] = useState(null);
  const [view, setView] = useState(null); // { pos:{a,j}, geo, size }
  const [meta, setMeta] = useState(null);
  const [status, setStatus] = useState("load");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [flip, setFlip] = useState(null);
  const [, bump] = useState(0);
  const [marks, setMarks] = useState([]);

  const bookRef = useRef(null);
  const leafRef = useRef(null);
  const pageRef = useRef(null);
  const menuBtn = useRef(null);
  const closeBtn = useRef(null);
  const chunks = useRef(new Map());
  const layouts = useRef(new Map());
  const pending = useRef(new Map());
  const total = useRef(0);
  const starts = useRef([1]); // awal tiap jendela (bab) dari server
  const busy = useRef(false);
  const anchor = useRef(null);
  const animDir = useRef(0);
  const target = useRef(null);
  const geoRef = useRef(null);
  geoRef.current = view?.geo ?? geo;

  // jendela = satu bab (atau paling banyak 24 potongan); awalnya dikirim server
  const nextWin = (a) => { const s = starts.current, i = s.indexOf(a); return i >= 0 && i + 1 < s.length ? s[i + 1] : null; };
  const prevWin = (a) => { const s = starts.current, i = s.indexOf(a); return i > 0 ? s[i - 1] : null; };
  const winOf = (c) => { let w = 1; for (const x of starts.current) if (x <= c) w = x; return w; };
  const endOf = (a) => nextWin(a) ?? total.current + 1;

  /* penanda per pinjaman, disimpan berdasarkan potongan teks agar tetap pas saat ukuran huruf berubah */
  useEffect(() => { setMarks(read(`libris:marks:${code}`, [])); }, [code]);
  const saveMarks = (next) => { setMarks(next); write(`libris:marks:${code}`, next); };

  /* preferensi pembaca */
  useEffect(() => {
    setSize(Math.min(SIZES[1], Math.max(SIZES[0], read("libris:size3", 18))));
    setDark(read("libris:paper-dark", false));
    setLoaded(true);
  }, []);

  /* ---------- geometri halaman ---------- */
  useEffect(() => {
    if (!loaded || wide === null || !bookRef.current) return;
    const el = bookRef.current;
    let timer;
    const measure = () => {
      const bw = el.clientWidth, bh = el.clientHeight;
      if (!bw || !bh) return;
      const pageW = wide ? bw / 2 : bw;
      const padX = Math.round(Math.min(48, Math.max(20, pageW * 0.07)));
      const padT = Math.round(padX * 0.9), padB = padT + 8;
      const W = Math.floor(pageW - padX * 2), H = Math.floor(bh - padT - padB);
      if (W < 120 || H < 120) return;
      const key = [W, H, size, wide].join("|");
      setGeo((old) => (old?.key === key ? old : { W, H, padX, padT, wide, key }));
    };
    measure();
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(measure, 150); });
    ro.observe(el);
    return () => { ro.disconnect(); clearTimeout(timer); };
  }, [loaded, wide, size]);

  /* ---------- ambil teks ---------- */
  const fetchRun = useCallback((start, count) => {
    const id = start + ":" + count;
    if (pending.current.has(id)) return pending.current.get(id);
    const job = api(`/loans/${code}/read?page=${start}&count=${count}`)
      .then((d) => {
        total.current = d.pages;
        starts.current = d.breaks?.length ? d.breaks : [1];
        setMeta({ title: d.title, author: d.author, dueAt: d.dueAt, pages: d.pages });
        d.leaves.forEach((c, i) => chunks.current.set(d.page + i, c));
      })
      .finally(() => pending.current.delete(id));
    pending.current.set(id, job);
    return job;
  }, [code]);

  const ensure = useCallback(async (from, to) => {
    const last = Math.min(to, total.current || to);
    for (let p = Math.max(1, from); p <= last; ) {
      if (chunks.current.has(p)) { p++; continue; }
      let n = 0;
      while (n < FETCH && p + n <= last && !chunks.current.has(p + n)) n++;
      await fetchRun(p, n);
      p += n;
    }
  }, [fetchRun]);

  /* ---------- ukur kolom dengan elemen tersembunyi ---------- */
  const measureWindow = useCallback((w, g, sz) => {
    const key = `${g.key}|${w}`;
    if (layouts.current.has(key)) return;
    const el = document.createElement("div");
    el.className = "cols measure";
    el.lang = "en";
    Object.assign(el.style, { width: g.W + "px", height: g.H + "px", columnWidth: g.W + "px", fontSize: sz + "px" });
    for (let p = w; p < endOf(w); p++) {
      const c = chunks.current.get(p);
      if (!c) continue;
      c.forEach((t, i) => {
        const [kind, text] = kindOf(t);
        const pe = document.createElement(kind === "chap" ? "h2" : kind === "verse" ? "div" : "p");
        if (kind === "chap") pe.className = "chap";
        if (kind === "verse") pe.className = "verse";
        pe.textContent = text;
        if (i === 0) pe.dataset.c = p;
        el.appendChild(pe);
      });
    }
    bookRef.current.appendChild(el);
    const C = Math.max(1, Math.round(el.scrollWidth / g.W));
    const starts = {};
    el.querySelectorAll("[data-c]").forEach((pe) => {
      starts[pe.dataset.c] = Math.min(C - 1, Math.floor((pe.offsetLeft + 2) / g.W));
    });
    el.remove();
    layouts.current.set(key, { C, starts });
  }, []);

  const prepare = useCallback(async (a, g, sz) => {
    const wins = [];
    let w = prevWin(a) ?? a;
    for (let n = 0; w && n < 4; n++) { wins.push(w); w = nextWin(w); }
    if (!wins.includes(a)) wins.push(a);
    await ensure(wins[0], endOf(wins[wins.length - 1]) - 1);
    wins.forEach((x) => measureWindow(x, g, sz));
  }, [ensure, measureWindow]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- letak halaman ---------- */
  const lay = (w, v) => layouts.current.get(`${v.geo.key}|${w}`);

  const norm = (p, v) => {
    let { a, j } = p;
    for (let n = 0; n < 12; n++) {
      if (j < 0) {
        if (a === 1) { j = Math.max(j, -1); break; }
        const pa = prevWin(a), L = pa && lay(pa, v);
        if (!L) break;
        a = pa; j += L.C; continue;
      }
      const L = lay(a, v);
      if (L && j >= L.C && nextWin(a)) { j -= L.C; a = nextWin(a); continue; }
      break;
    }
    return { a, j };
  };

  const cellAt = (p, v) => {
    const n = norm(p, v);
    if (n.a === 1 && n.j === -1) return { k: "plate" };
    const L = lay(n.a, v);
    if (!L || n.j < 0 || n.j >= L.C) return null;
    return { k: "col", a: n.a, col: n.j, end: endOf(n.a) };
  };

  const chunkAt = (p, v) => {
    if (p.a === 1 && p.j === -1) return 1;
    const L = lay(p.a, v);
    if (!L) return p.a;
    let best = p.a;
    for (const [c, col] of Object.entries(L.starts)) if (col <= p.j && +c > best) best = +c;
    return best;
  };

  const step = (p, dir, v) => {
    const t = norm({ a: p.a, j: p.j + dir * (v.geo.wide ? 2 : 1) }, v);
    if (t.a === p.a && t.j === p.j) return null;
    return cellAt(t, v) ? t : null;
  };

  /* ---------- buka / susun ulang saat ukuran atau font berubah ---------- */
  useEffect(() => {
    if (!geo) return;
    let dead = false;
    (async () => {
      try {
        const saved = anchor.current ?? read(`libris:chunk:${code}`, 1);
        if (!total.current) await fetchRun(Math.max(1, saved), FETCH);
        const c = Math.min(Math.max(1, saved), total.current);
        const a = winOf(c);
        await prepare(a, geo, size);
        if (dead) return;
        const L = layouts.current.get(`${geo.key}|${a}`);
        const pos = { a, j: c === 1 ? -1 : (L.starts[c] ?? 0) };
        for (const k of [...layouts.current.keys()]) if (!k.startsWith(geo.key + "|")) layouts.current.delete(k);
        setView({ pos, geo, size });
        setStatus("ok");
      } catch (e) {
        if (dead) return;
        setError(e.message || "Teks tidak bisa dimuat.");
        setStatus("error");
      }
    })();
    return () => { dead = true; };
  }, [geo, code, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  /* simpan posisi (berdasarkan potongan teks, bukan nomor halaman) */
  useEffect(() => {
    if (!view) return;
    const c = chunkAt(view.pos, view);
    anchor.current = c;
    write(`libris:chunk:${code}`, c);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- pindah halaman ---------- */
  const go = useCallback((dir) => {
    if (busy.current || !view) return;
    const t = step(view.pos, dir, view);
    if (!t) return;
    busy.current = true;
    prepare(t.a, view.geo, view.size).then(() => bump((n) => n + 1)).catch(() => {});
    if (!view.geo.wide || calm()) {
      animDir.current = view.geo.wide ? 0 : dir;
      setView((v) => ({ ...v, pos: t }));
      busy.current = false;
      return;
    }
    const cur = [cellAt(view.pos, view), cellAt({ a: view.pos.a, j: view.pos.j + 1 }, view)];
    const nxt = [cellAt(t, view), cellAt({ a: t.a, j: t.j + 1 }, view)];
    target.current = t;
    setFlip({ dir, cur, nxt });
  }, [view, prepare]); // eslint-disable-line react-hooks/exhaustive-deps

  const jumpTo = async (c) => {
    if (busy.current || !view) return;
    busy.current = true;
    try {
      const a = winOf(c);
      await prepare(a, view.geo, view.size);
      const L = layouts.current.get(`${view.geo.key}|${a}`);
      const pos = { a, j: c === 1 ? -1 : (L?.starts[c] ?? 0) };
      setView((v) => ({ ...v, pos }));
      setMenu(false);
    } catch {} finally { busy.current = false; }
  };

  useEffect(() => {
    if (!flip || !leafRef.current) return;
    const leaf = leafRef.current;
    const shades = leaf.querySelectorAll(".shade");
    const tl = gsap.timeline({
      onComplete: () => {
        setView((v) => ({ ...v, pos: target.current }));
        setFlip(null);
        busy.current = false;
      },
    });
    tl.fromTo(leaf, { rotateY: 0 }, { rotateY: flip.dir > 0 ? -180 : 180, duration: 0.95, ease: "power2.inOut" }, 0);
    tl.fromTo(shades, { opacity: 0 }, { opacity: 0.35, duration: 0.475, ease: "sine.out", yoyo: true, repeat: 1 }, 0);
    return () => tl.kill();
  }, [flip]);

  /* satu halaman (layar sempit): geser masuk */
  useEffect(() => {
    if (!animDir.current || !pageRef.current || calm()) { animDir.current = 0; return; }
    const d = animDir.current;
    animDir.current = 0;
    gsap.fromTo(pageRef.current, { x: d * 40, opacity: 0, rotateY: d * -10 }, { x: 0, opacity: 1, rotateY: 0, duration: 0.4, ease: "power2.out", clearProps: "all" });
  }, [view?.pos]);

  /* keyboard dan geser jari */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setMenu(false);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const touch = useRef(null);
  const onTouchStart = (e) => { touch.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (touch.current === null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    touch.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  /* sidebar: fokus */
  useEffect(() => {
    if (menu) closeBtn.current?.focus();
  }, [menu]);
  const closeMenu = () => { setMenu(false); menuBtn.current?.focus(); };

  const changeSize = (d) => {
    const n = Math.min(SIZES[1], Math.max(SIZES[0], size + d));
    setSize(n); write("libris:size3", n);
  };
  const togglePaper = () => { setDark(!dark); write("libris:paper-dark", !dark); };

  /* ---------- tampilan ---------- */
  const pct = view && total.current ? Math.round((chunkAt(view.pos, view) / total.current) * 100) : 0;
  const isWide = view ? view.geo.wide : wide;
  const left = view ? cellAt(view.pos, view) : null;
  const right = view && isWide ? cellAt({ a: view.pos.a, j: view.pos.j + 1 }, view) : null;
  const curC = view ? chunkAt(view.pos, view) : 0;
  const nextStep = view ? step(view.pos, 1, view) : null;
  const nextC = nextStep ? chunkAt(nextStep, view) : total.current + 1;
  const here = marks.filter((m) => m.c >= curC && m.c < nextC);
  const marked = here.length > 0;
  const snippet = () => {
    const first = (chunks.current.get(curC) || []).map((t) => kindOf(t)[1]).find((t) => t.length > 12) || "";
    return first.replace(/\s+/g, " ").slice(0, 70);
  };
  const toggleMark = () => {
    if (!view) return;
    if (marked) saveMarks(marks.filter((m) => !here.includes(m)));
    else saveMarks([...marks, { c: curC, text: snippet(), at: new Date().toISOString() }].sort((x, y) => x.c - y.c));
  };
  const canPrev = !!view && !!step(view.pos, -1, view);
  const canNext = !!view && !!step(view.pos, 1, view);
  const faceProps = view && meta ? { view, dark, chunks: chunks.current, meta } : null;

  const arrow = "grid h-11 w-11 place-items-center rounded-full border border-line text-ink/80 transition hover:border-accent hover:text-accent disabled:opacity-25 disabled:hover:border-line disabled:hover:text-ink/80";

  return (
    <main className="fixed inset-0 flex flex-col bg-bg text-ink">
      <div className="relative flex h-11 shrink-0 items-center px-3">
        <button
          ref={menuBtn}
          type="button"
          aria-label="Buka menu"
          aria-expanded={menu}
          onClick={() => setMenu(true)}
          className="grid h-9 w-9 place-items-center rounded-md text-ink/80 transition hover:bg-panel hover:text-accent"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d="M2 4.5h14M2 9h14M2 13.5h14" />
          </svg>
        </button>
        <p className="pointer-events-none absolute inset-x-16 truncate text-center text-xs tracking-wide text-muted">
          {meta?.title ?? "Libris"}
        </p>
        <span className="ml-auto mr-1 text-xs tabular-nums text-muted">{view ? pct + "%" : ""}</span>
        <button
          type="button"
          aria-label={marked ? "Hapus penanda" : "Beri penanda"}
          aria-pressed={marked}
          disabled={!view}
          onClick={toggleMark}
          className={`grid h-9 w-9 place-items-center rounded-md transition hover:bg-panel disabled:opacity-30 ${marked ? "text-accent" : "text-ink/80 hover:text-accent"}`}
        >
          <svg width="16" height="18" viewBox="0 0 16 18" fill={marked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M3 2h10v14l-5-3.5L3 16z" /></svg>
        </button>
      </div>

      <div
        className={`grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] items-center gap-4 px-3 pb-3 ${isWide ? "grid-cols-[44px_minmax(0,1fr)_44px]" : "grid-cols-1"}`}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {isWide && (
          <button type="button" className={arrow} aria-label="Halaman sebelumnya" disabled={!canPrev || !!flip} onClick={() => go(-1)}>‹</button>
        )}

        <div ref={bookRef} className={`book ${wide === false ? "single" : ""}`}>
          {status === "ok" && faceProps && !flip && (isWide ? (
            <>
              <div className="half l"><Face cell={left} side="l" {...faceProps} /></div>
              <div className="half r"><Face cell={right} side="r" {...faceProps} /></div>
            </>
          ) : (
            <div ref={pageRef} className="absolute inset-0"><Face cell={left} side="r" {...faceProps} /></div>
          ))}

          {status === "ok" && faceProps && flip && (
            <>
              <div className="half l"><Face cell={flip.dir > 0 ? flip.cur[0] : flip.nxt[0]} side="l" {...faceProps} /></div>
              <div className="half r"><Face cell={flip.dir > 0 ? flip.nxt[1] : flip.cur[1]} side="r" {...faceProps} /></div>
              <div
                ref={leafRef}
                className="leaf"
                style={flip.dir > 0 ? { left: "50%", transformOrigin: "left center" } : { left: 0, transformOrigin: "right center" }}
              >
                <div className="face">
                  <Face cell={flip.dir > 0 ? flip.cur[1] : flip.cur[0]} side={flip.dir > 0 ? "r" : "l"} {...faceProps} />
                  <div className="shade" />
                </div>
                <div className="face back">
                  <Face cell={flip.dir > 0 ? flip.nxt[0] : flip.nxt[1]} side={flip.dir > 0 ? "l" : "r"} {...faceProps} />
                  <div className="shade" />
                </div>
              </div>
            </>
          )}

          {marked && !flip && <div className="ribbon" aria-hidden="true" />}

          {status === "load" && (
            <p className="absolute inset-0 grid place-items-center text-sm text-muted" role="status">Membuka buku…</p>
          )}
          {status === "error" && (
            <div className="absolute inset-0 grid place-items-center p-6 text-center" role="alert">
              <div>
                <p className="mb-4 text-sm text-ink">{error}</p>
                <div className="flex justify-center gap-3 text-sm">
                  <button type="button" className="rounded-full border border-line px-4 py-2 hover:border-accent" onClick={() => { setStatus("load"); setRetry((n) => n + 1); }}>Coba lagi</button>
                  <Link href="/pinjaman" className="rounded-full border border-line px-4 py-2 hover:border-accent">Pinjaman saya</Link>
                </div>
              </div>
            </div>
          )}
        </div>

        {isWide && (
          <button type="button" className={arrow} aria-label="Halaman berikutnya" disabled={!canNext || !!flip} onClick={() => go(1)}>›</button>
        )}
      </div>

      {isWide === false && (
        <div className="flex h-12 shrink-0 items-center justify-between px-4 pb-2">
          <button type="button" className={arrow} aria-label="Halaman sebelumnya" disabled={!canPrev} onClick={() => go(-1)}>‹</button>
          <button type="button" className={arrow} aria-label="Halaman berikutnya" disabled={!canNext} onClick={() => go(1)}>›</button>
        </div>
      )}

      {/* sidebar */}
      <div
        className="drawer-bg fixed inset-0 z-40 bg-black/50 transition-opacity duration-300"
        style={{ opacity: menu ? 1 : 0, visibility: menu ? "visible" : "hidden" }}
        onClick={closeMenu}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Menu pembaca"
        aria-modal="true"
        inert={!menu}
        className="drawer fixed inset-y-0 left-0 z-50 flex w-[min(320px,86vw)] flex-col gap-6 border-r border-line bg-panel p-5 transition-[transform,visibility] duration-300"
        style={{ transform: menu ? "none" : "translateX(-100%)", visibility: menu ? "visible" : "hidden" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-lg font-bold leading-snug">{meta?.title ?? "Libris"}</p>
            {meta && <p className="text-sm italic text-muted">{meta.author}</p>}
            {meta && <p className="mt-1 text-xs text-muted">Dipinjam sampai {formatDate(meta.dueAt)}</p>}
          </div>
          <button ref={closeBtn} type="button" aria-label="Tutup menu" onClick={closeMenu} className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-ink/80 hover:bg-bg hover:text-accent">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
          </button>
        </div>

        <div>
          <div className="mb-2 flex justify-between text-xs text-muted"><span>Progres</span><span className="tabular-nums">{pct}%</span></div>
          <div className="h-1 overflow-hidden rounded bg-bg"><div className="h-full bg-accent" style={{ width: pct + "%" }} /></div>
        </div>

        <div>
          <p className="mb-2 text-xs uppercase tracking-widest text-muted">Ukuran huruf</p>
          <div className="flex items-center gap-3">
            <button type="button" className="h-9 w-12 rounded-md border border-line text-sm hover:border-accent disabled:opacity-30" disabled={size <= SIZES[0]} onClick={() => changeSize(-2)} aria-label="Perkecil huruf">A−</button>
            <span className="w-10 text-center text-sm tabular-nums">{size}</span>
            <button type="button" className="h-9 w-12 rounded-md border border-line text-base hover:border-accent disabled:opacity-30" disabled={size >= SIZES[1]} onClick={() => changeSize(2)} aria-label="Perbesar huruf">A+</button>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs uppercase tracking-widest text-muted">Kertas</p>
          <button type="button" role="switch" aria-checked={dark} onClick={togglePaper} className="rounded-md border border-line px-4 py-2 text-sm hover:border-accent">
            {dark ? "Gelap" : "Terang"}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <p className="mb-2 text-xs uppercase tracking-widest text-muted">Penanda ({marks.length})</p>
          {marks.length === 0 ? (
            <p className="text-xs leading-relaxed text-muted">Belum ada. Tekan ikon penanda di pojok kanan atas untuk menandai halaman ini.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {marks.map((m) => (
                <li key={m.c} className="flex items-start gap-1">
                  <button type="button" onClick={() => jumpTo(m.c)} className="min-w-0 flex-1 rounded-md px-2 py-1.5 text-left text-sm hover:bg-bg hover:text-accent">
                    <span className="block truncate italic">{m.text ? `“${m.text}”` : "Halaman tanpa teks"}</span>
                    <span className="text-xs text-muted">{total.current ? Math.round((m.c / total.current) * 100) : 0}% buku</span>
                  </button>
                  <button type="button" aria-label="Hapus penanda" onClick={() => saveMarks(marks.filter((x) => x !== m))} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted hover:bg-bg hover:text-accent">×</button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav className="flex flex-col gap-1 text-sm">
          <Link href="/pinjaman" className="rounded-md px-3 py-2 hover:bg-bg hover:text-accent">Pinjaman saya</Link>
          <Link href="/katalog" className="rounded-md px-3 py-2 hover:bg-bg hover:text-accent">Katalog</Link>
          <Link href="/" className="rounded-md px-3 py-2 hover:bg-bg hover:text-accent">Beranda</Link>
        </nav>
      </aside>
    </main>
  );
}
