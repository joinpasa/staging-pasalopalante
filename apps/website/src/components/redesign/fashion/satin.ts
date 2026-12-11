import { useEffect, type RefObject } from "react";
import type { MotionValue } from "framer-motion";
import { prefersReducedMotion } from "@/lib/motion";

/*
 * The satin curtain at the top of /fashion, drawn by one small fragment shader on a transparent canvas laid over the
 * photo: LA Fashion Closet's black on one side, Kindness Forward's magenta on the other. Two drapes on a wide screen; on
 * a phone one black drape from the top with a magenta one just below its hem. Folds are counted per drape, so as a
 * drape is pulled aside the same folds squeeze into less room and deepen, the way real cloth gathers. It costs one
 * screen-sized quad, runs only while the opening is on screen, and is drawn below the screen's full resolution
 * because cloth is soft. Reduced motion: no sway, but it still opens with the scroll. No WebGL: the CSS drapes in
 * fashion.css stay (Curtain.tsx keeps them under the canvas until the first frame is drawn).
 */

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const FRAG = `
precision highp float;
uniform vec2 R;       // canvas size, px
uniform float D;      // px per CSS px
uniform float T;      // seconds
uniform vec4 E;       // left drape's edge at the top and at the tie, right drape's edge at the top and at the tie (0..1)
uniform float H;      // the top drape's hem (0..1 from the top); above 1.5 = not used, two side drapes instead
uniform float V;      // sway, from the scroll's speed
uniform vec3 P;       // pointer x, y (px from the top left) and strength
uniform float C;      // calm: 1 keeps the highlights low (words are on the cloth), 0 lets them shine

float fold(float u, float y, float s){
  float w = .22*sin(y*2.1+s+T*.32)+.07*sin(y*5.3-s*1.7+T*.47);
  float a = u*6.28318+w;
  return .52*sin(a)+.28*sin(a*1.79+1.3+s+y*.9)+.13*sin(a*3.31+.7+y*1.6-s)+.03*sin(a*6.7+2.*s);
}
float weave(vec2 q){ return fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453); }

// one drape: x px in from its outer side, its width w px, how far down y 0..1, how many folds, a seed
vec3 cloth(float x, float w, float y, float n, float s, vec2 q, float lit, float hot){
  float rip = 0.;
  vec2 d = q-P.xy;
  float r = length(d)/D;
  rip = P.z*exp(-r*r/26000.)*sin(r*.045-T*5.)*.10;
  float u = x/w*n+rip;
  float e = .012;
  float a = fold(u-e,y,s), b = fold(u+e,y,s), h = fold(u,y,s);
  float nx = -(b-a)/(2.*e)*(n/w)*9.*D;
  float ny = (fold(u,y+.01,s)-h)*1.6;
  vec3 N = normalize(vec3(nx,ny,1.));
  vec3 L = normalize(vec3(-.55,.42,.72));
  float diff = clamp(dot(N,L),0.,1.);
  float spec = pow(clamp(dot(N,normalize(L+vec3(0.,0.,1.))),0.,1.),22.);
  float glint = pow(clamp(dot(N,normalize(vec3(.62,.3,.8)+vec3(0.,0.,1.))),0.,1.),30.);
  vec3 deep=mix(vec3(.012,.011,.013),vec3(.36,.02,.15),hot), base=mix(vec3(.052,.049,.052),vec3(.847,.106,.376),hot);
  vec3 mid=mix(vec3(.190,.165,.145),vec3(.955,.300,.540),hot), sheen=mix(vec3(.83,.65,.46),vec3(1.,.62,.76),hot);
  float ao = smoothstep(-1.05,.35,h);
  vec3 c = mix(deep,base,smoothstep(.12,.72,diff));
  c = mix(c,mid,smoothstep(.62,1.,diff)*mix(.95,.55,lit));
  c += sheen*spec*mix(.46,.13,lit);
  c += mix(vec3(.90,.30,.50),vec3(1.,.8,.5),hot)*glint*mix(.12,.03,lit);
  c *= mix(.62,1.,ao);
  c *= 1.+(weave(q*vec2(1.,.5)/max(1.,D*.75))-.5)*.035;
  return c;
}
float tie(float y, float top, float waist){
  float s = y<.64 ? 1.-smoothstep(0.,.64,y) : .30*smoothstep(.64,1.,y);
  return mix(waist,top,s);
}
// the champagne braid along a drape's edge: d px in from the edge, t px along it
vec4 braid(float d, float t, float shade){
  float z=d/D, a=smoothstep(5.,6.,z)*(1.-smoothstep(17.,18.,z));
  float rope=.5+.5*sin((t/D)*.62+(z-11.5)*.5);
  vec3 c=mix(vec3(.60,.40,.22),vec3(.98,.85,.64),rope)*(.72+.4*shade);
  c*=.75+.25*sin(clamp((z-5.5)/12.,0.,1.)*3.14159);
  return vec4(c,a);
}
void main(){
  vec2 q=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  float y=q.y/R.y;
  vec4 o=vec4(0.);
  if(H<1.5){
    float k=q.x/R.x;
    float hem=H*R.y+D*(7.*sin(k*6.28318*2.5+T*.6)+4.*sin(k*6.28318*5.+1.)+V*60.*sin(k*3.14159));
    float d=hem-q.y;
    // the magenta drape under it, showing below the black one's hem
    float low=hem+D*(30.+6.*sin(k*6.28318*3.+T*.5))*smoothstep(.05,.3,H);
    float e=low-q.y, under=smoothstep(-.75,.75,e);
    vec3 m=cloth(q.x+R.x*.1,R.x*1.2,y,6.5,2.1,q,0.,1.)*mix(.6,1.,smoothstep(0.,16.*D,e));
    float ms=(1.-under)*.5*exp(min(e,0.)/(22.*D));
    vec4 b=vec4(m*under,under+ms*(1.-under));
    vec3 c=cloth(q.x+R.x*.1,R.x*1.2,y*R.y/max(hem,1.)*.8,5.,.6,q,C,0.);
    c*=mix(.55,1.,smoothstep(0.,26.*D,d));
    vec4 g=braid(d,q.x,.6+.4*sin(k*6.28318*5.));
    c=mix(c,g.rgb,g.a);
    float in_=smoothstep(-.75,.75,d);
    float sh=.5*exp(min(d,0.)/(14.*D));
    o=vec4(c*in_,in_)+(1.-in_)*(vec4(0.,0.,0.,sh)+(1.-sh)*b);
  } else {
    float sway=V*y*y*.05+.0035*sin(y*6.+T*.7)*y;
    float l=(tie(y,E.x,E.y)+sway)*R.x, r=(tie(y,E.z,E.w)+sway)*R.x;
    float dl=l-q.x, dr=q.x-r;
    if(dl>-90.*D && dl>dr){
      vec3 c=cloth(q.x,max(l,1.),y,9.,0.,q,C,0.);
      c*=mix(.5,1.,smoothstep(0.,34.*D,dl));
      vec4 g=braid(dl,q.y,.8);
      c=mix(c,g.rgb,g.a);
      float in_=smoothstep(-.75,.75,dl);
      float sh=(1.-in_)*.55*exp(dl/(22.*D));
      o=vec4(c*in_,in_+sh*(1.-in_));
    } else if(dr>-90.*D){
      vec3 c=cloth(R.x-q.x,max(R.x-r,1.),y,4.5,2.4,q,0.,1.);
      c*=mix(.5,1.,smoothstep(0.,34.*D,dr));
      vec4 g=braid(dr,q.y+9.,.8);
      c=mix(c,g.rgb,g.a);
      float in_=smoothstep(-.75,.75,dr);
      float sh=(1.-in_)*.55*exp(dr/(22.*D));
      o=vec4(c*in_,in_+sh*(1.-in_));
    }
  }
  gl_FragColor=o;
}`;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Where the two drapes' edges rest before any scrolling, as shares of the screen's width. Curtain.tsx lays the words out to match. */
export const REST = { left: 0.57, right: 0.91, hem: 0.59 };

