"use client";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, Flip, ScrollTrigger);
export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export { gsap, Flip, ScrollTrigger, useGSAP };
