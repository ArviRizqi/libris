import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Buku 3D yang mengikuti kursor
export function HeroBook({ books, Cover, onOpen }) {
  const [i, setI] = useState(0);
  const stage = useRef(null);
  const tilt = useRef(null);
  const spin = useRef(null);
  const float = useRef(null);
  const book = books[i];
  const { contextSafe } = useGSAP(() => {
    if (calm()) return;
    tilt.current = {
      x: gsap.quickTo(".book3d", "rotationY", { duration: 0.5 }),
      y: gsap.quickTo(".book3d", "rotationX", { duration: 0.5 }),
    };
    gsap.set(".book3d", { rotationY: -26, rotationX: 4 });
    float.current = gsap.to(".float", { y: -14, duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut" });
  }, { scope: stage });

  const move = (e) => {
    const r = stage.current.getBoundingClientRect();
    tilt.current?.x(-26 + ((e.clientX - r.left) / r.width - 0.5) * 50);
    tilt.current?.y(4 - ((e.clientY - r.top) / r.height - 0.5) * 24);
  };
  const shuffle = contextSafe(() => {
    const next = (i + 1 + Math.floor(Math.random() * (books.length - 1))) % books.length;
    if (calm()) return setI(next);
    spin.current?.kill();
    spin.current = gsap.timeline()
      .to(".spin", { rotationY: 90, duration: 0.25, ease: "power2.in" })
      .call(() => setI(next))
      .fromTo(".spin", { rotationY: -90 }, { rotationY: 0, duration: 0.5, ease: "back.out(1.8)", immediateRender: false });
  });

  return (
    <div className="stage" ref={stage} onPointerMove={move} style={{ "--cloth": book.color }}>
      <div className="halo" />
      <div className="float" onPointerEnter={() => float.current?.pause()} onPointerLeave={() => float.current?.play()}>
        <div className="spin">
          <button className="book3d" onClick={(e) => onOpen(book, e.currentTarget)} aria-label={`Buka ${book.title}`}>
            <span className="back" /><span className="pages" />
            <Cover book={book} />
          </button>
        </div>
      </div>
      <button className="ghost" onClick={shuffle}>Acak buku lain</button>
    </div>
  );
}

// Judul raksasa yang bergeser mengikuti scroll
export function Marquee({ books }) {
  const ref = useRef(null);
  useGSAP(() => {
    if (calm()) return;
    gsap.utils.toArray(".row", ref.current).forEach((row, i) => {
      gsap.fromTo(row, { xPercent: i ? -30 : 0 }, { xPercent: i ? 0 : -30, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 0.6 } });
    });
  }, { scope: ref });
  return (
    <div className="marquee" ref={ref} aria-hidden="true">
      {[books.slice(0, 8), books.slice(8)].map((half, i) => (
        <div className="row" key={i}>
          {half.map((b) => <span key={b.id}>{b.title}<i style={{ background: b.color }} /></span>)}
        </div>
      ))}
    </div>
  );
}

const moods = [
  { name: "Tegang", color: "#6e2230", ids: [345, 84, 43] },
  { name: "Jatuh cinta", color: "#8a3f63", ids: [1342, 1260, 113] },
  { name: "Berpetualang", color: "#1d5a6b", ids: [120, 2701, 55] },
  { name: "Berkhayal", color: "#33357a", ids: [11, 35, 36] },
];

export function Mood({ books, Cover, onOpen }) {
  const [m, setM] = useState(0);
  const ref = useRef(null);
  useGSAP(() => {
    if (calm()) return;
    gsap.fromTo(".deal button", { x: (i) => (1 - i) * 180, y: 60, rotation: 0, opacity: 0 }, { x: 0, y: (i) => (i === 1 ? -16 : 0), rotation: (i) => (i - 1) * 6, opacity: 1, duration: 0.6, stagger: 0.08, ease: "back.out(1.5)" });
  }, { scope: ref, dependencies: [m] });
  return (
    <section className="mood" ref={ref} style={{ background: moods[m].color }}>
      <h2>Lagi ingin merasa apa?</h2>
      <div className="mood-pick">
        {moods.map((x, i) => <button key={x.name} aria-pressed={i === m} onClick={() => setM(i)}>{x.name}</button>)}
      </div>
      <div className="deal">
        {moods[m].ids.map((id) => {
          const b = books.find((x) => x.id === id);
          return (
            <button key={id} onClick={(e) => onOpen(b, e.currentTarget.querySelector(".cover"))} aria-label={`${b.title}, ${b.author}`}>
              <Cover book={b} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

const quiz = [
  { line: "Call me Ishmael.", id: 2701, options: [120, 2701, 35] },
  { line: "It was the best of times, it was the worst of times…", id: 98, options: [98, 1260, 174] },
  { line: "It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.", id: 1342, options: [1260, 113, 1342] },
];

export function Guess({ books, onOpen }) {
  const [n, setN] = useState(0);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState(0);
  const ref = useRef(null);
  const q = quiz[n % quiz.length];
  const title = (id) => books.find((b) => b.id === id).title;

  useGSAP(() => {
    if (!calm()) gsap.fromTo("blockquote", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.1, ease: "none" });
  }, { scope: ref, dependencies: [n] });

  const answer = (id) => {
    setPick(id);
    if (id === q.id) setScore((s) => s + 1);
    else if (!calm()) gsap.fromTo(ref.current.querySelector(".answers"), { x: -10 }, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.25)" });
  };

  return (
    <section className="guess" ref={ref}>
      <h2>Tebak dari kalimat pertamanya</h2>
      <blockquote lang="en">{q.line}</blockquote>
      <div className="answers">
        {q.options.map((id) => (
          <button key={id} disabled={pick !== null} data-state={pick === null ? undefined : id === q.id ? "right" : id === pick ? "wrong" : undefined} onClick={() => answer(id)}>
            {title(id)}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {pick === null ? "Pilih satu judul." : pick === q.id ? "Benar!" : `Belum tepat. Jawabannya ${title(q.id)}.`} Skor {score}.
      </p>
      {pick !== null && (
        <div className="after">
          <button className="btn" onClick={(e) => onOpen(books.find((b) => b.id === q.id), e.currentTarget)}>Lihat bukunya</button>
          <button className="ghost" onClick={() => { setN(n + 1); setPick(null); }}>Soal berikutnya</button>
        </div>
      )}
    </section>
  );
}
