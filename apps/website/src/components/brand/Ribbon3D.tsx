import Ribbon, { type RibbonProps } from "./Ribbon";
export type { RibbonWrap, Ribbon3DOptions } from "./Ribbon3DLayer";

/**
 * A real 3D ribbon (three.js). Same props as <Ribbon>, plus the 3D ones below; see D:/PKF/redesign-shots/ribbon3d-API.md.
 *
 * <Ribbon> already draws in 3D when RIBBON_3D is on in lib/ribbon.ts, so most pages need nothing new. Use <Ribbon3D>
 * (or pass the same props to <Ribbon>/<SectionRibbon>) to wrap the ribbon round something on the page:
 *
 *   const photo = useRef<HTMLDivElement>(null);
 *   <div ref={photo} className="relative ...">...</div>
 *   <Ribbon3D anchors={...} width={...} height={...} wraps={[{ el: photo, over: ["behind", "front"] }]} />
 *
 * The page element stays a normal element under the ribbon's canvas; the ribbon only knows where it is, and its
 * passes behind it are hidden there. Passes change sides only where nothing is in the way, so there is no seam.
 */
export type Ribbon3DProps = RibbonProps;

/** Always the 3D engine (still falls back to the flat SVG for reduced motion, no WebGL or low-power devices). */
export default function Ribbon3D(props: Ribbon3DProps) {
  return <Ribbon {...props} engine="webgl" />;
}
