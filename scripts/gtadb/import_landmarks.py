"""Import GTA VI landmarks from gtadb.org into apps/web/lib/places.json.

Source: map/data/6/landmarks.json in https://github.com/rolux/gtadb.org
License: "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org" (attribution shown on the map).

Usage:  python3 scripts/gtadb/import_landmarks.py path/to/landmarks.json
Record format in gtadb: [ig_address, [x, y], ig_photo_size, rl_address, [lat, lng], rl_photo_size, tags, color, timestamps]
Output (compact, one array per place): [id, type, region, x, y, name, area, real_world, interior]
"""
import json, sys, os
from shapely.geometry import Point, Polygon

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = sys.argv[1] if len(sys.argv) > 1 else "landmarks.json"
REGIONS = os.path.join(ROOT, "apps/web/lib/regions-geo.json")
OUT = os.path.join(ROOT, "apps/web/lib/places.json")

SKIP = {"demolished", "closed", "unconfirmed", "//may-not-exist", "construction", "//todo"}
# First matching group wins (order = priority).
TYPES = [
    ("services",  {"#guns", "#modshop", "#pay'n'spray", "#hospital", "#police", "#safehouse", "#fence"}),
    ("shops",     {"#clothes", "#hair", "#tattoo", "#electronics", "#supermarket", "#gas", "#vendor", "#food", "#bar",
                   "#cafe", "#mall", "retail", "restaurant"}),
    ("hotels",    {"hotel"}),
    ("sights",    {"landmark", "#landmark", "#curiosity", "leisure", "public", "government", "events", "natural",
                   "#tennis", "#racetrack"}),
    ("transport", {"transportation", "#bus", "#train", "#metro", "#metromover", "#airport", "#marina"}),
    ("interiors", {"enterable"}),
]

regions = json.load(open(REGIONS))
polys = {slug: [Polygon(p) for p in r["polygons"]] for slug, r in regions.items()}

def region_of(x, y):
    pt = Point(x, y)
    for slug, ps in polys.items():
        if any(p.contains(pt) for p in ps):
            return slug
    return min(polys, key=lambda s: min(p.distance(pt) for p in polys[s]))  # islands/coast: nearest region

def place_type(tags):
    for t, s in TYPES:
        if s & tags:
            return t
    return None

data = json.load(open(SRC))
out, skipped = [], 0
for lid, rec in data.items():
    ig_addr, ig_xy, _, rl_addr, _, _, tags, _, _ = rec
    tags = set(tags or [])
    t = place_type(tags)
    if not t or tags & SKIP or not ig_xy:
        skipped += 1
        continue
    x, y = round(ig_xy[0]), round(ig_xy[1])
    parts = [p.strip() for p in (ig_addr or "").split(",")]
    name = "" if not parts or parts[0].startswith("?") else parts[0]
    area = ", ".join(parts[1:3])
    real = (rl_addr or "").split(",")[0].strip()
    out.append([lid, t, region_of(x, y), x, y, name, area, real, 1 if "enterable" in tags else 0])

out.sort(key=lambda r: int(r[0][1:]))
json.dump(out, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
from collections import Counter
print(f"{len(out)} places written to {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT)//1024} KB), skipped {skipped}")
print("by type:", dict(Counter(r[1] for r in out)))
print("by region:", dict(Counter(r[2] for r in out)))
print("named:", sum(1 for r in out if r[5]))
