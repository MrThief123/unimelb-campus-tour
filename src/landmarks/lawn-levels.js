// South Lawn stands on the roof of the 1972 car park, a level deck above Professors Walk and the walk from Grattan
// Street. This file makes that change of level and the flights that climb it, from the user's Street View photos:
//   - the broad bluestone flight down to the John Medley bridge (looking south from the top, north from the foot);
//   - the two-tier flight and side steps up from Professors Walk, with the rock garden, bins and benches in front;
//   - the stone stoop of the Old Arts west door;
//   - the zig-zag timber benches round the lawn south of Old Arts.
// Heights are read off the photos by counting steps; plan positions come from the mapped flights.
import * as THREE from 'three';
import { SURF, insideRing } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const DECK = 2.8;
const OMIT = [32296581, 32505876, 1154705764, 1154705761, 1154705759, 1154705757];
const STONE = [0x5f6068, 0x55565e, 0x686971], NOSE = 0x8b8c92, WALL = 0x5f616a, COPE = 0x85868c, STEEL = 0xc3c7ca;

const clamp = (t) => Math.max(0, Math.min(1, t));
const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
/** p moved s along d and o to d's left-hand normal (-dz, dx). */
const move = (p, d, s, o = 0) => [p[0] + d[0] * s - d[1] * o, p[1] + d[1] * s + d[0] * o];
const strip = (a, b, hw) => { const d = unit(a, b); return [move(a, d, 0, hw), move(b, d, 0, hw), move(b, d, 0, -hw), move(a, d, 0, -hw)]; };

// ---------- the flights ----------
// head = middle of the top nosing, d = downhill direction, w = width, n = risers
const SOUTH = { head: [45.45, 37.4], d: unit([45.48, 37.25], [44.17, 47.05]), w: 8.6, n: 16, tread: 0.34 };
// Street View (University Hall, Aug 2018): the flight from Professors Walk is two tiers of dark bluestone, six risers and
// then eight, with no rails; boulders stand either side.
const WEST = { head: [-19.2, -40.6], d: unit([-19, -40.22], [-29, -41.53]), w: 7.2, n: 8, tread: 0.34 };
const LANDING = 1.4, LOW_N = 6;
const WEST_LOW = { head: [-19.2 + WEST.d[0] * (8 * 0.34 + LANDING), -40.6 + WEST.d[1] * (8 * 0.34 + LANDING)], d: WEST.d, w: 7.2, n: LOW_N, tread: 0.34 };
// Left of it, wide straight steps climb north-north-east to a paved terrace, and a short flight goes on up to the lawn.
const SIDE_D = unit([0, 0], [-0.38, 0.92]);
const SIDE = { head: [-26.2 - SIDE_D[0] * 6 * 0.34, -46.6 - SIDE_D[1] * 6 * 0.34], d: SIDE_D, w: 6.6, n: 6, tread: 0.34 };
const UPPER = { head: [-19.6, -49.2], d: [-1, 0], w: 3.4, n: 4, tread: 0.34 };
const STOOP = { head: [-29.55, -126.45], d: unit([-29.04, -125.89], [-35.13, -126.75]), w: 2.0, n: 9, tread: 0.3, rise: 1.55 };
const run = (f) => f.n * f.tread;
const foot = (f) => move(f.head, f.d, run(f));

