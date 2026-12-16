"use client";
import { useEffect, useRef, useState } from "react";
import Pic from "./Pic";
import { ROOMS, SITE } from "./data";
import { gsap, reduced } from "./motion";
import { createRipple, type Ripple } from "./ripple";

export default function Rooms() {
  const [i, setI] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const fx = useRef<Ripple | null | undefined>(undefined);
  const run = useRef<gsap.core.Tween | null>(null);
  const want = useRef(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => () => { run.current?.kill(); fx.current?.dispose(); fx.current = undefined; }, []);

  const pick = async (n: number) => {
    const from = want.current;
    if (n === from) return;
    want.current = n;
    setI(n);
    const imgs = stage.current!.querySelectorAll<HTMLImageElement>("img");
    const show = () => imgs.forEach((im, k) => { im.parentElement!.style.visibility = k === want.current ? "visible" : "hidden"; });
    if (reduced()) return show();
    if (fx.current === undefined) fx.current = createRipple(cv.current!);
    imgs[n].loading = "eager";
    try { await imgs[n].decode(); } catch { return show(); }
    if (want.current !== n) return;
    run.current?.kill();
    if (!fx.current) return show();
    const c = cv.current!, box = c.getBoundingClientRect(), b = tabs.current[n]!.getBoundingClientRect();
    // the ripple starts on the side of the photo nearest the room that was chosen
    const side = b.left >= box.right - 4;
    const origin: [number, number] = side ? [1, 1 - Math.min(1, Math.max(0, (b.top + b.height / 2 - box.top) / box.height))] : [0.5, 0];
    const draw = fx.current.run(imgs[from], imgs[n], origin);
    draw(0.12); c.style.visibility = "visible"; show();
    const s = { t: 0.12 };
    run.current = gsap.to(s, { t: 1, duration: 1.35, ease: "sine.out", onUpdate: () => draw(s.t), onComplete: () => { c.style.visibility = "hidden"; } });
  };
  const key = (e: React.KeyboardEvent) => {
    const d = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[e.key];
    if (!d) return;
    e.preventDefault();
    const n = (i + d + ROOMS.length) % ROOMS.length;
    pick(n); tabs.current[n]?.focus();
  };
  const r = ROOMS[i];

  return (
    <section id="rooms" className="sec rooms" data-rest="1" data-tone="light" data-head="#ffffff" tabIndex={-1} aria-labelledby="rooms-h">
      <div className="rooms-stage" ref={stage} data-morph="sail" data-zoom="no">
        {ROOMS.map((x, n) => (
          <div key={x.img} className="rooms-img" style={n ? { visibility: "hidden" } : undefined} aria-hidden={n !== i}>
            <Pic name={x.img} alt={`${x.name} at Maya Sanur`} />
          </div>
        ))}
        <canvas ref={cv} aria-hidden="true" />
      </div>
      <div className="rooms-side ink">
        <h2 id="rooms-h" data-rise>Rooms &amp; Suites</h2>
        <div className="rooms-list" role="tablist" aria-label="Rooms and suites" aria-orientation="vertical" onKeyDown={key} data-flow>
          {ROOMS.map((x, n) => (
            <button key={x.slug} ref={(el) => { tabs.current[n] = el; }} type="button" role="tab" id={`room-${n}`} aria-controls="room-panel" aria-selected={n === i} tabIndex={n === i ? 0 : -1} onClick={() => pick(n)}>
              <span>{x.name}</span><small>{x.size}&nbsp;sqm</small>
            </button>
          ))}
        </div>
        <div id="room-panel" role="tabpanel" aria-labelledby={`room-${i}`} className="rooms-facts" key={i}>
          <ul><li>{r.guests}</li><li>{r.bed}</li><li>{r.extra}</li></ul>
          <a className="btn" href={`${SITE}/sanur/accommodation/${r.slug}`} target="_blank" rel="noopener" aria-label={`View Room: ${r.name}`}>View Room</a>
        </div>
      </div>
    </section>
  );
}
