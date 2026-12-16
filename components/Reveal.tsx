"use client";
import { useEffect, useState } from "react";
import { SplitText } from "gsap/SplitText";
import { gsap, ScrollTrigger, useGSAP } from "./motion";
import { blend, RECT, SHAPES } from "./shapes";

gsap.registerPlugin(SplitText);

/** Photographs morph open from shapes found at the resort, hold as full frames while a section rests,
 *  and lift away on a swell when it leaves. Everything is tied to scroll, so it plays both ways. */
export default function Reveal() {
  const [go, setGo] = useState(false);
  useEffect(() => { const id = setTimeout(() => setGo(true), 260); return () => clearTimeout(id); }, []); // after first paint and hydration
  useGSAP(() => {
    if (!go) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const els = [...document.querySelectorAll<HTMLElement>("[data-morph]")];
      const swell = SHAPES.swell(1);
      const ratio = els.map((el) => el.clientWidth / (el.clientHeight || 1)); // read everything before writing
      els.forEach((el, n) => {
        const sec = el.closest<HTMLElement>("section,footer")!;
        const at = Number(el.dataset.at || 0), img = el.querySelector("img");
        let from = SHAPES[el.dataset.morph!](1);
        const s = { in: 0, out: 0 };
        const paint = () => {
          el.style.clipPath = s.out > 0.001 ? blend(RECT, swell, s.out * 0.9, 0.12) : blend(from, RECT, s.in);
        };
        const size = () => { from = SHAPES[el.dataset.morph!](el.clientWidth / (el.clientHeight || 1)); paint(); };
        from = SHAPES[el.dataset.morph!](ratio[n]); paint();
        gsap.fromTo(s, { in: 0 }, {
          in: 1, ease: "none", onUpdate: paint,
          scrollTrigger: { trigger: sec, start: () => `top ${88 - at * 46}%`, end: () => `top ${30 - at * 46 * 0.45}%`, scrub: 0.35, onRefresh: size },
        });
        if (el.dataset.leave !== "no") gsap.fromTo(s, { out: 0 }, {
          out: 1, ease: "none", immediateRender: false, onUpdate: paint,
          scrollTrigger: { trigger: sec, start: "bottom 88%", end: "bottom 22%", scrub: 0.35 },
        });
        if (img && el.dataset.zoom !== "no") gsap.fromTo(img, { scale: 1.32 }, { scale: 1, ease: "none", scrollTrigger: { trigger: sec, start: "top 88%", end: "top 8%", scrub: 0.35 } });
      });

      const splits = [...document.querySelectorAll<HTMLElement>("[data-rise]")].map((el) =>
        SplitText.create(el, {
          type: "lines", mask: "lines", linesClass: "sl", autoSplit: true, aria: "none",
          onSplit: (sp) => gsap.from(sp.lines, {
            yPercent: 112, rotate: 2.5, transformOrigin: "0% 100%", duration: 1.15, stagger: 0.1, ease: "power4.out",
            scrollTrigger: { trigger: el.closest("section,footer"), start: "top 46%", toggleActions: "play none none reverse" },
          }),
        }));
      document.querySelectorAll<HTMLElement>("[data-flow]").forEach((box) => {
        gsap.from(box.children, {
          y: 46, opacity: 0, duration: 0.9, stagger: 0.07, ease: "power3.out",
          scrollTrigger: { trigger: box.closest("section,footer"), start: "top 42%", toggleActions: "play none none reverse" },
        });
      });
      ScrollTrigger.refresh();
      return () => { splits.forEach((s) => s.revert()); els.forEach((el) => { el.style.clipPath = ""; }); };
    });
  }, [go]);
  return null;
}
