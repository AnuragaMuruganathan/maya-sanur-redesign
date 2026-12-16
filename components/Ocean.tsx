"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";

/** Shared progress object: `rise` 0 (first light) to 1 (full morning). */
export type Dawn = { rise: number; hidden?: boolean };

const FOV = 40;
const HORIZON = -0.3; // horizon line in NDC
const CAM_Y = 1.7;

const frag = /* glsl */ `
precision highp float;
uniform vec2 uRes; uniform float uTime, uRise, uTan, uPitch, uAspect; uniform vec3 uSun; uniform sampler2D uRefl;
varying vec2 vUv;
#define TAU 6.2831853
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<CLOUD_OCT;i++){ s+=a*noise(p); p=m*p; a*=.5; } return s; }

vec3 skyBase(vec3 rd){
  float y=max(rd.y,0.), r=uRise;
  float toSun=max(dot(normalize(vec3(rd.x,rd.y*.5,rd.z)),normalize(vec3(uSun.x,uSun.y*.5,uSun.z))),0.);
  vec3 low=mix(vec3(.86,.46,.30),vec3(.99,.79,.55),r);
  vec3 lowAway=mix(vec3(.50,.40,.46),vec3(.78,.74,.70),r);
  vec3 mid=mix(vec3(.50,.40,.47),vec3(.62,.67,.71),r);
  vec3 top=mix(vec3(.10,.17,.28),vec3(.15,.31,.45),r);
  vec3 hz=mix(lowAway,low,pow(toSun,5.));
  vec3 c=mix(hz,mid,smoothstep(0.,.19,y));
  c=mix(c,top,smoothstep(.08,.46,y));
  float d=max(dot(rd,uSun),0.);
  c+=vec3(1.,.50,.20)*pow(d,14.)*.20;
  c+=vec3(1.,.66,.30)*pow(d,120.)*.34;
  c+=vec3(1.,.82,.50)*pow(d,1400.)*.6;
  return c;
}
vec3 sky(vec3 rd){
  vec3 c=skyBase(rd);
  float d=max(dot(rd,uSun),0.);
  // stratocumulus, projected on a flat layer so it compresses to the horizon
  vec2 p=rd.xz/(max(rd.y,0.)+.11);
  vec2 q=p*vec2(.42,.95)+vec2(uTime*.006,0.);
  float w=fbm(q+3.1);
  float n=fbm(q*1.7+w*1.5);
  float n2=fbm(q*1.7+w*1.5+vec2(uSun.x*.25,-.28));
  float cov=smoothstep(.46,.80,n)*smoothstep(.02,.10,rd.y)*(1.-smoothstep(.42,.70,rd.y)*.55);
  float edge=clamp((n-n2)*3.2+.45,0.,1.);
  vec3 shade=mix(vec3(.33,.29,.38),vec3(.56,.58,.64),uRise);
  vec3 lit=mix(vec3(1.,.50,.32),vec3(1.,.86,.70),uRise);
  vec3 cc=mix(shade,lit,edge*(.40+.60*pow(d,3.)));
  cc+=vec3(1.,.55,.25)*pow(d,40.)*.35;
  c=mix(c,cc,cov*.80);
  // sun disc
  float disc=smoothstep(.99968,.99982,dot(rd,uSun));
  c=mix(c,vec3(1.7,1.6,1.25),disc*(1.-cov*.5));
  // Nusa Penida on the eastern horizon
  float az=atan(rd.x,-rd.z);
  float h=(smoothstep(-.62,-.30,az)-smoothstep(.02,.30,az));
  h*=.020+.011*noise(vec2(az*9.,2.))+.004*noise(vec2(az*34.,7.))+.0012*noise(vec2(az*130.,1.));
  h+=.006*(smoothstep(.30,.36,az)-smoothstep(.52,.60,az))*(.8+.4*noise(vec2(az*40.,4.)));
  float isl=smoothstep(h+.0012,h-.0012,rd.y)*step(.0008,h);
  vec3 haze=mix(vec3(.36,.29,.36),vec3(.50,.53,.58),uRise);
  vec3 ic=mix(haze,skyBase(vec3(rd.x,.012,rd.z)),.34+.35*pow(d,10.));
  return mix(c,ic,isl);
}
// iterative exponential-sine swell with domain drag
float waves(vec2 p,int it){
  float a=0.,f=1.,t=1.,w=1.,s=0.;
  for(int i=0;i<WAVE_IT;i++){ if(i>=it)break;
    vec2 dir=vec2(sin(a),cos(a)); float x=dot(dir,p)*f+uTime*t*.62+a*1.7;
    float v=exp(sin(x)-1.), dx=v*cos(x);
    p-=dir*dx*w*.30; s+=v*w; a+=1232.399963; w*=.79; f*=1.185; t*=1.07; }
  return s;
}
void main(){
  vec2 ndc=vUv*2.-1.;
  vec3 v=normalize(vec3(ndc.x*uTan*uAspect,ndc.y*uTan,-1.));
  float cp=cos(uPitch),sp=sin(uPitch);
  vec3 rd=vec3(v.x,v.y*cp-v.z*sp,v.y*sp+v.z*cp);
  vec3 col;
  if(rd.y>=0.){ col=sky(rd); }
  else {
    float t=${CAM_Y.toFixed(2)}/max(-rd.y,.0006);
    vec3 pos=vec3(0.,${CAM_Y.toFixed(2)},0.)+rd*t;
    vec2 p=pos.xz*.62;
    float e=.018+t*.0016;
    int it=t<14.?WAVE_IT:(t<45.?WAVE_IT-6:WAVE_IT-11);
    float h0=waves(p,it),hx=waves(p+vec2(e,0.),it),hz=waves(p+vec2(0.,e),it);
    float amp=.115/(1.+t*.020);
    vec3 n=normalize(vec3(-(hx-h0)/e*amp,1.,-(hz-h0)/e*amp));
    vec3 r=reflect(rd,n); r.y=abs(r.y)+.012; r=normalize(r);
    float f=.02+.98*pow(1.-max(dot(n,-rd),0.),5.);
    f=min(f,.93);
    vec3 refl=skyBase(r);
    float nd=max(dot(r,uSun),0.);
    float glint=pow(nd,420.)*1.7+pow(nd,46.)*.30;
    refl+=vec3(1.,.74,.42)*glint;
    vec3 deep=mix(vec3(.035,.075,.105),vec3(.030,.165,.195),uRise);
    vec3 scat=mix(vec3(.10,.13,.16),vec3(.10,.42,.42),uRise)*clamp(h0*.16-.16,0.,1.)*.5;
    col=mix(deep+scat,refl,f);
    // mirrored boat, broken up by the wave normals
    vec2 ruv=vUv+vec2(n.x*.16,-abs(n.z)*.22)*clamp(10./t,.15,1.);
    vec4 b=texture2D(uRefl,ruv);
    col=mix(col,mix(col*.42,pow(max(b.rgb,0.),vec3(.4545)),.30),b.a*.80);
    float fog=1.-exp(-t*.0052);
    vec3 hzc=skyBase(vec3(rd.x,.004,rd.z));
    col=mix(col,hzc*.90,fog*.72);
  }
  // quiet the sky behind the headline, then a soft highlight shoulder so the glitter never clips
  col*=1.-.34*smoothstep(.62,.05,vUv.x)*smoothstep(.42,.80,vUv.y);
  vec3 over=max(col-.72,0.); col=min(col,.72)+over/(1.+over*2.6);
  col=clamp(col,0.,1.);
  col=mix(col,col*col*(3.-2.*col),.22);
  col+=(hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)/190.;
  gl_FragColor=vec4(col,1.);
}`;

