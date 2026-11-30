"use client";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Map as LMap, Marker, MarkerClusterGroup, Polygon as LPolygon, Tooltip as LTooltip } from "leaflet";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { guideBySlug, mapPointTypes, t, type MapPoint, type MapPointType } from "@/lib/data";
import { gtadbUrl } from "@/lib/places";
import { sourceHost } from "@/lib/finds";
import { allPoints, placeKindText, pointHref } from "@/lib/points";
import { mapIconPaths, mapIconSvg } from "@/lib/map-icons";
import { useFound } from "@/lib/found";
import { MAP, gameToLatLng, latLngToGame } from "@/lib/map-config";
import { regionBySlug, regions, type RegionSlug } from "@/lib/regions";

type Leaflet = typeof import("leaflet");

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
// 1×1 sea-coloured pixel for tiles outside the stored range.
/** Basic objects (already on the in-game map) start hidden. */
const DEFAULT_ON = mapPointTypes.filter((m) => m.group !== "basic").map((m) => m.type);
const ALL: MapPoint[] = allPoints;
const SEA_TILE = "data:image/gif;base64,R0lGODlhAQABAPAAAC+QsAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==";

function TypeIcon({ type, color }: { type: MapPointType; color: string }) {
  return (
    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md border" style={{ color, borderColor: color, background: "#140a26" }}>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={mapIconPaths[type]} />
      </svg>
    </span>
  );
}

