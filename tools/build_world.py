"""Bake data/osm/*.json + data/dem/*.png into data/world.json and data/height.bin (local metres, +x east, +z south)."""
import json, math, random
import numpy as np
from PIL import Image

LAT0, LON0 = -37.79871, 144.96020                      # South Lawn
S, W, N, E = -37.8050, 144.9525, -37.7915, 144.9665    # core bounds
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110574
def proj(lat, lon): return ((lon - LON0) * KX, -(lat - LAT0) * KZ)

elements = json.load(open('data/osm/map.json'))['elements'] + json.load(open('data/osm/rel.json'))['elements']
ix = {}
for e in elements:
    k = (e['type'], e['id'])
    if k not in ix or ('tags' in e and 'tags' not in ix[k]): ix[k] = e
nodes = {i: proj(e['lat'], e['lon']) for (t, i), e in ix.items() if t == 'node'}
ways = {i: e for (t, i), e in ix.items() if t == 'way'}
rels = {i: e for (t, i), e in ix.items() if t == 'relation'}
def pts(w): return [nodes[n] for n in w['nodes'] if n in nodes]

# ---------- terrain ----------
ZT = 14
def tile_px(lat, lon):
    n = 2 ** ZT
    return ((lon + 180) / 360 * n, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n)
_tiles = {}
def tile(x, y):
    if (x, y) not in _tiles:
        a = np.asarray(Image.open(f'data/dem/{ZT}_{x}_{y}.png').convert('RGB'), dtype=np.float64)
        _tiles[(x, y)] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return _tiles[(x, y)]
def dem_raw(x, z):
    """Bilinear sample of the tile mosaic at local metres (arrays)."""
    tx, ty = tile_px(LAT0 - z / KZ, LON0 + x / KX)
    gx, gy = tx * 256 - 0.5, ty * 256 - 0.5
    out = np.zeros_like(gx)
    for dx in (0, 1):
        for dy in (0, 1):
            ix_, iy_ = np.floor(gx).astype(int) + dx, np.floor(gy).astype(int) + dy
            w = (1 - np.abs(gx - ix_)) * (1 - np.abs(gy - iy_))
            v = np.zeros_like(gx)
            for k in set(zip((ix_ // 256).ravel().tolist(), (iy_ // 256).ravel().tolist())):
                m = (ix_ // 256 == k[0]) & (iy_ // 256 == k[1])
                v[m] = tile(*k)[iy_[m] % 256, ix_[m] % 256]
            out += w * v
    return out
def smooth(a, sigma):
    r = int(3 * sigma); k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * sigma ** 2)); k /= k.sum()
    for ax in (0, 1):
        pad = [(r, r) if i == ax else (0, 0) for i in range(2)]
        p = np.pad(a, pad, mode='edge')
        a = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), ax, p)
    return a
def strip(a, step, window=110):
    """Morphological opening: removes building and canopy bumps narrower than `window` metres from the surface model."""
    r = max(1, int(window / step / 2))
    for fn in (np.min, np.max):
        for ax in (0, 1):
            pad = [(r, r) if i == ax else (0, 0) for i in range(2)]
            a = fn(np.lib.stride_tricks.sliding_window_view(np.pad(a, pad, mode='edge'), 2 * r + 1, axis=ax), axis=-1)
    return a
def grid(x0, z0, x1, z1, step, sigma_m):
    nx, nz = int(math.ceil((x1 - x0) / step)) + 1, int(math.ceil((z1 - z0) / step)) + 1
    X, Z = np.meshgrid(x0 + np.arange(nx) * step, z0 + np.arange(nz) * step)
    return {'x0': x0, 'z0': z0, 'step': step, 'nx': nx, 'nz': nz}, smooth(strip(dem_raw(X, Z), step), sigma_m / step)
(cx0, cz0), (cx1, cz1) = proj(N, W), proj(S, E)
core_meta, core = grid(cx0, cz0, cx1, cz1, 4.0, 24)    # smoothed hard: the source is a ~30 m surface model
outer_meta, outer = grid(-2000, -2000, 2000, 2000, 25.0, 40)
def ground(x, z, m=core_meta, a=core):
    fx = min(max((x - m['x0']) / m['step'], 0), m['nx'] - 1.001); fz = min(max((z - m['z0']) / m['step'], 0), m['nz'] - 1.001)
    i, j = int(fx), int(fz); u, v = fx - i, fz - j
    return (a[j, i] * (1 - u) + a[j, i + 1] * u) * (1 - v) + (a[j + 1, i] * (1 - u) + a[j + 1, i + 1] * u) * v