/* ---------- Jukung: Balinese double-outrigger fishing boat ---------- */
function taper(pts: THREE.Vector3[], r0: number, r1: number, seg = 28, rad = 8) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const k = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j <= rad; j++) {
      const id = i * (rad + 1) + j;
      p.fromBufferAttribute(pos, id).sub(c).multiplyScalar(k).add(c);
      pos.setXYZ(id, p.x, p.y, p.z);
    }
  }
  g.computeVertexNormals();
  return g;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function sailTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#e2d8c6"; x.fillRect(0, 0, 512, 512);
  // two sun-bleached bands near the leech, as on working Sanur boats
  x.fillStyle = "rgba(74,112,128,.62)"; x.fillRect(418, 0, 40, 512);
  x.fillStyle = "rgba(160,88,64,.5)"; x.fillRect(372, 0, 16, 512);
  for (let i = 0; i < 60; i++) {
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 30 + Math.random() * 90);
    const dark = Math.random() > 0.45;
    g.addColorStop(0, dark ? "rgba(92,74,54,.10)" : "rgba(255,248,232,.12)"); g.addColorStop(1, "rgba(0,0,0,0)");
    x.save(); x.translate(Math.random() * 512, Math.random() * 512); x.fillStyle = g; x.fillRect(-120, -120, 240, 240); x.restore();
  }
  for (let i = 0; i < 7000; i++) {
    x.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "40,30,20"},${Math.random() * 0.05})`;
    x.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 26, 1);
  }
  x.strokeStyle = "rgba(70,52,36,.34)"; x.lineWidth = 1;
  for (let i = 1; i < 7; i++) { x.beginPath(); x.moveTo(0, i * 73); x.lineTo(512, i * 73); x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function jukung() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#8f8a80", roughness: 0.8, side: THREE.DoubleSide });
  const trim = new THREE.MeshStandardMaterial({ color: "#2b3f47", roughness: 0.7, side: THREE.DoubleSide });
  const bamboo = new THREE.MeshStandardMaterial({ color: "#8a7450", roughness: 0.75, side: THREE.DoubleSide });

  // lofted hull
  const NS = 48, NR = 14, L = 2.7;
  const v: number[] = [], idx: number[] = [];
  const keel = (s: number) => -0.14 + 0.5 * Math.pow(Math.abs(s), 5);
  const gun = (s: number) => 0.4 + 0.42 * Math.pow(Math.abs(s), 4) + (s > 0 ? 0.1 * s * s : 0);
  const wid = (s: number) => 0.3 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 2.6)), 0.62) + 0.012;
  for (let i = 0; i <= NS; i++) {
    const s = (i / NS) * 2 - 1;
    for (let j = 0; j <= NR; j++) {
      const a = (j / NR) * Math.PI;
      const cz = Math.cos(a), sy = Math.pow(Math.sin(a), 0.7);
      v.push(s * L, gun(s) + (keel(s) - gun(s)) * sy, cz * wid(s));
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) {
    const a = i * (NR + 1) + j, b = a + NR + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  hg.setIndex(idx); hg.computeVertexNormals();
  g.add(new THREE.Mesh(hg, wood));
  // gunwale rails follow the sheer line
  for (const side of [1, -1]) {
    const pts = Array.from({ length: 17 }, (_, i) => { const s = (i / 16) * 2 - 1; return V(s * L, gun(s) + 0.01, side * wid(s)); });
    g.add(new THREE.Mesh(taper(pts, 0.014, 0.014, 60, 6), trim));
  }
  // forked prow and stern
  const s1 = gun(1);
  g.add(new THREE.Mesh(taper([V(L - 0.2, s1 - 0.1, 0), V(L + 0.12, s1 + 0.1, 0), V(L + 0.34, s1 + 0.42, 0)], 0.05, 0.012), trim));
  g.add(new THREE.Mesh(taper([V(L - 0.25, s1 - 0.26, 0), V(L + 0.18, s1 - 0.2, 0), V(L + 0.62, s1 - 0.06, 0)], 0.06, 0.014), wood));
  g.add(new THREE.Mesh(taper([V(-L + 0.2, 0.66, 0), V(-L - 0.1, 0.86, 0), V(-L - 0.2, 1.16, 0)], 0.042, 0.01), trim));
  // outriggers
  for (const x of [1.0, -1.05]) {
    for (const z of [1, -1]) {
      g.add(new THREE.Mesh(taper([V(x, 0.47, 0), V(x, 0.52, z * 0.6), V(x, 0.46, z * 1.2), V(x, 0.26, z * 1.62), V(x, 0.06, z * 1.74)], 0.03, 0.022), bamboo));
    }
  }
  for (const z of [1, -1]) {
    g.add(new THREE.Mesh(taper([V(-2.5, 0.07, z * 1.72), V(-1, 0.04, z * 1.72), V(1.2, 0.04, z * 1.72), V(2.3, 0.1, z * 1.72), V(2.75, 0.24, z * 1.72)], 0.042, 0.03, 40), bamboo));
  }
  // rig: short mast, long yard and boom meeting low at the prow
  const tack = V(1.95, 0.74, 0), peak = V(-0.95, 4.25, 0.12), clew = V(-2.35, 1.12, 0.3);
  g.add(new THREE.Mesh(taper([V(0.62, 0.1, 0), V(0.6, 1.2, 0), V(0.56, 2.35, 0)], 0.03, 0.022), bamboo));
  g.add(new THREE.Mesh(taper([tack, tack.clone().lerp(peak, 0.5).add(V(0.12, 0.08, 0)), peak.clone().add(V(-0.12, 0.2, 0))], 0.024, 0.01), bamboo));
  g.add(new THREE.Mesh(taper([tack, tack.clone().lerp(clew, 0.5).add(V(0, -0.06, 0.06)), clew.clone().add(V(-0.18, 0, 0))], 0.022, 0.012), bamboo));
  const N = 22, sv: number[] = [], su: number[] = [], si: number[] = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const a = i / N, b = j / N; // a: tack→leech, b: boom→yard
    const lo = tack.clone().lerp(clew, a).add(V(0, -0.06 * Math.sin(Math.PI * a), 0.06 * Math.sin(Math.PI * a)));
    const hi = tack.clone().lerp(peak, a).add(V(0.12 * Math.sin(Math.PI * a), 0.08 * Math.sin(Math.PI * a), 0));
    const p = lo.lerp(hi, b);
    const belly = Math.sin(Math.PI * b) * Math.sin(Math.PI * Math.min(a, 0.999) * 0.82) * 0.42;
    p.z += belly; p.x += 0.12 * Math.sin(Math.PI * b) * a * a;
    sv.push(p.x, p.y, p.z); su.push(a, b);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const a = i * (N + 1) + j, b = a + N + 1;
    si.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sv, 3));
  sg.setAttribute("uv", new THREE.Float32BufferAttribute(su, 2));
  sg.setIndex(si); sg.computeVertexNormals();
  const tex = sailTexture();
  const sail = new THREE.MeshStandardMaterial({ map: tex, emissive: "#ff9c55", emissiveMap: tex, emissiveIntensity: 0.34, roughness: 0.9, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(sg, sail));
  return { group: g, sail };
}

export default function Ocean({ dawn, onReady }: { dawn: React.RefObject<Dawn>; onReady: () => void }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      return; // the CSS sky underneath stays visible
    }
    renderer.autoClear = false;
    renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    let dpr = Math.min(devicePixelRatio, small ? 1.2 : 1.35);
    renderer.setPixelRatio(dpr);
    el.appendChild(renderer.domElement);

    const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const pitch = Math.atan(-HORIZON * tan);
    cam.position.set(0, CAM_Y, 0);
    cam.rotation.x = pitch;

    const rt = new THREE.WebGLRenderTarget(512, 512, { samples: small ? 0 : 4 });
    const uniforms = {
      uRes: { value: new THREE.Vector2() }, uTime: { value: 0 }, uRise: { value: 0 }, uTan: { value: tan },
      uPitch: { value: pitch }, uAspect: { value: 1 }, uSun: { value: new THREE.Vector3(0, 0.1, -1) }, uRefl: { value: rt.texture },
    };
    const bg = new THREE.Scene();
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms, fragmentShader: frag, depthTest: false, depthWrite: false,
        defines: { CLOUD_OCT: small ? 4 : 5, WAVE_IT: small ? 18 : 26 },
        vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }",
      }),
    );
    quad.frustumCulled = false;
    bg.add(quad);
    const bgCam = new THREE.Camera();

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#d99a78", 6, 95);
    const key = new THREE.DirectionalLight("#ffb474", 3.2);
    const hemi = new THREE.HemisphereLight("#8fa6bd", "#2b4a55", 0.9);
    scene.add(key, hemi);
    const { group: boat, sail } = jukung();
    const holder = new THREE.Group();
    holder.add(boat);
    scene.add(holder);
    const above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);

    let W = 1, H = 1, portrait = false;
    const size = () => {
      W = el.clientWidth || 1; H = el.clientHeight || 1; portrait = W / H < 0.95;
      renderer.setSize(W, H, false);
      cam.aspect = W / H; cam.updateProjectionMatrix();
      rt.setSize(Math.min(900, Math.round(W * 0.6)), Math.min(600, Math.round(H * 0.6)));
      uniforms.uAspect.value = W / H;
    };
    size();

    let t = 20, last = 0, raf = 0, seen = true, ready = false, compiled = false, dead = false, slow = 0, frames = 0;
    const section = el.closest<HTMLElement>("[data-hero]");
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000 || 0.016, 0.05); last = now;
      if (!still) t += dt;
      // fully covered by the aerial photograph: keep time, skip the GPU work
      if (dawn.current.hidden && ready) { if (seen && !still) raf = requestAnimationFrame(frame); return; }
      const r = dawn.current.rise;
      // sun path in screen space, then back to a world direction
      const sx = portrait ? 0.3 : 0.36;
      const sy = HORIZON - 0.02 + r * 0.46;
      const dir = new THREE.Vector3(sx * tan * cam.aspect, sy * tan, -1).normalize().applyEuler(cam.rotation);
      uniforms.uSun.value.copy(dir);
      uniforms.uTime.value = t; uniforms.uRise.value = r;
      section?.style.setProperty("--sun-x", `${(sx * 0.5 + 0.5) * 100}%`);
      section?.style.setProperty("--sun-y", `${(1 - (sy * 0.5 + 0.5)) * H}px`);
      key.position.copy(dir).multiplyScalar(20).add(new THREE.Vector3(0, 2, 0));
      key.color.setRGB(1, 0.62 + r * 0.22, 0.36 + r * 0.36);
      hemi.intensity = 0.4 + r * 0.75;
      sail.emissiveIntensity = 0.3 + r * 0.2;
      (scene.fog as THREE.Fog).color.setRGB(0.72, 0.42 + r * 0.14, 0.3 + r * 0.16);

      const z = portrait ? -25 : -20.5;
      const bx = (portrait ? -0.12 : 0.1) * tan * cam.aspect * -z;
      holder.position.set(bx + r * (portrait ? 0.3 : 0.8), 0.02 + Math.sin(t * 0.9) * 0.05, z);
      boat.rotation.set(Math.sin(t * 0.75) * 0.035, 0.5 - r * 0.12, Math.sin(t * 0.9 + 1) * 0.022);

      // mirrored pass
      holder.scale.y = -1; holder.position.y *= -1;
      renderer.clippingPlanes = [below];
      renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear();
      renderer.render(scene, cam);
      holder.scale.y = 1; holder.position.y *= -1;
      // main pass
      renderer.setRenderTarget(null); renderer.clear();
      renderer.clippingPlanes = [];
      renderer.render(bg, bgCam);
      renderer.clippingPlanes = [above];
      renderer.render(scene, cam);
      if (!ready) { ready = true; onReady(); }
      // step resolution down if the GPU cannot hold frame rate
      if (++frames > 20 && dt > 0.0195) slow++;
      if (slow > 30 && dpr > 0.8) { dpr *= 0.8; slow = 0; renderer.setPixelRatio(dpr); size(); }
      if (seen && !still) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!compiled) return; cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
    // Link every program variant in the background so the first frame never blocks input.
    (async () => {
      renderer.clippingPlanes = [below]; renderer.setRenderTarget(rt);
      const mirrored = renderer.compileAsync(scene, cam);
      renderer.clippingPlanes = [above]; renderer.setRenderTarget(null);
      const direct = renderer.compileAsync(scene, cam);
      renderer.clippingPlanes = [];
      await Promise.all([mirrored, direct, renderer.compileAsync(bg, bgCam)]);
      if (dead) return;
      compiled = true; kick();
    })();
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting && !document.hidden; if (seen) kick(); });
    io.observe(el);
    const vis = () => { seen = !document.hidden && el.getBoundingClientRect().bottom > 0; if (seen) kick(); };
    document.addEventListener("visibilitychange", vis);
    const ro = new ResizeObserver(() => { size(); if (still) kick(); });
    ro.observe(el);

    return () => {
      dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      document.removeEventListener("visibilitychange", vis);
      scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
      sail.map?.dispose(); quad.geometry.dispose(); (quad.material as THREE.Material).dispose(); rt.dispose();
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [dawn, onReady]);

  return <div ref={host} className="ocean" aria-hidden="true" />;
}
