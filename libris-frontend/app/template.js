"use client";
import { useRef } from "react";
import { gsap, useGSAP, calm } from "@/lib/gsap";

// transisi tiap pindah halaman; hanya opacity supaya pin ScrollTrigger tidak terganggu
export default function Template({ children }) {
  const ref = useRef(null);
  useGSAP(() => {
    if (!calm()) gsap.from(ref.current, { opacity: 0, duration: 0.45, clearProps: "opacity" });
  });
  return <div ref={ref}>{children}</div>;
}