y0 = ground(0, 0); core -= y0; outer -= y0
np.concatenate([core.ravel(), outer.ravel()]).astype('<f4').tofile('data/height.bin')

# ---------- geometry helpers ----------
def area(r): return 0.5 * sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r)))
def dp(p, eps):
    if len(p) < 3: return p
    (ax, az), (bx, bz) = p[0], p[-1]; L = math.hypot(bx - ax, bz - az)
    def d(q): return abs((bx - ax) * (az - q[1]) - (ax - q[0]) * (bz - az)) / L if L > 1e-6 else math.hypot(q[0] - ax, q[1] - az)
    i = max(range(1, len(p) - 1), key=lambda i: d(p[i]))
    return dp(p[:i + 1], eps)[:-1] + dp(p[i:], eps) if d(p[i]) > eps else [p[0], p[-1]]
def ring(p, eps):
    if len(p) > 1 and p[0] == p[-1]: p = p[:-1]
    if len(p) < 3: return None
    far = max(range(len(p)), key=lambda i: math.dist(p[i], p[0]))
    r = dp(p[:far + 1], eps)[:-1] + dp(p[far:] + [p[0]], eps)[:-1]
    if len(r) < 3: return None
    if area(r) < 0: r.reverse()                          # positive area in (x, z)
    return [[round(x, 2), round(z, 2)] for x, z in r]
def stitch(ids):
    segs = [list(ways[i]['nodes']) for i in ids if i in ways]; out = []
    while segs:
        cur = segs.pop()
        while cur[0] != cur[-1]:
            for k, s in enumerate(segs):
                if s[0] == cur[-1]: cur += s[1:]
                elif s[-1] == cur[-1]: cur += s[::-1][1:]
                elif s[-1] == cur[0]: cur = s[:-1] + cur
                elif s[0] == cur[0]: cur = s[::-1][:-1] + cur
                else: continue
                segs.pop(k); break
            else: break
        out.append([nodes[n] for n in cur if n in nodes])
    return out
def inside(x, z, r):
    c = False
    for i in range(len(r)):
        ax, az = r[i]; bx, bz = r[i - 1]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c
def num(s):
    try: return float(str(s).split()[0].replace('m', '').split(';')[0])
    except (ValueError, IndexError): return None
def in_core(r): return any(cx0 <= x <= cx1 and cz0 <= z <= cz1 for x, z in r)

# ---------- buildings ----------
random.seed(7)
def height(t, a):
    h, lv = num(t.get('height', '')), num(t.get('building:levels', ''))
    if h and (not lv or h >= lv * 2.6): return h
    if lv: return lv * (3.6 if t.get('building') == 'university' else 3.1) + 1.2
    kind = t.get('building')
    if kind in ('house', 'terrace', 'residential', 'detached', 'yes') and a < 250: return random.uniform(5.5, 8)
    if kind in ('shed', 'garage', 'kiosk', 'hut', 'carport'): return 3.5
    return min(8 + math.sqrt(a) / 6, 19)