// ---------- the deck ----------
// Retaining edges, walked so that the drop is on the left of travel; they stop at each flight.
const sideOf = (f, o) => move(f.head, f.d, 0, o);
const WEST_N = sideOf(WEST, WEST.w / 2 + 0.3), WEST_S = sideOf(WEST, -WEST.w / 2 - 0.3);      // the two top corners
const hi = (a, b) => (a[1] < b[1] ? a : b), lo = (a, b) => (a[1] < b[1] ? b : a);
const SOUTH_E = sideOf(SOUTH, -SOUTH.w / 2 - 0.3), SOUTH_W = sideOf(SOUTH, SOUTH.w / 2 + 0.3);
const east = (a, b) => (a[0] > b[0] ? a : b), west = (a, b) => (a[0] > b[0] ? b : a);
const EDGES = [
  // south face: from the north-east of the south stair's head round to the west and up to the Professors Walk flight
  [[70, 38.2], [55, 37.8], east(SOUTH_E, SOUTH_W)],
  [west(SOUTH_E, SOUTH_W), [36, 37.2], [-4, 31.6], [-29.6, 28.6], [-29.6, 27.2], [-27.4, 27.2], [-27.4, 22.2], [-29, 22.2], [-26.6, 19], [-24, -8], [-27, -27], [-19.6, -36], lo(WEST_N, WEST_S)],
  [hi(WEST_N, WEST_S), [-19.6, -47.4]],
  [[-19.6, -51], [-19.6, -56]],
];
const DECK_RING = [
  ...EDGES[0], SOUTH.head, ...EDGES[1], WEST.head, ...EDGES[2], UPPER.head, ...EDGES[3], [60, -56], [74, -50], [74, 36],
];
// full height to the south and west; eases back to the natural ground northwards and eastwards
const deckY = (ground) => (x, z) => {
  const g = ground(x, z), k = clamp((z + 56) / 9) * clamp((72 - x) / 14);
  return g + Math.max(0, DECK - g) * k;
};

function levels(ground) {
  const deck = deckY(ground);
  const top = (f) => deck(...move(f.head, f.d, -0.2));
  const ramp = (f, y1, y0, back = 0.1) => ({
    ring: [move(f.head, f.d, -back, f.w / 2 + 0.3), move(f.head, f.d, run(f) + 0.2, f.w / 2 + 0.3), move(f.head, f.d, run(f) + 0.2, -f.w / 2 - 0.3), move(f.head, f.d, -back, -f.w / 2 - 0.3)],
    y: (x, z) => y1 + (y0 - y1) * clamp(((x - f.head[0]) * f.d[0] + (z - f.head[1]) * f.d[1]) / run(f)),
  });
  const south = { y1: top(SOUTH), y0: ground(...move(SOUTH.head, SOUTH.d, run(SOUTH) + 0.6)) };
  const wy1 = top(WEST), wy0 = ground(...move(WEST_LOW.head, WEST_LOW.d, run(WEST_LOW) + 0.6)), wym = wy1 - (wy1 - wy0) * WEST.n / (WEST.n + LOW_N);
  const west_ = { y1: wy1, ym: wym, y0: wy0 };
  const uy1 = deck(...move(UPPER.head, UPPER.d, -0.3)), sy0 = ground(...move(SIDE.head, SIDE.d, run(SIDE) + 0.5));
  const side = { y0: sy0, y1: Math.min(sy0 + 0.96, uy1 - 0.65), top: uy1 };
  const sg = ground(...foot(STOOP)), stoop = { y1: sg + STOOP.rise, y0: sg };
  // the terrace between the angled steps and the short upper flight
  const terrace = [move(SIDE.head, SIDE.d, 0, -SIDE.w / 2), [-19.6, -45.6], [-19.6, -56], [-30.5, -56], move(SIDE.head, SIDE.d, 0, SIDE.w / 2)];
  return { deck, ramp, south, west: west_, side, terrace, stoop };
}

let L;   // the levels, fixed from the unpatched ground before anything is built

