import * as THREE from "three";
import type { StripData } from "./geometry";
import { deepen, ribbonMid } from "./geometry";

/**
 * The three.js side of the 3D ribbon: one renderer, one orthographic camera and one strip mesh per canvas, plus
 * invisible depth-only stand-ins for whatever the ribbon wraps round (the real photo, person or globe is the page's
 * own element under the canvas; the stand-in only hides the parts of the ribbon that pass behind it).
 *
 * Shading stays on brand: every pixel is a mix of the brand colour and a deeper shade of the same colour (never grey,
 * never black), the back face is the deeper shade, and the sheen is a very soft lift of the same colour (0 = matte).
 * This module is imported lazily by components/brand/Ribbon3D.tsx, so three.js loads only when a ribbon is near.
 */

export interface SceneColours {
  /** front face, start and end of the ribbon */
  c0: string;
  c1: string;
}

export interface Occluder {
  kind: "rect" | "sphere" | "mask";
  /** viewBox units, y down */
  x: number;
  y: number;
  w: number;
  h: number;
  /** sphere radius */
  r?: number;
  /** a rect's turn about its centre, radians, clockwise on screen (a slightly tilted photo frame) */
  angle?: number;
  /** mask image (a transparent cut-out) and how it fills its box */
  image?: HTMLImageElement;
  fit?: "cover" | "contain" | "fill";
}

export interface RibbonScene {
  /** canvas size in CSS px and the viewBox window it shows (y down) */
  layout(cssW: number, cssH: number, view: { x0: number; y0: number; x1: number; y1: number }, dpr: number): void;
  setStrip(strip: StripData, colours: SceneColours, sheen: number): void;
  setOccluders(list: Occluder[]): void;
  /** 0 to 1 */
  /** a number (the head, 0..1) or a range [tail, head] */
  setProgress(p: number | readonly [number, number]): void;
  setTime(t: number): void;
  setDrift(d: number): void;
  render(): void;
  dispose(): void;
  readonly canvas: HTMLCanvasElement;
}

