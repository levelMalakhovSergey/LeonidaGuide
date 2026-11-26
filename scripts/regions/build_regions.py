# Builds approximate region polygons for the Leonida map from a reverse-geocode grid
# sampled from api.gtadb.org (CC BY 4.0, https://map.gtadb.org). 800 m grid, game coords (y = north).
import json
from shapely.geometry import box
from shapely.ops import unary_union

STEP, X0, Y0 = 800, -10400, -8800
M, V, K, L, X = "Mariana", "Vice-Dale", "Kelly", "Leonard", "Lummox"
WK, VC = "Western Keys", "Vice City"
# (row j) -> list of (col i, county, locality)
G = {
 1: [(8,M,"Outer Keys"),(9,M,"Outer Keys")],
 2: [(3,M,"Goose Key"),(4,M,"Goose Key"),(5,M,"Goose Key"),(6,M,"Airward Key"),(7,M,"Airward Key"),(8,M,"Airward Key"),(9,M,"Outer Keys")],
 3: [(2,M,WK),(3,M,"Key West"),(4,M,"Goose Key"),(5,M,""),(6,M,WK),(7,M,WK),(8,M,WK),(9,M,"Key Lento"),(10,M,"Outer Keys")],
 4: [(3,M,WK),(4,M,WK),(5,M,WK),(6,M,WK),(7,M,WK),(8,M,"Inner Keys"),(9,M,"Inner Keys"),(10,M,"Key Lento"),(11,M,"Outer Keys")],
 5: [(3,M,WK),(4,M,WK),(5,M,WK),(6,M,WK),(7,M,WK),(8,M,"Grassrivers"),(9,M,"Grassrivers"),(10,M,""),(11,M,"East Key")],
 6: [(4,M,WK),(5,M,WK),(6,M,WK),(7,M,"Grassrivers"),(8,M,"Grassrivers"),(9,M,"Grassrivers"),(10,V,"Hamlet"),(11,V,"Peregrine Bay")],
 7: [(4,M,WK),(5,M,WK),(6,M,WK),(7,M,"Watson Bay"),(8,M,""),(9,V,"Hamlet"),(10,V,"Hamlet"),(11,V,"Peregrine Bay"),(12,V,"Peregrine Bay"),(13,M,"Stiltsville")],
 8: [(5,M,"Bobcat Key"),(6,M,"Watson Bay"),(7,M,"West Coast"),(8,M,""),(10,V,"Bluegrass"),(11,V,VC),(12,V,VC),(13,V,"Catalan Key")],
 9: [(5,M,"Bobcat Key"),(6,M,"West Coast"),(7,M,"West Coast"),(8,M,"Goliath"),(9,M,""),(10,V,VC),(11,V,VC),(12,V,VC),(13,V,"Catalan Key"),(14,V,"Gloriana Key"),(15,V,"Dalton Island")],
 10: [(3,M,"Belpoint"),(4,M,"Bobcat Key"),(5,M,""),(6,M,"Goliath"),(7,M,"Goliath"),(8,M,"Goliath"),(9,V,VC),(10,V,""),(11,V,VC),(12,V,VC),(13,V,VC),(14,V,VC),(15,V,VC)],
 11: [(2,M,"Belpoint"),(3,M,"Belpoint"),(4,M,"Capri"),(5,M,"Capri"),(6,M,"Capri"),(7,V,"VCIA West"),(8,V,"VCIA West"),(9,V,VC),(10,V,VC),(11,V,VC),(12,V,VC),(13,V,VC),(14,V,"Ferry Island"),(15,V,"Vice Beach")],
 12: [(2,M,"Belpoint"),(3,M,"Belpoint"),(4,M,"Capri"),(5,K,"Raceway"),(6,K,"Buckskin"),(7,K,"Buckskin"),(8,K,"Buckskin"),(9,K,"Buckskin"),(10,V,VC),(11,V,VC),(12,V,VC),(13,V,"Rialto Islands"),(14,V,"Flagler Island"),(15,V,"Vice Beach")],
 13: [(2,K,"Sandbars"),(3,K,"Sandbars"),(4,K,"Raceway"),(5,K,"Raceway"),(6,K,"South Gellhorn Hills"),(7,K,"Emerald Springs"),(8,K,"Emerald Springs"),(9,K,"Emerald Springs"),(10,L,"Landfill"),(11,L,"Riverside"),(12,V,""),(13,V,"Picnic Islands"),(14,V,"Rialto Islands"),(15,V,"Vice Beach")],
 14: [(1,K,"Sandbars"),(2,K,"Sandbars"),(3,K,"Sandbars"),(4,K,"Raceway"),(5,K,"Raceway"),(6,K,"Raceway"),(7,K,"Emerald Springs"),(8,K,"Emerald Springs"),(9,K,"South Ambrosia"),(10,L,"Landfill"),(11,L,"Landfill"),(12,L,"Belville"),(13,V,VC),(14,V,"Vice Beach"),(15,V,"Vice Beach")],
 15: [(2,K,"Sandbars"),(3,K,"Sandbars"),(4,K,"Port Gellhorn"),(5,K,"Port Gellhorn"),(6,K,"North Gellhorn Hills"),(7,K,"South Gellhorn Hills"),(8,K,"South Ambrosia"),(9,K,"Ambrosia"),(10,L,"East Ambrosia"),(11,L,"East Ambrosia"),(12,L,"Lakeside"),(13,L,""),(14,L,"North Beaches")],
 16: [(2,K,"Sandbars"),(3,K,"Gellhorn Bay"),(4,K,"Gellhorn Bay"),(5,K,"Port Gellhorn"),(6,K,""),(7,K,"West Ambrosia"),(8,K,"West Ambrosia"),(9,K,""),(10,L,"East Ambrosia"),(11,L,"East Ambrosia"),(12,L,"Lakeside"),(13,L,"Waning Sands"),(14,L,"North Beaches")],
 17: [(2,K,"Gellhorn Bay"),(3,K,"Port Gellhorn"),(4,K,"Port PGH"),(5,K,"Gellhorn Bay"),(6,K,"Mount Mountain"),(7,K,"Mount Mountain"),(8,K,""),(9,K,"North Ambrosia"),(10,L,""),(11,L,""),(12,L,"Hillside"),(13,L,"Waning Sands")],
 18: [(3,X,"Barrier Islands"),(4,X,"Barrier Islands"),(5,K,"Gellhorn Bay"),(6,K,"Mount Waffles"),(7,K,"Mount Waffles"),(8,K,"Mount Mountain"),(9,K,"Ambrosia Hills"),(10,L,"North Shores"),(11,L,"Leonida Zoo"),(12,L,"Hillside"),(13,L,"Anastasia")],
 19: [(5,X,"Barrier Islands"),(6,X,"Yorktown"),(7,X,"Domed Hills"),(8,X,"Domed Hills"),(9,X,"Mount Kalaga"),(10,X,"Mount Leonida"),(11,X,"Mount Kalaga National Park"),(12,X,"St. Joseph"),(14,L,"Barrier Island")],
 20: [(5,X,"Barrier Islands"),(6,X,"Barrier Islands"),(7,X,""),(8,X,"Redhill"),(9,X,"Redhill"),(10,X,"Mount Kalaga National Park"),(11,X,"Mount Kalaga National Park"),(12,X,"St. Joseph")],
 21: [(6,X,"Barrier Islands"),(7,X,"Barrier Islands"),(8,X,"North Cape"),(9,X,"North Cape"),(10,X,"North Coast"),(11,X,"Northern Islands")],
 22: [(7,X,"Barrier Islands"),(8,X,"Barrier Islands"),(9,X,"Northern Islands"),(10,X,"Northern Islands"),(11,X,"Northern Islands")],
}
AMBROSIA = {"South Ambrosia", "Ambrosia", "West Ambrosia", "North Ambrosia", "Ambrosia Hills", "Emerald Springs", "Buckskin"}
KEYS = {"Outer Keys", "Inner Keys", "Western Keys", "Key West", "Key Lento", "Goose Key", "Airward Key", "East Key"}

