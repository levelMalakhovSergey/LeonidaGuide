// Mock atlas drawing of Leonida (original, schematic). Real map tiles replace this in phase 3.
export function MapArt({ children, labels = true }: { children?: React.ReactNode; labels?: boolean }) {
  const regions = [
    { x: 690, y: 705, name: "Vice City" },
    { x: 600, y: 535, name: "Grassrivers" },
    { x: 300, y: 215, name: "Port Gellhorn" },
    { x: 650, y: 250, name: "Ambrosia" },
    { x: 470, y: 108, name: "Mount Kalaga" },
    { x: 380, y: 935, name: "Leonida Keys" },
  ];
  return (
    <svg viewBox="0 0 1000 1000" className="h-full w-full" role="img" aria-label="Leonida map (demo)">
      <defs>
        <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M50 0H0V50" fill="none" stroke="#2fe3e0" strokeOpacity="0.08" />
        </pattern>
        <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#35215f" />
          <stop offset="1" stopColor="#2a1850" />
        </linearGradient>
      </defs>
      <rect width="1000" height="1000" fill="#160c2c" />
      <rect width="1000" height="1000" fill="url(#grid)" />
      <path d="M120 90 C 300 60 500 115 700 72 C 780 58 830 66 860 70 C880 150 870 230 840 300 C820 380 830 470 800 560 C780 640 740 700 690 760 C650 800 610 820 580 800 C540 770 520 700 500 640 C470 560 430 500 380 440 C330 380 260 330 200 300 C150 280 110 240 100 180 Z"
        fill="url(#land)" stroke="#2fe3e0" strokeOpacity="0.45" strokeWidth="2" />
      <ellipse cx="610" cy="420" rx="55" ry="38" fill="#160c2c" stroke="#2fe3e0" strokeOpacity="0.3" />
      <path d="M440 150 L470 95 L500 150 Z" fill="#4a3280" />
      <g fill="#2f1c58" stroke="#2fe3e0" strokeOpacity="0.4">
        {[[560, 850, 26], [510, 875, 20], [460, 893, 24], [405, 905, 18], [350, 912, 22], [295, 915, 15]].map(([x, y, r]) => (
          <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.55} />
        ))}
      </g>
      <path d="M200 300 C 360 330 520 360 760 330" stroke="#ff8a3d" strokeOpacity="0.35" strokeWidth="3" fill="none" strokeDasharray="10 8" />
      <path d="M760 330 C 770 460 760 560 720 700" stroke="#ff8a3d" strokeOpacity="0.35" strokeWidth="3" fill="none" strokeDasharray="10 8" />
      {labels && regions.map((r) => (
        <text key={r.name} x={r.x} y={r.y} textAnchor="middle" fill="#bfb0db" fontSize="22" fontWeight="600"
          style={{ fontFamily: "var(--font-body)" }}>{r.name}</text>
      ))}
      {children}
    </svg>
  );
}
