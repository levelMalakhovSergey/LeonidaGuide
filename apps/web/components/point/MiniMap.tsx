"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Map as LMap } from "leaflet";
import { MAP, gameToLatLng } from "@/lib/map-config";
import { mapIconSvg } from "@/lib/map-icons";
import type { MapPointType } from "@/lib/data";

const SEA_TILE = "data:image/gif;base64,R0lGODlhAQABAPAAAC+QsAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==";

/** Small map centred on one point (with its search radius for approximate finds). */
export function MiniMap({ x, y, type, color, radius, label }: { x: number; y: number; type: MapPointType; color: string; radius?: number; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: LMap | null = null;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !box.current) return;
      const at = gameToLatLng(x, y);
      map = L.map(box.current, { crs: L.CRS.Simple, minZoom: 1, maxZoom: MAP.maxZoom, zoomSnap: 0.5, scrollWheelZoom: false, attributionControl: true })
        .setView(at, radius && radius > 500 ? 2.5 : 3);
      map.attributionControl.setPrefix(false).addAttribution(MAP.attribution);
      L.tileLayer(MAP.tiles, {
        tileSize: 256, minNativeZoom: 0, maxNativeZoom: MAP.maxNativeZoom, maxZoom: MAP.maxZoom,
        bounds: L.latLngBounds([-1024, 0], [0, 768]), noWrap: true, errorTileUrl: SEA_TILE,
      }).addTo(map);
      if (radius) L.circle(at, { radius: radius / 32, color, weight: 1.5, dashArray: "5 5", fillOpacity: 0.1, interactive: false }).addTo(map);
      L.marker(at, {
        keyboard: false, title: label,
        icon: L.divIcon({ className: "", html: `<span class="pt" style="--c:${color}">${mapIconSvg(type, 16)}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }),
      }).addTo(map);
    })();
    return () => { cancelled = true; map?.remove(); };
  }, [x, y, type, color, radius, label]);

  return (
    <div className="isolate relative z-0 aspect-square w-full overflow-hidden rounded-2xl border border-line" style={{ background: MAP.sea }}>
      <div ref={box} className="leonida-map absolute inset-0" role="img" aria-label={label} />
    </div>
  );
}
