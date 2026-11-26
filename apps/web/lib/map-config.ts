// Map source. Point coordinates (x, y) in lib/data.ts are pixels on this image, origin top-left.
//
// To plug in the real game map:
//  1. Get a map image you are allowed to use (your own captures, or a community map with the author's permission).
//  2. Small/medium image (up to ~8000px): put it in public/map/ and set `image`, `width`, `height` below.
//  3. Huge image: cut it into tiles, e.g. `vips dzsave leonida.png public/map/tiles --layout google`,
//     then set `tiles: "/map/tiles/{z}/{y}/{x}.jpg"` (MapExplorer switches to L.tileLayer automatically).
//  4. Re-place the points: open /map?debug=1 and click on the map — the pixel coordinates are shown.
export const MAP = {
  image: "/map/leonida-demo.svg",
  tiles: undefined as string | undefined,
  width: 1000,
  height: 1000,
  isDemo: true,
};
