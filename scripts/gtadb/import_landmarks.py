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

# Principle: by default our map shows only what the in-game map does NOT (landmarks & hotels with their
# real-world prototypes). "Basic" objects the game already marks — services, shops, transport, enterable
# buildings, nature — are imported too, but the site keeps them hidden until the visitor turns them on.
SKIP = {"demolished", "closed", "unconfirmed", "//may-not-exist", "construction", "//todo"}
# First matching group wins (order = priority). Output types must match PlaceType in apps/web/lib/data.ts.
TYPES = [
    ("services",  {"#guns", "#modshop", "#pay'n'spray", "#hospital", "#police", "#safehouse", "#fence"}),
    ("shops",     {"#clothes", "#hair", "#tattoo", "#electronics", "#supermarket", "#gas", "#vendor", "#food", "#bar",
                   "#cafe", "#mall", "retail", "restaurant"}),
    ("transport", {"transportation", "#bus", "#train", "#metro", "#metromover", "#airport", "#marina"}),
    ("hotels",    {"hotel"}),
    ("sights",    {"landmark", "#landmark", "#curiosity", "leisure", "public", "government", "events", "#tennis", "#racetrack"}),
    ("nature",    {"natural"}),
    ("interiors", {"enterable"}),
]

# Finer "kind" of a basic place, for a one-line description in the map popup (keys of placeKinds in
# apps/web/lib/points.ts). First match wins. "modshop" places also get their own page (/workshops/<slug>).
KINDS = [
    ("modshop", {"#modshop"}), ("paint", {"#pay'n'spray"}), ("guns", {"#guns"}), ("hospital", {"#hospital"}),
    ("police", {"#police", "#jail"}), ("safehouse", {"#safehouse"}), ("fence", {"#fence", "fence"}),
    ("clothes", {"#clothes", "#shoes"}), ("hair", {"#hair"}), ("tattoo", {"#tattoo", "#tattoos"}),
    ("electronics", {"#electronics"}), ("supermarket", {"#supermarket", "supermarket", "#liquor", "#pharmacy"}),
    ("gas", {"#gas"}), ("food", {"#food", "#fastfood", "fastfood", "restaurant", "#vendor", "#drinks"}),
    ("bar", {"#bar", "#nightclub", "#stripclub"}), ("bus", {"#bus"}), ("train", {"#train", "#metro", "#metromover"}),
    ("airport", {"#airport", "#airbase"}), ("marina", {"#marina"}),
]

def place_kind(tags):
    for k, s in KINDS:
        if s & tags:
            return k
    return ""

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
    out.append([lid, t, region_of(x, y), x, y, name, area, real, 1 if "enterable" in tags else 0, place_kind(tags)])

out.sort(key=lambda r: int(r[0][1:]))
json.dump(out, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
from collections import Counter
print(f"{len(out)} places written to {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT)//1024} KB), skipped {skipped}")
print("by type:", dict(Counter(r[1] for r in out)))
print("by region:", dict(Counter(r[2] for r in out)))
print("named:", sum(1 for r in out if r[5]))
