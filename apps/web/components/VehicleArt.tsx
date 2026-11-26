import type { Vehicle } from "@/lib/data";

// Drawn placeholder until a real screenshot is uploaded. Shows the real photo when vehicle.photo is set.
export function VehicleArt({ vehicle, label, className = "" }: { vehicle: Vehicle; label?: string; className?: string }) {
  if (vehicle.photo) {
    return (
      <figure className={`relative overflow-hidden bg-night ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={vehicle.photo} alt={vehicle.name} loading="lazy" className="h-full w-full object-cover" />
        {vehicle.photoCredit && <figcaption className="absolute bottom-2 right-2 rounded bg-night/80 px-2 py-0.5 text-xs text-mist">{vehicle.photoCredit}</figcaption>}
      </figure>
    );
  }
  const c = vehicle.color;
  const body: Record<Vehicle["kind"], string> = {
    car: "M40 118 C 60 96 110 84 160 82 L 210 62 C 240 52 300 52 330 64 L 380 88 C 420 92 450 100 462 118 L 462 132 L 40 132 Z",
    bike: "M150 120 L 210 78 L 270 78 L 300 100 L 340 92 L 360 108 L 300 118 L 250 108 L 215 120 Z M 230 78 L 250 60 L 285 62",
    boat: "M80 108 L 400 108 L 370 132 L 120 132 Z M 220 108 L 250 76 L 300 80 L 290 108",
  };
  const wheels: Record<Vehicle["kind"], [number, number][]> = { car: [[130, 132], [380, 132]], bike: [[160, 124], [350, 124]], boat: [] };
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: `linear-gradient(170deg, #2a1650 0%, #140a26 70%)` }}>
      <svg viewBox="0 0 500 180" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <line x1="0" y1="152" x2="500" y2="152" stroke={c} strokeOpacity="0.25" strokeWidth="2" />
        {vehicle.kind === "boat" && <path d="M40 140 q 40 -8 80 0 t 80 0 t 80 0 t 80 0 t 80 0" stroke="#2fe3e0" strokeOpacity="0.4" fill="none" strokeWidth="2" />}
        <path d={body[vehicle.kind]} fill={c} fillOpacity="0.12" stroke={c} strokeWidth="3" strokeLinejoin="round"
          style={{ filter: `drop-shadow(0 0 6px ${c})` }} />
        {wheels[vehicle.kind].map(([x, y]) => (
          <g key={x}><circle cx={x} cy={y} r="22" fill="#140a26" stroke={c} strokeWidth="3" /><circle cx={x} cy={y} r="7" fill={c} /></g>
        ))}
      </svg>
      {label && <span className="absolute left-3 top-3 rounded-md bg-night/70 px-2 py-1 text-xs text-mist">{label}</span>}
    </div>
  );
}
