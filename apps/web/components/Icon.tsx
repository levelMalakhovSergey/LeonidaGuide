import type { CategorySlug } from "@/lib/data";

const paths: Record<CategorySlug | "search" | "map" | "play" | "menu" | "close" | "chevron" | "music", string> = {
  clubs: "M5 4h14l-7 8z M12 12v7 M8 20h8 M15 6.5l2.5-2.5",
  business: "M4 8h16v11H4z M9 8V5h6v3 M4 13h16 M11 12h2v2h-2z",
  music: "M9 18V5l11-2v13 M9 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0 M20 16a3 3 0 1 1-6 0a3 3 0 1 1 6 0",
  money: "M3 7h18v10H3z M7 7a4 4 0 0 1-4 4 M17 7a4 4 0 0 0 4 4 M7 17a4 4 0 0 0-4-4 M17 17a4 4 0 0 1 4-4 M12 9.5v5 M10.5 10.5h2.5a1 1 0 0 1 0 2h-2a1 1 0 0 0 0 2h2.5",
  vehicles: "M3 15l2-5a2 2 0 0 1 2-1.3h10A2 2 0 0 1 19 10l2 5v3h-3 M3 15v3h3 M6 18h12 M7.5 18a1.5 1.5 0 1 0 3 0 M13.5 18a1.5 1.5 0 1 0 3 0 M5 13h14",
  weapons: "M12 3v4 M12 17v4 M3 12h4 M17 12h4 M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12 M12 11v2",
  character: "M12 3a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2 M17 4l2-1 M18 7h2",
  missions: "M5 21V4 M5 4h12l-2 4 2 4H5",
  "easter-eggs": "M12 3c-4 0-6 6-6 10a6 6 0 0 0 12 0c0-4-2-10-6-10z M8 12l2 1.5 2-1.5 2 1.5 2-1.5",
  collectibles: "M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z",
  search: "M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M16.5 16.5L21 21",
  map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14",
  play: "M8 5v14l11-7z",
  menu: "M4 7h16 M4 12h16 M4 17h16",
  close: "M6 6l12 12 M18 6L6 18",
  chevron: "M6 9l6 6 6-6",
};

export function Icon({ name, size = 22, className = "" }: { name: keyof typeof paths; size?: number; className?: string }) {
  const fill = name === "play";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true"
      fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"}
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
