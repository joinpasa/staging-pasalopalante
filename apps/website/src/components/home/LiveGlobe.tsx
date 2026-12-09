import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { normalizeCountry } from "@/lib/countryNames";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * HOMEPAGE COPY OF components/brand/KindnessGlobe.tsx WITH ONE ADDITION (9 Dec 2026): a `pulse` prop. When it
 * changes, that country lights up in orange for a moment, a ripple opens on it, the globe turns gently to face it,
 * and a country that wasn't lit yet stays gold from then on. Used by the homepage globe for the latest pledges. The
 * brand component is owned by another agent, so this lives here; fold the pulse back into it when convenient.
 *
 * A bright 3D globe for the wave of kindness (three.js, Dec 2026 redesign, local only).
 *
 * Sky-blue oceans, white land, every country with pledges in gold and Puerto Rico in magenta, with flat brand ribbons
 * (magenta into gold) arcing out from Puerto Rico to the countries with the most activity, drawn on one after another
 * by distance, like a ripple. It turns slowly, can be dragged sideways, shows the country name on hover, and stops
 * rendering when off screen. No dark side, no glow, no starfield: light and on brand.
 *
 * Everything heavy (three, the atlas, d3-geo) is imported inside the effect, so importing this file costs nothing
 * until the globe mounts. Pass live data, e.g. `useCountryCounts` from components/home/data.ts; never invented points.
 */
export interface GlobeCountry {
  country: string;
  acts?: number;
  commitments?: number;
}

export interface GlobePalette {
  ocean: string;
  land: string;
  border: string;
  active: string;
  origin: string;
  arcFrom: string;
  arcTo: string;
  /** the colour a country lights up in when a pledge arrives */
  pulse: string;
}

const DEFAULT_PALETTE: GlobePalette = {
  ocean: "#00a3e0",
  land: "#ffffff",
  border: "#9ad9f2",
  active: "#fdb813",
  origin: "#d81b60",
  arcFrom: "#d81b60",
  arcTo: "#fdb813",
  pulse: "#f37023",
};

export interface KindnessGlobeProps {
  countries: GlobeCountry[];
  /** accessible description of what the globe shows */
  label: string;
  /** where the wave started, as [longitude, latitude] */
  origin?: [number, number];
  originName?: string;
  /** most arcs to draw (busiest countries first); every active country is still coloured */
  maxArcs?: number;
  palette?: Partial<GlobePalette>;
  autoRotate?: boolean;
  /** longitude to face on load (default: mid-Atlantic, so Puerto Rico, the Americas and Europe show) */
  faceLongitude?: number;
  /** text for the hover label; return null for no label */
  tooltip?: (name: string, row: GlobeCountry | undefined) => string | null;
  className?: string;
  /** shown instead when WebGL is not available */
  fallback?: ReactNode;
  onReady?: () => void;
  /** light up this country for a moment; a new `key` replays it (e.g. one per pledge) */
  pulse?: { country: string; key: string } | null;
}

const DEG = Math.PI / 180;

