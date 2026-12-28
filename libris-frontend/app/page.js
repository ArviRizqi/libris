"use client";
import Mystery from "@/components/Mystery";
import { Curator } from "@/components/Curator";
import Hero from "@/components/Hero";
import Shelf from "@/components/Shelf";
import Mood from "@/components/Mood";
import ReadingPass from "@/components/ReadingPass";

export default function Home() {
  return (
    <main id="awal">
      <div className="shell">
        <Hero />
        <Mystery />
        <Shelf />
        <Curator />
      </div>

      <div className="shell">
        <Mood />
        <ReadingPass />
      </div>
    </main>
  );
}
