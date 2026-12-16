"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import Snap from "lenis/snap";
import { gsap, ScrollTrigger, reduced } from "./motion";

const head = () => document.querySelector<HTMLElement>(".head")?.offsetHeight ?? 72;

/** Document offset at which a section sits exactly under the header. */
const restAt = (el: HTMLElement) => {
  if (el.id === "top") return 0;
  const hero = el.closest<HTMLElement>("#top.is-live");
  if (hero) return hero.offsetHeight - innerHeight; // the resort is the last beat of the opening stage
  return Math.round(el.getBoundingClientRect().top + scrollY - head());
};

export default function Smooth() {
  useEffect(() => {
    const lenis = reduced() ? null : new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
    const tick = (t: number) => lenis?.raf(t * 1000);
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    // Desktop only: once scrolling stops near a section, settle it into the frame.
    let snap: Snap | null = null;
    const mq = matchMedia("(min-width: 1024px) and (pointer: fine)");
    const build = () => {
      snap?.destroy(); snap = null;
      if (!lenis || !mq.matches) return;
      snap = new Snap(lenis, { type: "proximity", distanceThreshold: "51%", debounce: 220, duration: 0.8, easing: (x: number) => 1 - Math.pow(1 - x, 3) });
      for (const el of document.querySelectorAll<HTMLElement>("[data-rest]")) {
        const a = restAt(el), n = Number(el.dataset.rest);
        const run = el.offsetHeight - innerHeight + (el.id === "top" ? 0 : head());
        if (n <= 1) snap.add(a);
        else for (let i = 0; i < n; i++) snap.add(Math.round(a + (run * i) / (n - 1)));
      }
    };
    build();
    ScrollTrigger.addEventListener("refresh", build);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    const go = (id: string, push: boolean) => {
      const el = document.getElementById(id);
      if (!el) return false;
      const y = restAt(el);
      if (lenis) lenis.scrollTo(y, { duration: 1.3, lock: true, force: true, easing: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) });
      else scrollTo(0, y);
      if (push) history.pushState(null, "", `#${id}`);
      el.focus({ preventScroll: true });
      return true;
    };
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      if (a && go(a.hash.slice(1), true)) e.preventDefault();
    };
    const pop = () => { go(location.hash.slice(1) || "top", false); };
    document.addEventListener("click", click);
    addEventListener("popstate", pop);
    const first = location.hash ? setTimeout(pop, 350) : 0;

    return () => {
      clearTimeout(first);
      document.removeEventListener("click", click);
      removeEventListener("popstate", pop);
      ScrollTrigger.removeEventListener("refresh", build);
      gsap.ticker.remove(tick);
      snap?.destroy(); lenis?.destroy();
    };
  }, []);
  return null;
}
