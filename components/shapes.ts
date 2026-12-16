/** Shape morphing for photographs.
 *  Every outline is a ring of N points that starts at the left-middle and runs clockwise,
 *  so any outline can be interpolated into any other without twisting. */
export const N = 144;
export type Ring = Float32Array; // x0,y0,x1,y1… in percent of the element box

const ring = (f: (u: number, i: number) => [number, number]): Ring => {
  const r = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const [x, y] = f(i / N, i); r[i * 2] = x; r[i * 2 + 1] = y; }
  return r;
};

/** The full box. Corners fall exactly on points, so the finished state is a true rectangle. */
export const RECT = ring((_, i) => {
  const a = N / 12, t = N / 3; // left-mid→top-left, top edge, right edge, bottom edge, bottom-left→left-mid
  if (i < a) return [0, 50 - (i / a) * 50];
  if (i < a + t) return [((i - a) / t) * 100, 0];
  if (i < a * 3 + t) return [100, ((i - a - t) / (a * 2)) * 100];
  if (i < a * 3 + t * 2) return [100 - ((i - a * 3 - t) / t) * 100, 100];
  return [0, 100 - ((i - a * 3 - t * 2) / a) * 50];
});

/** Resample a closed outline: `top` runs left→right, `bottom` runs right→left. */
export function fromEdges(top: [number, number][], bottom: [number, number][]): Ring {
  const walk = (p: [number, number][], n: number) => {
    const d = [0];
    for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const L = d[d.length - 1]; let k = 0;
    return Array.from({ length: n }, (_, i): [number, number] => {
      const s = (i / n) * L;
      while (k < d.length - 2 && d[k + 1] < s) k++;
      const f = (s - d[k]) / (d[k + 1] - d[k] || 1);
      return [p[k][0] + (p[k + 1][0] - p[k][0]) * f, p[k][1] + (p[k + 1][1] - p[k][1]) * f];
    });
  };
  const pts = [...walk(top, N / 2), ...walk(bottom, N / 2)];
  return ring((_, i) => pts[i]);
}
const quad = (a: number[], c: number[], b: number[], n = 24) =>
  Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const t = i / n, m = 1 - t;
    return [m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]];
  });

/** Outlines drawn from the resort itself. `ar` is the element's width / height. */
export const SHAPES: Record<string, (ar: number) => Ring> = {
  // the jukung's sail
  sail: () => fromEdges([...quad([16, 84], [44, 52], [38, 8]), ...quad([38, 8], [62, 40], [86, 90])], quad([86, 90], [50, 92], [16, 84])),
  // the sun on the horizon
  sun: (ar) => ring((u) => { const a = Math.PI * (1 + 2 * u), r = 24; return [50 + Math.cos(a) * r * Math.min(1, 1 / ar), 58 + Math.sin(a) * r * Math.min(1, ar)]; }),
  // a drop of water
  drop: (ar) => ring((u) => { const a = Math.PI * (1 + 2 * u), r = 15; return [52 + Math.cos(a) * r * Math.min(1, 1 / ar), 50 + Math.sin(a) * r * Math.min(1, ar)]; }),
  // frangipani leaf
  leaf: () => fromEdges([...quad([30, 62], [26, 30], [58, 8]), ...quad([58, 8], [72, 22], [70, 42])], [...quad([70, 42], [68, 74], [42, 94]), ...quad([42, 94], [32, 82], [30, 62])]),
  // the line of the horizon, opening
  horizon: () => ring((u, i) => { const x = RECT[i * 2], s = RECT[i * 2 + 1]; return [x, 46 + (s - 50) * 0.05 + Math.sin(x / 100 * 9 + u) * 2.2]; }),
  // tide running in from the left or the right
  tideL: () => ring((_, i) => { const x = RECT[i * 2], y = RECT[i * 2 + 1]; return [x * (0.10 + 0.07 * Math.sin(y / 100 * 7)), y]; }),
  tideR: () => ring((_, i) => { const x = RECT[i * 2], y = RECT[i * 2 + 1]; return [100 - (100 - x) * (0.10 + 0.07 * Math.sin(y / 100 * 7 + 2)), y]; }),
  // Sanur on the map
  pin: (ar) => ring((u) => { const a = Math.PI * (1 + 2 * u), r = 7; return [56 + Math.cos(a) * r * Math.min(1, 1 / ar), 62 + Math.sin(a) * r * Math.min(1, ar)]; }),
  // water rising from the lower edge
  rise: () => ring((_, i) => { const x = RECT[i * 2], y = RECT[i * 2 + 1]; return [x, 100.5 - (1 - y / 100) * (3 + 3 * Math.sin(x / 100 * 8))]; }),
  // swell lifting the lower edge as a photograph leaves
  swell: () => ring((_, i) => { const x = RECT[i * 2], y = RECT[i * 2 + 1]; const k = y / 100; return [x, y - k * (30 + 16 * Math.sin(x / 100 * 6.8 + 0.6))]; }),
};

export const ease = (t: number) => t * t * (3 - 2 * t);

/** Outline part-way between two rings. Points lead and lag slightly, so the edge flows instead of scaling. */
export function blend(a: Ring, b: Ring, p: number, flow = 0.3): string {
  if (p >= 1 && b === RECT) return "none";
  let s = "polygon(";
  for (let i = 0; i < N; i++) {
    const lag = (0.5 + 0.5 * Math.sin((i / N) * Math.PI * 6)) * flow;
    const t = ease(Math.max(0, Math.min(1, p * (1 + flow) - lag)));
    const x = a[i * 2] + (b[i * 2] - a[i * 2]) * t, y = a[i * 2 + 1] + (b[i * 2 + 1] - a[i * 2 + 1]) * t;
    s += `${x.toFixed(2)}% ${y.toFixed(2)}%${i < N - 1 ? "," : ")"}`;
  }
  return s;
}

/** Maya's bird, sampled from the original logo path (viewBox 40.1 × 14.62). */
export const BIRD_D = "M35.3,1.4c-1.5.1-2.8-1-4.3-.8a8.49,8.49,0,0,0-3.9,2.2c-2.1,1.8-4.9,5-8,4.1C15.6,5.8,14,1.4,10.2,1.1A13.23,13.23,0,0,0,0,4.4a13.21,13.21,0,0,1,7.3.8c3.8,1.5,5.9,5.5,9.1,7.9a6.67,6.67,0,0,0,9.39-.89h0c1.1-1.4,1.5-3.3,2.8-4.6s3.3-1.1,5.1-1.4c3-.5,5.4-3.3,6.4-6.2a11.58,11.58,0,0,1-4.8,1.4";
export function birdPoints(): { top: [number, number][]; bottom: [number, number][] } {
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", BIRD_D);
  const L = p.getTotalLength(), n = 480;
  const pts = Array.from({ length: n }, (_, i): [number, number] => { const q = p.getPointAtLength((i / n) * L); return [q.x, q.y]; }).reverse();
  const l = pts.reduce((m, q, i) => (q[0] < pts[m][0] ? i : m), 0);
  const r = pts.reduce((m, q, i) => (q[0] > pts[m][0] ? i : m), 0);
  const take = (from: number, to: number) => { const o: [number, number][] = []; for (let i = from; i !== to; i = (i + 1) % n) o.push(pts[i]); o.push(pts[to]); return o; };
  return { top: take(l, r), bottom: take(r, l) };
}
