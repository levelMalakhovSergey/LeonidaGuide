"use client";
import "leaflet/dist/leaflet.css";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import type { Circle, Map as LMap, Marker } from "leaflet";
import { mapPointTypes, type MapPointType } from "@/lib/data";
import { MAP, gameToLatLng, latLngToGame } from "@/lib/map-config";
import { mapIconSvg } from "@/lib/map-icons";
import { regionAt, regions } from "@/lib/regions";

export type PickedLocation = { type: MapPointType; x: number; y: number; radiusM: number | null };

/** Types a guide's point can have (the "guides" group of the public map). */
export const guidePointTypes = mapPointTypes.filter((m) => m.group === "guides");

const SEA_TILE = "data:image/gif;base64,R0lGODlhAQABAPAAAC+QsAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==";

/** Click the map to place the guide's point, drag to adjust; type and accuracy radius below. */
export function LocationPicker({ value, onChange, defaultType }: {
  value: PickedLocation | null;
  onChange: (v: PickedLocation | null) => void;
  defaultType: MapPointType;
}) {
  const t = useTranslations("admin");
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const circle = useRef<Circle | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  // Latest value/onChange for Leaflet handlers created once.
  const latest = useRef({ value, onChange, defaultType });
  latest.current = { value, onChange, defaultType };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !box.current) return;
      L.current = leaflet;
      const m = leaflet.map(box.current, { crs: leaflet.CRS.Simple, minZoom: MAP.minZoom, maxZoom: MAP.maxZoom, zoomSnap: 0.5, attributionControl: true });
      m.attributionControl.setPrefix(false).addAttribution(MAP.attribution);
      leaflet.tileLayer(MAP.tiles, {
        tileSize: 256, minZoom: MAP.minZoom, minNativeZoom: 0, maxNativeZoom: MAP.maxNativeZoom, maxZoom: MAP.maxZoom,
        bounds: leaflet.latLngBounds([-1024, 0], [0, 768]), noWrap: true, errorTileUrl: SEA_TILE,
      }).addTo(m);
      const v = latest.current.value;
      if (v) m.setView(gameToLatLng(v.x, v.y), 3);
      else {
        const all = regions.flatMap((r) => r.polygons.flat().map(([x, y]) => gameToLatLng(x, y)));
        m.fitBounds(leaflet.latLngBounds(all));
      }
      m.on("click", (e) => {
        const { x, y } = latLngToGame(e.latlng.lat, e.latlng.lng);
        const cur = latest.current.value;
        latest.current.onChange({ type: cur?.type ?? latest.current.defaultType, x: Math.round(x), y: Math.round(y), radiusM: cur?.radiusM ?? null });
      });
      map.current = m;
      draw();
    })();
    return () => { cancelled = true; map.current?.remove(); map.current = null; marker.current = null; circle.current = null; };
  }, []);

  /** Sync marker and radius circle with the current value. */
  function draw() {
    const leaflet = L.current, m = map.current;
    if (!leaflet || !m) return;
    const v = latest.current.value;
    if (!v) { marker.current?.remove(); circle.current?.remove(); marker.current = null; circle.current = null; return; }
    const at = gameToLatLng(v.x, v.y);
    const color = mapPointTypes.find((p) => p.type === v.type)?.color ?? "#fff";
    const icon = leaflet.divIcon({ className: "", html: `<span class="pt" style="--c:${color}">${mapIconSvg(v.type, 16)}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] });
    if (!marker.current) {
      marker.current = leaflet.marker(at, { draggable: true, icon, keyboard: true }).addTo(m);
      marker.current.on("dragend", () => {
        const p = marker.current!.getLatLng();
        const { x, y } = latLngToGame(p.lat, p.lng);
        const cur = latest.current.value!;
        latest.current.onChange({ ...cur, x: Math.round(x), y: Math.round(y) });
      });
    } else marker.current.setLatLng(at).setIcon(icon);
    circle.current?.remove();
    circle.current = v.radiusM ? leaflet.circle(at, { radius: v.radiusM / 32, color, weight: 1.5, dashArray: "5 5", fillOpacity: 0.1, interactive: false }).addTo(m) : null;
  }

  useEffect(draw, [value]);

  const input = "h-9 rounded-lg border border-line bg-panel px-2 text-sm text-sand outline-none focus:border-aqua";
  return (
    <div className="flex flex-col gap-2">
      <div className="isolate relative z-0 h-[360px] overflow-hidden rounded-2xl border border-line" style={{ background: MAP.sea }}>
        <div ref={box} className="leonida-map absolute inset-0" role="application" aria-label={t("mapHint")} />
      </div>
      <p className="text-xs text-mist">{value ? t("mapPlaced", { x: value.x, y: value.y, region: regions.find((r) => r.slug === regionAt(value.x, value.y))?.name.ru ?? "" }) : t("mapHint")}</p>
      {value && (
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs">
            {t("pointType")}
            <select value={value.type} onChange={(e) => onChange({ ...value, type: e.target.value as MapPointType })} className={input}>
              {guidePointTypes.map((m) => <option key={m.type} value={m.type}>{m.name.ru}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            {t("radius")}
            <input type="number" min={0} step={50} value={value.radiusM ?? 0} className={`${input} w-28`}
              onChange={(e) => onChange({ ...value, radiusM: Number(e.target.value) > 0 ? Number(e.target.value) : null })} />
          </label>
          <button type="button" onClick={() => onChange(null)} className="h-9 rounded-lg border border-line px-3 text-sm hover:border-flamingo hover:text-flamingo">{t("removePoint")}</button>
        </div>
      )}
    </div>
  );
}
