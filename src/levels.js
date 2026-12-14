// Cut-and-fill on top of the smoothed terrain. The elevation source flattens real terraces and sunken courts, so a
// landmark module can restate the ground inside a polygon: export `terrain({ world, ground, b })` returning patches.
// planStairs() below does the same for the mapped flights, so that each one climbs a real change of level.
import { insideRing } from './kit.js';

const CELL = 8;
/** Bucket items by the grid cells their box [x0,z0,x1,z1] touches, keeping list order. Ground is asked very often. */
function cells(items, boxOf) {
  const map = new Map(), none = [];
  for (const item of items) {
    const [x0, z0, x1, z1] = boxOf(item);
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const k = i * 8192 + j;
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(item);
      }
  }
  return (x, z) => map.get(Math.floor(x / CELL) * 8192 + Math.floor(z / CELL)) || none;
}
const bounds = (ring) => { const xs = ring.map((q) => q[0]), zs = ring.map((q) => q[1]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; };

/** Make world.ground honour patches [{ring: [[x,z]...], y: number | (x,z) => number}]. Later patches win. */
export function applyPatches(world, patches) {
  const list = patches.map((p) => {
    const xs = p.ring.map((q) => q[0]), zs = p.ring.map((q) => q[1]);
    return { ...p, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
  });
  const base = world.ground, near = cells(list, (p) => p.box);
  world.patches = [...(world.patches || []), ...list];     // a second call stacks on the first
  world.baseGround ??= base;
  world.ground = (x, z) => {
    const here = near(x, z);
    for (let i = here.length - 1; i >= 0; i--) {
      const p = here[i], [x0, z0, x1, z1] = p.box;
      if (x < x0 || x > x1 || z < z0 || z > z1 || !insideRing(x, z, p.ring)) continue;
      return typeof p.y === 'function' ? p.y(x, z) : p.y;
    }
    return base(x, z);
  };
}

/** A walkable ramp under a stair flight: from p0 at height y0 to p1 at height y1, `width` metres wide. */
export function flight(p0, p1, width, y0, y1) {
  const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz);
  const nx = (-dz / L) * (width / 2), nz = (dx / L) * (width / 2);
  return {
    ring: [[p0[0] + nx, p0[1] + nz], [p1[0] + nx, p1[1] + nz], [p1[0] - nx, p1[1] - nz], [p0[0] - nx, p0[1] - nz]],
    y: (x, z) => y0 + (y1 - y0) * Math.min(1, Math.max(0, ((x - p0[0]) * dx + (z - p0[1]) * dz) / (L * L))),
  };
}

// ---------- levels for the mapped flights ----------
const RISER = 0.16, RAMP = 5;          // metres per step; the ground runs back to natural at 1 in RAMP
// Raised ground that several flights climb to together (read off the mapped directions of their steps).
// `ring` runs through the heads of the flights; edges 0..walls-1 are retaining edges, the rest slope away.
const TERRACES = [
  { ids: [691316657, 691316658, 691316660, 691316662, 692156941, 692156943, 692156945, 692156947, 1257258118], rise: 0.48, walls: 12,
    ring: [[-38, 347], [-16, 352], [-1, 356], [9, 359], [15, 356.5], [23, 342], [33.5, 339.5], [35, 338], [37, 322], [39, 304], [42, 286], [44, 271], [46, 255], [-24, 250], [-38, 262]] },
  { ids: [1015384655, 1015384656, 1016157255, 1016157257, 1016157259, 1016157262], rise: 0.96, walls: 7,
    ring: [[261.5, 398], [257.6, 397.4], [256, 399], [255, 403], [253, 419], [252.3, 423], [253.4, 425.3], [258, 426], [270, 428], [282, 421], [285, 411], [275, 400]] },
];
const clamp01 = (t) => Math.max(0, Math.min(1, t));
/** Distance from (x,z) to the segment a-b, and the fraction along it. */
export function toSegment(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], u = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
  return [Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u), u];
}
const lengths = (p) => p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
/** Point at arc length s along a polyline. */
function pointAt(p, s) {
  const L = lengths(p);
  for (let i = 0; i < L.length; i++) {
    if (s <= L[i] || i === L.length - 1) { const t = s / (L[i] || 1); return [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]; }
    s -= L[i];
  }
}
const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
const move = (p, d, s, side = 0) => [p[0] + d[0] * s - d[1] * side, p[1] + d[1] * s + d[0] * side];
const strip = (a, b, hw) => { const d = unit(a, b); return [move(a, d, 0, hw), move(b, d, 0, hw), move(b, d, 0, -hw), move(a, d, 0, -hw)]; };

