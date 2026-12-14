// Glyn Davis Building (133), Melbourne School of Design (John Wardle Architects + NADAAA, 2014), with Joseph Reed's
// 1856 Bank of New South Wales facade on the west face, toward Union Lawn.
// Everything is laid out in a local frame: u runs east along the south face, v runs south (so north is negative v),
// with (0,0) at the south-west corner of the OSM footprint. Heights are metres above the median ground.
import { SURF } from '../kit.js';
import * as THREE from 'three';

const ORIGIN = [184.68, -141.65], ANG = Math.atan2(9.67, 71.69), C = Math.cos(ANG), S = Math.sin(ANG), ROT = -ANG;
const W = (u, v) => [ORIGIN[0] + u * C - v * S, ORIGIN[1] + u * S + v * C];

const WHITE = 0xd8d3c8, CONC = 0xc2bbac, FRAME = 0x85888c, DARK = 0x3b3d42, PANE = 0x34404c, SHOP = 0x2f3a40, SOFFIT = 0x6f6c68;
const ZINC = [0xbdb9ae, 0xaca99f, 0x99978f], STEEL = 0xcfd0cc, TIMBER = 0x7a5138;
const STONE = 0xbb9a72, STONE_L = 0xcbae87, STONE_D = 0x9c7e5b, BLUE = 0x57545a, DOOR = 0x4a2f24, TEAL = 0x86d2c4;
/** Piecewise-linear [[u, value]...]. */
const along = (pts, u) => {
  if (u <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) {
    const [a0, a1] = pts[i - 1], [c0, c1] = pts[i];
    return a1 + (c1 - a1) * (u - a0) / (c0 - a0);
  }
  return pts[pts.length - 1][1];
};
// The lawn that banks up against the south glazing: its southern edge (the mapped grass area) and the mound's height.
const EDGE = [[10, 7.8], [24, 10.3], [40.6, 12.8], [49.6, 10.2], [52, 12.8], [72, 8]];
const MOUND = [[10, 0], [16, 0.35], [26, 1.05], [36, 1.7], [45, 1.6], [53, 0.95], [61, 0.2], [72, 0]];
const mound = (u, v) => {
  const t = Math.min(1, Math.max(0, (along(EDGE, u) - 0.5 - v) / 6));
  return along(MOUND, u) * t * t * (3 - 2 * t);
};
const local = (x, z) => [(x - ORIGIN[0]) * C + (z - ORIGIN[1]) * S, -(x - ORIGIN[0]) * S + (z - ORIGIN[1]) * C];
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export default {
  id: 'glyn-davis', name: 'Glyn Davis Building',
  replaces: ['w301866004'],
  terrain({ world, ground }) {
    const lawn = [W(10, -1.4), W(72, -1.4), ...[...EDGE].reverse().map(([u, v]) => W(u, v))];
    // brick paving from the path to the walls, then the lawn painted back over it
    world.areas.push({ k: 'paving', r: [W(-2, -1), W(70, -1), W(65, -46), W(86, -46), W(86, 19.5), W(-2, 19.5)] });
    world.areas.push({ k: 'grass', r: lawn });
    for (const [u, v] of [[35, 16.2], [51, 17.6]]) world.trees.push(W(u, v));
    return [{ ring: lawn, y: (x, z) => ground(x, z) + mound(...local(x, z)) }];
  },
  build({ kit, world, ground, b }) {
    const bd = b('w301866004'), Y = bd.y, base = bd.y0 - 0.6 - Y;          // base: wall foot, relative to Y
    const V3 = (u, v, y) => { const [x, z] = W(u, v); return new THREE.Vector3(x, Y + y, z); };
    const box = (u0, u1, v0, v1, y0, y1, col, surf = 0) => {
      const [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2);
      kit.box(x, Y + y0, z, u1 - u0, y1 - y0, v1 - v0, col, { rot: ROT, surf });
    };
    const quad = (pts, col, surf = 0, n = null) => kit.quad(...pts.map((p) => V3(...p)), col, surf, n);
    const beam = (a, c, t, col) => kit.beam(V3(...a).toArray(), V3(...c).toArray(), t, col);
    // Wall from local point a to b, outward to the right of travel: south faces run west, west faces run north.
    const wall = (a, c, y0, y1, col, opt = {}) => kit.wall(W(...a), W(...c), Y + y0, Y + y1, col, { surf: 0, ...opt });
    const cap = (ring, y, col) => kit.flat(ring.map((p) => W(...p)), Y + y, col);
    // Walls round a local polygon (listed like the OSM ring, so faces point out), plus a roof.
    const block = (ring, y0, y1, col, surf = 0, roof = 0x8d8a86) => {
      for (let i = 0; i < ring.length; i++) wall(ring[i], ring[(i + 1) % ring.length], y0, y1, col, { surf });
      if (roof !== null) cap(ring, y1, roof);
    };

    // Perforated-zinc sunshade screen: a row of angled vertical blades with ragged ends, on thin steel rails.
    let seed = 0;
    const screen = (a, c, y0, y1, { pitch = 0.82, width = 0.56, jag = 0.55 } = {}) => {
      const du = c[0] - a[0], dv = c[1] - a[1], L = Math.hypot(du, dv), tu = du / L, tv = dv / L, nu = tv, nv = -tu;
      const at = (s, out, y) => [a[0] + tu * s + nu * out, a[1] + tv * s + nv * out, y];
      const n = Math.max(1, Math.floor(L / pitch)), step = L / n;
      for (let i = 0; i < n; i++) {
        const s = i * step + 0.08, k = ++seed, group = Math.floor(i / 5);
        const lift = (rnd(group + y0 * 7) - 0.5) * jag * 1.6;
        const b0 = y0 + lift + (rnd(k) - 0.5) * jag, t0 = y1 + lift * 0.6 + (rnd(k + 9) - 0.5) * jag;
        const col = ZINC[Math.floor(rnd(k + 3) * 3)], w = width * (rnd(k + 5) < 0.12 ? 0.45 : 1);
        quad([at(s, 0.46, b0), at(s + w * 0.88, 0.7, b0), at(s + w * 0.88, 0.7, t0), at(s, 0.46, t0)], col);
      }
      for (const y of [y0 + 0.5, (y0 + y1) / 2, y1 - 0.5]) beam(at(0, 0.34, y), at(L, 0.34, y), 0.1, STEEL);
    };
    // Glazed studio floors behind the screens: curtain wall with pale slab edges.
    const floors = (a, c, y0, y1) => {
      wall(a, c, y0, y1, FRAME, { surf: SURF.curtain });
      const du = c[0] - a[0], dv = c[1] - a[1], L = Math.hypot(du, dv), nu = dv / L, nv = -du / L;
      for (let y = 4.2; y < y1 - 1; y += 4.2) if (y > y0 + 0.5)
        beam([a[0] + nu * 0.1, a[1] + nv * 0.1, y], [c[0] + nu * 0.1, c[1] + nv * 0.1, y], 0.32, WHITE);
    };
    // Ground-floor shopfront glazing with slim mullions.
    const shopfront = (a, c, y1 = 3.9) => {
      wall(a, c, base, y1, DARK);
      const du = c[0] - a[0], dv = c[1] - a[1], L = Math.hypot(du, dv), tu = du / L, tv = dv / L, nu = tv, nv = -tu;
      const at = (s, out, y) => [a[0] + tu * s + nu * out, a[1] + tv * s + nv * out, y];
      quad([at(0, 0.04, 0.25), at(L, 0.04, 0.25), at(L, 0.04, y1 - 0.95), at(0, 0.04, y1 - 0.95)], SHOP);
      quad([at(0, 0.04, y1 - 0.9), at(L, 0.04, y1 - 0.9), at(L, 0.04, y1 - 0.35), at(0, 0.04, y1 - 0.35)], PANE, SURF.glass);
      for (let s = 0; s <= L + 0.01; s += L / Math.max(1, Math.round(L / 2.1))) beam(at(s, 0.09, 0), at(s, 0.09, y1), 0.1, FRAME);
    };

    // ---------------- south bar: white precast with scattered ribbon windows ----------------
    const PAR = 19.4;
    // Upper wall, west of the projecting east volume: openings are placed by u (from the west corner).
    const west = [
      [1.4, 7.6, 14.6, 3.9], [11.2, 2.8, 14.9, 3.0], [1.4, 9.6, 9.3, 4.3], [12.2, 5.6, 11.4, 2.8], [20.6, 2.2, 10.6, 3.0],
      [24.8, 4.2, 11.0, 2.6], [13.6, 9.4, 9.2, 1.7], [23.8, 6.6, 9.2, 1.5], [32.2, 3.4, 13.2, 1.7], [29.5, 5.0, 9.3, 1.2],
    ];
    const WIN = { glass: PANE, mullion: FRAME, depth: 0.22, trim: 0xb9b4aa };
    wall([38, 0], [0, 0], 8.8, PAR, WHITE, { ...WIN, openings: west.map(([u, w, s, h]) => ({ u: 38 - u - w, w, sill: s - 8.8, h })) });
    const grid = [];
    for (let row = 0; row < 4; row++) {
      let u = 39 + rnd(row) * 1.5;
      for (let i = 0; u < 57; i++) {
        const k = row * 31 + i, w = rnd(k + 1) < 0.3 ? 2.6 : 1.35;
        if (u + w < 59 && rnd(k + 2) > 0.1) grid.push({ u: 60 - u - w, w, sill: 0.6 + row * 2.6 + (rnd(k + 4) - 0.5) * 0.4, h: rnd(k + 6) < 0.25 ? 1.1 : 1.6 });
        u += w + 0.75 + rnd(k + 7) * 0.5;
      }
    }
    wall([60, 0], [38, 0], 8.8, PAR, WHITE, { glass: PANE, depth: 0.2, trim: 0xb9b4aa, openings: grid });
    // precast panel joints
    for (let u = 4.6; u < 58; u += 6.3) box(u, u + 0.05, 0.0, 0.035, 8.8, 9.3, CONC);
    // the long ribbon window over the raked band, the full length of the face
    wall([72, -0.15], [0, -0.15], 5.0, 8.8, FRAME, { surf: SURF.curtain });
    box(0, 60, -0.3, 0.06, 8.7, 8.95, WHITE);
    for (let u = 2; u < 72; u += 2.1) beam([u, -0.08, 5.6], [u, -0.08, 8.7], 0.07, STEEL);

    // the white volume at the east end, standing proud of the wall, with three storeys of big windows
    const E0 = 60.4, E1 = 72.15, EV = 0.55, ETOP = 21.2;
    const bigs = [9.7, 13.0, 16.4].map((s, i) => ({ u: E1 - 70.4, w: i === 0 ? 5.6 : 5.0, sill: s - 8.8, h: i === 2 ? 3.0 : 2.5 }));
    wall([E1, EV], [E0, EV], 8.8, ETOP, WHITE, { ...WIN, openings: bigs });
    wall([E0, EV], [E0, -2.4], 8.8, ETOP, WHITE);
    wall([E1, -2.4], [E1, EV], 8.8, ETOP, WHITE);
    wall([E0, -2.4], [E1, -2.4], PAR, ETOP, WHITE);
    cap([[E0, EV], [E0, -2.4], [E1, -2.4], [E1, EV]], ETOP, 0x8d8a86);
    quad([[E0, EV, 8.8], [E1, EV, 8.8], [E1, -0.2, 8.8], [E0, -0.2, 8.8]], SOFFIT, 0, new THREE.Vector3(0, -1, 0));
    for (const y of [12.45, 15.95]) box(E0, E1, EV, EV + 0.03, y, y + 0.05, CONC);
    for (const u of [62.6, 66.8]) box(u, u + 0.05, EV, EV + 0.03, 8.9, ETOP, CONC);

    // raked white band over the tilted glazing: thin in the west, a deep wedge running past the east corner
    const yGlass = (u) => along([[0, 4.1], [44, 4.1], [72, 4.9]], u);
    const yBand = (u) => along([[0, 5.7], [30, 5.5], [44, 5.7], [58, 6.5], [72.9, 8.9]], u);
    const BANDU = [0, 8, 16, 24, 30, 37, 44, 51, 58, 65, 72.9];
    for (let i = 1; i < BANDU.length; i++) {
      const u0 = BANDU[i - 1], u1 = BANDU[i], f = 0.7;
      quad([[u0, f, yGlass(u0)], [u1, f, yGlass(u1)], [u1, f, yBand(u1)], [u0, f, yBand(u0)]], WHITE, 0, new THREE.Vector3(-S, 0, C));
      quad([[u0, f, yBand(u0)], [u1, f, yBand(u1)], [u1, -0.2, yBand(u1)], [u0, -0.2, yBand(u0)]], 0xcfcac0, 0, new THREE.Vector3(0, 1, 0));
      quad([[u0, f, yGlass(u0)], [u1, f, yGlass(u1)], [u1, -1.45, yGlass(u1)], [u0, -1.45, yGlass(u0)]], SOFFIT, 0, new THREE.Vector3(0, -1, 0));
    }
    quad([[72.9, 0.7, yGlass(72.9)], [72.9, -0.3, yGlass(72.9)], [72.9, -0.3, yBand(72.9)], [72.9, 0.7, yBand(72.9)]], WHITE, 0, new THREE.Vector3(C, 0, S));

    // the glazed plinth: panes leaning back under the band, mullions raked, upright again at the east corner
    wall([72, -1.45], [0.5, -1.45], base, 4.2, DARK);
    const vFoot = (u) => along([[0, 0.35], [8, 0.75], [52, 0.75], [66, -1.0], [72, -1.15]], u);
    const rake = (u) => along([[0, 0.1], [18, 0.2], [40, 1.5], [56, 0.9], [64, 0.15], [72, 0.05]], u);
    const foot = (u) => {                               // [u, v, y] where the mullion at u meets the unraised ground
      const v = vFoot(u), [x, z] = W(u, v);
      return [u, v, (world.baseGround || world.ground)(x, z) - Y - 0.1];
    };
    const head = (u) => { const t = Math.min(71.9, u + rake(u)); return [t, -1.3, yGlass(t)]; };
    for (let u = 1.2; u < 71.9; u += 1.55) {
      const u1 = Math.min(71.9, u + 1.55), f0_ = foot(u), f1 = foot(u1), h0 = head(u), h1 = head(u1);
      const run = f0_[1] + 1.3, rise = h0[2] - f0_[2];
      quad([f0_, f1, h1, h0], PANE, SURF.glass, new THREE.Vector3(-S * rise, run, C * rise).normalize());
      beam([f0_[0], f0_[1] + 0.05, f0_[2]], [h0[0], h0[1] + 0.05, h0[2]], 0.17, 0x4f4645);
    }
    beam(foot(71.9).map((q, i) => q + (i === 1 ? 0.05 : 0)), head(71.9), 0.16, STEEL);
    for (const u of [1.2, 71.9]) {                      // triangular ends of the leaning run
      const ft = foot(u), h = head(u);
      kit.tri(V3(...ft), V3(...h), V3(u, -1.45, ft[2]), DARK, 0);
    }

    // roof pop-ups breaking the parapet: one tall bay near the west, a row of small ones to the east
    const popup = (u, w, y0, y1) => {
      box(u, u + w, -2.6, 0.1, y0, y1, WHITE);
      quad([[u + 0.12, 0.14, y0 + 0.2], [u + w - 0.12, 0.14, y0 + 0.2], [u + w - 0.12, 0.14, y1 - 0.25], [u + 0.12, 0.14, y1 - 0.25]], PANE, SURF.glass);
      beam([u + w / 2, 0.17, y0 + 0.2], [u + w / 2, 0.17, y1 - 0.25], 0.08, FRAME);
    };
    popup(17.2, 4.8, 15.0, 22.4);
    for (let u = 39.5; u < 58; u += 3.6) popup(u, 1.5, 17.0, 21.0);
    // parapet cap, roof, and the blade edges at the south-west corner
    box(0, 72, -0.35, 0, PAR, PAR + 0.25, WHITE);
    cap([[0, 0], [0, -12.4], [65.3, -14.8], [72, 0]], PAR, 0x8d8a86);
    box(-0.45, 0, -0.45, 0.25, 14.2, 21.6, WHITE);
    box(-0.45, 0, -0.45, 0.25, 8.4, 13.6, WHITE);
    wall([0, 0], [0, -2.4], 4.1, PAR, WHITE);
    // angled east end of the south bar
    const eastEnd = [[65.3, -14.8], [67.5, -14.4], [67.7, -8.1], [72, 0]];
    for (let i = 0; i < 3; i++) {
      shopfront(eastEnd[i], eastEnd[i + 1], 4.2);
      floors(eastEnd[i], eastEnd[i + 1], 4.2, PAR);
    }
    // here the sunshades are deep blades standing square to the glass, reading as a comb from along the face
    for (let i = 0; i < 3; i++) {
      const [au, av] = eastEnd[i], [cu, cv] = eastEnd[i + 1], L = Math.hypot(cu - au, cv - av);
      const tu = (cu - au) / L, tv = (cv - av) / L;
      for (let t = 0.3; t < L - 0.1; t += 0.8) {
        const k = i * 40 + Math.round(t * 3), y0 = 5.6 + rnd(k) * 0.7, y1 = 21.2 + rnd(k + 1) * 0.9;
        const q = (out, y) => [au + tu * t + tv * out, av + tv * t - tu * out, y];
        quad([q(0.12, y0), q(0.85, y0), q(0.85, y1), q(0.12, y1)], ZINC[k % 3]);
        beam(q(0.85, y0), q(0.85, y1), 0.09, STEEL);
      }
    }

    // ---------------- west face either side of the bank ----------------
    shopfront([1.1, -2.4], [1.1, -12.4]);
    floors([1.1, -2.4], [1.1, -12.4], 3.9, PAR);
    screen([1.1, -2.2], [1.1, -11.8], 4.6, 12.2);
    screen([1.1, -2.2], [1.1, -11.8], 12.0, 20.4);
    shopfront([1.1, -32], [1.1, -48]);
    floors([1.1, -32], [1.1, -48], 3.9, PAR);
    screen([0.9, -32.8], [0.9, -48], 4.3, 11.4);
    screen([0.9, -32.8], [0.9, -40], 11.2, 21.6);
    screen([1.3, -40], [1.3, -48], 11.2, 19.6);
    box(0.2, 1.4, -12.8, -12.2, 3.9, 17.2, WHITE);                        // white edges framing the old stone
    box(0.2, 1.4, -32.6, -31.95, 3.9, 17.2, WHITE);

    // ---------------- west roof terrace above the bank ----------------
    cap([[1.1, -12.4], [1.1, -48], [14.6, -48], [14.6, -12.6]], 15.7, 0x97918a);
    floors([7, -12.4], [7, -32], 15.7, 21.4);
    screen([7, -12.4], [7, -32], 17.4, 22.2, { pitch: 1.0 });
    wall([7, -32], [1.1, -32], 15.7, PAR, WHITE);
    wall([1.1, -12.4], [7, -12.4], 15.7, PAR, WHITE);
    cap([[7, -12.4], [7, -32], [14.6, -32], [14.6, -12.6]], 21.4, 0x8d8a86);
    for (const [u, v, r] of [[4.2, -20, 1.0], [4.8, -22, 0.8], [4.0, -25.5, 1.1]]) {
      const [x, z] = W(u, v);
      kit.cylinder(x, Y + 15.7, z, 0.12, 1.6, TIMBER, { seg: 5 });
      kit.cone(x, Y + 16.9, z, r, 2.6, 0x66753c, { seg: 7 });
    }
    // glass balustrade with the DESIGN lettering (strokes on a 0..2 x 0..4 grid)
    box(1.0, 1.1, -31.9, -12.5, 15.7, 18.55, 0x39464f);
    beam([1.05, -31.9, 18.6], [1.05, -12.5, 18.6], 0.08, STEEL);
    const GLYPH = {
      D: [[0, 0, 0, 4], [0, 4, 1.3, 4], [1.3, 4, 2, 3], [2, 3, 2, 1], [2, 1, 1.3, 0], [1.3, 0, 0, 0]],
      E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.6, 2], [0, 0, 2, 0]],
      S: [[2, 4, 0, 4], [0, 4, 0, 2], [0, 2, 2, 2], [2, 2, 2, 0], [2, 0, 0, 0]],
      I: [[1, 0, 1, 4]],
      G: [[2, 4, 0, 4], [0, 4, 0, 0], [0, 0, 2, 0], [2, 0, 2, 2], [2, 2, 1, 2]],
      N: [[0, 0, 0, 4], [0, 4, 2, 0], [2, 0, 2, 4]],
    };
    // reading from the west, left is north: letters advance southward (+v)
    [...'DESIGN'].forEach((ch, i) => {
      for (const [a, b0, c, d] of GLYPH[ch]) beam([0.92, -27.6 + i * 1.75 + a * 0.45, 17.1 + b0 * 0.31], [0.92, -27.6 + i * 1.75 + c * 0.45, 17.1 + d * 0.31], 0.18, TEAL);
    });
    quad([[0.95, -31.4, 17.1], [0.95, -29.6, 17.1], [0.95, -29.6, 18.35], [0.95, -31.4, 18.35]], 0x1d4f86);

    // ---------------- the 1856 bank facade ----------------
    bank({ kit, wall, box, beam, V3, Y, base });

    // ---------------- low north-west wing with its roof terrace ----------------
    shopfront([0.6, -48], [0.4, -64]);
    shopfront([0.4, -64], [10, -64]);
    shopfront([10, -64], [13, -48]);
    const nw = [[0.6, -48], [0.4, -64], [10, -64], [13, -48]];
    for (let i = 0; i < 3; i++) wall(nw[i], nw[i + 1], 3.9, 8.6, FRAME, { surf: SURF.curtain });
    screen([0.6, -48.2], [0.4, -64], 4.0, 9.0, { jag: 0.3 });
    screen([0.4, -64], [10, -64], 4.0, 9.0, { jag: 0.3 });
    screen([10, -64], [13, -48], 4.0, 9.0, { jag: 0.3 });
    cap(nw, 8.6, 0x9d9a94);
    box(3.4, 8.2, -61, -53, 8.6, 9.0, 0x8a6a45);
    box(3.6, 8.0, -60.8, -53.2, 9.0, 9.08, 0x7d7436);
    // timber-slat studio on top of the west block, seen over the terrace
    block([[1.6, -40], [1.6, -48], [14.4, -48], [14.4, -40]], 15.7, 21.2, TIMBER);
    for (let u = 2; u < 14.4; u += 0.75) box(u, u + 0.2, -48.22, -48, 15.9, 21.4, 0x93633f);
    floors([1.1, -48], [14.4, -48], 8.6, 15.7);
    screen([1.5, -48], [13, -48], 10.0, 15.6);

    // ---------------- north face ----------------
    const north = [[14.6, -52], [34.6, -52], [34.7, -48.5], [44, -48.5], [44, -51.7], [51.2, -48]];
    shopfront([14.4, -44], [14.6, -52], 4.2);
    for (let i = 0; i < 5; i++) {
      shopfront(north[i], north[i + 1], 4.0);
      wall(north[i], north[i + 1], 4.0, 5.5, WHITE);
      floors(north[i], north[i + 1], 5.5, PAR);
    }
    floors([14.4, -44], [14.6, -52], 4.2, PAR);
    wall([14.4, -48], [14.4, -44], 8.6, PAR, WHITE);
    screen([14.6, -52], [24, -52], 9.0, 21.4);
    screen([24.6, -52], [34.6, -52], 8.4, 15.2);
    screen([25.5, -51.4], [34, -51.4], 15.6, 20.6);
    screen([34.7, -48.5], [44, -48.5], 8.8, 19.0);
    screen([44, -51.7], [51.2, -48], 8.4, 14.0);
    cap([[14.4, -44], [14.6, -52], ...north.slice(1), [51.2, -32], [14.4, -32]], PAR, 0x8d8a86);
    cap([[14.6, -12.6], [14.6, -32], [65.4, -32], [65.3, -14.8]], PAR, 0x8d8a86);

    // ---------------- cantilevered north-east box over the entry ----------------
    const SOF = 7.4, TOP = 21.8;
    floors([51.2, -47], [51.2, -60], SOF, TOP - 0.6);
    floors([51.2, -60], [65.3, -60], SOF, TOP - 0.6);
    floors([65.3, -60], [65.3, -47], SOF, TOP - 0.6);
    floors([65.3, -47], [65.3, -30], 4.2, TOP - 2);
    quad([[51.2, -60.4, SOF], [65.5, -60.4, SOF], [65.5, -47, SOF], [51.2, -47, SOF]], SOFFIT, 0, new THREE.Vector3(0, -1, 0));
    box(51.2, 65.5, -60.3, -59.9, SOF, SOF + 0.3, STEEL);
    cap([[51.2, -32], [51.2, -60], [65.3, -60], [65.3, -32]], TOP - 0.6, 0x8d8a86);
    // north end: open steel frame with blades in two bands, floors showing between
    screen([51.2, -60.1], [65.5, -60.1], 7.6, 12.4, { pitch: 1.25, width: 0.5 });
    screen([51.2, -60.1], [65.5, -60.1], 16.4, 22.2, { pitch: 1.25, width: 0.5 });
    screen([51.2, -60.1], [65.5, -60.1], 12.4, 16.4, { pitch: 3.4, width: 0.3, jag: 0.2 });
    for (let u = 51.4; u <= 65.4; u += 3.45) beam([u, -60.7, SOF + 0.2], [u, -60.7, TOP], 0.14, STEEL);
    screen([51.2, -48.5], [51.2, -60.2], 7.8, 15.0);
    screen([51.2, -48.5], [51.2, -60.2], 14.8, 22.0);
    // long east side: the densest screen
    screen([65.5, -60.2], [65.5, -44], 7.6, 15.0);
    screen([65.5, -60.2], [65.5, -44], 14.8, 22.3);
    screen([65.5, -44], [65.4, -30.3], 6.6, 13.0);
    screen([65.5, -44], [65.4, -30.3], 12.8, 20.6);
    // east side of the atrium block, facing the entry court
    shopfront([65.3, -47], [65.4, -30.3], 4.2);
    shopfront([65.4, -30.3], [65.3, -14.8], 4.2);
    floors([65.4, -30.3], [65.3, -14.8], 4.2, PAR);
    screen([65.4, -30.3], [65.3, -14.8], 9.4, 19.8);
    box(65.3, 66.6, -30.3, -14.8, 4.2, 5.3, WHITE);
    // recessed two-storey entry under the free cantilever, with a white first-floor band
    shopfront([51.2, -47], [65.3, -47], 4.2);
    floors([51.2, -47], [65.3, -47], 4.2, SOF);
    box(50.6, 65.5, -48.4, -47, 4.0, 5.3, WHITE);
    // white external stair falling east from the first floor, solid sloping side walls
    const A = 65.5, B = 79.2, v0 = -47.4, v1 = -43.2;
    for (const [v, n] of [[v0, -1], [v1, 1]]) {
      quad([[A, v, 2.9], [B - 3.4, v, base], [B, v, 1.0], [A, v, 6.3]], WHITE, 0, new THREE.Vector3(-n * S, 0, n * C));
      beam([A, v, 6.38], [B, v, 1.08], 0.16, WHITE);
    }
    for (let i = 0; i < 18; i++) {
      const u = A + (B - A) * i / 18;
      box(u, u + (B - A) / 18, v0 + 0.1, v1 - 0.1, Math.max(base, 5.0 * (1 - (i + 1) / 18) - 0.45), 5.1 * (1 - i / 18), CONC);
    }
    box(65.3, 66.6, -47.4, -30.3, 4.2, 5.3, WHITE);

    // ---------------- roof: pleated skylights over the atrium ----------------
    for (let i = 0; i < 8; i++) {
      const [x, z] = W(18 + i * 4, -26);
      kit.roof(x, Y + PAR, z, 16, 3.4, 2.0, 0xd9d6cc, { rot: ROT + Math.PI / 2, surf: 0, overhang: 0.1, gableColor: 0x56626c, gableSurf: 1 });
    }
    box(38, 50, -47, -37, PAR, PAR + 2.2, 0xb6b3ad);

    const seats = forecourt({ kit, ground, V3 });

    const ring = (pts, top) => ({ r: pts.map((p) => W(...p)), top: Y + top });
    return {
      colliders: [
        ring([[0, 0], [1.1, -12.4], [0.3, -12.4], [0.3, -32], [-0.5, -32], [-0.4, -48], [0.4, -64], [10, -64], [13, -48],
          [14.4, -44], [14.6, -52], [34.6, -52], [34.7, -48.5], [44, -48.5], [44, -51.7], [51.2, -48], [51.2, -47],
          [65.5, -47], [65.3, -14.8], [67.5, -14.4], [67.7, -8.1], [72, 0], [72, -1.0], [64, -0.8], [54, 0.7], [1, 0.7]], PAR),
        ring([[65.5, -47.5], [79.2, -47.5], [79.2, -43.1], [65.5, -43.1]], 3),
        ...seats,
      ],
      // one mapped tree would stand right in front of the glazed corner, where there is none
      clear: [bd.r, [[248.4, -117.4], [250.4, -117.4], [250.4, -115.4], [248.4, -115.4]]],
    };
  },
};