export default function LiveGlobe({
  countries,
  label,
  origin = [-66.5, 18.2],
  originName = "Puerto Rico",
  maxArcs = 14,
  palette,
  autoRotate = true,
  faceLongitude = -42,
  tooltip,
  className = "",
  fallback = null,
  onReady,
  pulse = null,
}: KindnessGlobeProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const tooltipRef = useRef(tooltip);
  tooltipRef.current = tooltip;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;
  const pulseFnRef = useRef<((country: string) => void) | null>(null);
  const pendingPulse = useRef<string | null>(null);

  const pal: GlobePalette = { ...DEFAULT_PALETTE, ...palette };
  const dataKey = JSON.stringify(
    countries.map((c) => [normalizeCountry(c.country), c.acts ?? 0, c.commitments ?? 0]).sort(),
  );
  const palKey = JSON.stringify(pal);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [THREE, topo, d3, atlasMod] = await Promise.all([
        import("three"),
        import("topojson-client"),
        import("d3-geo"),
        import("world-atlas/countries-110m.json"),
      ]);
      if (disposed) return;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        setFailed(true);
        return;
      }
      const reduce = prefersReducedMotion();
      const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const canvasEl = renderer.domElement;
      canvasEl.style.width = "100%";
      canvasEl.style.height = "100%";
      canvasEl.style.display = "block";
      canvasEl.style.touchAction = "pan-y";
      canvasEl.style.cursor = "grab";
      canvasEl.setAttribute("aria-hidden", "true");
      host.prepend(canvasEl);

      // ---------- data ----------
      const atlas = (atlasMod as { default?: unknown }).default ?? atlasMod;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fc = topo.feature(atlas as any, (atlas as any).objects.countries) as unknown as {
        features: { properties: { name: string }; geometry: { type: string; coordinates: unknown } }[];
      };
      const rows = new Map<string, GlobeCountry>();
      for (const c of countries) {
        const key = normalizeCountry(c.country);
        const prev = rows.get(key);
        rows.set(key, {
          country: c.country,
          acts: (prev?.acts ?? 0) + (c.acts ?? 0),
          commitments: (prev?.commitments ?? 0) + (c.commitments ?? 0),
        });
      }
      const originKey = normalizeCountry(originName);

      // ---------- texture ----------
      const W = 4096;
      const H = 2048;
      const tex2d = document.createElement("canvas");
      tex2d.width = W;
      tex2d.height = H;
      const ctx = tex2d.getContext("2d");
      if (!ctx) {
        setFailed(true);
        return;
      }
      const proj = d3.geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]);
      const path = d3.geoPath(proj, ctx);
      ctx.fillStyle = pal.ocean;
      ctx.fillRect(0, 0, W, H);
      ctx.lineJoin = "round";
      const activeFeatures: typeof fc.features = [];
      for (const f of fc.features) {
        const key = normalizeCountry(f.properties.name);
        const isOrigin = key === originKey;
        const isActive = rows.has(key);
        ctx.beginPath();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        path(f as any);
        ctx.fillStyle = isOrigin ? pal.origin : isActive ? pal.active : pal.land;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = isActive || isOrigin ? "#ffffff" : pal.border;
        ctx.stroke();
        if (isActive || isOrigin) activeFeatures.push(f);
      }
      const texture = new THREE.CanvasTexture(tex2d);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

      // ---------- scene ----------
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 0, 5);
      // light from above left, and a bright sky/ground fill so no side of the globe goes dark
      scene.add(new THREE.HemisphereLight(0xffffff, 0xe8f6fc, 2.7));
      const sun = new THREE.DirectionalLight(0xffffff, 0.75);
      sun.position.set(-2.5, 2.2, 3);
      scene.add(sun);

      const tilt = new THREE.Group();
      tilt.rotation.x = 0.32;
      scene.add(tilt);
      const spin = new THREE.Group();
      spin.rotation.y = (-90 - faceLongitude) * DEG;
      tilt.add(spin);

      const sphereGeo = new THREE.SphereGeometry(1, 128, 96);
      const sphereMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.42, metalness: 0 });
      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      spin.add(sphere);

      const toVec = (lng: number, lat: number, r = 1) =>
        new THREE.Vector3(
          Math.cos(lat * DEG) * Math.cos(lng * DEG) * r,
          Math.sin(lat * DEG) * r,
          -Math.cos(lat * DEG) * Math.sin(lng * DEG) * r,
        );

      // centroid of a country's largest polygon (so overseas territories don't pull it into the sea)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mainCentroid = (f: any): [number, number] => {
        if (f.geometry.type !== "MultiPolygon") return d3.geoCentroid(f);
        let best: unknown = null;
        let bestArea = -1;
        for (const poly of f.geometry.coordinates as unknown[]) {
          const g = { type: "Polygon", coordinates: poly } as never;
          const a = d3.geoArea(g);
          if (a > bestArea) {
            bestArea = a;
            best = g;
          }
        }
        return d3.geoCentroid(best as never);
      };

      // ---------- ribbon arcs ----------
      const from = toVec(origin[0], origin[1]);
      const cFrom = new THREE.Color(pal.arcFrom);
      const cTo = new THREE.Color(pal.arcTo);
      const SEG = 120;
      const ranked = activeFeatures
        .filter((f) => normalizeCountry(f.properties.name) !== originKey)
        .map((f) => {
          const row = rows.get(normalizeCountry(f.properties.name));
          return { f, weight: (row?.acts ?? 0) + (row?.commitments ?? 0) };
        })
        .sort((a, b) => b.weight - a.weight)
        .slice(0, maxArcs);

      type Arc = { mesh: InstanceType<typeof THREE.Mesh>; geo: InstanceType<typeof THREE.BufferGeometry>; delay: number };
      const arcs: Arc[] = [];
      const arcMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
      for (const { f } of ranked) {
        const [lng, lat] = mainCentroid(f);
        const to = toVec(lng, lat);
        const omega = from.angleTo(to);
        if (omega < 0.02) continue;
        const lift = 0.035 + 0.19 * (omega / Math.PI);
        const pts: InstanceType<typeof THREE.Vector3>[] = [];
        for (let i = 0; i <= SEG; i++) {
          const t = i / SEG;
          const s = Math.sin(omega);
          const p = from
            .clone()
            .multiplyScalar(Math.sin((1 - t) * omega) / s)
            .add(to.clone().multiplyScalar(Math.sin(t * omega) / s));
          p.normalize().multiplyScalar(1.004 + lift * Math.sin(Math.PI * t));
          pts.push(p);
        }
        const positions = new Float32Array((SEG + 1) * 2 * 3);
        const colors = new Float32Array((SEG + 1) * 2 * 3);
        const width = 0.03;
        for (let i = 0; i <= SEG; i++) {
          const t = i / SEG;
          const p = pts[i];
          const tan = pts[Math.min(SEG, i + 1)].clone().sub(pts[Math.max(0, i - 1)]);
          const side = tan.cross(p.clone().normalize()).normalize();
          // nearly even width with one gentle swell and tapered tips (the brand ribbon rule)
          const swell = 0.85 + 0.15 * Math.sin(Math.PI * t) ** 2;
          const taper = Math.max(0.05, Math.min(1, t / 0.14, (1 - t) / 0.14)) ** 0.6;
          const hw = (width / 2) * swell * taper;
          const l = p.clone().addScaledVector(side, hw);
          const r = p.clone().addScaledVector(side, -hw);
          positions.set([l.x, l.y, l.z, r.x, r.y, r.z], i * 6);
          const c = cFrom.clone().lerp(cTo, t);
          colors.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
        }
        const index: number[] = [];
        for (let i = 0; i < SEG; i++) {
          const a = i * 2;
          index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        geo.setIndex(index);
        geo.setDrawRange(0, reduce ? index.length : 0);
        const mesh = new THREE.Mesh(geo, arcMat);
        spin.add(mesh);
        arcs.push({ mesh, geo, delay: 0.35 + (omega / Math.PI) * 1.8 });
      }

      // ---------- origin ripple ----------
      const ringGeo = new THREE.RingGeometry(0.028, 0.042, 48);
      const rings = [0, 1].map(() => {
        const m = new THREE.MeshBasicMaterial({ color: pal.origin, transparent: true, side: THREE.DoubleSide, depthWrite: false });
        const ring = new THREE.Mesh(ringGeo, m);
        const at = toVec(origin[0], origin[1], 1.006);
        ring.position.copy(at);
        ring.lookAt(at.clone().multiplyScalar(2));
        spin.add(ring);
        return ring;
      });
      const dotGeo = new THREE.CircleGeometry(0.02, 32);
      const dotMat = new THREE.MeshBasicMaterial({ color: pal.origin, side: THREE.DoubleSide });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      const dotAt = toVec(origin[0], origin[1], 1.007);
      dot.position.copy(dotAt);
      dot.lookAt(dotAt.clone().multiplyScalar(2));
      spin.add(dot);

      // ---------- pulse: a country lights up when a pledge arrives ----------
      const OW = 2048;
      const OH = 1024;
      const overlayCanvas = document.createElement("canvas");
      overlayCanvas.width = OW;
      overlayCanvas.height = OH;
      const octx = overlayCanvas.getContext("2d");
      const oproj = d3.geoEquirectangular().scale(OW / (2 * Math.PI)).translate([OW / 2, OH / 2]);
      const opath = octx ? d3.geoPath(oproj, octx) : null;
      const overlayTex = new THREE.CanvasTexture(overlayCanvas);
      overlayTex.colorSpace = THREE.SRGBColorSpace;
      const overlayMat = new THREE.MeshBasicMaterial({ map: overlayTex, transparent: true, opacity: 0, depthWrite: false });
      const overlayGeo = new THREE.SphereGeometry(1.0025, 96, 64);
      const overlay = new THREE.Mesh(overlayGeo, overlayMat);
      spin.add(overlay);
      type Burst = { start: number; meshes: InstanceType<typeof THREE.Mesh>[] };
      const bursts: Burst[] = [];
      let lit: number | null = null;
      let turn: { from: number; to: number; fromTilt: number; toTilt: number; start: number } | null = null;
      const pulseCountry = (name: string) => {
        const key = normalizeCountry(name);
        const f = fc.features.find((ff) => normalizeCountry(ff.properties.name) === key);
        if (!f) return;
        const now = performance.now();
        if (octx && opath) {
          octx.clearRect(0, 0, OW, OH);
          octx.beginPath();
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          opath(f as any);
          octx.fillStyle = pal.pulse;
          octx.fill();
          octx.lineWidth = 3;
          octx.strokeStyle = "#ffffff";
          octx.stroke();
          overlayTex.needsUpdate = true;
          lit = now;
        }
        // a country with its first pledge stays gold from now on
        if (!rows.has(key) && key !== originKey) {
          rows.set(key, { country: name, commitments: 1 });
          ctx.beginPath();
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          path(f as any);
          ctx.fillStyle = pal.active;
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();
          texture.needsUpdate = true;
          activeFeatures.push(f);
        }
        const [lng, lat] = mainCentroid(f);
        if (!reduce) {
          const at = toVec(lng, lat, 1.009);
          const meshes = [0, 1].map(() => {
            const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: pal.pulse, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
            m.position.copy(at);
            m.lookAt(at.clone().multiplyScalar(2));
            spin.add(m);
            return m;
          });
          bursts.push({ start: now, meshes });
          // turn to face it, unless the visitor is handling the globe
          if (!dragging && now - lastInteract > 3000) {
            const target = (-90 - lng) * DEG;
            const cur = spin.rotation.y;
            const to = target + Math.round((cur - target) / (2 * Math.PI)) * 2 * Math.PI;
            turn = { from: cur, to, fromTilt: tilt.rotation.x, toTilt: Math.max(-0.2, Math.min(0.7, lat * DEG * 0.8)), start: now };
          }
        }
        kick();
      };
      pulseFnRef.current = pulseCountry;

      // ---------- size ----------
      const resize = () => {
        const w = host.clientWidth || 1;
        const h = host.clientHeight || w;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // keep the whole globe in frame when the box is taller than wide
        camera.position.z = w < h ? 5 * (h / w) * 0.98 : 5;
        camera.updateProjectionMatrix();
        renderOnce();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      // ---------- interaction ----------
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      let velocity = 0;
      let lastInteract = -Infinity;
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      const inv = new THREE.Matrix4();
      const hideTip = () => {
        if (tipRef.current) tipRef.current.style.opacity = "0";
      };
      const onDown = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        velocity = 0;
        canvasEl.style.cursor = "grabbing";
        hideTip();
      };
      const onMove = (e: PointerEvent) => {
        if (dragging) {
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          // on touch, let vertical swipes scroll the page
          if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) return;
          lastX = e.clientX;
          lastY = e.clientY;
          const d = (dx / Math.max(200, host.clientWidth)) * Math.PI;
          spin.rotation.y += d;
          velocity = d;
          tilt.rotation.x = Math.max(-0.2, Math.min(0.7, tilt.rotation.x + (dy / host.clientHeight) * 0.8));
          lastInteract = performance.now();
          renderOnce();
          return;
        }
        if (e.pointerType !== "mouse") return;
        const rect = canvasEl.getBoundingClientRect();
        ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        const hit = raycaster.intersectObject(sphere)[0];
        const tipEl = tipRef.current;
        if (!hit || !tipEl) return hideTip();
        inv.copy(sphere.matrixWorld).invert();
        const local = hit.point.clone().applyMatrix4(inv).normalize();
        const lat = Math.asin(local.y) / DEG;
        const lng = Math.atan2(-local.z, local.x) / DEG;
        const f = activeFeatures.find((ff) => d3.geoContains(ff as never, [lng, lat]));
        if (!f) return hideTip();
        const row = rows.get(normalizeCountry(f.properties.name));
        const text = tooltipRef.current ? tooltipRef.current(f.properties.name, row) : f.properties.name;
        if (!text) return hideTip();
        tipEl.textContent = text;
        tipEl.style.transform = `translate(${e.clientX - rect.left + 14}px, ${e.clientY - rect.top + 14}px)`;
        tipEl.style.opacity = "1";
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        canvasEl.style.cursor = "grab";
        lastInteract = performance.now();
        kick();
      };
      canvasEl.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerup", onUp);
      canvasEl.addEventListener("pointerleave", hideTip);

      // ---------- loop ----------
      let raf = 0;
      let visible = false;
      let start = -1;
      let readyFired = false;
      const ease = (x: number) => 1 - (1 - x) ** 3;
      const renderOnce = () => {
        renderer.render(scene, camera);
        if (!readyFired) {
          readyFired = true;
          readyRef.current?.();
        }
      };
      const frame = (now: number) => {
        raf = 0;
        if (!visible || document.hidden) return;
        if (start < 0) start = now;
        const t = (now - start) / 1000;
        let busy = false;
        // arcs draw on, rippling out from Puerto Rico
        if (!reduce) {
          for (const a of arcs) {
            const p = Math.max(0, Math.min(1, (t - a.delay) / 1.2));
            const total = (a.geo.index?.count ?? 0) as number;
            const n = Math.floor(ease(p) * (total / 6)) * 6;
            a.geo.setDrawRange(0, n);
            if (p < 1) busy = true;
          }
          rings.forEach((ring, i) => {
            const k = ((t / 2.4 + i * 0.5) % 1 + 1) % 1;
            ring.scale.setScalar(1 + k * 2.6);
            (ring.material as InstanceType<typeof THREE.MeshBasicMaterial>).opacity = 1 - k;
          });
          busy = true;
        }
        // the pulse: the lit country fades in and out, ripples open, the globe turns to face it
        if (lit != null) {
          const k = (now - lit) / 2600;
          if (k >= 1) {
            overlayMat.opacity = 0;
            lit = null;
          } else {
            overlayMat.opacity = reduce ? 1 : k < 0.12 ? k / 0.12 : k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
          }
          busy = true;
        }
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          const k = (now - b.start) / 2200;
          if (k >= 1) {
            b.meshes.forEach((m) => {
              spin.remove(m);
              (m.material as InstanceType<typeof THREE.MeshBasicMaterial>).dispose();
            });
            bursts.splice(i, 1);
            continue;
          }
          b.meshes.forEach((m, j) => {
            const kk = Math.min(1, Math.max(0, k * 1.35 - j * 0.35));
            m.scale.setScalar(1 + kk * 4.2);
            (m.material as InstanceType<typeof THREE.MeshBasicMaterial>).opacity = 1 - kk;
          });
          busy = true;
        }
        if (turn && !dragging) {
          const k = Math.min(1, (now - turn.start) / 1700);
          const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
          spin.rotation.y = turn.from + (turn.to - turn.from) * e;
          tilt.rotation.x = turn.fromTilt + (turn.toTilt - turn.fromTilt) * e;
          if (k >= 1) {
            turn = null;
            // rest on the country for a moment before the slow turn carries on
            lastInteract = now;
          }
          busy = true;
        }
        // slow turn, paused for a moment after the visitor drags; drag inertia
        if (!dragging && !turn) {
          if (Math.abs(velocity) > 0.0002) {
            spin.rotation.y += velocity;
            velocity *= 0.94;
            busy = true;
          } else if (autoRotate && !reduce && now - lastInteract > 2500) {
            spin.rotation.y += 0.0011;
            busy = true;
          }
        }
        renderOnce();
        if (busy) raf = requestAnimationFrame(frame);
      };
      const kick = () => {
        if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
      };
      const io = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          if (visible) kick();
        },
        { rootMargin: "100px" },
      );
      io.observe(host);
      const onVis = () => kick();
      document.addEventListener("visibilitychange", onVis);
      resize();
      if (coarse) canvasEl.style.cursor = "default";
      if (pendingPulse.current) {
        pulseCountry(pendingPulse.current);
        pendingPulse.current = null;
      }

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        canvasEl.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        canvasEl.removeEventListener("pointerleave", hideTip);
        arcs.forEach((a) => a.geo.dispose());
        arcMat.dispose();
        ringGeo.dispose();
        rings.forEach((r) => (r.material as InstanceType<typeof THREE.MeshBasicMaterial>).dispose());
        pulseFnRef.current = null;
        bursts.forEach((b) => b.meshes.forEach((m) => (m.material as InstanceType<typeof THREE.MeshBasicMaterial>).dispose()));
        overlayGeo.dispose();
        overlayMat.dispose();
        overlayTex.dispose();
        dotGeo.dispose();
        dotMat.dispose();
        sphereGeo.dispose();
        sphereMat.dispose();
        texture.dispose();
        renderer.dispose();
        canvasEl.remove();
      };
    })().catch(() => {
      if (!disposed) setFailed(true);
    });

    return () => {
      disposed = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, palKey, origin[0], origin[1], originName, maxArcs, autoRotate, faceLongitude]);

  // replay the pulse whenever its key changes (before the scene is ready, it waits)
  const pulseKey = pulse?.key;
  useEffect(() => {
    if (!pulse) return;
    if (pulseFnRef.current) pulseFnRef.current(pulse.country);
    else pendingPulse.current = pulse.country;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulseKey]);

  if (failed) return <>{fallback}</>;
  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={label}
      className={`relative aspect-square w-full select-none ${className}`}
    >
      <div
        ref={tipRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-10 whitespace-nowrap rounded-sm bg-white px-2.5 py-1.5 text-sm font-bold text-[#0e234b] opacity-0 shadow-[0_10px_24px_-12px_rgba(14,35,75,0.45)] transition-opacity duration-150"
      />
    </div>
  );
}
