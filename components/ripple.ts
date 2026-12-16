/** Water-refraction dissolve between two photographs on one WebGL quad. */
const VS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;varying vec2 v;uniform sampler2D a,b;uniform float t,ar,ra,rb;uniform vec2 o;
vec2 cover(vec2 u,float r){vec2 s=r>ar?vec2(ar/r,1.):vec2(1.,r/ar);return (u-.5)*s+.5;}
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 q=(v-o)*vec2(ar,1.);float d=length(q);
  float far=length(vec2(max(o.x,1.-o.x)*ar,max(o.y,1.-o.y)));
  float w=n(v*vec2(ar,1.)*4.+t*2.)*.16+n(v*vec2(ar,1.)*11.-t*3.)*.05;
  float front=t*(far+.75)-.28;
  float e=front-d-w;                     // >0 behind the wave
  float ring=exp(-e*e*26.);
  float env=sin(3.14159*clamp(t,0.,1.));
  vec2 dir=q/max(d,.001);
  vec2 off=dir*sin(e*34.)*ring*.045*env+vec2(n(v*9.+t*4.)-.5,n(v*9.-t*4.)-.5)*ring*.05*env;
  float m=smoothstep(-.015,.10,e);
  vec2 ua=cover(v+off,ra),ub=cover((v-.5)*(1.-.10*(1.-t))+.5+off*1.2,rb);
  vec3 c=mix(texture2D(a,ua).rgb,texture2D(b,ub).rgb,m);
  c+=ring*env*(.10*max(0.,sin(e*34.+.9)))*vec3(.85,.97,1.);
  gl_FragColor=vec4(c,1.);}`;

export type Ripple = { run: (from: HTMLImageElement, to: HTMLImageElement, origin: [number, number]) => (t: number) => void; dispose: () => void };

export function createRipple(cv: HTMLCanvasElement): Ripple | null {
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(pr, n);
  const U = { a: u("a"), b: u("b"), t: u("t"), ar: u("ar"), ra: u("ra"), rb: u("rb"), o: u("o") };
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const tex = [gl.createTexture(), gl.createTexture()];
  const load = (i: number, im: HTMLImageElement) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  return {
    run(from, to, origin) {
      const d = Math.min(devicePixelRatio, 1.5);
      cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d);
      gl.viewport(0, 0, cv.width, cv.height);
      load(0, from); load(1, to);
      gl.uniform1i(U.a, 0); gl.uniform1i(U.b, 1);
      gl.uniform1f(U.ar, cv.width / cv.height);
      gl.uniform1f(U.ra, from.naturalWidth / from.naturalHeight); gl.uniform1f(U.rb, to.naturalWidth / to.naturalHeight);
      gl.uniform2f(U.o, origin[0], origin[1]);
      return (t) => { gl.uniform1f(U.t, t); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    },
    dispose() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