// The forecourt south and east of the building: seat edge round the lawn, timber platform benches, lamp posts, sign,
// bike hoops, planting beds and the stone balls by the entry. Returns the colliders for the bulky things.
function forecourt({ kit, ground, V3 }) {
  const colliders = [];
  const G = (u, v) => ground(...W(u, v));
  /** Box in the local frame, its foot y0 above (u,v)'s ground. */
  const box = (u, v, du, dv, y0, h, col, surf = 0) => {
    const [x, z] = W(u, v);
    kit.box(x, G(u, v) + y0, z, du, h, dv, col, { rot: ROT, surf });
  };
  const at = (u, v, y) => { const [x, z] = W(u, v); return [x, G(u, v) + y, z]; };
  const solid = (u, v, du, dv, top) => colliders.push({
    r: [W(u - du / 2, v - dv / 2), W(u + du / 2, v - dv / 2), W(u + du / 2, v + dv / 2), W(u - du / 2, v + dv / 2)], top: G(u, v) + top,
  });

  // low pale seat wall with a timber top along the lawn's southern edge, in short pieces that follow the ground
  for (let u = 11; u < 63; u += 1.7) {
    const u1 = u + 1.7, v0 = along(EDGE, u), v1 = along(EDGE, u1);
    kit.beam(at(u, v0, 0.1), at(u1, v1, 0.1), 0.42, 0xc9c3b6);
    if (u % 13 < 8) kit.beam(at(u, v0, 0.36), at(u1, v1, 0.36), 0.13, 0x8d7053);
  }
  // broad slatted timber benches on steel frames, with a bolster rail along the back
  for (const [u, v] of [[60.5, 13.2], [70.5, 11]]) {
    for (let i = 0; i < 6; i++) box(u, v - 0.6 + i * 0.24, 3.4, 0.2, 0.42, 0.08, i % 2 ? 0x8b755d : 0x7d674f);
    for (const du of [-1.3, 1.3]) { box(u + du, v, 0.14, 1.34, 0.3, 0.12, DARK); for (const dv of [-0.55, 0.55]) box(u + du, v + dv, 0.12, 0.12, -0.05, 0.36, DARK); }
    for (const du of [-1.2, 1.2]) box(u + du, v - 0.68, 0.08, 0.08, 0.4, 0.45, STEEL);
    box(u, v - 0.68, 2.9, 0.2, 0.82, 0.2, 0x5c554e);
    solid(u, v, 3.4, 1.4, 0.55);
  }
  // tall grey lamp posts with twin flat heads
  for (const [u, v] of [[30, 17.4], [55, 14.6], [74.5, 6], [75, -31]]) {
    const [x, z] = W(u, v), y = G(u, v);
    kit.cylinder(x, y - 0.1, z, 0.1, 6.8, 0x9a9da0, { seg: 6, rTop: 0.07 });
    for (const s of [-1, 1]) {
      kit.beam(at(u, v, 6.45), at(u + s * 0.75, v, 6.6), 0.07, 0x9a9da0);
      box(u + s * 0.85, v, 0.55, 0.32, 6.57, 0.12, 0x77797c);
      box(u + s * 0.85, v, 0.34, 0.2, 6.52, 0.05, 0xffe2ae, SURF.lamp);
    }
    solid(u, v, 0.3, 0.3, 3);
  }
  // blue wayfinding sign
  box(52.6, 17, 0.1, 0.1, -0.05, 2.5, 0x14245a);
  box(53, 17, 0.75, 0.08, 1.55, 0.95, 0x14245a);
  box(53, 17, 0.7, 0.09, 0.75, 0.82, 0xd9d6cc);
  solid(52.9, 17, 0.8, 0.2, 2);
  // bike hoops with a couple of bikes
  const wheel = new THREE.TorusGeometry(0.31, 0.028, 3, 10);
  for (let i = 0; i < 6; i++) {
    const u = 56.5 + i * 1.15;
    for (const dv of [-0.33, 0.33]) box(u, 15.4 + dv, 0.06, 0.06, -0.05, 0.85, 0xb9bbbd);
    box(u, 15.4, 0.06, 0.72, 0.78, 0.06, 0xb9bbbd);
    solid(u, 15.4, 0.15, 0.8, 0.85);
    if (i !== 2 && i !== 3) continue;
    const bu = u + 0.18, col = i === 2 ? 0x2f4a3c : 0x3a3638;
    for (const dv of [-0.5, 0.5]) kit.add(wheel, 0x231f20, 0, new THREE.Matrix4().makeRotationY(ROT + Math.PI / 2).setPosition(...at(bu, 15.4 + dv, 0.34)));
    for (const [[a, ya], [c, yc]] of [[[-0.5, 0.34], [-0.18, 0.72]], [[-0.5, 0.34], [-0.02, 0.36]], [[-0.02, 0.36], [-0.2, 0.76]],
      [[-0.18, 0.72], [0.32, 0.76]], [[-0.02, 0.36], [0.32, 0.76]], [[0.5, 0.34], [0.3, 0.96]]]) kit.beam(at(bu, 15.4 + a, ya), at(bu, 15.4 + c, yc), 0.035, col);
  }
  wheel.dispose();
  // clipped hedge behind the hoops; mulched beds of low shrubs further west
  for (let u = 47; u < 56; u += 1.5) box(u, 14.3, 1.55, 0.8, -0.1, 0.7, 0x5f6a33);
  solid(51.3, 14.3, 9, 0.8, 0.7);
  const bush = new THREE.IcosahedronGeometry(1, 0);
  for (const [u0, u1] of [[12, 23], [28, 39], [42, 46]]) {
    for (let u = u0; u < u1 - 0.1; u += 1.9) {
      const w = Math.min(1.9, u1 - u), e = along(EDGE, u + w / 2) + 1.4;
      const top = (a, c) => V3(a, c, G(a, c) - V3(a, c, 0).y + 0.05);
      kit.quad(top(u, e), top(u + w, e), top(u + w, 17.8), top(u, 17.8), 0x54402f);
    }
    for (let u = u0 + 0.6, i = 0; u < u1 - 0.4; u += 0.85, i++) {
      const v = 17 - rnd(u) * 2 * Math.min(1, (17.8 - along(EDGE, u) - 1.4) / 3), r = 0.3 + rnd(u + 3) * 0.28;
      kit.add(bush, i % 3 ? 0x5c6b30 : 0x6f7234, 0, new THREE.Matrix4().makeScale(r * 1.2, r * 0.8, r * 1.2).setPosition(...at(u, v, r * 0.5)));
    }
  }
  bush.dispose();
  // stone balls scattered by the entry
  const ball = new THREE.IcosahedronGeometry(1, 1);
  for (const [u, v, r] of [[74, -2.5, 0.48], [73, -19, 0.5], [75.5, -22.5, 0.34], [74, -26, 0.52], [76.5, -28.5, 0.3], [72.5, -35, 0.46]]) {
    kit.add(ball, 0xb3a28a, 0, new THREE.Matrix4().makeScale(r, r * 0.82, r).setPosition(...at(u, v, r * 0.7)));
    solid(u, v, r * 1.6, r * 1.6, r * 1.5);
  }
  ball.dispose();
  return colliders;
}