export function MapExplorer() {
  const tr = useTranslations("map");
  const locale = useLocale();
  const router = useRouter();
  const { found, toggle: toggleFound } = useFound();
  const box = useRef<HTMLDivElement>(null);
  const L = useRef<Leaflet | null>(null);
  const map = useRef<LMap | null>(null);
  const cluster = useRef<MarkerClusterGroup | null>(null);
  const markers = useRef<Map<string, Marker>>(new Map());
  const shapes = useRef<Map<RegionSlug, { polys: LPolygon[]; label: LTooltip }>>(new Map());
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState<Set<MapPointType>>(new Set(DEFAULT_ON));
  const [hideFound, setHideFound] = useState(false);
  /** Types whose item list is expanded in the sidebar. */
  const [expanded, setExpanded] = useState<Set<MapPointType>>(new Set());
  const [region, setRegion] = useState<RegionSlug | null>(null);
  const [debug, setDebug] = useState<{ last?: string; poly: [number, number][] } | null>(null);

  const color = useMemo(() => Object.fromEntries(mapPointTypes.map((m) => [m.type, m.color])) as Record<MapPointType, string>, []);
  const typeName = (type: MapPointType) => t(mapPointTypes.find((m) => m.type === type)!.name, locale);
  const inRegion = (p: MapPoint) => !region || p.region === region;
  const visible = ALL.filter((p) => on.has(p.type) && inRegion(p) && !(hideFound && found.has(p.id)));
  const counted = (p: MapPoint) => inRegion(p) && (on.has(p.type) || DEFAULT_ON.includes(p.type));
  const foundInScope = ALL.filter((p) => counted(p) && found.has(p.id)).length;
  const totalInScope = ALL.filter(counted).length;

  // Latest values for Leaflet callbacks, which live outside React.
  const live = useRef({ found, toggleFound, region });
  live.current = { found, toggleFound, region };

  // Marker: dark badge with a neon ring and the type's own icon. Places (gtadb) are smaller and square.
  const icon = (p: MapPoint, isFound: boolean) => {
    const small = !!p.gtadb, size = small ? 24 : 30;
    return L.current!.divIcon({
      className: "",
      html: `<span class="pt${small ? " pt-place" : ""}${isFound ? " pt-found" : ""}" style="--c:${color[p.type]}">${mapIconSvg(p.type, small ? 13 : 16)}</span>`,
      iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2], tooltipAnchor: [0, -size / 2],
    });
  };

  const popupHtml = (p: MapPoint) => {
    const guide = p.guide ? guideBySlug(p.guide) : undefined;
    const isFound = live.current.found.has(p.id);
    const g = p.gtadb;
    const place = g ? `${g.area && g.named ? `<p class="lp-meta">${esc(g.area)}</p>` : ""}
      ${g.real ? `<p class="lp-meta"><span>${esc(tr("realWorld"))}:</span> ${esc(g.real)}</p>` : ""}
      <a class="lp-ext" href="${gtadbUrl(g.id)}" target="_blank" rel="noopener noreferrer">${esc(tr("openGtadb"))} ↗</a>` : "";
    const kind = placeKindText(p);
    const href = pointHref(p);
    const f = p.find;
    const find = f ? `<p class="lp-text">${esc(t(f.text, locale))}</p>
      <p class="lp-meta lp-${f.status}">${esc(tr(f.status))}. ${esc(tr("approx", { r: f.r }))}</p>
      <p class="lp-meta"><span>${esc(tr("sources"))}:</span> ${f.sources.map((u) =>
        `<a class="lp-src" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(sourceHost(u))}</a>`).join(", ")}</p>` : "";
    return `<p class="lp-type" style="color:${color[p.type]}">${esc(typeName(p.type))}</p>
      <p class="lp-title">${esc(t(p.title, locale))}</p>
      ${kind ? `<p class="lp-text">${esc(t(kind, locale))}</p>` : ""}
      ${f ? find : g ? place : ""}
      ${href ? `<button type="button" class="lp-link" data-href="${esc(href)}">${esc(tr("details"))}</button>`
        : guide ? `<button type="button" class="lp-link" data-href="/guide/${esc(guide.slug)}">${esc(tr("openGuide"))}</button>` : ""}
      <button type="button" class="lp-found${isFound ? " is-found" : ""}" data-id="${esc(p.id)}">${
        isFound ? `✓ ${esc(tr("found"))} · <u>${esc(tr("unmark"))}</u>` : esc(tr("markFound"))}</button>`;
  };

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const leaflet = (await import("leaflet")).default;
      // markercluster is a classic plugin that extends the global L.
      (window as unknown as { L: Leaflet }).L = leaflet;
      await import("leaflet.markercluster");
      if (cancelled || !box.current || map.current) return;
      L.current = leaflet;
      const m = leaflet.map(box.current, {
        crs: leaflet.CRS.Simple, minZoom: MAP.minZoom, maxZoom: MAP.maxZoom, zoomSnap: 0.25, zoomDelta: 0.5,
        maxBoundsViscosity: 0.8, attributionControl: true,
      });
      const [w, s, e, n] = MAP.extent;
      m.setMaxBounds(leaflet.latLngBounds(gameToLatLng(w, s), gameToLatLng(e, n)).pad(0.15));
      m.attributionControl.setPrefix(false).addAttribution(MAP.attribution);
      leaflet.tileLayer(MAP.tiles, {
        tileSize: 256, minZoom: MAP.minZoom, minNativeZoom: 0, maxNativeZoom: MAP.maxNativeZoom, maxZoom: MAP.maxZoom,
        // stored tiles: zoom-0 grid is 3 columns × 4 rows of 256 px → no requests outside it
        bounds: leaflet.latLngBounds([-1024, 0], [0, 768]),
        noWrap: true, errorTileUrl: SEA_TILE, keepBuffer: 4,
      }).addTo(m);

      // Regions: faint outline, highlight on hover, click to zoom in.
      m.createPane("regions").style.zIndex = "350";
      for (const r of regions) {
        const polys = r.polygons.map((ring) =>
          leaflet.polygon(ring.map(([x, y]) => gameToLatLng(x, y)), {
            pane: "regions", color: r.color, weight: 1.5, opacity: 0.55, fillColor: r.color, fillOpacity: 0.04,
          }),
        );
        const label = leaflet.tooltip({ permanent: true, direction: "center", className: "region-label", interactive: false })
          .setLatLng(gameToLatLng(...r.label)).setContent(esc(t(r.name, locale)));
        for (const p of polys) {
          p.addTo(m);
          p.on("mouseover", () => polys.forEach((q) => q.setStyle({ fillOpacity: 0.16, opacity: 1 })));
          p.on("mouseout", () => styleRegions(live.current.region));
          p.on("click", () => regionClick.current?.(r.slug));
        }
        label.addTo(m);
        shapes.current.set(r.slug, { polys, label });
      }
      m.fitBounds(landBounds(), { padding: [12, 12] });

      // Points, grouped into clusters when zoomed out.
      cluster.current = leaflet.markerClusterGroup({
        showCoverageOnHover: false, spiderfyOnMaxZoom: true, maxClusterRadius: 44,
        // from zoom 3 every point is shown on its own, so "show on map" never zooms into blurry upscaled tiles
        disableClusteringAtZoom: 3,
        iconCreateFunction: (c) => {
          const n = c.getChildCount();
          const size = n < 10 ? 34 : n < 100 ? 40 : 48;
          return leaflet.divIcon({ className: "", html: `<span class="cl">${n}</span>`, iconSize: [size, size] });
        },
      }).addTo(m);
      for (const p of ALL) {
        const mk = leaflet.marker(gameToLatLng(p.x, p.y), { icon: icon(p, false), keyboard: true, title: t(p.title, locale) })
          .bindPopup(() => popupHtml(p), { closeButton: true, autoPanPadding: [24, 24] })
          .bindTooltip(esc(t(p.title, locale)), { direction: "top" });
        // Curated finds are approximate: show the search area while the popup is open.
        if (p.find) {
          const area = leaflet.circle(gameToLatLng(p.x, p.y), {
            radius: p.find.r / 32, color: color[p.type], weight: 1.5, dashArray: "5 5", fillOpacity: 0.08, interactive: false,
          });
          mk.on("popupopen", () => area.addTo(m)).on("popupclose", () => area.remove());
        }
        markers.current.set(p.id, mk);
      }

      // Popup buttons: open guide via the app router, toggle "found".
      m.on("popupopen", (e) => {
        const el = e.popup.getElement();
        const link = el?.querySelector<HTMLButtonElement>(".lp-link");
        link?.addEventListener("click", () => router.push(link.dataset.href!));
        const fb = el?.querySelector<HTMLButtonElement>(".lp-found");
        fb?.addEventListener("click", () => {
          const id = fb.dataset.id!;
          live.current.toggleFound(id);
          // re-render this popup with the new state on the next tick (after React updates `found`)
          setTimeout(() => e.popup.setContent(popupHtml(ALL.find((p) => p.id === id)!)).update(), 0);
        });
      });

      // /map?debug=1 — click to read game coordinates and draw a polygon (e.g. to fine-tune region borders).
      if (new URLSearchParams(window.location.search).get("debug")) {
        const draft = leaflet.polyline([], { color: "#fff", weight: 2, dashArray: "4 4" }).addTo(m);
        m.on("click", (ev) => {
          const g = latLngToGame(ev.latlng.lat, ev.latlng.lng);
          const pt: [number, number] = [Math.round(g.x), Math.round(g.y)];
          draft.addLatLng(ev.latlng);
          setDebug((d) => ({ last: `x: ${pt[0]}, y: ${pt[1]}`, poly: [...(d?.poly ?? []), pt] }));
        });
        setDebug({ poly: [] });
      }

      map.current = m;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      map.current?.remove(); map.current = null; cluster.current = null; markers.current.clear(); shapes.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const regionClick = useRef<((slug: RegionSlug) => void) | null>(null);
  regionClick.current = (slug) => selectRegion(slug === region ? null : slug);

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

  // Which markers are on the map: add/remove only what changed, so an open popup stays open.
  const visibleKey = visible.map((p) => p.id).join(",");
  useEffect(() => {
    const c = cluster.current;
    if (!c) return;
    const ids = new Set(visible.map((p) => p.id));
    const add: Marker[] = [], remove: Marker[] = [];
    for (const p of ALL) {
      const mk = markers.current.get(p.id)!;
      if (ids.has(p.id) && !c.hasLayer(mk)) add.push(mk);
      if (!ids.has(p.id) && c.hasLayer(mk)) remove.push(mk);
    }
    if (remove.length) c.removeLayers(remove);
    if (add.length) c.addLayers(add);
    styleRegions(region);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey, region, ready]);

  // "Found" marks only change the icon.
  useEffect(() => {
    if (!L.current) return;
    for (const p of ALL) markers.current.get(p.id)?.setIcon(icon(p, found.has(p.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, ready]);

  // Deep links: /map?point=v1 or /map?region=vice-city
  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("point");
    const r = regionBySlug(params.get("region"));
    if (id) focus(ALL.find((p) => p.id === id));
    else if (r) selectRegion(r.slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  function focus(p?: MapPoint) {
    if (!p || !map.current || !cluster.current) return;
    const needs = !on.has(p.type) || (region && p.region !== region) || (hideFound && found.has(p.id));
    if (!on.has(p.type)) setOn(new Set([...on, p.type]));
    if (region && p.region !== region) setRegion(null);
    if (hideFound && found.has(p.id)) setHideFound(false);
    const mk = markers.current.get(p.id)!;
    // wait for the marker to be (re)added to the cluster, then zoom to it
    setTimeout(() => cluster.current?.zoomToShowLayer(mk, () => mk.openPopup()), needs ? 50 : 0);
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

      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="order-2 flex flex-col gap-3 lg:order-1">
          <div className="flex items-baseline justify-between">
            <p className="font-semibold">{tr("filters")}</p>
            <p className="text-sm text-palm">{tr("foundTotal", { found: foundInScope, total: totalInScope })}</p>
          </div>
          {(["guides", "places", "basic"] as const).map((group) => (
            <div key={group} className="flex flex-col gap-2">
              {group === "basic" ? (
                <div className="mt-1 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-mist">{tr("groupBasic")}</p>
                    {(() => {
                      const basic = mapPointTypes.filter((m) => m.group === "basic").map((m) => m.type);
                      const anyOn = basic.some((b) => on.has(b));
                      return (
                        <button type="button" className="text-xs font-semibold text-aqua hover:underline"
                          onClick={() => setOn(new Set(anyOn ? [...on].filter((x) => !basic.includes(x)) : [...on, ...basic]))}>
                          {anyOn ? tr("hideBasic") : tr("showBasic")}
                        </button>
                      );
                    })()}
                  </div>
                  <p className="text-xs text-mist">{tr("basicHint")}</p>
                </div>
              ) : (
                <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-mist">{group === "guides" ? tr("groupGuides") : tr("groupPlaces")}</p>
              )}
              {mapPointTypes.filter((m) => m.group === group).map((m) => {
                const active = on.has(m.type);
                const all = ALL.filter((p) => p.type === m.type && inRegion(p));
                const got = all.filter((p) => found.has(p.id)).length;
                const name = t(m.name, locale);
                const isOpen = expanded.has(m.type);
                const listId = `type-list-${m.type}`;
                return (
                  <div key={m.type} className="flex flex-col">
                  <div className={`group flex h-11 items-center rounded-xl border transition-colors ${active ? "border-transparent bg-panel" : "border-line opacity-60"}`}>
                    <button type="button" aria-pressed={active} onClick={() => toggle(m.type)}
                      className="flex h-full min-w-0 flex-1 items-center gap-2 pl-3 pr-2 text-left text-sm font-semibold">
                      <TypeIcon type={m.type} color={m.color} />
                      <span className={`truncate ${active ? "" : "text-mist"}`}>{name}</span>
                      <span className="ml-auto whitespace-nowrap pl-2 text-xs text-mist">{tr("foundOf", { found: got, total: all.length })}</span>
                    </button>
                    {/* "Only" — always visible on touch screens, revealed on hover/focus with a mouse */}
                    <button type="button" onClick={() => setOn(new Set([m.type]))} aria-label={tr("onlyLabel", { name })}
                      className="mr-1 inline-flex h-8 items-center rounded-lg px-2 text-xs font-semibold text-aqua hover:bg-night [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100">
                      {tr("only")}
                    </button>
                    {/* Expand: the type's own points, each with a "found" checkbox and a jump-to button */}
                    <button type="button" aria-expanded={isOpen} aria-controls={listId} disabled={all.length === 0}
                      aria-label={tr(isOpen ? "hideItems" : "showItems", { name })}
                      onClick={() => setExpanded((e) => { const n = new Set(e); if (n.has(m.type)) n.delete(m.type); else n.add(m.type); return n; })}
                      className="mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-mist hover:bg-night hover:text-sand disabled:opacity-30">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                        className={`transition-transform motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`} aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                    </button>
                  </div>
                  {isOpen && (
                    <ul id={listId} className="nice-scroll mt-1 ml-3 flex max-h-64 flex-col gap-0.5 overflow-y-auto border-l border-line pl-2 pr-1">
                      {[...all].sort((a, b) => t(a.title, locale).localeCompare(t(b.title, locale), locale)).map((p) => {
                        const done = found.has(p.id);
                        return (
                          <li key={p.id} className="flex items-center gap-1">
                            <label className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center">
                              <input type="checkbox" checked={done} onChange={() => toggleFound(p.id)} className="h-4 w-4 accent-[#5cf29a]"
                                aria-label={tr(done ? "unmarkItem" : "markItem", { name: t(p.title, locale) })} />
                            </label>
                            <button type="button" onClick={() => focus(p)} title={tr("showOnMap")}
                              className={`min-w-0 flex-1 truncate rounded-md px-1.5 py-1.5 text-left text-sm hover:bg-panel ${done ? "text-mist line-through" : ""}`}>
                              {t(p.title, locale)}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  </div>
                );
              })}
            </div>
          ))}
          <div className="flex gap-2">
            <button type="button" onClick={() => setOn(new Set([...DEFAULT_ON, ...mapPointTypes.filter((m) => m.group === "basic" && on.has(m.type)).map((m) => m.type)]))} className="h-10 flex-1 rounded-lg border border-line text-sm hover:border-aqua">{tr("all")}</button>
            <button type="button" onClick={() => setOn(new Set())} className="h-10 flex-1 rounded-lg border border-line text-sm hover:border-aqua">{tr("none")}</button>
          </div>
          <label className="flex h-10 cursor-pointer items-center gap-3 rounded-lg px-1 text-sm">
            <input type="checkbox" checked={hideFound} onChange={(e) => setHideFound(e.target.checked)} className="h-4 w-4 accent-[#5cf29a]" />
            {tr("hideFound")}
          </label>
          <p role="status" className="text-sm text-mist">{region ? tr("pointsIn", { n: visible.length }) : tr("shown", { n: visible.length })}</p>
          <ul className="nice-scroll hidden max-h-[300px] flex-col gap-1 overflow-y-auto pr-1 pb-6 [mask-image:linear-gradient(to_bottom,black_85%,transparent)] lg:flex">
            {visible.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => focus(p)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-panel">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color[p.type] }} />
                  <span className={found.has(p.id) ? "text-mist line-through" : ""}>{t(p.title, locale)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="order-1 flex flex-col gap-2 lg:order-2">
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