/** How far the curtain is open (0 resting, 1 fully) at `p` of the opening's scroll. */
export const opened = (p: number) => ease(clamp01(p / 0.8));

/**
 * Runs the curtain on `canvas`. `progress` is the opening's scroll, 0 (resting, part open) to 1 (fully open).
 * `onReady` is called once the first frame has been drawn.
 */
export function useSatin(canvas: RefObject<HTMLCanvasElement>, progress: MotionValue<number>, onReady: () => void) {
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const gl = el.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      if (import.meta.env.DEV) console.warn("satin:", gl.getProgramInfoLog(prog));
      return;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = { R: u("R"), D: u("D"), T: u("T"), E: u("E"), H: u("H"), V: u("V"), P: u("P"), C: u("C") };

    const still = prefersReducedMotion();
    let w = 0;
    let h = 0;
    let scale = 1;
    let phone = false;
    const size = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (!cw || !ch) return;
      phone = cw < 900;
      // cloth is soft: never more than about 1.6 million pixels, whatever the screen
      scale = Math.min(window.devicePixelRatio || 1, phone ? 1.6 : 1.25, Math.sqrt(1_600_000 / (cw * ch)));
      const nw = Math.round(cw * scale);
      const nh = Math.round(ch * scale);
      if (nw === w && nh === h) return;
      w = nw;
      h = nh;
      el.width = w;
      el.height = h;
      gl.viewport(0, 0, w, h);
    };

    let shown = progress.get();
    let lastY = window.scrollY;
    let sway = 0;
    let px = 0;
    let py = 0;
    let pull = 0;
    let wantPull = 0;
    const t0 = performance.now();
    let raf = 0;
    let on = true;
    let ready = false;

    const frame = (now: number) => {
      raf = 0;
      if (!on) return;
      size();
      const t = (now - t0) / 1000;
      const target = progress.get();
      shown = still ? target : lerp(shown, target, 0.16);
      const y = window.scrollY;
      const v = still ? 0 : Math.max(-1, Math.min(1, (y - lastY) / 90));
      lastY = y;
      sway = lerp(sway, v, 0.08);
      pull = lerp(pull, wantPull, 0.06);
      wantPull *= 0.985;

      const intro = still ? 1 : ease(clamp01((t - 0.25) / 1.7));
      const open = opened(shown);
      const rr = lerp(REST.left + 0.005, REST.right, intro);
      gl.uniform2f(U.R, w, h);
      gl.uniform1f(U.D, scale);
      gl.uniform1f(U.T, still ? 0 : t);
      gl.uniform4f(U.E, lerp(REST.left, 0.2, open), lerp(REST.left, 0.055, open), lerp(rr, 0.8, open), lerp(rr, 0.945, open));
      gl.uniform1f(U.H, phone ? lerp(lerp(1.02, REST.hem, intro), 0.04, opened(target)) : 2);
      gl.uniform1f(U.V, sway);
      gl.uniform3f(U.P, px * scale, py * scale, pull);
      gl.uniform1f(U.C, 1 - clamp01(shown / 0.35));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!ready) {
        ready = true;
        onReady();
      }
      // with reduced motion nothing moves by itself: the next frame waits for a scroll
      if (!still) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && on) raf = requestAnimationFrame(frame);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const b = el.getBoundingClientRect();
      px = e.clientX - b.left;
      py = e.clientY - b.top;
      wantPull = 1;
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting && !document.hidden;
      if (on) kick();
    });
    io.observe(el);
    const vis = () => {
      on = !document.hidden;
      kick();
    };
    document.addEventListener("visibilitychange", vis);
    if (!still) window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    kick();
    return () => {
      on = false;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      gl.deleteProgram(prog);
    };
    // the canvas and the scroll value are the same objects for the life of the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
