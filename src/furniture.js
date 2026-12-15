// Campus-wide things between the buildings: street furniture mapped in OpenStreetMap (furniture-data.js), then planting
// beds along blank building bases, garden planting, lamps and seats along main walks, paving borders and banners.
// Nothing here has a collider. Objects are kept off mapped paths using a 0.5 m occupancy grid.
import * as THREE from 'three';
import { worldMaterial, casts } from './shading.js';
import { Kit, SURF, area, insideRing } from './kit.js';
import { PALETTE as P } from './palette.js';
import { OSM } from './furniture-data.js';

const X0 = -320, Z0 = -360, C = 0.5, NX = 1360, NZ = 1140;            // grid covers x -320..360, z -360..210
const BUILT = 1, PATH = 2, LM = 4, OBJ = 8, TREE = 16, NOGO = 32, FLAT = 64, ENTRY = 128;
const HARD = BUILT | LM | OBJ | TREE | NOGO | ENTRY;
/** Areas other builders own: System Garden, Building 189 / amphitheatre, the court between 168, ERC and 1888. */
const OTHERS = [[-140, -270, -60, -200], [200, 20, 310, 140], [245, -5, 320, 20]];

const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

function grid() {
  const g = new Uint8Array(NX * NZ);
  const ci = (x) => Math.floor((x - X0) / C), cj = (z) => Math.floor((z - Z0) / C);
  const set = (i, j, bit) => { if (i >= 0 && j >= 0 && i < NX && j < NZ) g[j * NX + i] |= bit; };
  const api = {
    mark: (x, z, bit) => set(ci(x), cj(z), bit),
    /** OR of every cell within r of (x,z); outside the grid counts as NOGO. */
    at(x, z, r = 0) {
      if (x < X0 + 1 || z < Z0 + 1 || x > X0 + NX * C - 1 || z > Z0 + NZ * C - 1) return NOGO;
      let v = g[cj(z) * NX + ci(x)];
      for (let j = cj(z - r); j <= cj(z + r); j++) for (let i = ci(x - r); i <= ci(x + r); i++) {
        const dx = X0 + (i + 0.5) * C - x, dz = Z0 + (j + 0.5) * C - z;
        if (dx * dx + dz * dz <= r * r) v |= g[j * NX + i] || 0;
      }
      return v;
    },
    seg(a, b, r, bit) {
      const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      for (let j = cj(Math.min(a[1], b[1]) - r); j <= cj(Math.max(a[1], b[1]) + r); j++)
        for (let i = ci(Math.min(a[0], b[0]) - r); i <= ci(Math.max(a[0], b[0]) + r); i++) {
          const x = X0 + (i + 0.5) * C, z = Z0 + (j + 0.5) * C, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
          if (Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) <= r) set(i, j, bit);
        }
    },
    disc(x, z, r, bit) { api.seg([x, z], [x, z], r, bit); },
    ring(r, bit, holes = []) {
      const zs = r.map((p) => p[1]);
      for (let j = Math.max(0, cj(Math.min(...zs))); j <= Math.min(NZ - 1, cj(Math.max(...zs))); j++) {
        const z = Z0 + (j + 0.5) * C, xs = [];
        for (const q of [r, ...holes]) for (let k = 0; k < q.length; k++) {   // even-odd, so holes stay open
          const [ax, az] = q[k], [bx, bz] = q[(k + 1) % q.length];
          if ((az > z) !== (bz > z)) xs.push(ax + (bx - ax) * (z - az) / (bz - az));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let i = ci(xs[k] + C / 2); i < ci(xs[k + 1] + C / 2); i++) set(i, j, bit);
      }
    },
  };
  return api;
}

/** Mark what the landmark modules already built (so nothing is doubled or buried) and collect their lamps. */
function scanLandmarks(scene, world, G) {
  const lamps = [];
  for (const mesh of scene.children) {
    if (!mesh.name?.startsWith('lm:')) continue;
    const p = mesh.geometry.attributes.position.array, surf = mesh.geometry.attributes.surf.array;
    for (let t = 0; t < p.length; t += 9) {
      const x = (p[t] + p[t + 3] + p[t + 6]) / 3, z = (p[t + 2] + p[t + 5] + p[t + 8]) / 3;
      if (x < X0 || z < Z0 || x > X0 + NX * C || z > Z0 + NZ * C) continue;
      const g = world.ground(x, z), lo = Math.min(p[t + 1], p[t + 4], p[t + 7]) - g, hi = Math.max(p[t + 1], p[t + 4], p[t + 7]) - g;
      if (surf[t / 3] === SURF.lamp && hi < 7 && !lamps.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2)) lamps.push([x, z]);
      const bit = hi > 0.2 && lo < 2.2 ? LM : hi > -0.1 && hi <= 0.2 ? FLAT : 0;
      if (!bit) continue;
      // its outline, then its inside: a wall triangle is just a line in plan, a floor or roof one is filled
      const tri = [[p[t], p[t + 2]], [p[t + 3], p[t + 5]], [p[t + 6], p[t + 8]]];
      for (let i = 0; i < 3; i++) {
        const [ax, az] = tri[i], [cx, cz] = tri[(i + 1) % 3], n = Math.max(1, Math.ceil(Math.hypot(cx - ax, cz - az) / 0.4));
        for (let k = 0; k <= n; k++) G.mark(ax + ((cx - ax) * k) / n, az + ((cz - az) * k) / n, bit);
      }
      if (Math.abs(area(tri)) > 0.3) G.ring(tri, bit);
    }
  }
  return lamps;
}