// Joseph Reed's two-storey Renaissance Revival front, 19.6 m of sandstone on a bluestone plinth.
// p runs across the facade from its centre (+p = north), y is height, d is how far a part stands proud of the wall.
function bank({ kit, wall, box, beam, V3, Y, base }) {
  const FU = 0.75, V0 = -12.4, V1 = -32, MID = (V0 + V1) / 2, L = V0 - V1;
  const fbox = (p0, p1, y0, y1, d, col, surf = 2) => box(FU - d, FU + 0.05, MID - p1, MID - p0, y0, y1, col, surf);
  const fp = (p, y, d) => [FU - d, MID - p, y];
  const BAYS = [-2.95, 0, 2.95], ENDS = [-7.45, 7.45];

  const openings = [];
  const open = (p, w, sill, h, arch) => openings.push({ u: L / 2 + p - w / 2, w, sill: sill - base, h, arch });
  for (const p of BAYS) { open(p, 1.45, 2.5, 3.9, 'round'); open(p, 1.3, 9.7, 2.35, 'flat'); }
  for (const p of ENDS) { open(p, 1.55, 0.35, 3.9, 'round'); open(p, 1.15, 9.6, 2.3, 'flat'); }
  wall([FU, V0], [FU, V1], base, 15.7, STONE, { openings, depth: 0.45, glass: PANE, trim: STONE_D, mullion: STONE_L, surf: 2 });
  for (const p of ENDS) {                                                   // timber doors with fanlights
    fbox(p - 0.75, p + 0.75, 0.3, 3.35, -0.3, DOOR, 0);
    for (const s of [-1, 1]) for (let y = 0.6; y < 3; y += 0.8) fbox(p + s * 0.36 - 0.25, p + s * 0.36 + 0.25, y, y + 0.55, -0.26, 0x5c3b2c, 0);
    // oval window above each door
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2, c = (i + 1) / 10 * Math.PI * 2;
      const q = (t) => fp(p + Math.cos(t) * 0.62, 6.35 + Math.sin(t) * 0.4, 0.14);
      beam(q(a), q(c), 0.16, STONE_L);
      kit.tri(V3(...fp(p, 6.35, 0.06)), V3(...q(a)), V3(...q(c)), PANE, SURF.glass, new THREE.Vector3(-C, 0, -S));
    }
  }
  const archivolt = (p, spring, r, d = 0.14, t = 0.24) => {
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI, c = (i + 1) / 7 * Math.PI;
      beam(fp(p + Math.cos(a) * r, spring + Math.sin(a) * r, d), fp(p + Math.cos(c) * r, spring + Math.sin(c) * r, d), t, STONE_L);
    }
    fbox(p - 0.14, p + 0.14, spring + r - 0.22, spring + r + 0.3, d + 0.12, STONE_L);   // keystone
  };
  const column = (p, y0, y1, r, d) => {
    const [u, v] = fp(p, 0, d), [x, z] = W(u, v);
    kit.cylinder(x, Y + y0 + 0.25, z, r, y1 - y0 - 0.6, STONE_L, { seg: 8, rTop: r * 0.86, open: true });
    fbox(p - r * 1.35, p + r * 1.35, y0, y0 + 0.25, d + r, STONE_L);
    fbox(p - r * 1.45, p + r * 1.45, y1 - 0.36, y1, d + r * 1.2, STONE_D);
  };
  for (const p of BAYS) {
    archivolt(p, 5.67, 0.98);
    archivolt(p, 12.2, 0.88, 0.16);
    fbox(p - 0.68, p + 0.68, 12.05, 12.22, 0.18, STONE_L);
    for (const s of [-1, 1]) {                                              // colonnettes carrying each arch
      column(p + s * 0.95, 2.45, 5.75, 0.13, 0.17);
      column(p + s * 0.93, 9.6, 12.2, 0.12, 0.17);
    }
  }
  for (const p of ENDS) {
    archivolt(p, 3.45, 1.02);
    for (const s of [-1, 1]) fbox(p + s * 1.0 - 0.14, p + s * 1.0 + 0.14, 0.3, 3.45, 0.16, STONE_L);
    // pedimented upper window
    for (const s of [-1, 1]) fbox(p + s * 0.75 - 0.11, p + s * 0.75 + 0.11, 9.4, 12.0, 0.14, STONE_L);
    fbox(p - 1.0, p + 1.0, 12.05, 12.35, 0.24, STONE_L);
    beam(fp(p - 1.05, 12.4, 0.18), fp(p, 13.05, 0.18), 0.2, STONE_L);
    beam(fp(p, 13.05, 0.18), fp(p + 1.05, 12.4, 0.18), 0.2, STONE_L);
  }
  // giant order on both storeys, pilasters at the end bays
  for (const p of [-4.45, -1.48, 1.48, 4.45]) { column(p, 2.4, 7.25, 0.3, 0.42); column(p, 9.6, 13.8, 0.25, 0.4); }
  for (const p of [-9.45, -5.95, 5.95, 9.45]) for (const [y0, y1] of [[2.4, 7.25], [9.6, 13.8]]) {
    fbox(p - 0.3, p + 0.3, y0, y1, 0.22, STONE_L);
    fbox(p - 0.4, p + 0.4, y1 - 0.36, y1, 0.32, STONE_D);
  }
  const h = L / 2 + 0.05;
  // bluestone plinth, broken for the doors
  for (const [a, c] of [[-h, -8.45], [-6.45, 6.45], [8.45, h]]) { fbox(a, c, base, 1.15, 0.34, BLUE, 0); fbox(a, c, 1.15, 1.4, 0.42, 0x66636a, 0); }
  // balustrades: pale rail and balusters over a shadowed backing
  const balustrade = (a, c, y0, y1, d) => {
    fbox(a, c, y0, y1, 0.04, 0x6d5943, 0);
    fbox(a, c, y0, y0 + 0.14, d + 0.1, STONE_L);
    fbox(a, c, y1 - 0.16, y1, d + 0.12, STONE_L);
    const n = Math.floor((c - a) / 0.34);
    for (let i = 0; i < n; i++) { const p = a + (i + 0.5) * (c - a) / n; fbox(p - 0.07, p + 0.07, y0 + 0.14, y1 - 0.16, d, STONE_L, 0); }
  };
  for (const p of BAYS) { balustrade(p - 1.12, p + 1.12, 1.45, 2.45, 0.18); balustrade(p - 1.12, p + 1.12, 8.65, 9.65, 0.3); }
  for (const p of ENDS) balustrade(p - 1.05, p + 1.05, 8.65, 9.6, 0.2);
  for (const p of [-4.45, -1.48, 1.48, 4.45]) { fbox(p - 0.36, p + 0.36, 1.4, 2.45, 0.55, STONE); fbox(p - 0.34, p + 0.34, 8.65, 9.65, 0.5, STONE); }
  // entablatures: architrave, carved frieze, deep cornice
  const entablature = (y0, y1, y2) => {
    fbox(-h, h, y0, y0 + 0.28, 0.48, STONE_L);
    fbox(-h, h, y0 + 0.28, y1, 0.2, STONE_D);
    for (let p = -h + 0.3, i = 0; p < h - 0.3; p += 0.42, i++) {
      const c = y0 + 0.28 + (y1 - y0 - 0.28) * (0.5 + 0.2 * Math.sin(i * 1.4));
      fbox(p - 0.14, p + 0.14, c - 0.2 - rnd(i) * 0.1, c + 0.2 + rnd(i + 2) * 0.1, 0.3, STONE_L, 0);
      fbox(p - 0.08, p + 0.08, y1 - 0.02, y1 + 0.16, 0.5, STONE_D, 0);     // dentils
    }
    fbox(-h - 0.1, h + 0.1, y1 + 0.16, y2 - 0.15, 0.62, STONE);
    fbox(-h - 0.2, h + 0.2, y2 - 0.15, y2, 0.8, STONE_L);
  };
  entablature(7.25, 8.05, 8.6);
  entablature(13.8, 14.85, 15.5);
  // crowning balustrade and pedestals
  balustrade(-h, h, 15.65, 16.7, 0.2);
  for (const p of [-9.4, -5.95, -1.48, 1.48, 5.95, 9.4]) fbox(p - 0.3, p + 0.3, 15.5, 16.85, 0.36, STONE);
}
