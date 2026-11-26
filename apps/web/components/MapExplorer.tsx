"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CircleMarker, Map as LMap } from "leaflet";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { guideBySlug, mapPoints, mapPointTypes, t, type MapPoint, type MapPointType } from "@/lib/data";
import { MAP } from "@/lib/map-config";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function MapExplorer() {
  const tr = useTranslations("map");
  const locale = useLocale();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const markers = useRef<Map<string, CircleMarker>>(new Map());
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState<Set<MapPointType>>(new Set(mapPointTypes.map((m) => m.type)));
  const [debug, setDebug] = useState<string | null>(null);

  const color = useMemo(() => Object.fromEntries(mapPointTypes.map((m) => [m.type, m.color])) as Record<MapPointType, string>, []);
  const typeName = (type: MapPointType) => t(mapPointTypes.find((m) => m.type === type)!.name, locale);
  const visible = mapPoints.filter((p) => on.has(p.type));
  // Image pixels (y down) -> Leaflet CRS.Simple lat/lng (y up).
  const toLatLng = (p: { x: number; y: number }): [number, number] => [MAP.height - p.y, p.x];

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !box.current || map.current) return;
      const bounds = L.latLngBounds([0, 0], [MAP.height, MAP.width]);
      const m = L.map(box.current, {
        crs: L.CRS.Simple, minZoom: -1.5, maxZoom: 3, zoomSnap: 0.25, attributionControl: false,
        maxBounds: bounds.pad(0.25), maxBoundsViscosity: 0.8,
      });
      if (MAP.tiles) L.tileLayer(MAP.tiles, { bounds, noWrap: true }).addTo(m);
      else L.imageOverlay(MAP.image, bounds).addTo(m);
      m.fitBounds(bounds);

      for (const p of mapPoints) {
        const guide = p.guide ? guideBySlug(p.guide) : undefined;
        const html = `<p class="lp-type" style="color:${color[p.type]}">${esc(typeName(p.type))}</p>
          <p class="lp-title">${esc(t(p.title, locale))}</p>
          ${guide ? `<button type="button" class="lp-link" data-href="/guide/${esc(guide.slug)}">${esc(tr("openGuide"))}</button>` : `<p class="lp-none">${esc(tr("noGuide"))}</p>`}`;
        const mk = L.circleMarker(toLatLng(p), { radius: 9, weight: 3, color: "#140a26", fillColor: color[p.type], fillOpacity: 1 })
          .bindPopup(html, { closeButton: true, autoPanPadding: [24, 24] })
          .bindTooltip(esc(t(p.title, locale)), { direction: "top", offset: [0, -8] });
        markers.current.set(p.id, mk);
      }
      // Guide links inside popups use the app router (no full page reload).
      m.on("popupopen", (e) => {
        const btn = e.popup.getElement()?.querySelector<HTMLButtonElement>(".lp-link");
        btn?.addEventListener("click", () => router.push(btn.dataset.href!));
      });

      const params = new URLSearchParams(window.location.search);
      if (params.get("debug")) m.on("click", (e) => setDebug(`x: ${Math.round(e.latlng.lng)}, y: ${Math.round(MAP.height - e.latlng.lat)}`));
      map.current = m;
      setReady(true);
    })();
    return () => { cancelled = true; map.current?.remove(); map.current = null; markers.current.clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show only the filtered types.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    for (const p of mapPoints) {
      const mk = markers.current.get(p.id)!;
      if (on.has(p.type)) mk.addTo(m); else mk.remove();
    }
  }, [on, ready]);

  // Deep link from a guide: /map?point=v1
  useEffect(() => {
    if (!ready) return;
    const id = new URLSearchParams(window.location.search).get("point");
    if (id) focus(mapPoints.find((p) => p.id === id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  function focus(p?: MapPoint) {
    if (!p || !map.current) return;
    if (!on.has(p.type)) setOn(new Set([...on, p.type]));
    map.current.flyTo(toLatLng(p), 0.25, { duration: 0.6 });
    setTimeout(() => markers.current.get(p.id)?.openPopup(), 650);
  }

  const toggle = (type: MapPointType) => {
    const n = new Set(on);
    if (n.has(type)) n.delete(type); else n.add(type);
    setOn(n);
  };

  return (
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
                <span className="ml-auto pl-2 text-mist">{mapPoints.filter((p) => p.type === m.type).length}</span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setOn(new Set(mapPointTypes.map((m) => m.type)))} className="h-10 flex-1 rounded-lg border border-line text-sm hover:border-aqua">{tr("all")}</button>
          <button type="button" onClick={() => setOn(new Set())} className="h-10 flex-1 rounded-lg border border-line text-sm hover:border-aqua">{tr("none")}</button>
        </div>
        <p role="status" className="text-sm text-mist">{tr("shown", { n: visible.length })}</p>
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
        <div className="isolate relative z-0 aspect-square w-full overflow-hidden rounded-2xl border border-line sm:aspect-[4/3]">
          <div ref={box} className="leonida-map absolute inset-0" />
        </div>
        <p className="text-sm text-mist">{tr("zoomHint")} {MAP.isDemo && <span className="text-sunset">{tr("demoImage")}</span>}</p>
        {debug && <p className="font-mono text-sm text-aqua">{debug}</p>}
      </div>
    </div>
  );
}
