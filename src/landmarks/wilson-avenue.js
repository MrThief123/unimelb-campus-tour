// Wilson Avenue beside Wilson Hall (user photos 8, 8.1-8.3, 8.5; Street View Oct 2017, checked round (116,-20) to (124,-70)).
//   - the raised terrace along the hall's glass wall, a low brick wall, a sloping lawn and a black iron fence on a brick wall
//     down to the road, with three university banners;
//   - the wide brick steps at the end of the road and the forecourt behind them, level with the hall's doors;
//   - the South Car Park entrance under a concrete deck, the solid concrete stair up to it beside Building 193,
//     the rock-and-birch planter, the brick steps up to the terrace and the rows of bins.
// The deck and its stair are drawn but not walkable (the ground is a single height, and the car park is open below).
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { flight } from '../levels.js';
import { PALETTE as P } from '../palette.js';

const TY = 4.45;                                   // terrace and forecourt: the level of the hall's floor
const BRICK = 0xb98a5c, BRICK_D = 0x9a6c46, COPE = 0xc79a6a, CONC = 0x968f85, CONC_D = 0x7f7971, IRON = 0x2c2a2e;
const PAVE = 0x988d84, BAND = 0xb57c58, LAWN = 0x7f8438, ASPHALT = 0x625c5b, KERB = 0xa8a299, YELLOW = 0xd2a632;
const WHITE = 0xe9e5da, SOIL = 0x6d4a34, ROCK = 0x8c8378, DARK = 0x2b2828, NAVY = 0x14285a;
// 282188247: four mapped steps on the walk between this hall and Building 193. The ground is level there, so they
// drew as slabs lying on the paving.
const OMIT = [1112643435, 32296438, 1112643433, 32653445, 1201594095, 1201729340, 1201729341, 282188247];

const clamp = (t) => Math.max(0, Math.min(1, t));
const lerp = (a, b, t) => a + (b - a) * t;
/** x of a polyline [[z, x], ...] (z ascending) at z. */
const along = (table) => (z) => {
  let i = 1;
  while (i < table.length - 1 && z > table[i][0]) i++;
  const [z0, x0] = table[i - 1], [z1, x1] = table[i];
  return lerp(x0, x1, clamp((z - z0) / (z1 - z0)));
};
const facadeX = (z) => 111.24 - (z + 76.38) * 0.14344;          // the hall's east face
const edgeX = (z) => facadeX(z) + 4.8;                          // outer edge of the terrace
const dropX = (z) => edgeX(z) - 0.3;                           // the ground falls just behind the wall, out of sight
const NORTH = -73.8, SOUTH = -23;                               // terrace runs from the wide steps to the hall's south end
const FENCE_S = -28.2, FENCE_N = -70.6;
const fenceX = (z) => 116 + (FENCE_S - z) * 0.0708;             // fence on its wall, along the road
const WIDE = { x0: fenceX(FENCE_N), x1: 128.5, z0: FENCE_N, z1: NORTH, n: 7 };
const LOWER = { x: 113.8, w: 3.2, z0: -25.2, z1: FENCE_S, n: 5 };       // brick steps up from the bins
const UPPER = { z: -35, w: 1.8, x0: edgeX(-35) + 2.6, x1: edgeX(-35) - 0.6, n: 9 };   // and on up to the terrace
const EASTSTEP = { z: -80, w: 2.0, x0: 130.2, x1: 128.5 };

// levels of the lawn: a landing at the south end, then a slope from the fence up to the terrace wall
const lawnFoot = (g, z) => Math.min(g(fenceX(z), z) + 0.65, TY - 0.45);
const lawnY = (g) => (x, z) => {
  const lo = lawnFoot(g, z), f = fenceX(z), t = clamp((f - x) / (f - edgeX(z)));
  return lerp(lo, lerp(lo, TY - 0.5, t), clamp((-37 - z) / 3));
};

// car park frontage: the stair's head, the far end of the opening, the corner of the terrace
const Q0 = [104.4, -6.8], Q1 = [105.6, -18.8], Q2 = [edgeX(SOUTH), SOUTH];
const STAIR = { foot: [101.9, 0.6], head: [103.2, -6.8], w: 2.0, n: 20 };
const PLANTER = [[105.6, -18.8], [108.6, -19.1], [110.8, -20.2], [111.9, -21.8], [111.8, -23.3], [108.9, -23.4], [108.3, -23]];
const BED = [[edgeX(-28.2), -28.2], [112.2, -28.2], [112.2, -25.4], [108.6, -25.2]];

const strip = (a, b, hw) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / L) * hw, nz = ((b[0] - a[0]) / L) * hw;
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
};

