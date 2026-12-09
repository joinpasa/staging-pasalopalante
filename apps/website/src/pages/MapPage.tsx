import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ComposableMap, Geographies, Geography, Marker, ZoomableGroup } from "react-simple-maps";
import { geoCentroid } from "d3-geo";
import { Loader2, LocateFixed, Minus, Plus, Search, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import ScrollToTop from "@/components/ScrollToTop";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { SmoothScroll } from "@/lib/motion";
import { normalizeCountry } from "@/lib/countryNames";
import { useStoryCopy } from "@/components/redesign/story/copy";
import { FIELD } from "@/components/redesign/story/ui";
import { GlobeField, MapHero, MissingCountry } from "@/components/redesign/story/map/MapParts";
// Bundled locally instead of fetched from cdn.jsdelivr.net at runtime - that
// CDN is blocked or unreliable on some networks, which made the map
// silently fail to render any country shapes for anyone on such a network,
// with no error shown. Same file, same version, just served from this
// site's own origin instead of a third-party one no code here can control.
import geoData from "world-atlas/countries-110m.json";

const RADIUS_MILES = 100;
const MIN_ZOOM = 1;
const MAX_ZOOM = 40;
const LOCAL_ZOOM = 26;

type CountRow = { country: string; acts: number; commitments: number };
type Point = { country: string; coordinates: [number, number]; acts: number; commitments: number };

const normalize = normalizeCountry;

// Approximate degrees for a 100-mile radius (latitude degrees are ~69 miles).
const milesToLatDeg = (miles: number) => miles / 69;

const MapPage = () => {
  const { t } = useLanguage();
  const s = useStoryCopy();
  const m = s.map;
  const [rows, setRows] = useState<CountRow[]>([]);
  const [loading, setLoading] = useState(true);
  // 3 Dec 2026 (team): the page shows the big live number, the acts pledged worldwide (in the globe field, from
  // pledge_totals), never a logged-acts figure.
  const [centroids, setCentroids] = useState<Record<string, [number, number]>>({});
  const [allCountries, setAllCountries] = useState<{ name: string; coordinates: [number, number] }[]>([]);
  const [center, setCenter] = useState<[number, number]>([0, 20]);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const zoomNow = useRef(MIN_ZOOM);
  zoomNow.current = zoom;
  // The map never traps the page: a plain mouse wheel or a one-finger swipe scrolls past it. Dragging with a mouse,
  // a trackpad pinch, two fingers, a double tap or the + and - buttons move the map, and once it is zoomed in one
  // finger pans it too.
  const filterZoomEvent = useCallback((e: (Event & { ctrlKey?: boolean; button?: number; touches?: TouchList }) | null) => {
    if (!e) return false;
    if (e.type === "wheel") return !!e.ctrlKey;
    if (e.type === "touchstart") return (e.touches?.length ?? 0) > 1 || zoomNow.current > MIN_ZOOM;
    return !e.ctrlKey && !e.button;
  }, []);
  const [userLoc, setUserLoc] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Point | null>(null);
  const requestedLocation = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabasePublic.rpc("kindness_map_counts");
      if (!cancelled) {
        setRows(((data as CountRow[]) ?? []).filter((r) => r.country));
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setLocError(t.mapPage.locationUnavailable);
      return;
    }
    setLocating(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.longitude, pos.coords.latitude];
        setUserLoc(coords);
        setCenter(coords);
        setZoom(LOCAL_ZOOM);
        setLocating(false);
      },
      () => {
        setLocError(t.mapPage.locationDenied);
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  };

  useEffect(() => {
    if (requestedLocation.current) return;
    requestedLocation.current = true;
    locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const points = useMemo<Point[]>(() => {
    return rows
      .map((r) => {
        const coords = centroids[normalize(r.country)];
        if (!coords) return null;
        return { country: r.country, coordinates: coords, acts: Number(r.acts), commitments: Number(r.commitments) };
      })
      .filter(Boolean) as Point[];
  }, [rows, centroids]);

  const suggestions = useMemo<Point[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allCountries
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 6)
      .map((c) => {
        const row = rows.find((r) => normalize(r.country) === normalize(c.name));
        return {
          country: c.name,
          coordinates: c.coordinates,
          acts: row ? Number(row.acts) : 0,
          commitments: row ? Number(row.commitments) : 0,
        };
      });
  }, [query, allCountries, rows]);

  const goToCountry = (p: Point) => {
    setCenter(p.coordinates);
    setZoom(6);
    setActive(p);
    setQuery("");
  };

  const radiusDeg = milesToLatDeg(RADIUS_MILES);
  const activeKeys = useMemo(() => new Set(rows.map((r) => normalize(r.country))), [rows]);

  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white [&_h1]:text-balance [&_h2]:text-balance [&_h3]:text-balance">
        <SEO title={m.seoTitle} description={t.mapPage.description} path="/map" />
        <Navbar />

        <main>
          <MapHero />
          <GlobeField rows={rows} loading={loading} />

          {/* the flat map: search, your location and zoom, and the fallback when the globe cannot run */}
          <section id="explore" className="scroll-mt-20 bg-white pb-24 pt-20 md:pb-32 md:pt-28" aria-labelledby="explore-title">
            <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
              <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-end lg:gap-10">
                <h2 id="explore-title" className="display-lg text-pkf-navy lg:col-span-6">
                  <span className="hl-light block text-[0.62em] leading-[1.15]">{m.exploreTitle1}</span>
                  <span className="hl-heavy mt-1 block">
                    <span className="tag-bar tag-bar--sky inline-block -rotate-1 whitespace-nowrap">{m.exploreTitle2}</span>
                  </span>
                </h2>
                <div className="lg:col-span-6">
                  <p className="max-w-[46ch] text-[1.05rem] font-medium leading-[1.65] text-pkf-navy">{m.exploreBody}</p>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative flex-1 sm:max-w-md">
                      <Search size={18} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-pkf-navy" aria-hidden="true" />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t.mapPage.searchPlaceholder}
                        aria-label={t.mapPage.searchPlaceholder}
                        className="h-[52px] w-full rounded-[4px] border-2 border-pkf-navy/20 bg-white pe-4 ps-11 text-base font-semibold text-pkf-navy outline-none transition-colors placeholder:font-medium placeholder:text-pkf-navy/60 focus:border-pkf-sky"
                      />
                      {suggestions.length > 0 && (
                        <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-[4px] bg-white shadow-[0_0_0_1px_#dcecf5,0_24px_40px_-22px_rgba(14,35,75,0.55)]">
                          {suggestions.map((sg) => (
                            <li key={sg.country}>
                              <button
                                onClick={() => goToCountry(sg)}
                                className="flex w-full items-center gap-3 px-4 py-3 text-start text-[0.95rem] font-semibold text-pkf-navy transition-colors hover:bg-pkf-sky-wash"
                              >
                                <span
                                  aria-hidden="true"
                                  className="h-2.5 w-2.5 shrink-0"
                                  style={{ background: activeKeys.has(normalize(sg.country)) ? FIELD.gold : "#dcecf5", borderRadius: 1 }}
                                />
                                {sg.country}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <button onClick={locate} className="btn-pkf-line !py-3.5 text-[0.95rem]">
                      {locating ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <LocateFixed size={18} aria-hidden="true" />}
                      {t.mapPage.useMyLocation}
                    </button>
                  </div>
                  {locError && <p className="mt-3 text-sm font-semibold text-pkf-navy/80">{locError}</p>}
                </div>
              </div>

              <div
                className="relative mt-10 overflow-hidden md:mt-12"
                style={{ background: FIELD.skyWash, borderRadius: 6, boxShadow: "0 0 0 1px #cfe9f5" }}
              >
                <ComposableMap projection="geoMercator" projectionConfig={{ scale: 130 }} style={{ width: "100%", height: "auto" }}>
                  <ZoomableGroup
                    center={center}
                    zoom={zoom}
                    minZoom={MIN_ZOOM}
                    maxZoom={MAX_ZOOM}
                    filterZoomEvent={filterZoomEvent}
                    onMoveEnd={({ coordinates, zoom: z }) => {
                      setCenter(coordinates as [number, number]);
                      setZoom(z);
                    }}
                  >
                    <Geographies geography={geoData}>
                      {({ geographies }) => {
                        if (Object.keys(centroids).length === 0 && geographies.length > 0) {
                          const next: Record<string, [number, number]> = {};
                          const named: { name: string; coordinates: [number, number] }[] = [];
                          geographies.forEach((geo) => {
                            const name = geo.properties?.name ?? geo.properties?.NAME;
                            if (name) {
                              const coords = geoCentroid(geo) as [number, number];
                              next[normalize(String(name))] = coords;
                              named.push({ name: String(name), coordinates: coords });
                            }
                          });
                          setTimeout(() => {
                            setCentroids(next);
                            setAllCountries(named);
                          }, 0);
                        }
                        return geographies.map((geo) => {
                          const key = normalize(String(geo.properties?.name ?? geo.properties?.NAME ?? ""));
                          const fill = key === "puerto rico" ? FIELD.magenta : activeKeys.has(key) ? FIELD.gold : "#ffffff";
                          return (
                            <Geography
                              key={geo.rsmKey}
                              geography={geo}
                              fill={fill}
                              stroke="#9ad9f2"
                              strokeWidth={0.5}
                              style={{
                                default: { outline: "none" },
                                hover: { outline: "none", opacity: 0.82 },
                                pressed: { outline: "none" },
                              }}
                            />
                          );
                        });
                      }}
                    </Geographies>

                    {userLoc && (
                      <>
                        <Marker coordinates={userLoc}>
                          <ellipse
                            rx={radiusDeg * 2.2}
                            ry={radiusDeg * 2.2}
                            fill={FIELD.sky}
                            fillOpacity={0.14}
                            stroke={FIELD.sky}
                            strokeWidth={1 / zoom}
                          />
                        </Marker>
                        <Marker coordinates={userLoc}>
                          <circle r={4 / zoom} fill={FIELD.sky} stroke="#fff" strokeWidth={1.2 / zoom} />
                        </Marker>
                      </>
                    )}

                    {points.map((p) => {
                      const total = p.acts + p.commitments;
                      const r = Math.min(10, 3 + Math.log2(total + 1)) / zoom;
                      return (
                        <Marker
                          key={p.country}
                          coordinates={p.coordinates}
                          onClick={() => setActive(p)}
                          style={{ default: { cursor: "pointer" } }}
                        >
                          <circle r={r} fill={FIELD.magenta} stroke="#fff" strokeWidth={1 / zoom} />
                          <circle r={r} fill="none" stroke={FIELD.magenta} strokeWidth={0.8 / zoom}>
                            <animate attributeName="r" from={r} to={r * 3} dur="2.4s" repeatCount="indefinite" />
                            <animate attributeName="stroke-opacity" from="0.6" to="0" dur="2.4s" repeatCount="indefinite" />
                          </circle>
                        </Marker>
                      );
                    })}
                  </ZoomableGroup>
                </ComposableMap>

                <div className="absolute end-3 top-3 flex flex-col gap-2 md:end-4 md:top-4">
                  <button
                    onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z * 1.6))}
                    aria-label={t.mapPage.zoomIn}
                    className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-pkf-navy text-white transition-transform hover:-translate-y-0.5"
                  >
                    <Plus size={20} aria-hidden="true" />
                  </button>
                  <button
                    onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z / 1.6))}
                    aria-label={t.mapPage.zoomOut}
                    className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-white text-pkf-navy shadow-[inset_0_0_0_2px_#0e234b] transition-transform hover:translate-y-0.5"
                  >
                    <Minus size={20} aria-hidden="true" />
                  </button>
                </div>

                {active && (
                  <div className="absolute bottom-3 start-3 max-w-[calc(100%-1.5rem)] overflow-hidden bg-white shadow-[0_0_0_1px_#dcecf5,0_24px_40px_-24px_rgba(14,35,75,0.6)] md:bottom-4 md:start-4" style={{ borderRadius: 4 }} aria-live="polite">
                    <span className="block h-1.5 w-full" style={{ background: FIELD.magenta }} aria-hidden="true" />
                    <div className="flex items-start gap-4 px-5 py-4">
                      <div>
                        <p className="text-lg font-extrabold text-pkf-navy">{active.country}</p>
                        <p className="mt-0.5 text-sm font-semibold text-pkf-navy/80">
                          {active.acts + active.commitments > 0
                            ? `${active.commitments} ${m.pledges} · ${active.acts} ${m.sharedActs}`
                            : m.noActivity}
                        </p>
                      </div>
                      <button onClick={() => setActive(null)} aria-label={m.close} className="-me-1 -mt-0.5 rounded-[3px] p-1 text-pkf-navy hover:bg-pkf-sky-wash">
                        <X size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-sm font-semibold text-pkf-navy/80">
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: FIELD.magenta }} />
                  {m.dotsNote}
                </span>
                {userLoc && (
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: FIELD.sky }} />
                    {t.mapPage.radiusNote}
                  </span>
                )}
              </div>

              <MissingCountry />
            </div>
          </section>
        </main>

        <Footer />
        <ScrollToTop />
      </div>
    </SmoothScroll>
  );
};

export default MapPage;
