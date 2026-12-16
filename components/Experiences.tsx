"use client";
import { useRef } from "react";
import Pic from "./Pic";
import { EXPERIENCES, SITE } from "./data";
import { gsap, ScrollTrigger, useGSAP } from "./motion";
import { blend, RECT, SHAPES } from "./shapes";
import type { Live } from "./Sky";

/** Morning, midday, golden hour, dusk: background and ink follow the light of each scene. */
const LIGHT = ["#c9e6e6", "#e6eef0", "#f7dcae", "#2a2750"];

export default function Experiences() {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const el = root.current!;
      const stage = el.querySelector<HTMLElement>(".xp-stage")!;
      const cards = gsap.utils.toArray<HTMLElement>(".xp-card", el);
      const caps = gsap.utils.toArray<HTMLElement>(".xp-cap", el);
      const sun = el.querySelector<SVGGElement>(".xp-sun")!;
      const path = el.querySelector<SVGPathElement>(".xp-path")!;
      const len = path.getTotalLength();
      const mix = gsap.utils.interpolate(LIGHT) as unknown as (p: number) => string;
      const head = document.querySelector<HTMLElement>(".head")!;
      const rise = SHAPES.rise(1);
      el.classList.add("is-live");

      const draw = (p: number) => {
        // hold each scene still for a moment, travel between them
        const raw = p * (cards.length - 1), base = Math.min(Math.floor(raw), cards.length - 2);
        const k = gsap.utils.clamp(0, 1, (raw - base - 0.14) / 0.72);
        const pos = base + k * k * (3 - 2 * k);
        cards.forEach((c, i) => {
          // the next scene rises through the current one like a tide; nothing leaves the frame
          const d = i - pos, up = gsap.utils.clamp(0, 1, 1 - d), gone = gsap.utils.clamp(0, 1, -d);
          c.style.visibility = up <= 0 || gone >= 1 ? "hidden" : "visible";
          c.style.zIndex = String(i + 1);
          c.style.clipPath = up >= 1 ? "none" : blend(rise, RECT, up, 0.42);
          (c.firstElementChild as HTMLElement).style.transform = `translateY(${(1 - up) * 9 - gone * 7}%) scale(${1 + (1 - up) * 0.2 + gone * 0.16})`;
        });
        const now = Math.round(pos);
        caps.forEach((c, i) => {
          c.style.opacity = String(gsap.utils.clamp(0, 1, 1 - Math.abs(i - pos) * 2.6));
          c.style.transform = `translateY(${(i - pos) * 46}px)`;
          c.inert = i !== now;
        });
        const bg = mix(pos / (cards.length - 1)), dark = pos > 2.5;
        (el as Live)._sky = { bg, tone: dark ? "dark" : "light" };
        stage.dataset.dark = dark ? "1" : "0";
        const pt = path.getPointAtLength(len * (0.04 + 0.92 * (pos / (cards.length - 1))));
        sun.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
      };
      const edge = () => head.offsetHeight;
      ScrollTrigger.create({
        trigger: el, start: () => `top top+=${edge()}`, end: "bottom bottom",
        onUpdate: (s) => draw(s.progress), onRefresh: (s) => draw(s.progress),
      });
      draw(0);
      return () => {
        el.classList.remove("is-live"); delete (el as Live)._sky;
        [...cards, ...caps].forEach((c) => { c.removeAttribute("style"); c.inert = false; });
        cards.forEach((c) => c.firstElementChild!.removeAttribute("style"));
      };
    });
  }, { scope: root });

  return (
    <section id="experiences" ref={root} className="xp" data-rest="4" data-tone="light" data-head={LIGHT[0]} tabIndex={-1} aria-labelledby="xp-h">
      <div className="xp-stage">
        <div className="xp-top">
          <h2 id="xp-h"><a href={`${SITE}/sanur/experience`} target="_blank" rel="noopener">Experiences</a></h2>
          <svg className="xp-arc" viewBox="0 0 600 84" aria-hidden="true">
            <path className="xp-path" d="M6 76 Q300 -54 594 76" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.2" />
            <line x1="0" y1="78" x2="600" y2="78" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.2" />
            <g className="xp-sun" transform="translate(30 66)"><circle r="9" fill="#fce200" stroke="#1c2b33" strokeOpacity=".35" /></g>
          </svg>
        </div>
        <div className="xp-ring">
          {EXPERIENCES.map((x) => (
            <figure className="xp-card" key={x.name}><Pic name={x.img} alt={x.alt} /></figure>
          ))}
        </div>
        <div className="xp-caps">
          {EXPERIENCES.map((x) => (
            <div className="xp-cap" key={x.name}>
              <h3>{x.name}</h3>
              <p>{x.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
