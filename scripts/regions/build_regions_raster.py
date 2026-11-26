# Region polygons that follow the real coastline:
# 1) land mask from the gtadb "day" tiles (sea is a uniform teal),
# 2) every land pixel gets the region of the nearest labelled 800 m grid cell (from build_regions.py rules),
# 3) mode filter to round the blocky borders, 4) polygonize + simplify.
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageFilter
from shapely.geometry import box
from shapely.ops import unary_union

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_regions as br  # reuses the grid G and region() rules

TILES = os.environ.get("GTADB_TILES", "apps/web/public/map/tiles/day")
Z = 1; S = 2 ** Z; MPP = 32 / S  # meters per pixel at this zoom

fs = glob.glob(f"{TILES}/{Z}/*.jpg")
co = [tuple(map(int, os.path.basename(f)[:-4].split(",")[1:])) for f in fs]
ty0, tx0 = min(c[0] for c in co), min(c[1] for c in co)
W = (max(c[1] for c in co) - tx0 + 1) * 256; H = (max(c[0] for c in co) - ty0 + 1) * 256
im = Image.new("RGB", (W, H), (47, 143, 176))
for f, (y, x) in zip(fs, co): im.paste(Image.open(f).convert("RGB"), ((x - tx0) * 256, (y - ty0) * 256))
a = np.asarray(im).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
water = (b > r + 45) & (b >= g - 5)          # teal/blue sea, lagoons, lakes
land = ~water
mask = Image.fromarray((land * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))
land = np.asarray(mask) > 127

# pixel -> game coords
px = np.arange(W)[None, :] + 0.5; py = np.arange(H)[:, None] + 0.5
GX = (px + tx0 * 256) * MPP - 16384
GY = 16384 - (py + ty0 * 256) * MPP

# label grid (nearest labelled cell for every grid point)
slugs = ["vice-city", "leonida-keys", "grassrivers", "port-gellhorn", "ambrosia", "mount-kalaga"]
pts, labs = [], []
for j, row in br.G.items():
    for i, county, loc in row:
        pts.append((br.X0 + i * br.STEP, br.Y0 + j * br.STEP)); labs.append(slugs.index(br.region(i, j, county, loc)))
pts = np.array(pts, float); labs = np.array(labs)

label = np.full((H, W), 255, np.uint8)
ys, xs = np.nonzero(land)
gx, gy = GX[0, xs], GY[ys, 0]
best = np.full(len(xs), np.inf); lab = np.zeros(len(xs), np.uint8)
for (cx, cy), l in zip(pts, labs):
    d = (gx - cx) ** 2 + (gy - cy) ** 2
    m = d < best; best[m] = d[m]; lab[m] = l
far = best > (3000 ** 2)            # land far from any sample (open-sea islets) stays unassigned
lab[far] = 255
label[ys, xs] = lab

# round the 800 m steps between regions
lim = Image.fromarray(label).filter(ImageFilter.ModeFilter(31))
label = np.asarray(lim).copy(); label[~land] = 255

out = {}
for k, slug in enumerate(slugs):
    m = label == k
    boxes = []
    for yy in range(H):
        row = m[yy]
        if not row.any(): continue
        d = np.diff(np.concatenate(([0], row.view(np.int8), [0])))
        starts, ends = np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]
        for s0, e0 in zip(starts, ends): boxes.append(box(s0, yy, e0, yy + 1))
    shape = unary_union(boxes).buffer(1.5).buffer(-1.5).simplify(1.2)
    polys = [shape] if shape.geom_type == "Polygon" else list(shape.geoms)
    polys = [p for p in polys if p.area > 60]   # drop specks (< ~15 000 m²)
    to_game = lambda x, y: [round((x + tx0 * 256) * MPP - 16384), round(16384 - (y + ty0 * 256) * MPP)]
    out[slug] = [[to_game(x, y) for x, y in p.exterior.coords] for p in polys]
    print(slug, len(polys), "polys,", sum(len(p) for p in out[slug]), "vertices")

json.dump(out, open(os.environ.get("OUT", "regions.json"), "w"))
# preview
prev = im.copy().convert("RGBA"); ov = Image.new("RGBA", im.size)
cols = [(255,63,142),(47,227,224),(92,242,154),(255,138,61),(255,209,102),(180,140,255)]
from PIL import ImageDraw
dr = ImageDraw.Draw(ov)
for k, slug in enumerate(slugs):
    for p in out[slug]:
        q = [((x + 16384) / MPP - tx0 * 256, (16384 - y) / MPP - ty0 * 256) for x, y in p]
        dr.polygon(q, fill=cols[k] + (70,), outline=cols[k] + (255,), width=2)
Image.alpha_composite(prev, ov).convert("RGB").save("regions_preview.jpg", quality=85)
print("size", W, H, "tile origin", tx0, ty0)
