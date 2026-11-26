"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CircleMarker, Map as LMap, Polygon as LPolygon, Tooltip as LTooltip } from "leaflet";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { guideBySlug, mapPoints, mapPointTypes, t, type MapPoint, type MapPointType } from "@/lib/data";
import { MAP, gameToLatLng, latLngToGame } from "@/lib/map-config";
import { regionBySlug, regions, type RegionSlug } from "@/lib/regions";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
// 1×1 sea-coloured pixel for tiles outside the stored range.
const SEA_TILE = "data:image/gif;base64,R0lGODlhAQABAPAAAC+QsAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==";

export function MapExplorer() {
  const tr = useTranslations("map");
  const locale = useLocale();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const markers = useRef<Map<string, CircleMarker>>(new Map());
  const shapes = useRef<Map<RegionSlug, { polys: LPolygon[]; label: LTooltip }>>(new Map());
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState<Set<MapPointType>>(new Set(mapPointTypes.map((m) => m.type)));
  const [region, setRegion] = useState<RegionSlug | null>(null);
  const [debug, setDebug] = useState<{ last?: string; poly: [number, number][] } | null>(null);

  const color = useMemo(() => Object.fromEntries(mapPointTypes.map((m) => [m.type, m.color])) as Record<MapPointType, string>, []);
  const typeName = (type: MapPointType) => t(mapPointTypes.find((m) => m.type === type)!.name, locale);
  const visible = mapPoints.filter((p) => on.has(p.type) && (!region || p.region === region));

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !box.current || map.current) return;
      const [w, s, e, n] = MAP.extent;
      const extent = L.latLngBounds(gameToLatLng(w, s), gameToLatLng(e, n));
      const m = L.map(box.current, {
        crs: L.CRS.Simple, minZoom: MAP.minZoom, maxZoom: MAP.maxZoom, zoomSnap: 0.25, zoomDelta: 0.5,
        maxBounds: extent.pad(0.15), maxBoundsViscosity: 0.8, attributionControl: true,
      });
      m.attributionControl.setPrefix(false).addAttribution(MAP.attribution);
      L.tileLayer(MAP.tiles, {
        tileSize: 256, minZoom: MAP.minZoom, minNativeZoom: 0, maxNativeZoom: MAP.maxNativeZoom, maxZoom: MAP.maxZoom,
        // stored tiles: zoom-0 grid is 3 columns × 4 rows of 256 px → no requests outside it
        bounds: L.latLngBounds([-1024, 0], [0, 768]),
        noWrap: true, errorTileUrl: SEA_TILE, keepBuffer: 4,
      }).addTo(m);

      // Regions: faint outline, highlight on hover, click to zoom in.
      const regionPane = m.createPane("regions");
      regionPane.style.zIndex = "350";
      for (const r of regions) {
        const polys = r.polygons.map((ring) =>
          L.polygon(ring.map(([x, y]) => gameToLatLng(x, y)), {
            pane: "regions", color: r.color, weight: 1.5, opacity: 0.55, fillColor: r.color, fillOpacity: 0.04,
          }),
        );
        const label = L.tooltip({ permanent: true, direction: "center", className: "region-label", interactive: false })
          .setLatLng(gameToLatLng(...r.label)).setContent(esc(t(r.name, locale)));
        for (const p of polys) {
          p.addTo(m);
          p.on("mouseover", () => polys.forEach((q) => q.setStyle({ fillOpacity: 0.16, opacity: 1 })));
          p.on("mouseout", () => setRegionRef.current?.(undefined)); // restyle via current selection
          p.on("click", () => setRegionRef.current?.(r.slug));
        }
        label.addTo(m);
        shapes.current.set(r.slug, { polys, label });
      }

      for (const p of mapPoints) {
        const guide = p.guide ? guideBySlug(p.guide) : undefined;
        const html = `<p class="lp-type" style="color:${color[p.type]}">${esc(typeName(p.type))}</p>
          <p class="lp-title">${esc(t(p.title, locale))}</p>
          ${guide ? `<button type="button" class="lp-link" data-href="/guide/${esc(guide.slug)}">${esc(tr("openGuide"))}</button>` : `<p class="lp-none">${esc(tr("noGuide"))}</p>`}`;
        const mk = L.circleMarker(gameToLatLng(p.x, p.y), { radius: 8, weight: 3, color: "#140a26", fillColor: color[p.type], fillOpacity: 1 })
          .bindPopup(html, { closeButton: true, autoPanPadding: [24, 24] })
          .bindTooltip(esc(t(p.title, locale)), { direction: "top", offset: [0, -8] });
        markers.current.set(p.id, mk);
      }
      m.fitBounds(landBounds(), { padding: [12, 12] });

      // Guide links inside popups use the app router (no full page reload).
      m.on("popupopen", (e) => {
        const btn = e.popup.getElement()?.querySelector<HTMLButtonElement>(".lp-link");
        btn?.addEventListener("click", () => router.push(btn.dataset.href!));
      });

      // /map?debug=1 — click to read game coordinates and draw a polygon (e.g. to fine-tune region borders).
      if (new URLSearchParams(window.location.search).get("debug")) {
        const draft = L.polyline([], { color: "#fff", weight: 2, dashArray: "4 4" }).addTo(m);
        m.on("click", (e) => {
          const g = latLngToGame(e.latlng.lat, e.latlng.lng);
          const pt: [number, number] = [Math.round(g.x), Math.round(g.y)];
          draft.addLatLng(e.latlng);
          setDebug((d) => ({ last: `x: ${pt[0]}, y: ${pt[1]}`, poly: [...(d?.poly ?? []), pt] }));
        });
        setDebug({ poly: [] });
      }

      map.current = m;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      map.current?.remove(); map.current = null; markers.current.clear(); shapes.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Leaflet handlers live outside React; this ref lets them call the latest selection logic.
  const setRegionRef = useRef<((slug: RegionSlug | undefined) => void) | null>(null);
  setRegionRef.current = (slug) => {
    if (slug === undefined) { styleRegions(region); return; }
    selectRegion(slug === region ? null : slug);
  };

  /** Bounds of all region outlines = the land of Leonida. */
  function landBounds() {
    let b: ReturnType<LPolygon["getBounds"]> | null = null;
    for (const s of shapes.current.values()) for (const p of s.polys) b = b ? b.extend(p.getBounds()) : p.getBounds();
    return b!;
  }

  function styleRegions(active: RegionSlug | null) {
    for (const r of regions) {
      const s = shapes.current.get(r.slug);
      if (!s) continue;
      const isActive = active === r.slug, dimmed = !!active && !isActive;
      s.polys.forEach((p) => p.setStyle({
        opacity: dimmed ? 0.15 : isActive ? 1 : 0.55, weight: isActive ? 2.5 : 1.5,
        fillOpacity: isActive ? 0.08 : dimmed ? 0 : 0.04,
      }));
      s.label.getElement()?.classList.toggle("is-dim", dimmed);
    }
  }

  function selectRegion(slug: RegionSlug | null) {
    setRegion(slug);
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("region", slug); else url.searchParams.delete("region");
    window.history.replaceState(window.history.state, "", url);
    const m = map.current;
    if (!m) return;
    const s = slug ? shapes.current.get(slug) : undefined;
    if (s) {
      let b = s.polys[0].getBounds();
      s.polys.slice(1).forEach((p) => (b = b.extend(p.getBounds())));
      m.flyToBounds(b, { padding: [24, 24], duration: 0.6 });
    } else {
      m.flyToBounds(landBounds(), { padding: [12, 12], duration: 0.6 });
    }
  }

  // Show only the filtered types (and region).
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    for (const p of mapPoints) {
      const mk = markers.current.get(p.id)!;
      if (on.has(p.type) && (!region || p.region === region)) mk.addTo(m); else mk.remove();
    }
    styleRegions(region);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, region, ready]);

  // Deep links: /map?point=v1 or /map?region=vice-city
  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("point");
    const r = regionBySlug(params.get("region"));
    if (id) focus(mapPoints.find((p) => p.id === id));
    else if (r) selectRegion(r.slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  function focus(p?: MapPoint) {
    if (!p || !map.current) return;
    if (!on.has(p.type)) setOn(new Set([...on, p.type]));
    if (region && p.region !== region) setRegion(null);
    map.current.flyTo(gameToLatLng(p.x, p.y), 2.5, { duration: 0.6 });
    setTimeout(() => markers.current.get(p.id)?.openPopup(), 650);
  }

  const toggle = (type: MapPointType) => {
    const n = new Set(on);
    if (n.has(type)) n.delete(type); else n.add(type);
    setOn(n);
  };

  const chip = (active: boolean) =>
    `flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${active ? "border-transparent bg-sand text-night" : "border-line text-sand hover:border-aqua"}`;

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label={tr("regions")} className="nice-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button type="button" role="radio" aria-checked={!region} onClick={() => selectRegion(null)} className={chip(!region)}>{tr("allRegions")}</button>
        {regions.map((r) => (
          <button key={r.slug} type="button" role="radio" aria-checked={region === r.slug} onClick={() => selectRegion(region === r.slug ? null : r.slug)} className={chip(region === r.slug)}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />{t(r.name, locale)}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <p className="font-semibold">{tr("filters")}</p>
          <div className="flex flex-wrap gap-2 lg:flex-col">
            {mapPointTypes.map((m) => {
              const active = on.has(m.type);
              return (
                <button key={m.type} type="button" aria-pressed={active} onClick={() => toggle(m.type)}
                  className={`flex h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${active ? "border-transparent bg-panel" : "border-line text-mist opacity-60"}`}>
                  <span className="h-3 w-3 rounded-full" style={{ background: m.color }} />
                  {t(m.name, locale)}
                  <span className="ml-auto pl-2 text-mist">{mapPoints.filter((p) => p.type === m.type && (!region || p.region === region)).length}</span>
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setOn(new Set(mapPointTypes.map((m) => m.type)))} className="h-10 flex-1 rounded-lg border border-line text-sm hover:border-aqua">{tr("all")}</button>
            <button type="button" onClick={() => setOn(new Set())} className="h-10 flex-1 rounded-lg border border-line text-sm hover:border-aqua">{tr("none")}</button>
          </div>
          <p role="status" className="text-sm text-mist">{region ? tr("pointsIn", { n: visible.length }) : tr("shown", { n: visible.length })}</p>
          <ul className="nice-scroll hidden max-h-[300px] flex-col gap-1 overflow-y-auto pr-1 pb-6 [mask-image:linear-gradient(to_bottom,black_85%,transparent)] lg:flex">
            {visible.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => focus(p)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-panel">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color[p.type] }} />{t(p.title, locale)}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-2">
          {/* Outer box: React owns its classes; `isolate` keeps Leaflet's z-indexes (400–1000) below the header menus.
              Inner div: owned by Leaflet only — React never re-renders its class, so Leaflet's own classes survive hot reloads. */}
          <div className="isolate relative z-0 aspect-[4/5] w-full overflow-hidden rounded-2xl border border-line sm:aspect-[4/3]" style={{ background: MAP.sea }}>
            <div ref={box} className="leonida-map absolute inset-0" />
          </div>
          <p className="text-sm text-mist">{tr("zoomHint")} {tr("demoImage")}</p>
          {debug && (
            <div className="rounded-xl border border-aqua/50 bg-panel p-3 font-mono text-xs text-aqua">
              <p>{debug.last ?? "debug: click the map"}</p>
              {debug.poly.length > 0 && (
                <>
                  <textarea readOnly className="mt-2 h-20 w-full rounded bg-night p-2" value={JSON.stringify(debug.poly)} />
                  <button type="button" className="mt-1 underline" onClick={() => navigator.clipboard?.writeText(JSON.stringify(debug.poly)).catch(() => {})}>copy</button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