def region(i, j, county, loc):
    if county == X: return "mount-kalaga"
    if county == L: return "ambrosia"
    if county == V: return "vice-city"
    if county == K:
        if loc in AMBROSIA or (loc == "" and i >= 7): return "ambrosia"
        return "port-gellhorn"
    # Mariana
    if loc == "Stiltsville": return "vice-city"
    if loc in KEYS or (loc == "" and j <= 5): return "leonida-keys"
    return "grassrivers"

cells = {}
for j, row in G.items():
    for i, county, loc in row:
        x, y = X0 + i * STEP, Y0 + j * STEP
        cells.setdefault(region(i, j, county, loc), []).append(box(x - STEP / 2, y - STEP / 2, x + STEP / 2, y + STEP / 2))

out = {}
for slug, boxes in cells.items():
    # Round the blocky cell union into an organic outline, then simplify.
    shape = unary_union(boxes).buffer(260, join_style=1).buffer(-420, join_style=1).simplify(60)
    polys = [shape] if shape.geom_type == "Polygon" else list(shape.geoms)
    polys = [p for p in polys if p.area > 200_000]
    out[slug] = [[[round(x), round(y)] for x, y in p.exterior.coords] for p in polys]
    print(slug, len(boxes), "cells ->", len(polys), "polygon(s),", sum(len(p) for p in out[slug]), "vertices")

if __name__ == "__main__": json.dump(out, open("regions.json", "w"))