/**
 * Decide how every mapped flight is built. Returns { flights, patches, walls, colliders, clear }.
 * Call after the landmark patches are applied; flights inside those keep the levels their landmark gave them.
 * `replaced` = building ids modelled by landmarks (their doors sit at fixed heights, so ground is not raised against them).
 */
export function planStairs(world, replaced = new Set()) {
  const ground = world.ground, earlier = world.patches || [];
  const buildingsNear = cells(world.buildings, (b) => bounds(b.r));
  const buildingAt = (x, z) => buildingsNear(x, z).find((b) => insideRing(x, z, b.r));
  const roads = world.roads.filter((r) => /primary|secondary|tertiary|residential|unclassified|service/.test(r.k));
  const onRoad = (x, z) => roads.some((r) => r.p.some((q, i) => i && toSegment(x, z, r.p[i - 1], q)[0] < r.w / 2));
  const flights = [], zones = [], walls = [], colliders = [], clear = [];

  /** Free distance ahead of `from` heading `d`, for something `hw` either side. */
  const room = (from, d, hw) => {
    for (let s = 0.3; s < 16; s += 0.4) for (const k of [-1, 0, 1]) {
      const [x, z] = move(from, d, s, k * Math.max(0.3, hw - 0.6));     // walls beside are `hug`'s business
      if (buildingAt(x, z) || onRoad(x, z) || earlier.some((p) => insideRing(x, z, p.ring))) return s - 0.3;
    }
    return 16;
  };

  for (const s of world.steps || []) {
    const f = { ...s };
    if (f.mode === 'omit') continue;
    const probe = [f.p[0], f.p[f.p.length - 1], pointAt(f.p, lengths(f.p).reduce((a, c) => a + c, 0) / 2)];
    if (probe.some(([x, z]) => earlier.some((p) => insideRing(x, z, p.ring)))) { flights.push({ ...f, mode: 'classic' }); continue; }
    if (f.mode === 'well') f.p = f.p.slice(0, 2);       // one straight run down; the mapped kink at the foot is the door
    if (f.mode === 'open') { f.rise = f.n * 0.17; if (f.up < 0) f.p = [...f.p].reverse(); flights.push(f); continue; }     // drawn from the foot

    // trim the ends that are mapped inside a building, back to just outside its wall
    const total = lengths(f.p).reduce((a, c) => a + c, 0);
    let s0 = 0, s1 = total, into0 = null, into1 = null;
    while (s0 < s1) { const b = buildingAt(...pointAt(f.p, s0)); if (!b) break; into0 = b; s0 += 0.1; }
    while (s1 > s0) { const b = buildingAt(...pointAt(f.p, s1)); if (!b) break; into1 = b; s1 -= 0.1; }
    if (s1 - s0 < 0.8) continue;
    // an end that stops just short of a wall still leads to its door
    const near = (end, other) => { const d = unit(other, end); for (let k = 0.2; k < 1.3; k += 0.2) { const b = buildingAt(...move(end, d, k)); if (b) return b; } return null; };
    let p = [pointAt(f.p, s0)];
    let run = 0;
    lengths(f.p).forEach((L, i) => { run += L; if (run > s0 + 0.2 && run < s1 - 0.2) p.push(f.p[i + 1]); });
    p.push(pointAt(f.p, s1));
    into0 ||= near(p[0], p[1]); into1 ||= near(p[p.length - 1], p[p.length - 2]);
    const down = f.up < 0 || (f.up === 0 && ground(...p[0]) > ground(...p[p.length - 1]));
    if (down) { p.reverse(); [into0, into1] = [into1, into0]; }       // p now runs from the foot to the head
    const hw = f.w / 2 + 0.3;
    let L = s1 - s0, lo = p[0], hi = p[p.length - 1];
    const dLo = unit(p[1], lo), dHi = unit(p[p.length - 2], hi);
    const terrace = TERRACES.find((t) => t.ids.includes(f.id));
    const n = f.n || Math.max(2, Math.min(4, Math.round(L / 0.6)));
    const H = terrace ? terrace.rise : Math.min(n * RISER, 0.62 * L);
    const nat = ground(...hi) - ground(...lo);
    let r = 0, c = 0, roomLo = 0, roomHi = 0, door = null;

    // does a wall run alongside the flight? then keep the level change small enough not to bury or undercut it
    let hug = null;
    for (const t of [0.25, 0.5, 0.75]) for (const side of [-1, 1]) {
      const at = pointAt(p, L * t), d = unit(pointAt(p, L * Math.max(0, t - 0.1)), pointAt(p, L * Math.min(1, t + 0.1)));
      hug ||= buildingAt(...move(at, d, 0, side * (hw + 0.5)));
    }
    if (terrace) r = terrace.rise;
    else if (f.mode === 'well') c = Math.min(H, 2.9);
    else {
      const extra = H - nat;
      roomHi = into1 ? 0 : room(hi, dHi, hw); roomLo = into0 ? 0 : room(lo, dLo, hw);
      // head: up to a door on an ordinary building makes a stoop; landmark doors must not be buried
      let rMax = into1 ? (replaced.has(into1.id) ? 0.15 : 1.5) : roomHi < 1.6 ? 0.15 : Math.min(2.2, (roomHi - 1.2) / RAMP);
      let cMax = into0 ? (L > 1.2 ? 0.55 : 0) : roomLo < 1.6 ? 0 : Math.min(2.2, (roomLo - 1.2) / RAMP);
      if (hug) { rMax = Math.min(rMax, replaced.has(hug.id) ? 0.5 : 1.4); cMax = Math.min(cMax, 0.55); }
      if (extra > 0.05) {
        r = Math.min(extra <= 0.8 ? extra : extra / 2, rMax);
        c = Math.min(extra - r, cMax);
        r = Math.min(extra - c, rMax);
      }
    }
    const rise = nat + r + c;
    if (rise < 0.22) continue;                                       // nothing to climb: leave it as path
    const steps = Math.max(2, Math.min(n, Math.round(rise / RISER)));
    if (!terrace && f.mode !== 'well' && L > Math.max(2.4, steps * 0.8)) {   // lost most of its height: a short honest flight
      const short = Math.max(1.2, steps * 0.45), from = pointAt(p, L - short);
      let run = 0;
      p = [from, ...p.slice(1).filter((q, i) => { run += Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); return run > L - short + 0.2; })];
      lo = from; L = short;
    }
    const y0 = ground(...lo) - c, y1 = ground(...hi) + r;
    Object.assign(f, { p, n: steps, y0, y1, L, mode: f.mode || 'flight' });
    flights.push(f);

    // the walkable ramp under the treads
    let before = 0;
    const segs = lengths(p);
    segs.forEach((len, i) => {
      const a = p[i], b = p[i + 1], start = before;
      before += len;
      zones.push({ f, kind: 'corridor', ring: strip(a, b, hw), a, b, y: (x, z) => y0 + (y1 - y0) * clamp01((start + toSegment(x, z, a, b)[1] * len) / L), edges: [0, 2] });
    });
    if (terrace) continue;
    const landing = (from, d, off, len, end) => {
      const a = from, b = move(from, d, len);
      zones.push({ f, kind: 'landing', ring: strip(a, b, hw), off: () => off, edges: end ? [0, 1, 2] : [0, 2] });
      return b;
    };
    const ramp = (from, d, off, len) => {
      const a = from, b = move(from, d, len);
      zones.push({ f, kind: 'ramp', ring: strip(a, b, hw), off: (x, z) => off * (1 - toSegment(x, z, a, b)[1]), edges: [0, 2] });
    };
    if (r > 0.05) {
      if (into1) {                                                   // landing up against the wall
        landing(hi, dHi, r, 0.8, false);
        if (r > 0.25 && !replaced.has(into1.id)) door = { at: move(hi, dHi, 0.08), d: dHi, y: y1 };
      } else {
        const len = Math.min(1.2, roomHi), back = Math.min(Math.max(0, roomHi - len), r * RAMP);
        const e = landing(hi, dHi, r, len, back < 0.4);
        if (back >= 0.4) ramp(e, dHi, r, back);
      }
    }
    if (c > 0.05) {
      if (f.mode === 'well') { const e = landing(lo, dLo, -c, 1.4, true); door = { at: move(e, dLo, -0.26), d: dLo, y: y0 }; }
      else {
        const len = Math.min(1.2, Math.max(0.6, roomLo)), back = Math.min(Math.max(0, roomLo - len), c * RAMP);
        const e = landing(lo, dLo, -c, len, !into0 && back < 0.4);
        if (back >= 0.4) ramp(e, dLo, -c, back);
      }
    }
    f.door = door;
  }

  // terraces: flat on top, sloping away on the sides without stairs
  for (const t of TERRACES) {
    if (!flights.some((f) => t.ids.includes(f.id) && f.mode === 'flight')) continue;
    const ring = t.ring, spread = t.rise * 7;
    const off = (x, z) => {
      if (insideRing(x, z, ring)) return t.rise;
      let best = 1e9, edge = 0;
      for (let i = 0; i < ring.length; i++) { const d = toSegment(x, z, ring[i], ring[(i + 1) % ring.length])[0]; if (d < best - 1e-6) { best = d; edge = i; } }
      return edge < t.walls ? 0 : t.rise * clamp01(1 - best / spread);
    };
    const xs = ring.map((q) => q[0]), zs = ring.map((q) => q[1]);
    const x0 = Math.min(...xs) - spread, x1 = Math.max(...xs) + spread, z0 = Math.min(...zs) - spread, z1 = Math.max(...zs) + spread;
    zones.push({ f: t, kind: 'terrace', ring, outer: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], off, edges: Array.from({ length: t.walls }, (_, i) => i) });
  }

  // one height function for all of it: a flight wins over a landing, which wins over the ramps and terraces
  for (const q of zones) {
    const reach = q.outer || q.ring, xs = reach.map((v) => v[0]), zs = reach.map((v) => v[1]);
    q.reach = reach; q.box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
  }
  const zonesNear = cells(zones, (q) => q.box);
  const height = (x, z) => {
    let up = 0, dn = 0, flat = null;
    for (const q of zonesNear(x, z)) {
      const [x0, z0, x1, z1] = q.box;
      if (x < x0 || x > x1 || z < z0 || z > z1 || !insideRing(x, z, q.reach)) continue;
      if (q.kind === 'corridor') return q.y(x, z);
      const o = q.off(x, z);
      if (q.kind === 'landing') flat ??= o;
      else { up = Math.max(up, o); dn = Math.min(dn, o); }
    }
    return ground(x, z) + (flat ?? up + dn);
  };

  // walls (and their colliders) wherever an edge of all this leaves a drop
  for (const q of zones) {
    const sign = q.ring.reduce((a, v, i) => { const w = q.ring[(i + 1) % q.ring.length]; return a + v[0] * w[1] - w[0] * v[1]; }, 0) > 0 ? 1 : -1;
    for (const i of q.edges) {
      const a = q.ring[i], b = q.ring[(i + 1) % q.ring.length], d = unit(a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = d[1] * sign, nz = -d[0] * sign, count = Math.max(1, Math.ceil(L / 0.7));
      for (let k = 0; k < count; k++) {
        const u = move(a, d, (L * k) / count), v = move(a, d, (L * (k + 1)) / count), m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
        const both = ([x, z]) => [height(x - nx * 0.45, z - nz * 0.45), height(x + nx * 0.45, z + nz * 0.45)];
        const [yi, yo] = both(m);
        if (Math.abs(yi - yo) < (q.kind === 'corridor' ? 0.13 : 0.34) || buildingAt(...m)) continue;
        if (zones.some((o) => o.f !== q.f && o.kind === 'corridor' && toSegment(m[0], m[1], o.a, o.b)[0] < o.f.w / 2 + 0.5)) continue;
        // heights at both ends, sampled a touch inside the segment, so the wall follows the slope
        const [eu, ev] = [both(move(u, d, 0.04)), both(move(v, d, -0.04))];
        const w = { a: u, b: v, lo: [Math.min(...eu), Math.min(...ev)], hi: [Math.max(...eu), Math.max(...ev)], side: q.f.side || 'bluestone', end: q.kind === 'corridor' && k === 0 ? 0 : q.kind === 'corridor' && k === count - 1 ? 1 : null };
        walls.push(w);
        colliders.push({ r: strip(u, v, 0.3), top: Math.max(...w.hi) + 1 });
      }
    }
    if (q.kind === 'corridor' || q.kind === 'landing') clear.push(q.ring);
  }
  // metal stairs stand on the ground; nobody walks through them
  for (const f of flights) if (f.mode === 'open') colliders.push({ r: strip(f.p[0], f.p[f.p.length - 1], f.w / 2 + 0.1), top: ground(...f.p[0]) + f.rise + 1 });

  const patches = zones.map((q) => ({ ring: q.reach, y: height, fine: q.kind !== 'terrace' }));
  // terraces are big and smooth: the fine ground mesh is only needed along their retaining edges
  for (const w of walls) patches.push({ ring: strip(w.a, w.b, 0.35), y: height });
  return { flights, patches, walls, colliders, clear };
}