buildings, used = [], set()
def add_building(key, t, outers, inners):
    if t.get('building') in ('roof', 'construction', 'no') or t.get('location') == 'underground' or (num(t.get('layer', '0')) or 0) < 0: return
    for n, o in enumerate(outers):
        r = ring(o, 0.4)
        if not r or abs(area(r)) < 12 or not in_core(r): continue
        holes = [h for h in (ring(i, 0.4) for i in inners) if h and abs(area(h)) > 20 and inside(h[0][0], h[0][1], r)]
        g = sorted(ground(x, z) for x, z in r)
        b = {'id': key if n == 0 else f'{key}.{n}', 'r': r, 'h': round(height(t, abs(area(r))), 1),
             'y': round(float(g[len(g) // 2]), 2), 'y0': round(float(g[0]), 2), 'kind': t.get('building', 'yes')}
        if holes: b['holes'] = holes
        for src, dst in (('name', 'name'), ('roof:shape', 'roof'), ('building:colour', 'colour'), ('building:material', 'material'), ('ref:unimelb', 'ref')):
            if src in t: b[dst] = t[src]
        buildings.append(b)
for i, e in rels.items():
    t = e.get('tags', {})
    if 'building' in t and t.get('type') == 'multipolygon':
        outer_ids = [m['ref'] for m in e['members'] if m['type'] == 'way' and m['role'] != 'inner']
        inner_ids = [m['ref'] for m in e['members'] if m['type'] == 'way' and m['role'] == 'inner']
        add_building(f'r{i}', t, stitch(outer_ids), stitch(inner_ids))
        used.update(outer_ids)
for i, w in ways.items():
    t = w.get('tags', {})
    if 'building' in t and i not in used: add_building(f'w{i}', t, [pts(w)], [])

# ---------- roads, paths, land cover ----------
ROAD_W = {'primary': 14, 'secondary': 12, 'tertiary': 10, 'residential': 7, 'unclassified': 7, 'service': 4.5, 'living_street': 6,
          'pedestrian': 5, 'footway': 2.2, 'path': 2, 'cycleway': 2.5, 'steps': 2.5, 'corridor': 0, 'track': 3}
roads = []
for i, w in ways.items():
    t = w.get('tags', {}); k = t.get('highway')
    if k not in ROAD_W or not ROAD_W[k] or t.get('tunnel') == 'yes' or t.get('indoor') == 'yes' or (num(t.get('layer', '0')) or 0) != 0: continue
    p = dp(pts(w), 0.4)
    if len(p) < 2 or not in_core(p): continue
    roads.append({'p': [[round(x, 2), round(z, 2)] for x, z in p], 'w': num(t.get('width', '')) or ROAD_W[k], 'k': k, 's': t.get('surface', '')})
# stairways, kept separately so they can be modelled as treads (styles and levels: src/stairs.js, src/levels.js)
# Buildings whose flights get sandstone or brick cheek walls (the look of the heritage buildings in photos).
STONE_B = ('r15584008', 'w22952361', 'r17943810', 'w6497755', 'w1151933132', 'w23716941')
BRICK_B = ('w23766711', 'w23766470', 'w1262053939', 'w448595287', 'w23023971')
# Per-way decisions (OSM way id): flights that cannot be made to make sense, and special structures.
STAIR_FIX = {
    113112482: {'mode': 'omit'},    # McCoy: mapped inside the footprint (an upper-level stair)
    1158406559: {'mode': 'omit'},   # inside the Electrical Engineering footprint
    1200032336: {'mode': 'omit'},   # 29 steps to the Student Pavilion's upper floor, on flat forecourt
    177480151: {'mode': 'omit'},    # 26 steps in 4 m up to the David Caro over-bridge (bridge not modelled here)
    **{i: {'mode': 'omit'} for i in (1306136929, 1306136932, 1306136934, 1306136947, 1306136949, 1306136953, 1306136955)},  # Old Geology well: drawn by that landmark
    1154705755: {'mode': 'well'},   # 19 steps down into the car park
    1196295524: {'mode': 'open'},   # metal stair on the side of 757 Swanston Street
    293944930: {'n': 4}, 368385913: {'n': 3},    # no step_count mapped
    # checked against Google Street View
    1112643433: {'tread': 'brick', 'side': 'brick', 'rail': False},                 # Wilson Ave: all brick, no handrails
    1149336781: {'tread': 'brick', 'side': 'brick', 'rail': False, 'w': 6},          # Redmond Barry: broad red brick entrance flights
    1149336782: {'tread': 'brick', 'side': 'brick', 'rail': False, 'w': 6},
    32653445: {'tread': 'bluestone', 'side': 'brick', 'w': 1.6},                     # behind Wilson Hall: a narrow dark stair
    1112643435: {'mode': 'open', 'solid': True, 'w': 2.4},                           # Wilson Ave: concrete stair to the first floor
    439088663: {'mode': 'open', 'solid': True, 'w': 1.8},                            # tall stair to a door in the red brick wing
}
def clearance(p):
    """Widest flight (m) that fits between the building walls beside the line p."""
    best = 9.0
    for (ax, az), (bx, bz) in zip(p, p[1:]):
        L = math.dist((ax, az), (bx, bz)) or 1; nx, nz = -(bz - az) / L, (bx - ax) / L
        for t in (0.3, 0.5, 0.7):
            x, z = ax + (bx - ax) * t, az + (bz - az) * t
            for side in (-1, 1):
                for k in range(3, 26):
                    d = k * 0.1
                    if any(inside(x + nx * side * d, z + nz * side * d, b['r']) for b in buildings): best = min(best, 2 * d - 0.3); break
    return best
def near_ids(p, ids, m=14):
    mx, mz = p[len(p) // 2]; ex, ez = (p[0][0] + p[-1][0]) / 2, (p[0][1] + p[-1][1]) / 2
    for b in buildings:
        if b['id'].split('.')[0] not in ids: continue
        for (ax, az), (bx, bz) in zip(b['r'], b['r'][1:] + b['r'][:1]):
            u = max(0, min(1, ((ex - ax) * (bx - ax) + (ez - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 + 1e-9)))
            if math.hypot(ex - ax - u * (bx - ax), ez - az - u * (bz - az)) < m: return True
    return False
raw = []
for i, w in ways.items():
    t = w.get('tags', {})
    if t.get('highway') != 'steps' or t.get('tunnel') == 'yes' or t.get('indoor') == 'yes' or t.get('conveying'): continue
    if (num(t.get('layer', '0')) or 0) < 0 or (num(t.get('level', '0')) or 0) < 0: continue
    p = dp(pts(w), 0.3)
    if len(p) < 2 or not in_core(p): continue
    up = {'up': 1, 'down': -1}.get(t.get('incline'), 0)
    raw.append({'id': i, 'p': p, 't': t, 'up': up, 'n': int(num(t.get('step_count', '')) or 0)})
# join flights mapped in two pieces (end to start, same climb)
for a in list(raw):
    for b in list(raw):
        if a is not b and a in raw and b in raw and a['up'] == b['up'] != 0 and math.dist(a['p'][-1], b['p'][0]) < 0.05:
            a['p'] = a['p'] + b['p'][1:]; a['n'] += b['n']; raw.remove(b)
steps = []
for q in raw:
    t, p, fix = q['t'], q['p'], STAIR_FIX.get(q['id'], {})
    surface = t.get('surface', '')
    tread = {'concrete': 'concrete', 'wood': 'timber', 'metal': 'metal', 'asphalt': 'asphalt', 'tiles': 'brick'}.get(surface, 'paver')
    heritage, brick = near_ids(p, STONE_B), near_ids(p, BRICK_B)
    side = 'sandstone' if heritage else 'brick' if brick else 'concrete' if tread in ('concrete', 'asphalt', 'timber') else 'bluestone'
    if heritage and tread == 'paver' or brick and tread == 'paver': tread = 'bluestone'
    if tread == 'paver' and (near_ids(p, ('w22871271',), 25) or near_ids(p, ('w301866004', 'w23716941'), 20)): tread, side = 'precast', 'concrete'
    tread, side = fix.get('tread', tread), fix.get('side', side)
    width = fix.get('w') or num(t.get('width', ''))
    if not width:
        width = {'bluestone': 3.0, 'paver': 3.0, 'precast': 2.8, 'concrete': 2.2, 'asphalt': 2.2, 'brick': 2.0, 'timber': 1.8, 'metal': 1.2}[tread]
        width = max(1.2, min(width, clearance(p)))
    n = fix.get('n', q['n'])
    rail = {'yes': True, 'no': False}.get(t.get('handrail'))
    rail = fix.get('rail', rail)
    steps.append({'id': q['id'], 'p': [[round(x, 2), round(z, 2)] for x, z in p], 'w': round(width, 2), 'n': n,
                  'up': q['up'], 'rail': rail if rail is not None else n >= 5, 'surface': surface, 'tread': tread, 'side': side,
                  **{k: fix[k] for k in ('mode', 'solid') if k in fix}})
def cover(t):
    if t.get('natural') == 'water' or t.get('amenity') == 'fountain' or t.get('leisure') == 'swimming_pool': return 'water'
    if t.get('leisure') == 'pitch': return 'pitch'
    if t.get('leisure') == 'track': return 'track'
    if t.get('leisure') == 'garden': return 'garden'
    if t.get('leisure') == 'park' or t.get('landuse') in ('grass', 'recreation_ground', 'village_green', 'meadow') or t.get('natural') == 'grassland': return 'grass'
    if t.get('natural') in ('wood', 'scrub', 'heath') or t.get('landuse') == 'forest': return 'wood'
    if t.get('area') == 'yes' and t.get('highway') in ('pedestrian', 'footway'): return 'paving'
    if t.get('amenity') == 'parking' and t.get('parking', 'surface') == 'surface': return 'parking'
    return None
areas = []
def add_area(t, outers):
    k = cover(t)
    if not k or (num(t.get('layer', '0')) or 0) < 0: return
    for o in outers:
        r = ring(o, 0.8)
        if r and in_core(r):
            a = {'k': k, 'r': r}
            if 'name' in t: a['name'] = t['name']
            areas.append(a)
for i, w in ways.items():
    if len(w['nodes']) > 3 and w['nodes'][0] == w['nodes'][-1]: add_area(w.get('tags', {}), [pts(w)])
for i, e in rels.items():
    t = e.get('tags', {})
    if t.get('type') == 'multipolygon': add_area(t, stitch([m['ref'] for m in e['members'] if m['type'] == 'way' and m['role'] != 'inner']))
areas.sort(key=lambda a: -abs(area(a['r'])))

# ---------- trees (mapped, plus rows, plus scatter in woods and parks) ----------
trees = [nodes[i] for i in nodes if ix[('node', i)].get('tags', {}).get('natural') == 'tree']
for w in ways.values():
    if w.get('tags', {}).get('natural') == 'tree_row':
        p = pts(w)
        for a, b in zip(p, p[1:]):
            L = math.dist(a, b)
            trees += [(a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L) for s in np.arange(0, L, 9)]
def near_built(x, z):
    if any(inside(x, z, b['r']) for b in near_b.get((int(x // 100), int(z // 100)), [])): return True
    for r in roads:
        for (ax, az), (bx, bz) in zip(r['p'], r['p'][1:]):
            if min(ax, bx) - 6 > x or max(ax, bx) + 6 < x or min(az, bz) - 6 > z or max(az, bz) + 6 < z: continue
            u = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 + 1e-9)))
            if math.hypot(x - ax - u * (bx - ax), z - az - u * (bz - az)) < r['w'] / 2 + 1.5: return True
    return False
near_b = {}
for b in buildings:
    xs, zs = [p[0] for p in b['r']], [p[1] for p in b['r']]
    for i in range(int(min(xs) // 100), int(max(xs) // 100) + 1):
        for j in range(int(min(zs) // 100), int(max(zs) // 100) + 1): near_b.setdefault((i, j), []).append(b)
for a in areas:
    if a['k'] not in ('wood', 'grass') or a.get('name') == 'South Lawn' or any(q['k'] in ('pitch', 'track') and inside(*q['r'][0], a['r']) for q in areas): continue
    xs, zs = [p[0] for p in a['r']], [p[1] for p in a['r']]
    want = int(abs(area(a['r'])) / (90 if a['k'] == 'wood' else 650))
    for _ in range(want * 3):
        if want <= 0: break
        x, z = random.uniform(min(xs), max(xs)), random.uniform(min(zs), max(zs))
        if inside(x, z, a['r']) and not near_built(x, z) and all(math.hypot(x - tx, z - tz) > 5 for tx, tz in trees):
            trees.append((x, z)); want -= 1
# avenue the map lacks: both sides of the walk between Arts West and Old Arts
for (ax, az), (bx, bz) in (((-32.6, -143), (-35.1, -126.8)), ((-35.1, -126.8), (-45.6, -67.9)), ((-45.6, -67.9), (-48.4, -44))):
    L = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / L, (bz - az) / L
    for s in np.arange(2.0, L, 8.5):
        for side in (-3.9, 3.9):
            x, z = ax + ux * s - uz * side, az + uz * s + ux * side
            if not any(inside(x + dx, z + dz, b['r']) for b in buildings for dx, dz in ((0, 0), (1.5, 0), (-1.5, 0), (0, 1.5), (0, -1.5))):
                trees.append((x, z))
trees = [[round(x, 1), round(z, 1)] for x, z in trees if cx0 <= x <= cx1 and cz0 <= z <= cz1]

world = {'origin': [LAT0, LON0], 'bounds': [round(v, 1) for v in (cx0, cz0, cx1, cz1)], 'core': core_meta, 'outer': outer_meta,
         'buildings': buildings, 'roads': roads, 'steps': steps, 'areas': areas, 'trees': trees}
json.dump(world, open('data/world.json', 'w'), separators=(',', ':'))
print(f'{len(buildings)} buildings, {len(roads)} roads, {len(steps)} stairways, {len(areas)} areas, {len(trees)} trees; height range {core.min():.1f}..{core.max():.1f} m')
