"""Download Terrarium elevation tiles (AWS Open Data 'elevation-tiles-prod') covering the outer bounds."""
import math, os, urllib.request
Z = 14
S, W, N, E = -37.820, 144.937, -37.777, 144.983
def tile(lat, lon):
    n = 2 ** Z
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
x0, y0 = tile(N, W); x1, y1 = tile(S, E)
os.makedirs('data/dem', exist_ok=True)
for x in range(x0, x1 + 1):
    for y in range(y0, y1 + 1):
        p = f'data/dem/{Z}_{x}_{y}.png'
        if os.path.exists(p): continue
        req = urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png', headers={'User-Agent': 'campus-sim-build/0.1'})
        with urllib.request.urlopen(req, timeout=60) as r, open(p, 'wb') as f: f.write(r.read())
        print('got', p)
