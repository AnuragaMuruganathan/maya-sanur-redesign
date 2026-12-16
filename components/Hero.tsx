"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { gsap, useGSAP, reduced } from "./motion";
import type { Dawn } from "./Ocean";
import type { Live } from "./Sky";
import { birdPoints, blend, ease, fromEdges, RECT, type Ring } from "./shapes";
import Pic from "./Pic";
import { SITE } from "./data";

const Ocean = dynamic(() => import("./Ocean"), { ssr: false });
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = (n: number, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + n); return d; };

function Booking() {
  const [a, setA] = useState("");
  const [d, setD] = useState("");
  const [min, setMin] = useState("");
  useEffect(() => { setMin(iso(new Date())); setA(iso(plus(7))); setD(iso(plus(10))); }, []);
  const arrive = (v: string) => { setA(v); if (v && d <= v) setD(iso(plus(1, new Date(`${v}T12:00`)))); };
  return (
    <form className="booking" action="https://ibookingu5.myghs.com/maya/795/maya-sanur-resort-spa" method="get" target="_blank" aria-label="Check availability">
      <input type="hidden" name="do" value="check" />
      <input type="hidden" name="hotel" value="795" />
      <label><span>Check In</span><input type="date" name="arrival" required min={min} value={a} onChange={(e) => arrive(e.target.value)} autoComplete="off" /></label>
      <label><span>Check Out</span><input type="date" name="departure" required min={a ? iso(plus(1, new Date(`${a}T12:00`))) : min} value={d} onChange={(e) => setD(e.target.value)} autoComplete="off" /></label>
      <label><span>Guests</span>
        <select name="adults" defaultValue="2">{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n} {n > 1 ? "adults" : "adult"}</option>)}</select>
      </label>
      <button className="btn" type="submit">Check Availability</button>
    </form>
  );
}

const MIST = "#e6eff1";

