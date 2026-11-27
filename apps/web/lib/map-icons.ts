import type { MapPointType } from "./data";

// Original line icons for map markers (24×24 grid, stroked). Not based on in-game blips.
export const mapIconPaths: Record<MapPointType, string> = {
  // sports car, side view
  vehicles: "M2.5 15.5l1.6-3.6A2 2 0 0 1 6 10.7h3.2l2.6-2.4a2 2 0 0 1 1.4-.6h3.3a2 2 0 0 1 1.5.7l2.3 2.6 1.4.4a1.5 1.5 0 0 1 1.1 1.4v2.7H2.5z M6.5 18.2a1.8 1.8 0 1 0 0-.01 M17 18.2a1.8 1.8 0 1 0 0-.01",
  // flying saucer
  "easter-eggs": "M3.5 13c0-1.9 3.8-3.4 8.5-3.4s8.5 1.5 8.5 3.4-3.8 3.4-8.5 3.4S3.5 14.9 3.5 13z M8 9.9a4 4 0 0 1 8 0 M7.5 19.5l1-2.4 M16.5 19.5l-1-2.4 M12 20v-3.4",
  // skull
  gangs: "M12 3.5a7 7 0 0 0-7 7c0 2.3 1.1 4 2.9 5V18h8.2v-2.5c1.8-1 2.9-2.7 2.9-5a7 7 0 0 0-7-7z M9.2 10.6a1.2 1.2 0 1 0 0 .01 M14.8 10.6a1.2 1.2 0 1 0 0 .01 M10.5 18v2.5 M13.5 18v2.5 M12 13.5l-.8 1.5h1.6z",
  // seashell
  collectibles: "M12 20.5L4 9.5a8 8 0 0 1 16 0z M12 20.5L9 5 M12 20.5V4 M12 20.5L15 5 M12 20.5L6.3 6.4 M12 20.5l5.7-14.1",
  // crosshair
  weapons: "M12 2.5v4 M12 17.5v4 M2.5 12h4 M17.5 12h4 M12 5.8a6.2 6.2 0 1 0 0 12.4a6.2 6.2 0 1 0 0-12.4 M12 11.2a.8.8 0 1 0 0 1.6a.8.8 0 1 0 0-1.6",
  // banknote with $
  money: "M3 7h18v10H3z M12 9.2v5.6 M13.8 10.3c-.3-.6-1-1-1.8-1-1 0-1.8.5-1.8 1.3s.8 1.1 1.8 1.4 1.8.7 1.8 1.5-.8 1.3-1.8 1.3c-.9 0-1.6-.4-1.9-1 M6 10v.01 M18 14v.01",
  // falling meteor: rock with a tail
  meteorites: "M14.5 9.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9 M11.3 10.8L4 3.5 M14.2 9.6L9 4.4 M10.4 13.8L5.2 8.6 M13.2 13.4h.01 M16 15.6h.01",
  // camera — "see the real-world prototype"
  sights: "M4 8.5h3.2l1.8-2.5h6l1.8 2.5H20V19H4z M12 10.5a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8",
  // bed
  hotels: "M3 19V6 M3 14.5h18V19 M21 14.5v-2a3 3 0 0 0-3-3h-6.5v5 M7 12a1.5 1.5 0 1 0 0-.01",
  // wrench
  services: "M14.7 6.3a4.5 4.5 0 0 0-5.9 5.9l-5.3 5.3a1.6 1.6 0 0 0 2.3 2.3l5.3-5.3a4.5 4.5 0 0 0 5.9-5.9l-2.6 2.6-2.3-.4-.4-2.3z",
  // shopping bag
  shops: "M5 8h14l-1 12H6z M9 8V6.5a3 3 0 0 1 6 0V8",
  // bus
  transport: "M6 4h12a2 2 0 0 1 2 2v10H4V6a2 2 0 0 1 2-2z M4 11h16 M7 16v2.5 M17 16v2.5 M7.5 13.5h.01 M16.5 13.5h.01",
  // door
  interiors: "M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21 M3.5 21h17 M14.5 12.5v.01",
  // pine tree / hill
  nature: "M12 3l-5 7h3l-4 6h12l-4-6h3z M12 16v5",
};

export function mapIconSvg(type: MapPointType, size = 14) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${mapIconPaths[type]}"/></svg>`;
}