const VERT = /* glsl */ `
  attribute vec3 aHalf;
  attribute vec3 aTangent;
  attribute vec3 aNormal;
  attribute float aSide;
  attribute float aArc;
  attribute float aGrad;
  uniform float uDrawn;
  uniform float uTail;
  uniform float uHead;
  uniform float uTime;
  uniform float uDrift;
  varying vec3 vN;
  varying vec3 vW;
  varying float vU;
  varying float vArc;
  varying float vGrad;
  vec3 rot(vec3 v, vec3 k, float a) { return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1.0 - cos(a)); }
  void main() {
    // the draw-on head grows as a tapered tip, and a tail pulled through (progress as a range) tapers the same way
    float k = min(clamp((uDrawn - aArc) / uHead, 0.0, 1.0), clamp((aArc - uTail) / uHead, 0.0, 1.0));
    float taper = pow(sin(k * 1.5707963), 0.75);
    // idle drift: a slow, small roll that travels along the ribbon, like fabric in a breath of air
    float a = uDrift * 0.16 * sin(uTime * 0.55 - aArc * 0.0045) * sin(uTime * 0.23 + aArc * 0.0011 + 1.3);
    vec3 h = rot(aHalf, aTangent, a);
    vec3 n = rot(aNormal, aTangent, a);
    vec3 p = position + h * aSide * taper;
    vN = n;
    vW = normalize(h);
    vU = aSide;
    vArc = aArc;
    vGrad = aGrad;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uF0; uniform vec3 uFm; uniform vec3 uF1;   // front face: start, middle, end
  uniform vec3 uD0; uniform vec3 uDm; uniform vec3 uD1;   // front face turned away
  uniform vec3 uB0; uniform vec3 uBm; uniform vec3 uB1;   // back face
  uniform vec3 uE0; uniform vec3 uEm; uniform vec3 uE1;   // back face turned away
  uniform vec3 uL;
  uniform float uSheen;
  uniform float uDrawn;
  uniform float uTail;
  varying vec3 vN;
  varying vec3 vW;
  varying float vU;
  varying float vArc;
  varying float vGrad;
  vec3 ramp(vec3 a, vec3 m, vec3 b, float g) { return g < 0.5 ? mix(a, m, g * 2.0) : mix(m, b, g * 2.0 - 1.0); }
  void main() {
    if (vArc > uDrawn || vArc < uTail) discard;
    vec3 n = normalize(vN);
    // a ribbon is never perfectly flat: cup it a little across its width so the light rolls over it
    n = normalize(n + normalize(vW) * vU * 0.2);
    bool front = gl_FrontFacing;
    if (!front) n = -n;
    float g = clamp(vGrad, 0.0, 1.0);
    vec3 base = front ? ramp(uF0, uFm, uF1, g) : ramp(uB0, uBm, uB1, g);
    vec3 deep = front ? ramp(uD0, uDm, uD1, g) : ramp(uE0, uEm, uE1, g);
    float d = dot(n, uL);
    vec3 col = mix(deep, base, smoothstep(-0.55, 0.72, d));
    // very soft sheen: a broad lift of the same colour where the ribbon faces the light, no hard highlight
    vec3 hv = normalize(uL + vec3(0.0, 0.0, 1.0));
    float s = pow(max(dot(n, hv), 0.0), 10.0) * uSheen;
    col = mix(col, min(base * 1.12 + 0.05, vec3(1.0)), s);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);

export function createRibbonScene(canvas: HTMLCanvasElement): RibbonScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
  // the shader writes the brand's sRGB values directly
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -100000, 100000);
  camera.position.set(0, 0, 50000);
  camera.lookAt(0, 0, 0);

  const uniforms = {
    uF0: { value: new THREE.Color() },
    uFm: { value: new THREE.Color() },
    uF1: { value: new THREE.Color() },
    uD0: { value: new THREE.Color() },
    uDm: { value: new THREE.Color() },
    uD1: { value: new THREE.Color() },
    uB0: { value: new THREE.Color() },
    uBm: { value: new THREE.Color() },
    uB1: { value: new THREE.Color() },
    uE0: { value: new THREE.Color() },
    uEm: { value: new THREE.Color() },
    uE1: { value: new THREE.Color() },
    uL: { value: new THREE.Vector3(-0.42, 0.5, 0.76).normalize() },
    uSheen: { value: 0.12 },
    uDrawn: { value: 1e9 },
    uTail: { value: -1e9 },
    uHead: { value: 100 },
    uTime: { value: 0 },
    uDrift: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, side: THREE.DoubleSide });
  let mesh: THREE.Mesh | null = null;
  let strip: StripData | null = null;
  let progress: [number, number] = [0, 1];
  let size = { w: 0, h: 0, pr: 0 };

  const occMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  let occluders: THREE.Mesh[] = [];
  const disposeOccluders = () => {
    for (const m of occluders) {
      scene.remove(m);
      m.geometry.dispose();
      if (m.material !== occMat) {
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.map?.dispose();
        mat.dispose();
      }
    }
    occluders = [];
  };

  const applyProgress = () => {
    if (!strip) return;
    const head = Math.max(strip.tip, 40);
    uniforms.uHead.value = head;
    // at 1 the head has passed the end, so the finished ribbon keeps its own tips; the tail mirrors it (at 0 it is
    // before the start, so the ribbon keeps its own start tip)
    const [from, to] = progress;
    uniforms.uDrawn.value = to >= 1 ? 1e9 : to * (strip.length + head);
    uniforms.uTail.value = from <= 0 ? -1e9 : from * (strip.length + head) - head;
  };

  return {
    canvas,
    layout(cssW, cssH, view, dpr) {
      // resizing a canvas reallocates it: only when the size really changes
      const w = Math.max(1, Math.round(cssW));
      const h = Math.max(1, Math.round(cssH));
      const pr = Math.min(2, Math.max(1, dpr));
      if (w !== size.w || h !== size.h || Math.abs(pr - size.pr) > 0.01) {
        size = { w, h, pr };
        renderer.setPixelRatio(pr);
        renderer.setSize(w, h, false);
      }
      camera.left = view.x0;
      camera.right = view.x1;
      camera.top = -view.y0;
      camera.bottom = -view.y1;
      camera.updateProjectionMatrix();
    },
    setStrip(s, colours, sheen) {
      strip = s;
      if (mesh) {
        scene.remove(mesh);
        mesh.geometry.dispose();
      }
      const n = s.n;
      const pos = new Float32Array(n * 6);
      const half = new Float32Array(n * 6);
      const tan = new Float32Array(n * 6);
      const nor = new Float32Array(n * 6);
      const side = new Float32Array(n * 2);
      const arc = new Float32Array(n * 2);
      const grad = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 2; k++) {
          const v = i * 2 + k;
          for (let c = 0; c < 3; c++) {
            pos[v * 3 + c] = s.centre[i * 3 + c];
            half[v * 3 + c] = s.half[i * 3 + c];
            tan[v * 3 + c] = s.tangent[i * 3 + c];
            nor[v * 3 + c] = s.normal[i * 3 + c];
          }
          side[v] = k === 0 ? -1 : 1;
          arc[v] = s.arc[i];
          grad[v] = s.grad[i];
        }
      }
      const index: number[] = [];
      for (let i = 0; i < n - 1; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        // anticlockwise seen from the front: (left-side-minus, next minus, plus) as in geometry.ts
        index.push(a, c, b, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aHalf", new THREE.BufferAttribute(half, 3));
      geo.setAttribute("aTangent", new THREE.BufferAttribute(tan, 3));
      geo.setAttribute("aNormal", new THREE.BufferAttribute(nor, 3));
      geo.setAttribute("aSide", new THREE.BufferAttribute(side, 1));
      geo.setAttribute("aArc", new THREE.BufferAttribute(arc, 1));
      geo.setAttribute("aGrad", new THREE.BufferAttribute(grad, 1));
      geo.setIndex(index);
      // the drift and the taper move vertices in the shader; never cull the ribbon by its rest bounds
      mesh = new THREE.Mesh(geo, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;
      scene.add(mesh);

      const { c0, c1 } = colours;
      const cm = ribbonMid(c0, c1);
      const set = (u: { value: THREE.Color }[], k: number) => [c0, cm, c1].forEach((c, i) => u[i].value.copy(rgb(k ? deepen(c, k) : c)));
      set([uniforms.uF0, uniforms.uFm, uniforms.uF1], 0);
      set([uniforms.uD0, uniforms.uDm, uniforms.uD1], 0.11);
      set([uniforms.uB0, uniforms.uBm, uniforms.uB1], 0.12);
      set([uniforms.uE0, uniforms.uEm, uniforms.uE1], 0.22);
      uniforms.uSheen.value = sheen;
      applyProgress();
    },
    setOccluders(list) {
      disposeOccluders();
      for (const o of list) {
        let m: THREE.Mesh;
        if (o.kind === "sphere") {
          m = new THREE.Mesh(new THREE.SphereGeometry(o.r ?? o.w / 2, 48, 32), occMat);
          m.position.set(o.x, -o.y, 0);
        } else if (o.kind === "mask" && o.image) {
          const tex = new THREE.Texture(o.image);
          tex.needsUpdate = true;
          tex.colorSpace = THREE.NoColorSpace;
          // object-fit: cover / contain on the box
          const iw = o.image.naturalWidth || 1;
          const ih = o.image.naturalHeight || 1;
          const boxR = o.w / o.h;
          const imgR = iw / ih;
          if (o.fit !== "fill" && o.fit !== "contain") {
            if (imgR > boxR) {
              tex.repeat.set(boxR / imgR, 1);
              tex.offset.set((1 - boxR / imgR) / 2, 0);
            } else {
              tex.repeat.set(1, imgR / boxR);
              tex.offset.set(0, (1 - imgR / boxR) / 2);
            }
          }
          const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.35, colorWrite: false, transparent: false });
          m = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), mat);
          m.position.set(o.x + o.w / 2, -(o.y + o.h / 2), 0);
        } else {
          m = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), occMat);
          m.position.set(o.x + o.w / 2, -(o.y + o.h / 2), 0);
          if (o.angle) m.rotation.z = -o.angle;
        }
        m.renderOrder = 0;
        m.frustumCulled = false;
        scene.add(m);
        occluders.push(m);
      }
    },
    setProgress(p) {
      const c = (v: number) => Math.max(0, Math.min(1, v));
      if (typeof p === "number") progress = [0, c(p)];
      else progress = [c(p[0]), Math.max(c(p[0]), c(p[1]))];
      applyProgress();
    },
    setTime(t) {
      uniforms.uTime.value = t;
    },
    setDrift(d) {
      uniforms.uDrift.value = d;
    },
    render() {
      renderer.render(scene, camera);
    },
    dispose() {
      disposeOccluders();
      if (mesh) {
        scene.remove(mesh);
        mesh.geometry.dispose();
      }
      material.dispose();
      occMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
