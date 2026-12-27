"use client";
import Hero from "@/components/Hero";
import Shelf from "@/components/Shelf";
import Marquee from "@/components/Marquee";
import Timeline from "@/components/Timeline";
import Mood from "@/components/Mood";
import Guess from "@/components/Guess";

export default function Home() {
  return (
    <main>
      <div className="shell">
        <Hero />
        <Shelf />
      </div>
      <Marquee />
      <Timeline />
      <div className="shell">
        <Mood />
        <Guess />
      </div>
    </main>
  );
}