export function buildFurniture(scene, world) {
  if (new URLSearchParams(globalThis.location?.search).has('nofurn')) return;     // for before/after comparison
  const G = grid(), ground = world.ground;
  const [bx0, bz0, bx1, bz1] = [X0, Z0, X0 + NX * C, Z0 + NZ * C];
  const near = (r) => r.some(([x, z]) => x > bx0 && x < bx1 && z > bz0 && z < bz1);

  for (const [x0, z0, x1, z1] of OTHERS) G.ring([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], NOGO);
  const buildings = world.buildings.filter((b) => near(b.r));
  for (const b of buildings) G.ring(b.r, BUILT, b.holes);
  for (const a of world.areas) if ((a.k === 'water' || a.k === 'pitch' || a.k === 'track') && near(a.r)) G.ring(a.r, NOGO);
  const roads = world.roads.filter((r) => near(r.p));
  for (const r of roads) for (let i = 0; i + 1 < r.p.length; i++) G.seg(r.p[i], r.p[i + 1], r.w / 2, PATH);
  for (const s of world.steps) if (near(s.p)) for (let i = 0; i + 1 < s.p.length; i++) G.seg(s.p[i], s.p[i + 1], s.w / 2 + 1.2, PATH | NOGO);
  // what levels.js actually builds is longer than the mapped flight: landings, ramps, retaining walls
  const plan = world.stairs || { flights: [], patches: [], walls: [] };
  const grow = (ring, r, bit) => { G.ring(ring, bit); ring.forEach((p, i) => G.seg(p, ring[(i + 1) % ring.length], r, bit)); };
  for (const q of plan.patches) if (q.fine !== false) grow(q.ring, 0.7, PATH | NOGO);
  for (const w of plan.walls) G.seg(w.a, w.b, 0.9, NOGO);
  for (const f of plan.flights) {
    if (f.mode === 'open') G.seg(f.p[0], f.p[f.p.length - 1], f.w / 2 + 1, PATH | NOGO);
    if (f.door) G.disc(f.door.at[0], f.door.at[1], 1.8, ENTRY);
  }
  /** Is the ground level enough across a footprint of radius r (no kerb, wall or terrace edge under it)? */
  const level = (x, z, r, tol = 0.22) => {
    const g = ground(x, z);
    return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => Math.abs(ground(x + dx, z + dz) - g) <= tol);
  };
  for (const [x, z] of world.trees) if (x > bx0 && x < bx1 && z > bz0 && z < bz1) G.disc(x, z, 0.6, TREE);
  const lmLamps = scanLandmarks(scene, world, G);
  // trees the aerial imagery shows but the map lacks; createTrees (called after this) draws them like all the others
  for (const [x, z] of OSM.canopy) {
    if (G.at(x, z, 0.9) & (BUILT | PATH | LM | NOGO)) continue;
    world.trees.push([x, z]); G.disc(x, z, 0.6, TREE);
  }
  // the generic front doors (same rule as world.js: middle of the longest wall with clear ground)
  for (const b of buildings) {
    const sign = area(b.r) > 0 ? 1 : -1;
    const edges = b.r.map(([ax, az], i) => { const [cx, cz] = b.r[(i + 1) % b.r.length]; return { ax, az, cx, cz, L: Math.hypot(cx - ax, cz - az) }; })
      .filter((e) => e.L > 5).sort((p, q) => q.L - p.L);
    for (const e of edges) {
      const nx = ((e.cz - e.az) / e.L) * sign, nz = (-(e.cx - e.ax) / e.L) * sign, x = (e.ax + e.cx) / 2, z = (e.az + e.cz) / 2;
      if (buildings.some((o) => o !== b && insideRing(x + nx * 2.5, z + nz * 2.5, o.r))) continue;
      G.seg([x, z], [x + nx * 3, z + nz * 3], 2.1, ENTRY);
      break;
    }
  }

  // ---------- geometry ----------
  const chunks = new Map();
  const kitAt = (x, z, flat = false) => {
    const k = Math.floor(x / 250) + ',' + Math.floor(z / 250) + (flat ? 'f' : '');
    if (!chunks.has(k)) chunks.set(k, new Kit());
    return chunks.get(k);
  };
  /** A local frame standing on the ground at (x,z): +z of the object faces `yaw` (0 = south). */
  function frame(x, z, yaw) {
    const kit = kitAt(x, z), y = ground(x, z), c = Math.cos(yaw), s = Math.sin(yaw);
    const at = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c];
    return {
      kit, y, at,
      box(u, v, w, sx, sy, sz, color, surf = 0) { const p = at(u, v, w); kit.box(p[0], p[1], p[2], sx, sy, sz, color, { rot: yaw, surf }); },
      cyl(u, v, w, r, h, color, o = {}) { const p = at(u, v, w); kit.cylinder(p[0], p[1], p[2], r, h, color, { seg: 6, ...o }); },
      beam(a, b, t, color) { kit.beam(at(...a), at(...b), t, color); },
    };
  }
  const nearestPath = (x, z, max = 14) => {
    let best = null;
    for (const r of roads) for (let i = 0; i + 1 < r.p.length; i++) {
      const [ax, az] = r.p[i], [cx, cz] = r.p[i + 1], dx = cx - ax, dz = cz - az, L = Math.hypot(dx, dz);
      if (!L || Math.min(ax, cx) - max > x || Math.max(ax, cx) + max < x || Math.min(az, cz) - max > z || Math.max(az, cz) + max < z) continue;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))), px = ax + dx * u, pz = az + dz * u;
      const d = Math.hypot(x - px, z - pz);
      if (d < max && (!best || d - r.w / 2 < best.edge)) best = { d, edge: d - r.w / 2, px, pz, tx: dx / L, tz: dz / L, w: r.w };
    }
    return best;
  };
  /** A clear spot of radius r at or near (x,z), off every path: returns {x,z,face,along} or null. */
  function settle(x, z, r, reach = 3) {
    const n = nearestPath(x, z);
    for (let k = 0; k <= reach * 2; k++) {
      let px = x, pz = z;
      if (k) {
        const d = 0.5 * Math.ceil(k / 1), a = hash(x, z) * 7;
        if (n) {   // step away from the path first
          let ox = x - n.px, oz = z - n.pz, L = Math.hypot(ox, oz);
          if (L < 0.05) { ox = -n.tz; oz = n.tx; L = 1; }
          px = x + (ox / L) * d; pz = z + (oz / L) * d;
        } else { px = x + Math.cos(a) * d; pz = z + Math.sin(a) * d; }
      }
      if (!(G.at(px, pz, r) & (HARD | PATH)) && level(px, pz, r)) {
        const m = nearestPath(px, pz);
        const face = m && m.d > 0.05 ? Math.atan2(m.px - px, m.pz - pz) : hash(px, pz) * 6.28;
        return { x: px, z: pz, face, along: m ? Math.atan2(-m.tz, m.tx) : face };
      }
    }
    return null;
  }

  // ---------- objects ----------
  const WOOD = [0x8a5a34, 0x9a6a3c, 0x7c5232], STEEL = 0x8f8c8a, IRON = P.iron;
  const benches = [], bins = [], lamps = [...lmLamps];
  function bench(x, z, yaw, back = true) {
    const f = frame(x, z, yaw), wood = WOOD[(hash(x, z) * 3) | 0];
    for (const w of [-0.13, 0.1]) f.box(0, 0.44, w, 1.8, 0.05, 0.19, wood);
    for (const u of [-0.75, 0.75]) f.box(u, -0.1, -0.02, 0.07, 0.54, 0.44, IRON);
    if (back) {
      for (const u of [-0.75, 0.75]) f.box(u, 0.44, -0.26, 0.06, 0.45, 0.06, IRON);
      f.box(0, 0.62, -0.25, 1.8, 0.24, 0.05, wood);
    }
    benches.push([x, z]); G.disc(x, z, 1.0, OBJ);
  }
  function bike(f, u, colour) {
    const wheel = new THREE.TorusGeometry(0.31, 0.028, 3, 10);
    for (const w of [-0.5, 0.5]) f.kit.add(wheel, 0x231f20, 0,
      new THREE.Matrix4().makeRotationY(f.yaw + Math.PI / 2).setPosition(...f.at(u, 0.34, w)));
    wheel.dispose();
    for (const [a, b] of [[[u, .34, -.5], [u, .72, -.18]], [[u, .34, -.5], [u, .36, -.02]], [[u, .36, -.02], [u, .74, -.2]],
      [[u, .72, -.18], [u, .76, .32]], [[u, .36, -.02], [u, .76, .32]], [[u, .34, .5], [u, .94, .3]]]) f.beam(a, b, 0.035, colour);
    f.box(u, 0.76, -0.22, 0.09, 0.05, 0.24, 0x2c1d14); f.box(u, 0.93, 0.31, 0.46, 0.035, 0.035, 0x231f20);
  }
  function rack(x, z, yaw, hoops) {
    const f = frame(x, z, yaw); f.yaw = yaw;
    for (let i = 0; i < hoops; i++) {
      const u = (i - (hoops - 1) / 2) * 0.85;
      for (const w of [-0.34, 0.34]) f.box(u, -0.05, w, 0.05, 0.85, 0.05, STEEL);
      f.box(u, 0.78, 0, 0.055, 0.055, 0.73, STEEL);
      if (hash(x + i, z) < 0.3) bike(f, u + 0.14, [0x8c2b20, 0x26344f, 0x2f4a3c, 0x3a3638, 0xc7781f, 0x7a7d84][(hash(z + i, x) * 6) | 0]);
      const p = f.at(u, 0, 0); G.disc(p[0], p[2], 0.55, OBJ);
    }
  }
  function bin(x, z, recycle) {
    const f = frame(x, z, 0);
    f.cyl(0, -0.05, 0, 0.27, 1.0, 0x4a4648, { seg: 8 });
    f.cyl(0, 0.95, 0, 0.31, 0.1, recycle ? 0xd0a52c : 0x7a2a22, { seg: 8 });
    bins.push([x, z]); G.disc(x, z, 0.4, OBJ);
  }
  function lamp(x, z, banner = 0, yaw = 0) {
    const f = frame(x, z, yaw);
    f.cyl(0, -0.1, 0, 0.13, 0.5, IRON, { rTop: 0.09 });
    f.cyl(0, 0.4, 0, 0.065, 3.2, IRON, { open: true, rTop: 0.05 });
    f.kit.add(new THREE.IcosahedronGeometry(0.22, 0), 0xffe2ae, SURF.lamp, new THREE.Matrix4().makeTranslation(...f.at(0, 3.78, 0)));
    f.cyl(0, 3.93, 0, 0.22, 0.16, IRON, { rTop: 0.02 });
    if (banner) {
      for (const v of [2.0, 3.35]) f.box(0.34, v, 0, 0.66, 0.035, 0.035, IRON);
      f.box(0.38, 2.04, 0, 0.52, 1.3, 0.025, banner);
      f.box(0.38, 2.95, 0, 0.53, 0.14, 0.03, 0xe8dcc0);
    }
    lamps.push([x, z]); G.disc(x, z, 0.35, OBJ);
  }
  function board(x, z, yaw) {
    const f = frame(x, z, yaw);
    for (const u of [-0.5, 0.5]) f.box(u, -0.05, 0, 0.08, 1.95, 0.08, IRON);
    f.box(0, 0.75, 0, 0.94, 1.15, 0.07, 0x10245c);
    f.box(0, 0.86, 0, 0.78, 0.72, 0.085, 0xd8ccae);
    G.disc(x, z, 0.6, OBJ);
  }
  function fountain(x, z, yaw) {
    const f = frame(x, z, yaw);
    f.box(0, -0.05, 0, 0.2, 1.0, 0.2, STEEL); f.box(0, 0.92, 0.1, 0.34, 0.09, 0.36, 0xb4b0aa); f.box(0, 1.0, -0.05, 0.05, 0.14, 0.05, IRON);
    G.disc(x, z, 0.35, OBJ);
  }
  function picnic(x, z, yaw) {
    const f = frame(x, z, yaw);
    f.box(0, 0.72, 0, 1.7, 0.06, 0.8, WOOD[1]);
    for (const w of [-0.68, 0.68]) f.box(0, 0.43, w, 1.7, 0.05, 0.26, WOOD[0]);
    for (const u of [-0.6, 0.6]) { f.box(u, -0.05, 0, 0.08, 0.78, 0.5, IRON); f.box(u, 0.36, 0, 0.07, 0.07, 1.6, IRON); }
    G.disc(x, z, 1.1, OBJ);
  }
  const post = (x, z, h = 0.9, r = 0.08) => { const f = frame(x, z, 0); f.cyl(0, -0.05, 0, r, h, 0x45424a); f.cyl(0, h - 0.05, 0, r * 1.2, 0.06, STEEL); };

  // ---------- 1. mapped furniture ----------
  for (const [x, z, back] of OSM.benches) { const s = settle(x, z, 0.8); if (s) bench(s.x, s.z, s.face, !!back); }
  for (const [x, z, cap] of OSM.bikes) {
    let hoops = Math.max(2, Math.min(7, Math.round(cap / 2))), s = null;
    for (; hoops >= 2 && !s; hoops--) {
      const t = settle(x, z, 0.6, 4);
      if (!t) break;
      const c = Math.cos(t.along), sn = Math.sin(t.along), half = ((hoops - 1) * 0.85) / 2;
      if ([-half, -half / 2, half / 2, half].every((u) => !(G.at(t.x + u * c, t.z - u * sn, 0.6) & (HARD | PATH)))) { s = t; rack(s.x, s.z, s.along, hoops); }
    }
  }
  for (const [x, z, rec] of OSM.bins) { const s = settle(x, z, 0.4); if (s) bin(s.x, s.z, rec); }
  for (const [x, z] of OSM.water) { const s = settle(x, z, 0.35); if (s) fountain(s.x, s.z, s.face); }
  for (const [x, z] of OSM.boards) { const s = settle(x, z, 0.65); if (s) board(s.x, s.z, s.face); }
  for (const [x, z] of OSM.picnic) { const s = settle(x, z, 1.1, 4); if (s) picnic(s.x, s.z, s.along); }
  for (const [x, z] of OSM.bbq) { const s = settle(x, z, 0.6); if (s) { const f = frame(s.x, s.z, s.face); f.box(0, -0.05, 0, 1.0, 0.92, 0.6, STEEL); f.box(0, 0.87, 0, 0.8, 0.04, 0.44, IRON); G.disc(s.x, s.z, 0.7, OBJ); } }
  for (const [x, z] of OSM.repair) { const s = settle(x, z, 0.3); if (s) { const f = frame(s.x, s.z, s.face); f.box(0, -0.05, 0, 0.16, 1.35, 0.16, 0xc0492b); f.box(0, 1.15, 0.12, 0.5, 0.05, 0.05, IRON); G.disc(s.x, s.z, 0.35, OBJ); } }
  for (const [x, z] of OSM.lamps) { const s = settle(x, z, 0.3); if (s && !lamps.some((q) => Math.hypot(q[0] - s.x, q[1] - s.z) < 5)) lamp(s.x, s.z); }
  // bollards belong in the paths: keep their mapped positions
  for (const [x, z] of OSM.bollards) if (!(G.at(x, z, 0.2) & HARD) && level(x, z, 0.2)) post(x, z);
  for (const [x, z] of OSM.art) {
    const s = settle(x, z, 0.7);
    if (!s) continue;
    const f = frame(s.x, s.z, s.face);
    f.box(0, -0.1, 0, 0.9, 1.0, 0.9, P.bluestone); f.box(0, 0.9, 0, 1.0, 0.08, 1.0, P.sandstoneLight);
    f.beam([-0.15, 0.95, 0], [0.1, 2.0, 0.05], 0.22, 0x55705f); f.beam([0.1, 2.0, 0.05], [-0.05, 2.5, 0], 0.16, 0x55705f);
    f.beam([0.05, 1.8, 0.05], [0.55, 2.1, 0.1], 0.09, 0x55705f);
    G.disc(s.x, s.z, 0.8, OBJ);
  }
  // cafe seating: tables, chairs and some market umbrellas inside each mapped area
  for (const ring of OSM.seating) {
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
    let n = 0;
    for (let x = Math.min(...xs) + 0.9; x < Math.max(...xs); x += 2.4) for (let z = Math.min(...zs) + 0.9; z < Math.max(...zs); z += 2.4) {
      if (n >= 14 || !insideRing(x, z, ring) || G.at(x, z, 0.9) & HARD || !level(x, z, 0.9)) continue;
      const f = frame(x, z, hash(x, z) * 6.28);
      f.cyl(0, -0.05, 0, 0.035, 0.76, IRON, { open: true }); f.cyl(0, 0.71, 0, 0.4, 0.04, STEEL, { seg: 8 });
      for (const w of [-0.65, 0.65]) { f.box(0, 0.42, w, 0.42, 0.05, 0.42, WOOD[0]); f.box(0, 0.47, w * 1.3, 0.42, 0.42, 0.04, WOOD[0]); f.box(0, -0.05, w, 0.34, 0.47, 0.04, IRON); }
      if (n % 2 === 0) { f.cyl(0, 0.75, 0, 0.025, 1.7, STEEL, { open: true }); f.cyl(0, 2.15, 0, 1.15, 0.42, [0x7a2a22, 0xe8dcc0, 0x2f4a3c][(hash(z, x) * 3) | 0], { seg: 8, rTop: 0.03, open: true }); }
      G.disc(x, z, 1.0, OBJ); n++;
    }
  }
  // fences and low walls; pieces that would cross a path are left out
  const run = (line, step, fn) => {
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, az] = line[i], [cx, cz] = line[i + 1], L = Math.hypot(cx - ax, cz - az), n = Math.ceil(L / step);
      for (let k = 0; k < n; k++) {
        const a = [ax + ((cx - ax) * k) / n, az + ((cz - az) * k) / n], b = [ax + ((cx - ax) * (k + 1)) / n, az + ((cz - az) * (k + 1)) / n];
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (![a, m, b].some((p) => G.at(p[0], p[1], 0.3) & (PATH | BUILT | LM | NOGO)) && level(m[0], m[1], L / n / 2, 0.45)) fn(a, b, m, L / n);
      }
    }
  };
  for (const line of OSM.fences) run(line, 2.2, (a, b, m) => {
    const kit = kitAt(m[0], m[1]), ya = ground(a[0], a[1]), yb = ground(b[0], b[1]);
    kit.box(a[0], ya - 0.1, a[1], 0.08, 1.2, 0.08, IRON);
    for (const h of [0.45, 1.0]) kit.beam([a[0], ya + h, a[1]], [b[0], yb + h, b[1]], 0.05, IRON);
    G.disc(m[0], m[1], 1.0, OBJ);
  });
  for (const line of OSM.walls) run(line, 2.5, (a, b, m, L) => {
    const kit = kitAt(m[0], m[1]), rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), y = ground(m[0], m[1]);
    kit.box(m[0], y - 0.3, m[1], L + 0.02, 1.05, 0.34, P.bluestone, { rot, surf: SURF.stone });
    kit.box(m[0], y + 0.75, m[1], L + 0.04, 0.1, 0.44, P.sandstoneLight, { rot });
    G.seg(a, b, 0.3, OBJ);
  });

  // ---------- 2. lamps, banners and seats along the main walks ----------
  const walks = roads.filter((r) => r.k === 'pedestrian' || (r.k === 'footway' && r.p.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - r.p[i - 1][0], p[1] - r.p[i - 1][1]) : 0), 0) > 60));
  walks.sort((a, b) => (b.k === 'pedestrian') - (a.k === 'pedestrian'));
  const inCore = (x, z) => x > -270 && x < 340 && z > -320 && z < 130;
  let count = 0;
  for (const r of walks) {
    let d = 7;
    for (let i = 0; i + 1 < r.p.length; i++) {
      const [ax, az] = r.p[i], [cx, cz] = r.p[i + 1], L = Math.hypot(cx - ax, cz - az);
      for (; d < L; d += 19) {
        const tx = (cx - ax) / L, tz = (cz - az) / L, side = count % 2 ? 1 : -1, off = r.w / 2 + 0.65;
        const x = ax + tx * d - tz * off * side, z = az + tz * d + tx * off * side;
        if (!inCore(x, z) || G.at(x, z, 0.45) & (HARD | PATH) || !level(x, z, 0.45) || lamps.some((q) => Math.hypot(q[0] - x, q[1] - z) < 15)) continue;
        count++;
        const toPath = Math.atan2(tz * side, -tx * side);      // banner arm points away from the path
        lamp(x, z, r.k === 'pedestrian' && count % 2 === 0 ? [0x10245c, 0x7a2a22, 0xc7781f][(count >> 1) % 3] : 0, toPath + Math.PI / 2);
        if (count % 3 === 0 && !benches.some((q) => Math.hypot(q[0] - x, q[1] - z) < 18)) {
          const bx = x + tx * 2.6, bz = z + tz * 2.6;
          if (!(G.at(bx, bz, 1.0) & (HARD | PATH)) && level(bx, bz, 1.0)) {
            bench(bx, bz, Math.atan2(tz * side, -tx * side));
            const gx = bx + tx * 1.5, gz = bz + tz * 1.5;
            if (!(G.at(gx, gz, 0.35) & (HARD | PATH)) && level(gx, gz, 0.35)) bin(gx, gz, count % 2);
          }
        }
      }
      d -= L;
    }
  }

  // ---------- 3. planting ----------
  const SHRUB = [0x5f6b32, 0x6f7a3a, 0x4d5a30, 0x767a40, 0x8a7a34, 0x9c4a26, 0x7d2f22, 0xb8862c];
  const ico = new THREE.IcosahedronGeometry(1, 0);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  /** A shrub: a small shaded core inside a ragged shell of leaf triangles (36 triangles). */
  function shrub(x, z, r, colour) {
    const kit = kitAt(x, z), y = ground(x, z), cy = y + r * 0.6, base = new THREE.Color(colour);
    M.compose(V.set(x, y + r * 0.45, z), Q.setFromEuler(E.set(hash(x, z) * 0.6, hash(z, x) * 7, 0)), S.set(r * 0.62, r * 0.55, r * 0.62));
    kit.add(ico, base.clone().multiplyScalar(0.72), 0, M);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996 + hash(x, i) * 0.8, h = 1 - ((i + 0.5) / 16) * 1.5, w = Math.sqrt(Math.max(0, 1 - h * h));
      const n = new THREE.Vector3(Math.cos(a) * w, h, Math.sin(a) * w), t = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), u = n.clone().cross(t);
      const k = r * (0.78 + hash(i, z) * 0.35), c = new THREE.Vector3(x + n.x * k, cy + n.y * k * 0.8, z + n.z * k), l = r * 0.42;
      kit.tri(c.clone().addScaledVector(t, l), c.clone().addScaledVector(t, -l), c.clone().addScaledVector(u, l * 1.5).addScaledVector(n, l * 0.6),
        base.clone().multiplyScalar(0.85 + hash(z, i) * 0.4).getHex(), 0, n.add(new THREE.Vector3(0, 0.6, 0)).normalize());
    }
  }
  const BLADE = [0x8d8a46, 0xa89350, 0x6e7a3c, 0x9a6a30, 0xb89a58];
  function tuft(x, z, h, colour) {
    const kit = kitAt(x, z), y = ground(x, z) - 0.02, v = (a, b, c) => new THREE.Vector3(a, b, c);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + hash(x, z) * 6, c = Math.cos(a), s = Math.sin(a), lean = h * (0.35 + hash(z, x + i) * 0.45);
      kit.tri(v(x - s * 0.07, y, z + c * 0.07), v(x + s * 0.07, y, z - c * 0.07), v(x + c * lean, y + h * (0.7 + hash(x + i, z) * 0.45), z + s * lean), colour);
    }
  }
  const groundQuad = (a, b, c, d, lift, colour) => {
    const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    if (Math.abs(ground(mid[0], mid[1]) - (ground(a[0], a[1]) + ground(c[0], c[1])) / 2) > 0.04) return;
    if (Math.abs(ground(mid[0], mid[1]) - (ground(b[0], b[1]) + ground(d[0], d[1])) / 2) > 0.04) return;
    const v = (p) => new THREE.Vector3(p[0], ground(p[0], p[1]) + lift, p[1]);
    kitAt(a[0], a[1], true).quad(v(a), v(b), v(c), v(d), colour, 0, new THREE.Vector3(0, 1, 0));
  };
  // which buildings did a landmark module rebuild? (its mesh runs along their outline)
  const rebuilt = (b) => {
    let n = 0, hit = 0;
    b.r.forEach(([ax, az], i) => {
      const [cx, cz] = b.r[(i + 1) % b.r.length];
      for (let t = 0.2; t < 1; t += 0.3) { n++; if (G.at(ax + (cx - ax) * t, az + (cz - az) * t, 0.8) & LM) hit++; }
    });
    return hit > n * 0.4;
  };
  for (const b of buildings) {
    const big = Math.abs(area(b.r)) > 250 && (b.kind === 'university' || b.ref || /college|library|school|centre|building/i.test(b.name || ''));
    if (!big || rebuilt(b)) continue;
    for (const [ring, flip] of [[b.r, 1], ...(b.holes || []).map((h) => [h, -1])]) ring.forEach(([ax, az], e) => {
      const sign = (area(ring) > 0 ? 1 : -1) * flip;
      const [cx, cz] = ring[(e + 1) % ring.length], L = Math.hypot(cx - ax, cz - az);
      if (L < 3.2 || !inCore(ax, az)) return;
      const ux = (cx - ax) / L, uz = (cz - az) / L, nx = uz * sign, nz = -ux * sign, style = hash(ax, az + e);
      if (style < 0.08) return;
      const depth = L > 14 && style > 0.5 ? 1.35 : 1.0;
      const at = (u, o) => [ax + ux * u + nx * o, az + uz * u + nz * o];
      let start = null, last = null;
      const flush = () => {
        if (start === null || last - start < 1.5) { start = null; return; }
        for (let u = start; u < last - 0.01; u += 3) {
          const w = Math.min(u + 3, last);
          groundQuad(at(u, 0.08), at(w, 0.08), at(w, depth), at(u, depth), 0.06, 0x5a4232);
          const m = at((u + w) / 2, depth + 0.07);
          if (!level(m[0], m[1], (w - u) / 2, 0.2)) continue;   // the edging is a straight bar
          kitAt(m[0], m[1]).box(m[0], ground(m[0], m[1]) - 0.1, m[1], w - u, 0.24, 0.14, P.bluestone, { rot: Math.atan2(-uz, ux) });
        }
        for (let u = start + 0.45, k = 0; u < last - 0.3; u += 0.95, k++) {
          const [x, z] = at(u, depth * (0.45 + hash(u, e) * 0.2)), h = hash(x, z);
          const grasses = style > 0.68 || (style > 0.4 && k % 3 === 2);
          if (grasses) tuft(x, z, 0.5 + h * 0.3, BLADE[(hash(ax, e) * BLADE.length) | 0]);
          else shrub(x, z, 0.34 + h * 0.2, SHRUB[(hash(ax + Math.floor(k / 3), e) * SHRUB.length) | 0]);
          if (!grasses && depth > 1.2 && k % 2 === 0) { const p = at(u + 0.45, depth - 0.3); tuft(p[0], p[1], 0.35, BLADE[1]); }
          G.disc(x, z, 0.5, OBJ);
        }
        start = null;
      };
      for (let u = 0.6; u <= L - 0.6; u += 0.6) {
        const ok = [0.45, depth - 0.1].every((o) => { const p = at(u, o); return !(G.at(p[0], p[1], 0.25) & (PATH | LM | NOGO | OBJ | ENTRY | BUILT | TREE)) && level(p[0], p[1], 0.4); });
        if (ok) { if (start === null) start = u; last = u; } else flush();
      }
      flush();
    });
  }
  // mapped gardens (OSM leisure=garden): strappy grasses and low shrubs in drifts
  let planted = 0;
  for (const a of world.areas) {
    if (a.k !== 'garden' || !near(a.r)) continue;
    const xs = a.r.map((p) => p[0]), zs = a.r.map((p) => p[1]);
    for (let x0 = Math.min(...xs) + 0.6; x0 < Math.max(...xs); x0 += 2.3) for (let z0 = Math.min(...zs) + 0.6; z0 < Math.max(...zs); z0 += 2.3) {
      const x = x0 + (hash(x0, z0) - 0.5) * 1.8, z = z0 + (hash(z0, x0) - 0.5) * 1.8;
      if (planted > 1500 || !inCore(x, z) || !insideRing(x, z, a.r) || G.at(x, z, 0.6) & (HARD | PATH | FLAT) || !level(x, z, 0.5, 0.3)) continue;
      const patch = hash(Math.round(x / 6), Math.round(z / 6));
      if (patch < 0.28) continue;
      if (patch < 0.62) tuft(x, z, 0.45 + hash(x, 3) * 0.35, BLADE[(patch * 23) % BLADE.length | 0]);
      else shrub(x, z, 0.4 + hash(z, 5) * 0.35, SHRUB[(patch * 41) % SHRUB.length | 0]);
      planted++;
    }
  }

  // ---------- 4. paving borders ----------
  const otherPath = (x, z, own) => roads.some((r) => r !== own && r.p.some((p, i) => {
    if (!i) return false;
    const [ax, az] = r.p[i - 1], dx = p[0] - ax, dz = p[1] - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - dx * u, z - az - dz * u) < r.w / 2 + 0.06;
  }));
  const soft = world.areas.filter((a) => a.k === 'grass' || a.k === 'garden' || a.k === 'wood');
  for (const r of roads) {
    if (!(r.k === 'footway' || r.k === 'pedestrian' || r.k === 'path')) continue;
    for (let i = 0; i + 1 < r.p.length; i++) {
      const [ax, az] = r.p[i], [cx, cz] = r.p[i + 1], L = Math.hypot(cx - ax, cz - az), n = Math.ceil(L / 3.2);
      if (L < 0.5) continue;
      const tx = (cx - ax) / L, tz = (cz - az) / L;
      for (let k = 0; k < n; k++) for (const side of [-1, 1]) {
        const at = (u, o) => [ax + tx * u - tz * o * side, az + tz * u + tx * o * side];
        const u0 = (L * k) / n, u1 = (L * (k + 1)) / n, o = r.w / 2, mid = at((u0 + u1) / 2, o - 0.1);
        if (!inCore(mid[0], mid[1]) || G.at(mid[0], mid[1], 0.2) & (BUILT | LM | FLAT | NOGO) || otherPath(mid[0], mid[1], r)) continue;
        const out = at((u0 + u1) / 2, o + 0.5);              // edging belongs where a path meets planting, not across paving
        if (!soft.some((a) => insideRing(out[0], out[1], a.r))) continue;
        groundQuad(at(u0, o - 0.14), at(u1, o - 0.14), at(u1, o + 0.03), at(u0, o + 0.03), 0.05, (k + i) % 2 ? 0x9a897a : 0xa59382);
      }
    }
  }
  ico.dispose();

  let tris = 0;
  for (const [key, kit] of chunks) {
    if (!kit.triangles) continue;
    tris += kit.triangles;
    const mesh = new THREE.Mesh(kit.build(), worldMaterial);
    mesh.name = 'furniture:' + key;
    scene.add(key.endsWith('f') ? mesh : casts(mesh));
  }
  world.furniture = { tris: Math.round(tris), benches: benches.length, bins: bins.length, lamps: lamps.length - lmLamps.length };
}