export default {
  id: 'lawn-levels', name: 'South Lawn terraces', replaces: [],
  terrain({ world, ground }) {
    for (const s of world.steps || []) if (OMIT.includes(s.id)) s.mode = 'omit';
    L = levels(ground);
    const patches = [{ ring: DECK_RING, y: L.deck, fine: false }];
    for (const e of EDGES) for (let i = 1; i < e.length; i++) patches.push({ ring: strip(e[i - 1], e[i], 0.12), y: L.deck });
    patches.push({ ring: L.terrace, y: L.side.y1 });
    patches.push({ ring: [sideOf(WEST, WEST.w / 2), sideOf(WEST_LOW, WEST.w / 2), sideOf(WEST_LOW, -WEST.w / 2), sideOf(WEST, -WEST.w / 2)].map((q) => move(q, WEST.d, 0.01)), y: L.west.ym });
    patches.push(L.ramp(SOUTH, L.south.y1, L.south.y0), L.ramp(WEST, L.west.y1, L.west.ym), L.ramp(WEST_LOW, L.west.ym, L.west.y0),
      L.ramp(SIDE, L.side.y1, L.side.y0), L.ramp(UPPER, L.side.top, L.side.y1), L.ramp(STOOP, L.stoop.y1, L.stoop.y0, 0.75));    // with the landing at the door
    return patches;
  },

  build({ kit, world, ground }) {
    const colliders = [], clear = [];
    const V = (p, y) => new THREE.Vector3(p[0], y, p[1]);
    const UP = new THREE.Vector3(0, 1, 0);
    const rotOf = (d) => Math.atan2(-d[1], d[0]);                      // local x along d
    const box = (p, y, along, h, across, color, d, surf = SURF.plain) => kit.box(p[0], y, p[1], along, h, across, color, { rot: rotOf(d), surf });
    let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // ---------- straight flights: bluestone blocks, a pale nosing, steel rails ----------
    const flight = (f, y1, y0, { rails = [-1, 1] } = {}) => {
      const rise = (y1 - y0) / f.n;
      for (let i = 0; i < f.n; i++) {
        const top = y1 - rise * i + 0.02, s = (i + 0.5) * f.tread;
        const blocks = Math.max(1, Math.round(f.w / 1.2)), bw = f.w / blocks;
        for (let k = 0; k < blocks; k++) box(move(f.head, f.d, s, -f.w / 2 + bw * (k + 0.5)), y0 - 0.4, f.tread + 0.01, top - y0 + 0.4, bw - 0.015, STONE[(i * 2 + k) % 3], f.d, SURF.stone);
        box(move(f.head, f.d, (i + 1) * f.tread - 0.03), top - 0.03, 0.07, 0.045, f.w, NOSE, f.d);
      }
      for (const side of rails) {
        const at = (s, h) => { const p = move(f.head, f.d, s, side * (f.w / 2 - 0.12)); return [p[0], y1 + (y0 - y1) * clamp(s / run(f)) + h, p[1]]; };
        kit.beam(at(-0.35, 0.98), at(0, 0.98), 0.055, STEEL);
        kit.beam(at(0, 0.98), at(run(f), 0.98), 0.055, STEEL);
        kit.beam(at(run(f), 0.98), at(run(f) + 0.3, 0.98), 0.055, STEEL);
        const posts = Math.max(1, Math.round(run(f) / 1.8));
        for (let k = 0; k <= posts; k++) { const [x, y, z] = at((run(f) * k) / posts, -0.05); kit.box(x, y, z, 0.06, 1.05, 0.06, STEEL); }
      }
      clear.push(strip(move(f.head, f.d, -1.2), move(f.head, f.d, run(f) + 1.2), f.w / 2 + 0.8));
    };
    /** Cheek wall beside a flight, sloping with it; `h` above the treads. */
    const cheek = (f, side, y1, y0, h, t = 0.45) => {
      const o = side * (f.w / 2 + t / 2), a = move(f.head, f.d, -0.15, o), b = move(f.head, f.d, run(f) + 0.1, o);
      slope(a, b, t, Math.min(y0, ground(...a)) - 0.5, Math.min(y0, ground(...b)) - 0.5, y1 + h, y0 + h, WALL, SURF.stone);
      slope(a, b, t + 0.08, y1 + h, y0 + h, y1 + h + 0.09, y0 + h + 0.09, COPE);
      colliders.push({ r: strip(a, b, t / 2), top: y1 + h + 0.6 });
    };
    /** A wall from a to b, `t` thick, with its own foot and top heights at each end. */
    function slope(a, b, t, fa, fb, ta, tb, color, surf = SURF.plain) {
      const d = unit(a, b), al = move(a, d, 0, t / 2), ar = move(a, d, 0, -t / 2), bl = move(b, d, 0, t / 2), br = move(b, d, 0, -t / 2);
      const n = new THREE.Vector3(-d[1], 0, d[0]), dv = new THREE.Vector3(d[0], 0, d[1]);
      kit.quad(V(al, fa), V(bl, fb), V(bl, tb), V(al, ta), color, surf, n);
      kit.quad(V(ar, fa), V(br, fb), V(br, tb), V(ar, ta), color, surf, n.clone().negate());
      kit.quad(V(al, ta), V(bl, tb), V(br, tb), V(ar, ta), color, surf, UP);
      kit.quad(V(al, fa), V(ar, fa), V(ar, ta), V(al, ta), color, surf, dv.clone().negate());
      kit.quad(V(bl, fb), V(br, fb), V(br, tb), V(bl, tb), color, surf, dv);
    }

    flight(SOUTH, L.south.y1, L.south.y0);
    flight(WEST, L.west.y1, L.west.ym, { rails: [] });
    flight(WEST_LOW, L.west.ym, L.west.y0, { rails: [] });
    flight(SIDE, L.side.y1, L.side.y0, { rails: [] });
    flight(UPPER, L.side.top, L.side.y1, { rails: [] });
    for (const side of [-1, 1]) cheek(SOUTH, side, L.south.y1, L.south.y0, 0.32);
    // the landing between the two tiers
    for (let k = 0; k < 6; k++) box(move(WEST.head, WEST.d, run(WEST) + LANDING / 2, -WEST.w / 2 + 1.2 * (k + 0.5)), L.west.y0 - 0.4, LANDING + 0.02, L.west.ym - L.west.y0 + 0.415, 1.18, STONE[k % 3], WEST.d, SURF.stone);

    // ---------- retaining walls round the deck, with a railing where the drop is real ----------
    for (const e of EDGES) {
      for (let i = 1; i < e.length; i++) {
        const a = e[i - 1], b = e[i], d = unit(a, b), len = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(len / 1.6));
        for (let j = 0; j < k; j++) {
          const u = move(a, d, (len * j) / k), v = move(a, d, (len * (j + 1)) / k);
          // the drop is whichever side is lower
          const sides = (p) => [ground(...move(p, d, 0, 0.8)), ground(...move(p, d, 0, -0.8)), L.deck(...p)];
          const su = sides(u), sv = sides(v), fu = Math.min(...su), fv = Math.min(...sv), tu = su[2], tv = sv[2];
          if (Math.max(tu - fu, tv - fv) < 0.2) continue;
          slope(u, v, 0.95, fu - 0.5, fv - 0.5, tu + 0.12, tv + 0.12, WALL, SURF.stone);
          slope(u, v, 1.05, tu + 0.12, tv + 0.12, tu + 0.22, tv + 0.22, COPE);
          colliders.push({ r: strip(u, v, 0.5), top: Math.max(tu, tv) + 1.2 });
          if (Math.max(tu - fu, tv - fv) > 0.8) {
            for (let q = 0; q < 4; q++) { const t = q / 4, p = move(u, d, (len / k) * t); kit.box(p[0], tu + (tv - tu) * t + 0.22, p[1], 0.05, 0.9, 0.05, P.iron); }
            for (const h of [1.14, 0.7]) kit.beam([u[0], tu + h, u[1]], [v[0], tv + h, v[1]], 0.05, P.iron);
          }
        }
      }
    }

    // ---------- furniture of the south stair: twin globe lamps, help phone, ferns, the peppercorn ----------
    const globes = (p, y) => {
      kit.cylinder(p[0], y - 0.1, p[1], 0.07, 3.5, 0x2e3436, { seg: 6 });
      kit.box(p[0], y + 3.2, p[1], 0.9, 0.07, 0.07, 0x2e3436);
      for (const o of [-0.45, 0.45]) kit.add(new THREE.IcosahedronGeometry(0.21, 1), 0xfff1d8, SURF.lamp, new THREE.Matrix4().makeTranslation(p[0] + o, y + 3.46, p[1]));
      colliders.push({ r: [[p[0] - 0.15, p[1] - 0.15], [p[0] + 0.15, p[1] - 0.15], [p[0] + 0.15, p[1] + 0.15], [p[0] - 0.15, p[1] + 0.15]], top: y + 3.5 });
    };
    for (const side of [-1, 1]) {
      const p = move(SOUTH.head, SOUTH.d, -0.6, side * (SOUTH.w / 2 + 0.9));
      globes(p, ground(...p));
    }
    const fern = (x, z, r) => {
      const y = ground(x, z);
      kit.cylinder(x, y - 0.05, z, r * 0.12, r * 0.9, 0x5a4330, { seg: 5 });
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + rnd(), tip = new THREE.Vector3(x + Math.cos(a) * r, y + r * (0.45 + rnd() * 0.3), z + Math.sin(a) * r);
        const c = new THREE.Vector3(x, y + r * 0.95, z), s = new THREE.Vector3(-Math.sin(a) * r * 0.2, 0, Math.cos(a) * r * 0.2);
        const mid = c.clone().lerp(tip, 0.55).add(new THREE.Vector3(0, r * 0.28, 0));
        kit.tri(c, mid.clone().add(s), mid.clone().sub(s), [0x55692f, 0x667a34][i % 2], SURF.plain, UP);
        kit.tri(mid.clone().add(s), tip, mid.clone().sub(s), [0x55692f, 0x667a34][i % 2], SURF.plain, UP);
      }
    };
    for (const side of [-1, 1]) for (let s = 0.6; s < run(SOUTH) + 0.5; s += 1.25) {
      const p = move(SOUTH.head, SOUTH.d, s, side * (SOUTH.w / 2 + 1.4 + rnd() * 0.5));
      fern(p[0], p[1], 0.8 + rnd() * 0.4);
    }
    {
      const p = move(SOUTH.head, SOUTH.d, -3.2, -SOUTH.w / 2 - 0.9), y = ground(...p);          // blue help phone, east side
      kit.box(p[0], y - 0.05, p[1], 0.46, 2.3, 0.34, 0x1f4ea8);
      kit.box(p[0] - 0.24, y + 1.35, p[1], 0.03, 0.34, 0.24, 0xb08d46);
      kit.box(p[0] - 0.24, y + 1.9, p[1], 0.03, 0.22, 0.28, 0xf2efe6);
      colliders.push({ r: strip([p[0] - 0.25, p[1]], [p[0] + 0.25, p[1]], 0.2), top: y + 2.3 });
      world.trees.push([50.6, 34.2]);
    }

    // ---------- the garden at the foot of the Professors Walk flight ----------
    const ROCK = [0x9a9288, 0x8a8278, 0xa49c90];
    const rock = (x, z, r) => {
      const g = new THREE.DodecahedronGeometry(1, 0), y = ground(x, z);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + r * 0.28, z), new THREE.Quaternion().setFromAxisAngle(UP, rnd() * 6), new THREE.Vector3(r, r * 0.55, r * 0.75));
      kit.add(g, ROCK[(rnd() * 3) | 0], SURF.plain, m); g.dispose();
    };
    const tuft = (x, z, r, color) => {
      const y = ground(x, z);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4 + rnd(), e = new THREE.Vector3(-Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05);
        const c = new THREE.Vector3(x + Math.cos(a) * 0.08, y, z + Math.sin(a) * 0.08), t = new THREE.Vector3(x + Math.cos(a) * r, y + r * (0.8 + rnd() * 0.7), z + Math.sin(a) * r);
        kit.tri(c.clone().add(e), c.clone().sub(e), t, color, SURF.plain, UP);
      }
    };
    const mulch = (ring) => {
      const c = ring.reduce((a, q) => [a[0] + q[0] / ring.length, a[1] + q[1] / ring.length], [0, 0]);
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length], lerp = (p, t) => [c[0] + (p[0] - c[0]) * t, c[1] + (p[1] - c[1]) * t];
        for (let k = 0; k < 3; k++) {
          const q = [lerp(a, k / 3), lerp(b, k / 3), lerp(b, (k + 1) / 3), lerp(a, (k + 1) / 3)];
          kit.quad(...q.map((p) => V(p, ground(...p) + 0.07)), 0x6b4a34, SURF.plain, UP);
        }
      }
      clear.push(ring);
    };
    const NORTH_BED = [[-43, -46.5], [-35, -46], [-31.5, -48.5], [-31.5, -55], [-37, -57], [-44, -55]];
    mulch(NORTH_BED);
    for (const [x, z, r] of [[-37.5, -47.4, 0.75], [-35.4, -48.2, 0.6], [-33.2, -47.3, 0.45], [-33, -49.5, 0.35], [-38.8, -49.5, 0.4]]) rock(x, z, r);
    // the rockery between the two sets of steps, and boulders down the far side of the main flight
    for (let i = 0; i < 16; i++) rock(-23.6 + rnd() * 3.4, -46.4 + rnd() * 1.6 - (i % 5 === 0 ? 0.8 : 0), 0.3 + rnd() * 0.35);
    for (let s = 0.3; s < 6.2; s += 0.8) { const p = move(WEST.head, WEST.d, s, -WEST.w / 2 - 0.45 - rnd() * 0.3); rock(p[0], p[1], 0.35 + rnd() * 0.3); }
    colliders.push({ r: [[-23.6, -46.4], [-20, -46.2], [-20, -45], [-23.6, -44.9]], top: L.side.top + 0.6 });
    for (let i = 0; i < 46; i++) {
      const x = -43 + rnd() * 11, z = -55 + rnd() * 8;
      if (insideRing(x, z, NORTH_BED)) tuft(x, z, 0.35 + rnd() * 0.35, [0x6f8a45, 0x82975a, 0x5c7438][i % 3]);
    }
    for (const t of [[-39, -53.5], [-32.5, -54], [-41, -49]]) world.trees.push([...t]);
    world.trees.push([-21.8, -46.8]);                                                 // the tree in the rockery

    const bench = (p, d, len = 1.9, back = true) => {             // d = along the seat
      const y = ground(...p);
      for (const o of [-0.16, 0, 0.16]) box(move(p, d, 0, o), y + 0.44, len, 0.05, 0.13, 0x6f665a, d);
      if (back) box(move(p, d, 0, 0.3), y + 0.68, len, 0.16, 0.05, 0x6f665a, d);
      for (const s of [-len / 2 + 0.2, len / 2 - 0.2]) { box(move(p, d, s), y - 0.05, 0.08, 0.5, 0.4, 0x34383a, d); if (back) box(move(p, d, s, 0.3), y + 0.4, 0.07, 0.45, 0.06, 0x34383a, d); }
      colliders.push({ r: strip(move(p, d, -len / 2), move(p, d, len / 2), 0.3), top: y + 0.7 });
    };
    bench([-32.8, -46.2], unit([0, 0], [1, -0.4]));
    bench([-33, -33.6], [1, 0]);
    // the station of four bins beside the path: recycling, two steel cabinets, landfill
    [[0x3f4a45, 0xd9b21f], [0xb9bbbd, 0xd9b21f], [0xb9bbbd, 0xb03a2e], [0x3f4a45, 0xb03a2e]].forEach(([body, lid], i) => {
      const p = [-31.4 + i * 0.82, -35.7], y = ground(...p);
      kit.box(p[0], y - 0.05, p[1], 0.7, 1.15, 0.68, body);
      kit.box(p[0], y + 1.1, p[1], 0.74, 0.09, 0.72, lid);
      kit.box(p[0], y + 0.55, p[1] - 0.35, 0.42, 0.32, 0.02, i % 2 ? 0xe8e4da : lid);
    });
    colliders.push({ r: [[-31.8, -36.1], [-28.5, -36.1], [-28.5, -35.3], [-31.8, -35.3]], top: ground(-30, -35.7) + 1.2 });
    for (let i = 0; i < 14; i++) { const x = -33 + rnd() * 8, z = -33.5 + rnd() * 3; tuft(x, z, 0.6, 0x55692f); }

    // ---------- zig-zag benches round the lawn south of Old Arts, junipers behind ----------
    const ZIG = [[25, -38], [21.5, -41.2], [22.6, -44.6], [18.6, -47], [19.4, -50.4], [14.5, -52], [9, -50.8], [4, -52.4], [-1.5, -51], [-7, -52.6]];
    for (let i = 1; i < ZIG.length; i++) {
      const a = ZIG[i - 1], b = ZIG[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), d = unit(a, b);
      bench(move(a, d, len / 2), d, len - 0.35, false);
    }
    const juniper = (x, z, r) => {
      const y = ground(x, z), g = new THREE.IcosahedronGeometry(1, 0);
      kit.add(g, [0x4c6140, 0x566b44, 0x425737][(rnd() * 3) | 0], SURF.plain, new THREE.Matrix4().compose(new THREE.Vector3(x, y + r * 0.2, z), new THREE.Quaternion().setFromAxisAngle(UP, rnd() * 6), new THREE.Vector3(r * 1.2, r * 0.52, r)));
      g.dispose();
    };
    for (let i = 0; i < 12; i++) juniper(24 + rnd() * 7, -52 + rnd() * 9, 0.9 + rnd() * 0.6);
    for (let i = 0; i < 8; i++) juniper(5 + rnd() * 8, -55 - rnd() * 2, 0.8 + rnd() * 0.4);
    clear.push([[-8, -55], [30, -55], [30, -38], [-8, -38]]);
    for (const t of [[31.5, -47], [-12, -47]]) world.trees.push([...t]);

    // ---------- Old Arts west door: nine bluestone steps between stone cheeks, on a bluestone base ----------
    {
      const { y1, y0 } = L.stoop, d = STOOP.d, H = STOOP.head;
      flight(STOOP, y1, y0, { rails: [] });
      box(move(H, d, -0.3), y0 - 0.4, 0.62, y1 - y0 + 0.42, STOOP.w, STONE[0], d, SURF.stone);       // landing to the sill
      for (const side of [-1, 1]) {
        cheek(STOOP, side, y1, y0, 0.28, 0.42);
        const end = move(H, d, run(STOOP) + 0.1, side * (STOOP.w / 2 + 0.21));
        box(end, y0 - 0.1, 0.55, 1.05, 0.52, WALL, d, SURF.stone); box(end, y0 + 0.95, 0.62, 0.09, 0.6, COPE, d);
        const r = (s, h) => { const p = move(H, d, s, side * (STOOP.w / 2 + 0.21)); return [p[0], y1 + (y0 - y1) * clamp(s / run(STOOP)) + h, p[1]]; };
        kit.beam(r(0, 1.05), r(run(STOOP) * 0.8, 1.05), 0.07, 0x44474b);
        for (const s of [0.05, run(STOOP) * 0.78]) { const [x, y, z] = r(s, 0.3); kit.box(x, y, z, 0.05, 0.78, 0.05, 0x44474b); }
      }
      // the doorway: oak door with a fanlight under a moulded pointed arch
      const W = (o, y, proud = 0) => V(move(H, d, -0.5 + proud, o), y), n = new THREE.Vector3(d[0], 0, d[1]);
      const panel = (o0, o1, a, b, proud, color) => kit.quad(W(o0, a, proud), W(o1, a, proud), W(o1, b, proud), W(o0, b, proud), color, SURF.plain, n);
      panel(-0.85, 0.85, y1, y1 + 2.55, 0.05, 0x241c18);
      for (const o of [-0.38, 0.38]) { panel(o - 0.34, o + 0.34, y1 + 0.05, y1 + 2.05, 0.08, 0x5a3b28); panel(o - 0.22, o + 0.22, y1 + 1.05, y1 + 1.85, 0.1, 0x6f7f86); }
      panel(-0.75, 0.75, y1 + 2.15, y1 + 2.5, 0.08, 0x57656c);
      const beam = (a, b, t, color) => kit.beam(W(...a).toArray(), W(...b).toArray(), t, color);
      for (const side of [-1, 1]) {
        beam([side * 0.98, y1, 0.14], [side * 0.98, y1 + 2.55, 0.14], 0.26, P.sandstoneLight);
        beam([side * 0.98, y1 + 2.55, 0.14], [side * 0.55, y1 + 3.15, 0.14], 0.24, P.sandstoneLight);
        beam([side * 0.55, y1 + 3.15, 0.14], [0, y1 + 3.45, 0.14], 0.24, P.sandstoneLight);
        beam([side * 1.2, y1 + 2.5, 0.2], [side * 0.68, y1 + 3.33, 0.2], 0.12, P.sandstone);
        beam([side * 0.68, y1 + 3.33, 0.2], [0, y1 + 3.68, 0.2], 0.12, P.sandstone);
      }
      kit.tri(W(-0.9, y1 + 2.55, 0.06), W(0.9, y1 + 2.55, 0.06), W(0, y1 + 3.4, 0.06), P.sandstone, SURF.stone, n);
      // lettering "OLD ARTS" on the stone left of the door (north), read facing east
      const G = { O: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0], [1, 0, 0, 0]], L: [[0, 1, 0, 0], [0, 0, 1, 0]], D: [[0, 0, 0, 1], [0, 1, .7, 1], [.7, 1, 1, .7], [1, .7, 1, .3], [1, .3, .7, 0], [.7, 0, 0, 0]],
        A: [[0, 0, .5, 1], [.5, 1, 1, 0], [.2, .4, .8, .4]], R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, .5], [1, .5, 0, .5], [.4, .5, 1, 0]], T: [[0, 1, 1, 1], [.5, 1, .5, 0]], S: [[1, 1, 0, 1], [0, 1, 0, .5], [0, .5, 1, .5], [1, .5, 1, 0], [1, 0, 0, 0]] };
      // +o is d's normal (-dz, dx) = north when d heads west; a reader facing east has north on the left
      let o = 2.55;
      for (const ch of 'OLD ARTS') {
        if (ch !== ' ') for (const [a, b, c, e] of G[ch]) beam([o - a * 0.11, y1 + 1.6 + b * 0.19, 0.06], [o - c * 0.11, y1 + 1.6 + e * 0.19, 0.06], 0.028, 0xd9d0b8);
        o -= ch === ' ' ? 0.1 : 0.165;
      }
      // globe on a bracket over the arch
      beam([0, y1 + 3.75, 0.1], [0, y1 + 3.75, 0.45], 0.08, P.iron);
      beam([0, y1 + 3.75, 0.45], [0, y1 + 4.1, 0.45], 0.08, P.iron);
      kit.add(new THREE.IcosahedronGeometry(0.24, 1), 0xfff1d8, SURF.lamp, new THREE.Matrix4().makeTranslation(...W(0, y1 + 4.3, 0.45).toArray()));
      // dark bluestone base along the west front either side of the steps
      for (const [a, b] of [[1.5, 6.6], [-6.6, -1.5]]) {
        for (let s = a; s < b - 0.05; s += 1.02) for (let c = 0; c < 4; c++) {
          const p = move(H, d, -0.4, Math.min(b - 0.5, s + 0.5 + (c % 2) * 0.12)), h = (y1 - y0) / 4;
          box(p, y0 + h * c - (c ? 0 : 0.4), 0.3, h + (c ? 0 : 0.4) - 0.02, 0.98, [0x3c3d44, 0x45464e, 0x34353b][(c + Math.round(s)) % 3], d, SURF.stone);
        }
      }
    }

    clear.push([[-38, -131], [-28.5, -131], [-28.5, -121], [-38, -121]]);        // the doorway stays in view
    return { colliders, clear };
  },
};
