"use client";
import { useRef } from "react";
import { gsap, useGSAP, calm } from "@/lib/gsap";
import { useLibrary } from "./Library";

export default function Marquee() {
  const { books } = useLibrary();
  const ref = useRef(null);
  useGSAP(() => {
    if (calm()) return;
    gsap.utils.toArray(".row", ref.current).forEach((row, i) => {
      gsap.fromTo(row, { xPercent: i ? -30 : 0 }, { xPercent: i ? 0 : -30, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 0.6 } });
    });
  }, { scope: ref });
  return (
    <div ref={ref} aria-hidden="true" className="my-16 grid gap-2 overflow-hidden">
      {[books.slice(0, 8), books.slice(8, 16)].map((half, i) => (
        <div key={i} className="row flex w-max items-center gap-7 font-display text-[clamp(34px,6vw,64px)] font-medium whitespace-nowrap italic">
          {half.map((b) => (
            <span key={b.id} className="flex items-center gap-7">{b.title}<i className="size-4 rotate-45" style={{ background: b.color }} /></span>
          ))}
        </div>
      ))}
    </div>
  );
}
