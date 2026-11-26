"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { guideBySlug, mapPoints, mapPointTypes, t, type MapPointType } from "@/lib/data";
import { MapArt } from "./MapArt";

export function MapExplorer() {
  const tr = useTranslations("map");
  const locale = useLocale();
  const [on, setOn] = useState<Set<MapPointType>>(new Set(mapPointTypes.map((m) => m.type)));
  const [selected, setSelected] = useState<string | null>(null);

  // Deep link from a guide: /map?point=v1
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("point");
    if (p && mapPoints.some((m) => m.id === p)) setSelected(p);
  }, []);

  const visible = useMemo(() => mapPoints.filter((p) => on.has(p.type)), [on]);
  const color = Object.fromEntries(mapPointTypes.map((m) => [m.type, m.color])) as Record<MapPointType, string>;
  const sel = visible.find((p) => p.id === selected);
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
            const count = mapPoints.filter((p) => p.type === m.type).length;
            const active = on.has(m.type);
            return (
              <button key={m.type} type="button" aria-pressed={active} onClick={() => toggle(m.type)}
                className={`flex h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${active ? "border-transparent bg-panel" : "border-line text-mist opacity-60"}`}>
                <span className="h-3 w-3 rounded-full" style={{ background: m.color }} />
                {t(m.name, locale)}
                <span className="ml-auto text-mist">{count}</span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setOn(new Set(mapPointTypes.map((m) => m.type)))} className="h-10 flex-1 rounded-lg border border-line text-sm hover:border-aqua">{tr("all")}</button>
          <button type="button" onClick={() => setOn(new Set())} className="h-10 flex-1 rounded-lg border border-line text-sm hover:border-aqua">{tr("none")}</button>
        </div>
        <p role="status" className="text-sm text-mist">{tr("shown", { n: visible.length })}</p>
      </div>

      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-line">
        <MapArt>
          {visible.map((p) => (
            <g key={p.id} role="button" tabIndex={0} aria-label={t(p.title, locale)} className="cursor-pointer focus:outline-none"
              onClick={() => setSelected(p.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelected(p.id); }}>
              <circle cx={p.x} cy={p.y} r={selected === p.id ? 30 : 22} fill={color[p.type]} opacity="0.25" />
              <circle cx={p.x} cy={p.y} r="12" fill={color[p.type]} stroke="#140a26" strokeWidth="4" />
            </g>
          ))}
        </MapArt>
        {sel && (
          <div className="absolute z-10 w-[min(260px,70%)] -translate-x-1/2 rounded-xl border border-line bg-night-2 p-4 shadow-2xl shadow-black/60"
            style={{ left: `${Math.min(Math.max(sel.x / 10, 20), 80)}%`, top: `${sel.y / 10 + 4}%`, transform: sel.y > 650 ? "translate(-50%, calc(-100% - 48px))" : "translate(-50%, 0)" }}>
            <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="absolute right-2 top-2 h-8 w-8 rounded-md text-mist hover:text-sand">×</button>
            <p className="text-xs font-semibold" style={{ color: color[sel.type] }}>{t(mapPointTypes.find((m) => m.type === sel.type)!.name, locale)}</p>
            <p className="pr-6 font-semibold">{t(sel.title, locale)}</p>
            {sel.guide && guideBySlug(sel.guide) ? (
              <Link href={`/guide/${sel.guide}`} className="mt-2 inline-block text-sm font-semibold text-aqua hover:underline">{tr("openGuide")}</Link>
            ) : (
              <p className="mt-2 text-sm text-mist">{tr("noGuide")}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
