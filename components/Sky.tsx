"use client";
import { gsap, useGSAP, reduced } from "./motion";

export type Live = HTMLElement & { _sky?: { bg: string; tone: "light" | "dark" | "photo" } };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** One continuous sky behind the page. Colour blends between neighbouring sections as you travel,
 *  the header wears the same colour, and text fades only where ink has to change from dark to light. */
export default function Sky() {
  useGSAP(() => {
    const root = document.documentElement;
    const head = document.querySelector<HTMLElement>(".head")!;
    const sky = document.querySelector<HTMLElement>(".sky")!;
    // without motion the resort is an ordinary section of its own
    if (reduced()) { const r = document.getElementById("resort")!; r.dataset.tone = "light"; r.dataset.head = "#e6eff1"; }
    const secs = [...document.querySelectorAll<Live>("[data-tone]")].filter((s) => s !== head);
    root.classList.add("sky-on");
    const mixers = new Map<string, (t: number) => string>();
    const mix = (a: string, b: string, t: number) => {
      if (t <= 0) return a; if (t >= 1) return b;
      const k = a + b; let f = mixers.get(k);
      if (!f) { if (mixers.size > 60) mixers.clear(); f = gsap.utils.interpolate(a, b) as (t: number) => string; mixers.set(k, f); }
      return f(t);
    };
    const bg = (s: Live) => s._sky?.bg ?? s.dataset.head!;
    const tone = (s: Live) => s._sky?.tone ?? s.dataset.tone!;

    let tops: number[] = [], last = -1, dirty = true, lastKey = "";
    const measure = () => { tops = secs.map((s) => s.getBoundingClientRect().top + scrollY); dirty = true; };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);

    const tick = () => {
      const y = scrollY;
      const live = secs.some((s) => s._sky);
      if (y === last && !dirty && !live) return;
      last = y; dirty = false;
      const hh = head.offsetHeight, fit = innerHeight - hh;
      let i = 0;
      while (i < secs.length - 1 && y + hh > tops[i + 1] - fit + 2) i++;
      // i is the section arriving or resting; i-1 the one leaving
      const t = i ? Math.min(1, (y + hh - (tops[i] - fit)) / fit) : 1;
      const cur = secs[i], prev = secs[i - 1];
      const now = t > 0.5 || !prev ? cur : prev;
      const c = prev ? mix(bg(prev), bg(cur), smooth(0.3, 0.7, t)) : bg(cur);
      const inHero = i === 0 || (i === 1 && now === secs[0] && !now._sky);
      const key = `${c}|${tone(now)}|${now.id}|${inHero}|${t}`;
      if (key === lastKey) return;
      lastKey = key;
      sky.style.backgroundColor = c;
      head.style.setProperty("--head-bg", inHero ? "transparent" : c);
      head.dataset.tone = tone(now);
      if (head.dataset.at !== now.id) { head.dataset.at = now.id; head.dispatchEvent(new CustomEvent("at", { detail: now.id })); }
      secs.forEach((s, n) => {
        // only sections in view let the sky through; the rest keep their own solid colour
        s.classList.toggle("in-sky", n === i || n === i - 1);
        let o = 1;
        if (n === i - 1 && tone(cur) !== tone(prev)) o = 1 - smooth(0.32, 0.5, t);
        else if (n === i && prev && tone(cur) !== tone(prev)) o = smooth(0.5, 0.7, t);
        s.style.setProperty("--ink-o", o.toFixed(3));
      });
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); ro.disconnect(); root.classList.remove("sky-on"); };
  }, []);
  return <div className="sky" aria-hidden="true" />;
}