export default {
  id: 'wilson-avenue', name: 'Wilson Avenue',
  terrain({ world, ground }) {
    for (const s of world.steps || []) if (OMIT.includes(s.id)) s.mode = 'omit';
    world.trees.push([115.3, -47], [127.4, -76.2]);             // the big tree on the lawn and the one above the wide steps
    const ys = [-23, -35, -48, -61, NORTH];
    const lawn = [
      ...[-28.2, -37, -40, -55, NORTH].map((z) => [dropX(z), z]),
      ...[NORTH, FENCE_N, -40, FENCE_S].map((z) => [fenceX(z), z]),
    ];
    const top = [[86, -104], [128.5, -104], [128.5, NORTH], ...[...ys].reverse().map((z) => [dropX(z), z]),
      [facadeX(SOUTH) - 1, SOUTH], [facadeX(-75) - 1, -75], [92, -78], [86, -79.5]];
    const topY = (x, z) => { const g = ground(x, z); return lerp(g, Math.max(g, TY), clamp((x - 86) / 4)); };
    const patches = [
      { ring: lawn, y: lawnY(ground), fine: false },
      { ring: top, y: topY, fine: false },
    ];
    // the terrain mesh is only fine along edges: short strips over every drop
    const edge = (a, b, y) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
      for (let i = 0; i < n; i++) {
        const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)];
        patches.push({ ring: strip(p, q, 0.25), y });
      }
    };
    // strips repeat whatever the two big patches say at that point
    const here = (x, z) => {
      const e = dropX(z), f = fenceX(z);
      if (z >= NORTH && z <= SOUTH && x <= e && x >= facadeX(z) - 1) return TY;
      if (z >= NORTH && z <= FENCE_S && x > e && x <= f) return lawnY(ground)(x, z);
      if (z < NORTH && x <= 128.5) return topY(x, z);
      return ground(x, z);
    };
    edge([dropX(SOUTH) - 0.2, SOUTH], [dropX(NORTH) - 0.2, NORTH], here);
    edge([dropX(SOUTH) + 0.2, SOUTH], [dropX(NORTH) + 0.2, NORTH], here);
    edge([facadeX(SOUTH), SOUTH], [edgeX(SOUTH), SOUTH], here);
    edge([fenceX(FENCE_S), FENCE_S], [fenceX(NORTH), NORTH], here);
    edge([128.5, NORTH], [128.5, -96], here);
    edge([edgeX(NORTH), NORTH], [WIDE.x0, NORTH], here);
    patches.push(
      flight([(WIDE.x0 + WIDE.x1) / 2, WIDE.z0], [(WIDE.x0 + WIDE.x1) / 2, WIDE.z1], WIDE.x1 - WIDE.x0, ground(123.7, WIDE.z0), TY),
      flight([LOWER.x, LOWER.z0], [LOWER.x, LOWER.z1], LOWER.w, ground(LOWER.x, LOWER.z0), lawnFoot(ground, LOWER.z1)),
      flight([UPPER.x0, UPPER.z], [UPPER.x1, UPPER.z], UPPER.w, lawnFoot(ground, UPPER.z), TY),
      flight([EASTSTEP.x0, EASTSTEP.z], [EASTSTEP.x1, EASTSTEP.z], EASTSTEP.w, ground(EASTSTEP.x0, EASTSTEP.z), TY),
    );
    return patches;
  },

  build({ kit, world, ground }) {
    const base = world.baseGround || ground;
    const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
    const colliders = [];
    const block = (a, b, hw = 0.25, top = 1e4) => colliders.push({ r: strip(a, b, hw), top });
    const box = (x, y, z, w, h, d, c, rot = 0, surf = 0) => kit.box(x, y, z, w, h, d, c, { rot, surf });

    /** A wall a->b, `t` thick, whose foot and top slope from one end to the other. */
    const slab = (a, b, t, lo, hi, c, surf = 0) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / L) * (t / 2), nz = ((b[0] - a[0]) / L) * (t / 2);
      const v = (p, s, y) => V(p[0] + nx * s, y, p[1] + nz * s);
      for (const s of [1, -1]) kit.quad(v(a, s, lo[0]), v(b, s, lo[1]), v(b, s, hi[1]), v(a, s, hi[0]), c, surf, V(nx * s, 0, nz * s));
      kit.quad(v(a, -1, hi[0]), v(b, -1, hi[1]), v(b, 1, hi[1]), v(a, 1, hi[0]), c, surf, UP);
      kit.quad(v(a, -1, lo[0]), v(b, -1, lo[1]), v(b, 1, lo[1]), v(a, 1, lo[0]), c, surf, V(0, -1, 0));
      for (const [p, i, s] of [[a, 0, -1], [b, 1, 1]]) kit.quad(v(p, -1, lo[i]), v(p, 1, lo[i]), v(p, 1, hi[i]), v(p, -1, hi[i]), c, surf, V((b[0] - a[0]) * s, 0, (b[1] - a[1]) * s).normalize());
    };
    /** Walls in pieces along a->b with foot and top from functions of (x, z). */
    const run = (a, b, t, foot, head, c, { surf = SURF.brick, cope = null, piece = 4 } = {}) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / piece));
      for (let i = 0; i < n; i++) {
        const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)];
        slab(p, q, t, [foot(...p), foot(...q)], [head(...p), head(...q)], c, surf);
        if (cope !== null) slab(p, q, t + 0.1, [head(...p), head(...q)], [head(...p) + 0.08, head(...q) + 0.08], cope);
      }
    };
    /** Black iron railing standing on y(x,z). */
    const railing = (a, b, y, h = 0.95, gap = 0.2) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / gap)), rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      const at = (u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
      for (let i = 0; i <= n; i++) {
        const [x, z] = at(i / n), post = i % 12 === 0;
        box(x, y(x, z), z, post ? 0.07 : 0.022, post ? h + 0.04 : h, post ? 0.07 : 0.022, IRON, rot);
      }
      for (let k = 0, m = Math.max(1, Math.ceil(L / 4)); k < m; k++) for (const v of [h - 0.03, 0.12]) {
        const p = at(k / m), q = at((k + 1) / m);
        kit.beam([p[0], y(...p) + v, p[1]], [q[0], y(...q) + v, q[1]], 0.05, IRON);
      }
    };
    /** A flat ground sheet between x = west(z) and x = east(z), following y(x,z). */
    const sheet = (z0, z1, west, east, y, color, { dz = 3, dx = 4, lift = 0.045 } = {}) => {
      const nz = Math.max(1, Math.ceil((z1 - z0) / dz));
      for (let j = 0; j < nz; j++) {
        const a = z0 + ((z1 - z0) * j) / nz, b = z0 + ((z1 - z0) * (j + 1)) / nz;
        const nx = Math.max(1, Math.ceil(Math.max(east(a) - west(a), east(b) - west(b)) / dx));
        for (let i = 0; i < nx; i++) {
          const p = (z, k) => { const x = lerp(west(z), east(z), k / nx); return V(x, y(x, z) + lift, z); };
          kit.quad(p(a, i), p(a, i + 1), p(b, i + 1), p(b, i), typeof color === 'function' ? color(i, j) : color, 0, UP);
        }
      }
    };
    const blob = (x, y, z, r, c, sy = 0.8) => kit.add(new THREE.IcosahedronGeometry(r, 0), c, 0,
      new THREE.Matrix4().makeRotationY(x * 7 + z).scale(V(1, sy, 1)).setPosition(x, y, z));
    const birch = (x, y, z, h, lean = 0.4) => {
      const top = [x + lean, y + h * 0.82, z - lean * 0.3];
      kit.beam([x, y - 0.2, z], top, 0.17, 0xd9d5c8);
      for (const k of [0.22, 0.4, 0.56]) box(x + lean * k, y + h * 0.82 * k, z - lean * 0.3 * k, 0.19, 0.07, 0.19, 0x58524c);
      const gold = [0xd9b23c, 0xc99a2e, 0xb9a63e];
      [[0, 0, 0, 0.8], [0.8, -0.9, 0.3, 0.6], [-0.8, -0.5, -0.4, 0.65], [0.2, -1.7, 0.7, 0.5], [-0.4, 0.8, 0.3, 0.55], [0.6, 0.4, -0.7, 0.5], [-0.9, -1.5, 0.4, 0.45],
        [0.9, -0.1, 0.6, 0.45], [0, 1.3, -0.2, 0.4], [-0.3, -0.9, 0.9, 0.5], [0.4, -1.2, -0.8, 0.45], [-0.6, 0.3, -0.8, 0.45]]
        .forEach(([dx, dy, dz, r], i) => blob(top[0] + dx * h / 5.5, top[1] + dy * h / 5.5, top[2] + dz * h / 5.5, r * h / 7, gold[i % 3], 1.15));
    };

    // ---------------- road: full width of the avenue, kerbs, lines and arrows ----------------
    // [z, x] tables, north to south
    const west = along([[-70.6, WIDE.x0], [FENCE_S, 116], [-25.2, 115.6], [-24.4, 112.2], [-22.4, 112], [-20.4, 110.8], [-19.1, 108.6], [-18.8, 105.6], [-6.8, 104.5], [2, 103.8], [10, 103.4]]);
    const east = along([[-70.6, 134], [-66, 137], [-46, 137], [-44, 129], [-38, 125.4], [-30, 123.8], [-20, 121.3], [-13, 116.4], [-6, 112.8], [2, 111.3], [10, 110.8]]);
    sheet(-70.6, 10, west, east, ground, ASPHALT, { dz: 2.4, dx: 5 });
    const line = (table, off, width, color, z0, z1, lift, high = 0.02) => {
      for (let z = z0; z < z1 - 0.01; z += 2) {
        const b = Math.min(z1, z + 2), p = [table(z) + off, z], q = [table(b) + off, b];
        slab(p, q, width, [ground(...p) - 0.05, ground(...q) - 0.05], [ground(...p) + lift + high, ground(...q) + lift + high], color);
      }
    };
    line(west, -0.12, 0.24, KERB, -17, 10, 0.12);
    line(west, -0.12, 0.24, KERB, -24.4, -19.1, 0.12);
    line(west, -0.12, 0.24, KERB, FENCE_N, FENCE_S, 0.1);
    line(east, 0.12, 0.26, KERB, -44, 10, 0.12);
    line(west, 0.4, 0.1, YELLOW, -6, 10, 0.05);
    line(east, -0.4, 0.1, YELLOW, -44, 10, 0.05);

    const mark = (pts, color = WHITE, lift = 0.075) => {
      for (let i = 2; i < pts.length; i++) {
        const v = ([x, z]) => V(x, ground(x, z) + lift, z);
        kit.tri(v(pts[0]), v(pts[i - 1]), v(pts[i]), color, 0, UP);
      }
    };
    const arrow = (x, z, yaw, len = 3.2) => {          // yaw 0 points north
      const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, f) => [x + u * c + f * s, z + u * s - f * c];
      mark([at(-0.11, -len / 2), at(0.11, -len / 2), at(0.11, len / 2 - 0.8), at(-0.11, len / 2 - 0.8)]);
      mark([at(-0.45, len / 2 - 0.9), at(0.45, len / 2 - 0.9), at(0, len / 2)]);
    };
    arrow(108.9, -3.5, -0.55); arrow(109.4, -3.8, 0.8);          // the forked arrow before the car park
    arrow(111.5, -12.5, -1.45, 3.6);
    // the paved speed table with its arrow
    for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) {
      const x = 119.2 + i * 0.9 + j * 0.05, z = -42.6 + j * 0.9;
      mark([[x, z], [x + 0.86, z], [x + 0.9, z + 0.86], [x + 0.04, z + 0.86]], (i + j) % 2 ? 0x8d8580 : 0x827a77, 0.062);
    }
    arrow(121.6, -40, 0.35, 4);
    mark([[109.5, -18.5], [109.7, -18.6], [113.4, -9], [113.2, -8.9]]);            // give-way line at the entrance

    // planting and a birch between the road and the east footpath
    for (let z = -4; z <= 8; z += 1.5) blob(east(z) + 0.75, ground(east(z) + 0.75, z) + 0.25, z, 0.6, z % 3 ? 0x6d7434 : 0x8a6a2c, 0.7);
    birch(east(3) + 0.9, ground(112, 3), 3, 8, 0.5);

    // the turning island
    const ISLE = [[128.5, -61.6], [130.7, -60.8], [131.6, -56.6], [129.8, -55], [126.6, -55.4], [125.1, -58.1], [125.7, -60.1]];
    ISLE.forEach((p, i) => {
      const q = ISLE[(i + 1) % ISLE.length];
      run(p, q, 0.28, (x, z) => ground(x, z) - 0.1, (x, z) => ground(x, z) + 0.3, KERB, { surf: 0 });
      kit.tri(V(128.4, ground(128.4, -58) + 0.34, -58), V(p[0], ground(...p) + 0.24, p[1]), V(q[0], ground(...q) + 0.24, q[1]), SOIL, 0, UP);
      const x = (p[0] + 128.4) / 2, z = (p[1] - 58) / 2;
      blob(x, ground(x, z) + 0.45, z, 0.55, i % 2 ? 0x55662f : 0x7b6a2e, 0.6);
    });
    colliders.push(ISLE);

    // ---------------- terrace, forecourt and lawn surfaces ----------------
    const paving = (i, j) => (j % 4 === 0 && i % 2 === 0 ? BAND : (i + j) % 2 ? PAVE : 0x9f948a);
    sheet(NORTH, SOUTH, (z) => facadeX(z) - 0.1, edgeX, () => TY, paving, { dz: 1.6, dx: 1.6, lift: 0.04 });
    sheet(-78, NORTH, (z) => facadeX(z) - 0.1, () => 128.5, ground, paving, { dz: 1.4, dx: 2.4 });
    sheet(-94, -78, () => 90, () => 128.5, ground, paving, { dz: 2.6, dx: 3 });
    const lawn = lawnY(base), lawnW = (z) => edgeX(z) + 0.2;      // clear of the drop at the terrace wall
    sheet(FENCE_N, -40, lawnW, fenceX, lawn, LAWN, { dz: 3, dx: 1.4 });
    sheet(-40, -37, lawnW, fenceX, lawn, LAWN, { dz: 1, dx: 1 });
    sheet(-37, FENCE_S, lawnW, fenceX, lawn, (i, j) => (j % 2 ? PAVE : 0x8f857d), { dz: 1.5, dx: 1.5 });
    sheet(NORTH, FENCE_N, lawnW, () => WIDE.x0, lawn, LAWN, { dz: 1, dx: 1.2 });

    // low brick wall under the terrace edge, open at the steps; a rail where the drop is deep
    for (const [z0, z1] of [[NORTH, UPPER.z - UPPER.w / 2], [UPPER.z + UPPER.w / 2, SOUTH]]) {
      run([edgeX(z0), z0], [edgeX(z1), z1], 0.4, (x, z) => (z > FENCE_S ? base(x, z) : lawn(x + 0.3, z)) - 0.4, () => TY + 0.02, BRICK, { cope: COPE });
      block([edgeX(z0), z0], [edgeX(z1), z1], 0.25);
    }
    railing([edgeX(-44), -44], [edgeX(UPPER.z - 0.9), UPPER.z - 0.9], () => TY + 0.1);
    railing([edgeX(UPPER.z + 0.9), UPPER.z + 0.9], [edgeX(SOUTH), SOUTH], () => TY + 0.1);
    // the terrace's south end, looking over the car park deck
    run([facadeX(SOUTH), SOUTH], [edgeX(SOUTH), SOUTH], 0.4, (x, z) => base(x, z) - 0.3, () => TY + 0.02, BRICK, { cope: COPE });
    railing([facadeX(SOUTH), SOUTH], [edgeX(SOUTH), SOUTH], () => TY + 0.1);
    block([facadeX(SOUTH), SOUTH], [edgeX(SOUTH), SOUTH], 0.3);

    // fence on its brick wall along the road
    const fa = [fenceX(FENCE_S) + 0.1, FENCE_S], fb = [fenceX(FENCE_N) + 0.1, FENCE_N];
    const fy = (x, z) => lawnFoot(base, z) + 0.06;
    run(fa, fb, 0.34, (x, z) => base(x, z) - 0.3, fy, BRICK, { cope: COPE });
    railing(fa, fb, (x, z) => fy(x, z) + 0.07);
    block(fa, fb, 0.25);
    // short return to the lower steps
    const lx = LOWER.x + LOWER.w / 2;
    run([lx, FENCE_S], fa, 0.34, (x, z) => base(x, z) - 0.3, () => fy(0, FENCE_S), BRICK, { cope: COPE });
    block([lx, FENCE_S], fa);

    // benches on the terrace
    for (const z of [-31, -44, -54]) {
      const x = edgeX(z) - 0.75, rot = Math.atan2(-0.143, 1);
      for (const d of [-0.9, 0.9]) box(x - d * 0.14, TY, z + d, 0.45, 0.4, 0.3, CONC_D, rot);
      box(x, TY + 0.4, z, 0.6, 0.14, 2.5, CONC, rot);
      colliders.push(strip([x + 0.18, z - 1.25], [x - 0.18, z + 1.25], 0.3));
    }
    // shrubs under the name at the north end of the glass wall
    for (let z = -74.5; z < -64; z += 1.15) {
      const x = facadeX(z) + 0.95;
      blob(x, TY + 0.55, z, 0.75, (z * 7) & 1 ? 0x6d7a36 : 0x87802f, 0.85);
      blob(x + 0.3, TY + 0.3, z + 0.55, 0.55, 0x98842f);
      blob(x - 0.1, TY + 1.0, z + 0.45, 0.45, 0x74803a);
    }
    colliders.push(strip([facadeX(-75) + 1, -75], [facadeX(-64) + 1, -64], 0.7));

    // ---------------- banners, poles and the signboard ----------------
    for (const z of [-57, -61, -65]) {
      const x = fenceX(z) - 2.1, y = ground(x, z);
      kit.cylinder(x, y - 0.1, z, 0.09, 10.4, WHITE, { seg: 6, rTop: 0.05 });
      box(x + 0.04, y + 7.0, z + 0.55, 0.04, 3.1, 0.95, 0xece9e2, -0.12);
      box(x + 0.04, y + 7.35, z + 0.55, 0.075, 0.55, 0.5, NAVY, -0.12);
      for (const h of [8.55, 8.9, 9.25]) box(x + 0.04, y + h, z + 0.55, 0.07, 0.1, 0.65 - (h - 8.55) * 0.25, 0x55525a, -0.12);
      colliders.push(strip([x - 0.15, z], [x + 0.15, z], 0.15));
    }
    kit.cylinder(117.6, ground(117.6, -69.5) - 0.1, -69.5, 0.06, 9, 0xbfc0c2, { seg: 6 });
    {
      const x = fenceX(-50) - 0.35, y = ground(x, -50);
      for (const d of [-0.7, 0.7]) box(x, y, -50 + d, 0.07, 1.9, 0.07, IRON);
      box(x, y + 0.8, -50, 0.08, 1.15, 1.5, 0x1f4a92);
      for (let k = 0; k < 5; k++) box(x + 0.045, y + 0.95 + k * 0.17, -50, 0.01, 0.05, 1.15 - (k % 2) * 0.3, WHITE);
    }

    // ---------------- the wide brick steps at the end of the road, and the wall beside them ----------------
    {
      const { x0, x1, z0, z1, n } = WIDE, cx = (x0 + x1) / 2, w = x1 - x0, y0 = base(cx, z0), r = (TY - y0) / n, d = (z0 - z1) / n;
      for (let i = 0; i < n; i++) {
        const top = y0 + r * (i + 1) + 0.04, z = z0 - d * i;
        box(cx, y0 - 0.3, (z + z1) / 2, w, top - y0 + 0.3, z - z1, i % 2 ? 0xb07a55 : 0xa97350, 0, SURF.brick);
        for (let k = 0; k < 14; k++) box(x0 + (w / 14) * (k + 0.5), top - 0.02, z - 0.14, w / 14 - 0.03, 0.035, 0.26, k % 3 ? 0xbd8d68 : 0xae7c5a);
      }
      // east: brick wall with a rail, stepped round the path up to the forecourt
      const wx = x1 + 0.22, gap = EASTSTEP.w / 2;
      for (const [a, b] of [[z0 + 0.2, EASTSTEP.z + gap], [EASTSTEP.z - gap, -93]]) {
        run([wx, a], [wx, b], 0.45, (x, z) => base(x + 0.4, z) - 0.3, (x, z) => Math.max(TY + 0.12, base(x, z) + 0.12), BRICK, { cope: COPE, piece: 3 });
        block([wx, a], [wx, b], 0.25);
      }
      railing([wx, z0 + 0.2], [wx, EASTSTEP.z + gap], () => TY + 0.2);
      railing([wx, EASTSTEP.z - gap], [wx, -88], () => TY + 0.2);
      // brick planter round the tree above the steps
      for (const [a, b] of [[[126.2, -75.2], [128.3, -75.2]], [[126.2, -77.4], [128.3, -77.4]], [[126.2, -75.2], [126.2, -77.4]]]) run(a, b, 0.25, () => TY - 0.1, () => TY + 0.5, BRICK, { cope: COPE });
      colliders.push([[126.1, -77.5], [128.4, -77.5], [128.4, -75.1], [126.1, -75.1]]);
      // the path beside the wall, climbing to the forecourt, with a brick edge
      sheet(-100, z0, () => x1 + 0.45, () => x1 + 3.1, ground, (i, j) => (j % 5 === 0 ? BAND : 0x8c8480), { dz: 1.6, dx: 2.8 });
      line(() => x1 + 3.1, 0.12, 0.24, BRICK_D, -100, z0, 0.1);
    }
    /** Brick steps from p0 (foot) to p1 (head), solid to the ground. */
    const steps = (p0, p1, w, y0, y1, n) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, rot = Math.atan2(-uz, ux), d = L / n;
      for (let i = 0; i < n; i++) {
        const top = y0 + ((y1 - y0) * (i + 1)) / n + 0.04, foot = Math.min(y0, base(...p0)) - 0.3, len = L - d * i, m = d * i + len / 2;
        box(p0[0] + ux * m, foot, p0[1] + uz * m, len, top - foot, w - i * 0.002, i % 2 ? 0x8f5a42 : 0x86513b, rot, SURF.brick);
        const e = d * i + 0.09;
        box(p0[0] + ux * e, top - 0.02, p0[1] + uz * e, 0.17, 0.04, w, 0xb0866a, rot);
      }
    };
    const rail = (a, b, ya, yb) => {
      kit.beam([a[0], ya + 0.95, a[1]], [b[0], yb + 0.95, b[1]], 0.055, IRON);
      for (const u of [0, 0.5, 1]) box(lerp(a[0], b[0], u), lerp(ya, yb, u), lerp(a[1], b[1], u), 0.05, 0.95, 0.05, IRON);
    };
    {
      const y0 = base(LOWER.x, LOWER.z0), y1 = lawnFoot(base, LOWER.z1);
      steps([LOWER.x, LOWER.z0], [LOWER.x, LOWER.z1], LOWER.w, y0, y1, LOWER.n);
      for (const s of [-1, 0, 1]) rail([LOWER.x + s * (LOWER.w / 2 - 0.1), LOWER.z0], [LOWER.x + s * (LOWER.w / 2 - 0.1), LOWER.z1], y0, y1);
      const u0 = lawnFoot(base, UPPER.z);
      steps([UPPER.x0, UPPER.z], [UPPER.x1, UPPER.z], UPPER.w, u0, TY, UPPER.n);
      for (const s of [-1, 1]) rail([UPPER.x0, UPPER.z + s * UPPER.w / 2], [UPPER.x1, UPPER.z + s * UPPER.w / 2], u0, TY);
      steps([EASTSTEP.x0, EASTSTEP.z], [EASTSTEP.x1, EASTSTEP.z], EASTSTEP.w, base(EASTSTEP.x0, EASTSTEP.z), TY, 4);
    }

    // ---------------- raised brick bed with birches, between the steps and the planter ----------------
    {
      const top = lawnFoot(base, FENCE_S) + 0.1;
      BED.forEach((p, i) => { const q = BED[(i + 1) % BED.length]; run(p, q, 0.25, (x, z) => base(x, z) - 0.3, () => top, BRICK, { cope: COPE }); });
      kit.flat(BED, top - 0.03, SOIL);
      birch(109.9, top, -26.9, 8.5, 0.5); birch(111.4, top, -26.2, 7, 0.9);
      for (const [x, z, r] of [[109.6, -26, 0.5], [110.8, -25.9, 0.55], [111.6, -27.4, 0.5], [110.4, -27.6, 0.45]]) blob(x, top + 0.3, z, r, x > 110 ? 0x4f6130 : 0x6b6a2c);
      colliders.push(BED);
    }

    // ---------------- the rock garden in the curved brick planter ----------------
    {
      const g = base(108.5, -21), lip = (x, z) => base(x, z) + 0.45;
      for (let i = 0; i < 5; i++) run(PLANTER[i], PLANTER[i + 1], 0.3, (x, z) => base(x, z) - 0.2, lip, 0xc6a06c, { cope: 0xd1ad7c });
      const peak = V(107.5, g + 1.8, -21);
      PLANTER.forEach((p, i) => {
        const q = PLANTER[(i + 1) % PLANTER.length], h = ([x, z]) => V(x, x < 109 && i > 3 ? g + 1.1 : lip(x, z) - 0.06, z);
        kit.tri(peak, h(p), h(q), SOIL);
      });
      // [x, z, radius, height above the road]
      for (const [x, z, r, dy] of [[110.9, -22, 0.75, 0.65], [110, -20.9, 0.62, 0.75], [108.9, -20, 0.68, 0.72], [107.8, -19.6, 0.42, 0.65], [110.9, -23, 0.45, 0.65]]) blob(x, g + dy, z, r, ROCK, 0.75);
      for (const [x, z, r, dy] of [[106.4, -19.5, 0.85, 0.85], [107.3, -20.3, 0.7, 1.35], [108.8, -21.3, 0.75, 1.25], [110, -22.6, 0.65, 0.95], [108.6, -22.6, 0.8, 1.3],
        [106.6, -20.8, 0.7, 1.25], [109.8, -21.8, 0.55, 1.1], [107.8, -21.9, 0.75, 1.55], [108.9, -19.6, 0.4, 0.8]]) {
        blob(x, g + dy, z, r, [0x56682c, 0x80792e, 0x6a7532][Math.round(x * 10) % 3], 0.45);
      }
      birch(108.3, g + 1, -21.2, 8, -0.5);
      colliders.push(PLANTER);
    }

    // ---------------- wheelie bins ----------------
    const bin = (x, z, rot, big, lid) => {
      const y = ground(x, z), w = big ? 1.25 : 0.65, d = big ? 0.8 : 0.72, h = big ? 1.05 : 0.98;
      box(x, y + 0.12, z, d, h, w, 0x2f5a3a, rot);
      box(x, y + h + 0.12, z, d + 0.08, 0.14, w + 0.06, lid, rot);
      box(x, y, z, d * 0.6, 0.12, w * 0.8, DARK, rot);
      box(x + Math.cos(rot) * (d / 2 + 0.005), y + 0.55, z - Math.sin(rot) * (d / 2 + 0.005), 0.01, 0.34, 0.3, lid === 0xd8b52a ? 0xd8b52a : WHITE, rot);
      colliders.push(strip([x, z - w / 2], [x, z + w / 2], d / 2));
    };
    const RED = 0xa82f2a, YEL = 0xd8b52a;
    [[-29.6, 0, RED], [-30.5, 0, YEL], [-31.7, 1, YEL], [-33.2, 1, RED], [-34.7, 1, YEL], [-36.2, 1, RED], [-37.5, 0, RED], [-38.4, 0, YEL], [-39.6, 0, RED], [-40.6, 0, YEL]]
      .forEach(([z, big, lid]) => bin(fenceX(z) + 0.75, z, -0.07, big, lid));
    bin(109.8, -24.3, Math.PI * 1.5, 1, YEL); bin(111.4, -24.4, Math.PI * 1.5, 0, RED);

    // ---------------- the concrete stair beside Building 193 ----------------
    {
      const { foot: a, head: b, w, n } = STAIR;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, rot = Math.atan2(-uz, ux);
      const y0 = base(...a), r = (TY - y0) / n, d = L / n;
      const at = (s, o = 0) => [a[0] + ux * s - uz * o, a[1] + uz * s + ux * o];
      for (let i = 0; i < n; i++) {
        const [x, z] = at(d * (i + 0.5)), top = y0 + r * (i + 1);
        box(x, Math.max(y0 - 0.1, top - 0.55), z, d + 0.01, Math.min(top - y0 + 0.1, 0.55), w, i % 2 ? 0x7d6a62 : 0x85716a, rot);
        const [nx, nz] = at(d * i + 0.07);
        box(nx, top - 0.02, nz, 0.14, 0.035, w, 0xc2b8aa, rot);
      }
      for (const s of [-1, 1]) {                                   // solid balustrades climbing with the flight
        const o = s * (w / 2 + 0.12), p = at(0, o), q = at(L, o), m = at(2.2, o);
        slab(p, m, 0.24, [y0 - 0.2, y0 - 0.2], [y0 + 1.0, y0 + 1.0 + (TY - y0) * 2.2 / L], CONC);
        slab(m, q, 0.24, [y0 - 0.2, TY - 0.75], [y0 + 1.0 + (TY - y0) * 2.2 / L, TY + 1.0], CONC);
      }
      const ra = at(0.2), rb = at(L);
      rail(ra, rb, y0 + r, TY);
      block(a, b, w / 2 + 0.25);
    }

    // ---------------- South Car Park: deck, entrance, lettering ----------------
    {
      const SOFFIT = 3.72, HEAD = TY + 1.0;
      const deck = [[97, -10.4], [101.6, -10], [102.4, -6.8], Q0, Q1, Q2, [103.5, -23.5], [97, -23.5]];
      kit.flat(deck, TY + 0.02, 0x93897f);
      kit.flat(deck, SOFFIT, 0x45403d, { down: true });
      for (const [a, b] of [[Q0, Q1], [Q1, Q2]]) {
        slab(a, b, 0.3, [SOFFIT - 0.05, SOFFIT - 0.05], [HEAD, HEAD], CONC);
        slab(a, b, 0.38, [HEAD, HEAD], [HEAD + 0.08, HEAD + 0.08], 0xb8b1a5);
        slab(a, b, 0.36, [SOFFIT - 0.12, SOFFIT - 0.12], [SOFFIT + 0.08, SOFFIT + 0.08], WHITE);
      }
      sheet(-18.6, -10.2, () => 97.2, () => 104.3, base, 0x4a4544, { dz: 2.1, dx: 2.4, lift: 0.05 });
      // the undercroft: brick behind the planter, the painted wall inside, a dark back wall with a way through
      run([Q1[0] - 0.05, -18.8], [108.3, -23], 0.3, (x, z) => base(x, z) - 0.4, () => SOFFIT, BRICK);
      const inner = -18.75;
      run([97, inner - 0.15], [105.5, inner - 0.15], 0.28, (x, z) => base(x, z) - 0.3, () => SOFFIT, BRICK_D);
      const mural = (x0, x1, h0, h1, lean, c, off) => {
        const v = (x, h) => V(x, base(x, inner) + h, inner + off);
        kit.quad(v(x0, h0), v(x1, h0), v(x1 + lean, h1), v(x0 + lean, h1), c, 0, V(0, 0, 1));
      };
      mural(97.2, 105.3, 0.45, 1.95, 0, 0x3f7a58, 0.03);
      [0xd86a2c, 0xc23a2e, 0xe0b53a, 0x2f8f86, 0x1f4f3c].forEach((c, k) => {
        for (let i = 0; i < 3; i++) mural(97.4 + i * 2.6 + k * 0.45, 97.56 + i * 2.6 + k * 0.45, 0.45, 1.95, k % 2 ? 0.55 : -0.35, c, 0.04 + k * 0.004);
      });
      // the walk's side of the deck: the same concrete parapet and fascia as on the road side, on brick at both ends
      // of the way through (without it the deck read as a thin slab hanging in the air)
      for (const [a, b] of [[[97, -23.5], [97, -10.4]]]) {
        slab(a, b, 0.3, [SOFFIT - 0.05, SOFFIT - 0.05], [HEAD, HEAD], CONC);
        slab(a, b, 0.38, [HEAD, HEAD], [HEAD + 0.08, HEAD + 0.08], 0xb8b1a5);
        slab(a, b, 0.36, [SOFFIT - 0.12, SOFFIT - 0.12], [SOFFIT + 0.08, SOFFIT + 0.08], WHITE);
      }
      for (const [z0, z1] of [[-10.4, -14.2], [-18.6, -23.5]]) {
        run([97, z0], [97, z1], 0.3, (x, z) => base(x, z) - 0.3, () => SOFFIT, BRICK);
        block([97, z0], [97, z1]);
      }
      block([97, inner - 0.15], [105.4, inner - 0.15], 0.2);
      block([105.4, -18.9], [108.3, -23]);
      for (const [x, z] of [[104.3, -9.5], [97.4, -18.3], [101.8, -18.3]]) {
        box(x, base(x, z) - 0.2, z, 0.46, SOFFIT - base(x, z) + 0.2, 0.46, 0xd8d3c8);
        colliders.push(strip([x - 0.23, z], [x + 0.23, z], 0.23));
      }
      for (const [x, z] of [[105.5, -10.6], [105.5, -15.7]]) kit.cylinder(x, base(x, z) - 0.05, z, 0.09, 1.1, YELLOW, { seg: 8 });
      // boom gate: orange post, white arm with red bands, across the right-hand lane
      const gx = 104.6, gz = -16, gy = base(gx, gz);
      box(gx, gy, gz, 0.36, 1.15, 0.4, 0xd5701f);
      for (let i = 0; i < 6; i++) box(gx, gy + 0.92, gz - 0.2 - 0.42 * (i + 0.5), 0.07, 0.11, 0.42, i % 2 ? 0xb52f28 : WHITE);
      block([gx, gz], [gx, gz - 2.7], 0.15);
      box(103.6, base(103.6, -13.4), -13.4, 0.3, 1.5, 0.3, 0xb9452c);       // ticket machine

      // bronze lettering, the blue P and the space counter, on the fascia facing the road
      const FONT = { S: '111100111001111', O: '111101101101111', U: '101101101101111', T: '111010010010010', H: '101101111101101', C: '111100100100111', A: '010101111101101', R: '110101110101101', P: '111101111100100', K: '101101110101101' };
      const L = Math.hypot(Q1[0] - Q0[0], Q1[1] - Q0[1]), ux = (Q1[0] - Q0[0]) / L, uz = (Q1[1] - Q0[1]) / L;
      // s runs from Q0 (left, seen from the road) to Q1
      const at = (s, y, o = 0.2) => V(Q0[0] + ux * s - uz * o, y, Q0[1] + uz * s + ux * o);
      const n = V(-uz, 0, ux);
      const tile = (s0, s1, y0, y1, c, o) => kit.quad(at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o), c, 0, n);
      const px = 0.085;
      let s = 5.4;
      for (const ch of 'SOUTH CAR PARK') {
        if (ch !== ' ') for (let k = 0; k < 15; k++) if (FONT[ch][k] === '1') {
          const col = k % 3, row = (k / 3) | 0;
          tile(s + col * px, s + (col + 1) * px, 4.55 - (row + 1) * px, 4.55 - row * px, 0x54422c, 0.2);
        }
        s += px * (ch === ' ' ? 2.6 : 4);
      }
      tile(3.3, 3.9, 4.05, 4.65, 0x1c4ea0, 0.2);
      for (const [a, b, c, d] of [[0.16, 0.25, 0.1, 0.5], [0.25, 0.44, 0.42, 0.5], [0.25, 0.44, 0.27, 0.35], [0.38, 0.46, 0.3, 0.47]]) tile(3.3 + a, 3.3 + b, 4.05 + c, 4.05 + d, WHITE, 0.215);
      tile(3.95, 5.0, 4.15, 4.6, DARK, 0.2);
      for (let i = 0; i < 3; i++) tile(4.05 + i * 0.3, 4.27 + i * 0.3, 4.22, 4.52, 0x58c85a, 0.215);
    }

    return { colliders };
  },
};