/** Three rests on one stage: the sea at sunrise, the resort from the air, and the resort's own mark. */
export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const dawn = useRef<Dawn>({ rise: 0.04 });
  const [ready, setReady] = useState(false);
  const [mount, setMount] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    // let the headline paint first, then bring in WebGL
    const id = setTimeout(() => setMount(true), 60);
    return () => clearTimeout(id);
  }, []);

  useGSAP(() => {
    if (reduced()) { dawn.current.rise = 0.5; return; }
    const el = root.current! as Live;
    const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
    el.classList.add("is-live");
    const intro = { v: 0.02 }, sc = { v: 0 };
    const put = () => { dawn.current.rise = intro.v + sc.v; };
    gsap.to(intro, { v: 0.46, duration: 6, delay: 0.5, ease: "power1.out", onUpdate: put });
    gsap.from(".hero-copy .ln > span", { yPercent: 108, rotate: 2.5, duration: 1.3, stagger: 0.12, ease: "power4.out" });
    gsap.from(".hero-copy p", { opacity: 0, y: 16, duration: 0.9, delay: 0.5, ease: "power2.out" });

    const day = q(".daybreak"), img = q<HTMLImageElement>(".daybreak img"), slot = q(".bird-slot"), layer = q(".resort"), sea = q(".hero-sea"), bar = q(".booking");
    img.decode().catch(() => {}); // ready before the sun opens onto it
    const b = birdPoints();
    let bird: Ring = RECT, ox = 50, oy = 50, small = 0.6;
    const s = { r: 0, z: 0, b: 0 };
    el._sky = { bg: MIST, tone: "photo" };

    // lay the mark into its slot, measured in percent of the stage
    const fit = () => {
      const w = day.clientWidth, h = day.clientHeight;
      let x = 0, y = 0, n: HTMLElement | null = slot;
      while (n && n !== day.parentElement) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent as HTMLElement | null; }
      const k = slot.clientWidth / 40.1;
      const map = (p: [number, number][]) => p.map(([px, py]): [number, number] => [((x + px * k) / w) * 100, ((y + py * k) / h) * 100]);
      bird = fromEdges(map(b.top), map(b.bottom));
      // shrink the photograph so its frame still covers the whole mark
      const L = (x / w) * 100, R = ((x + slot.clientWidth) / w) * 100, T = (y / h) * 100, B = ((y + k * 14.62) / h) * 100;
      small = Math.min(1, (Math.max(R - L, B - T) / 100) * 1.06);
      ox = (L / (L + 100 - R)) * 100; oy = (T / (T + 100 - B)) * 100;
      paint();
    };
    const paint = () => {
      const on = s.r > 0.0005;
      day.style.visibility = "visible";
      if (s.b > 0) day.style.clipPath = blend(RECT, bird, s.b, 0.22);
      else if (!on) day.style.clipPath = "circle(0.5px at var(--sun-x) var(--sun-y))";
      else day.style.clipPath = s.r >= 1 ? "none" : `circle(${(12 * Math.min(1, s.r * 40) + s.r * Math.hypot(innerWidth, innerHeight) * 1.06).toFixed(1)}px at var(--sun-x) var(--sun-y))`;
      img.style.transformOrigin = s.b > 0 ? `${ox}% ${oy}%` : "50% 50%";
      img.style.transform = `scale(${s.b > 0 ? 1 + (small - 1) * ease(Math.max(0, s.b * 1.22 - 0.22)) : 1 + 0.28 * (1 - s.z)})`;
      // nothing stays stacked behind a finished frame
      const covered = s.r >= 1;
      sea.style.visibility = bar.style.visibility = covered ? "hidden" : "visible";
      layer.style.visibility = s.b > 0 ? "visible" : "hidden";
      dawn.current.hidden = covered;
      el._sky!.tone = (s.b > 0.34 ? "light" : "photo");
    };

    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.5, onRefresh: fit } })
      .to(sc, { v: 0.42, duration: 0.42, onUpdate: put }, 0)
      .fromTo(".hero-copy > div", { yPercent: 0, opacity: 1 }, { yPercent: -24, opacity: 0, duration: 0.3, ease: "power1.in" }, 0.06)
      // the sun's disc opens into the resort seen from the air at sunrise
      .to(s, { r: 1, duration: 0.6, ease: "power2.in", onUpdate: paint }, 0.24)
      .fromTo(".day-photo", { opacity: 0 }, { opacity: 1, duration: 0.22, ease: "power1.inOut" }, 0.5)
      .to(s, { z: 1, duration: 0.66, onUpdate: paint }, 0.24)
      .fromTo(".daybreak .ln > span", { yPercent: 108 }, { yPercent: 0, duration: 0.18, stagger: 0.04, ease: "power3.out" }, 0.72)
      // the photograph folds its edges into the Maya bird
      .to(".daybreak .ln > span", { yPercent: -108, duration: 0.2, stagger: 0.03, ease: "power2.in" }, 1.08)
      .to(".day-shade", { opacity: 0, duration: 0.3 }, 1.12)
      .to(s, { b: 1, duration: 0.64, ease: "power1.inOut", onUpdate: paint }, 1.14)
      .fromTo(".resort h2 .ln > span", { yPercent: 110 }, { yPercent: 0, duration: 0.22, stagger: 0.04, ease: "power3.out" }, 1.66)
      .fromTo(".resort-copy > div", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2, ease: "power2.out" }, 1.75)
      .fromTo(".sketch", { "--draw": "0%" }, { "--draw": "118%", duration: 0.58 }, 1.36)
      .to({}, { duration: 0.06 }, 1.94);
    const ro = new ResizeObserver(fit);
    ro.observe(el.querySelector(".hero-stage")!);
    fit();
    return () => { ro.disconnect(); el.classList.remove("is-live"); };
  }, { scope: root });

  return (
    <section id="top" ref={root} className="hero" data-hero data-rest="3" data-tone="photo" data-head={MIST} tabIndex={-1} aria-label="Welcome">
      <div className="hero-stage">
        <div className="hero-sea">
          <div className={`sea-canvas${ready ? " on" : ""}`}>{mount && <Ocean dawn={dawn} onReady={onReady} />}</div>
          <div className="hero-copy"><div>
            <h1><span className="ln"><span>Relax Where</span></span> <span className="ln"><span>the Sun Rises</span></span></h1>
            <p>Beachfront calm in a former fishing village.</p>
          </div></div>
        </div>
        <Booking />
        <div className="resort" id="resort" tabIndex={-1}>
          <div className="resort-copy">
            <h2><span className="ln"><span>Maya Sanur</span></span> <span className="ln"><span>Resort &amp; Spa</span></span></h2>
            <div>
              <p>Tropical gardens, white sand and iconic Balinese design.</p>
              <a className="link" href={`${SITE}/sanur/facility`} target="_blank" rel="noopener">Browse facilities</a>
            </div>
          </div>
          <div className="bird-slot" aria-hidden="true" />
          <div className="sketch"><Pic name="shoreline" alt="Pencil sketch of Maya Sanur: palms, pavilions and terraces along the shore" /></div>
        </div>
        <div className="daybreak">
          <div className="day-photo"><picture>
            <source media="(max-width: 820px)" srcSet="/img/aerial-m.webp" />
            <Image src="/img/aerial-w.webp" alt="Maya Sanur from the air at sunrise, its gardens and pools running down to the beach" width={1920} height={1080} loading="eager" fetchPriority="low" />
          </picture><i className="day-shade" /></div>
          <p className="day-line" aria-hidden="true"><span className="ln"><span>A Dream-Like</span></span> <span className="ln"><span>Illusion Awaits</span></span></p>
        </div>
      </div>
    </section>
  );
}
