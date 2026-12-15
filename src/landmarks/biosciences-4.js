// BioSciences 4 (Building 147, "Zoology"): a long 1960s range of tan brick over a ground floor you can walk through.
// West, facing the Zoology Lawn: dark glazing set back behind square concrete columns, a deck with a white pipe
// rail, and four tiers of sloping grey-green metal sunshades. East, on the service road: brick base, the passage
// mouth lettered ZOOLOGY under a concrete band, hooded ribbon windows and a glazed bay standing out over the door,
// with a white arched footbridge just to the south. North end: brick with glasshouses on the roof, toward the System
// Garden. From Google Street View (user photospheres, "University Hall", 2013) and aerial view; the south end, the
// north block's walls and the low eastern annex are largely inferred.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const BRICK = 0xbd8f5c, BRICK_D = 0xa17748, CONC = 0xbcb3a2, CONC_D = 0x9e968a, WHITE = 0xe4e1d8, FRAME = 0x37322e;
const PANE = 0x3c4a52, DARK = 0x2f3438, HOOD = 0x717d76, HOOD_D = 0x58635e, SOFFIT = 0x8f877b, TIMBER = 0xa9855c;
const MULCH = 0x5a3a2a, SHRUB = [0x5f7136, 0x77803a, 0x4d6030], LEAF = [0x8a8a34, 0xb0702c, 0x6f7c33], TRUNK = 0x5a4436;

const DECK = 5.2, TIERS = [5.2, 8.5, 11.8], TOP = 15.1, NORTH_TOP = 10.8, ANNEX_TOP = 7.9;
const UNDER = DECK - 0.6;                                  // soffit of the deck and ceiling of the passage

// local frame about (-115,-150): u runs east, v south, turned 5.65 degrees like the building
const C = 0.99514, S = 0.09845;
const W = (u, v) => [-115 + u * C - v * S, -150 + u * S + v * C];
const L = (x, z) => [(x + 115) * C + (z + 150) * S, -(x + 115) * S + (z + 150) * C];
const VN = -7.3, VS = -1.4;                                // the passage, north and south walls

// the footprint, split into the four-storey range, the north block and the low eastern annex
const J = [-97.3, -172.6];
const SW0 = [-129.59, -119.99], NW0 = [-124.09, -175.25];
const MAIN = [[-124.55, -116.33], [-124.24, -119.48], SW0, NW0, [-121.06, -174.95], J, [-98.77, -157.77],
  [-99.76, -147.84], [-98.28, -147.69], [-99.08, -139.65], [-100.56, -139.8], [-103.1, -114.23]];
const NORTH = [[-121.06, -174.95], [-118.25, -203.26], [-93.43, -200.82], [-96.25, -172.52], J];
const ANNEX = [J, [-96.25, -172.52], [-89.2, -171.83], [-90.51, -158.65], [-84.52, -158.07], [-84.95, -153.72],
  [-90.94, -154.31], [-90.68, -156.97], [-98.77, -157.77]];
// ground floor: the west face stands 1.4 m back under the deck
const back = ([x, z]) => [x + 1.4 * C, z + 1.4 * S];
const GROUND = MAIN.map((p) => (p === SW0 || p === NW0 ? back(p) : p));

/** Keep the part of a ring on one side of v = at (keep = -1: north of it, +1: south). */
function clip(ring, at, keep) {
  const out = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], a = (L(...p)[1] - at) * keep, c = (L(...q)[1] - at) * keep;
    if (a >= 0) out.push(p);
    if (a * c < 0) { const t = a / (a - c); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return out;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UPN = V(0, 1, 0);
const frame = (p0, p1) => {
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / len, uz = (p1[1] - p0[1]) / len;
  const p = (u, o = 0) => [p0[0] + ux * u + uz * o, p0[1] + uz * u - ux * o];
  return { L: len, p, n: V(uz, 0, -ux), along: V(ux, 0, uz), rot: Math.atan2(-uz, ux), at: (u, y, o = 0) => { const q = p(u, o); return V(q[0], y, q[1]); } };
};
const edges = (ring) => ring.map((p, i) => frame(p, ring[(i + 1) % ring.length]));
const oct = ([x, z], r) => Array.from({ length: 8 }, (_, k) => [x + r * Math.cos(k * Math.PI / 4), z + r * Math.sin(k * Math.PI / 4)]);

// block capitals as strokes on a 1 x 2 grid
const GLYPH = {
  Z: [[0, 2, 1, 2], [1, 2, 0, 0], [0, 0, 1, 0]], O: [[0, 0, 1, 0], [1, 0, 1, 2], [1, 2, 0, 2], [0, 2, 0, 0]],
  L: [[0, 2, 0, 0], [0, 0, 1, 0]], G: [[1, 2, 0, 2], [0, 2, 0, 0], [0, 0, 1, 0], [1, 0, 1, 0.9], [1, 0.9, 0.5, 0.9]],
  Y: [[0, 2, 0.5, 1], [1, 2, 0.5, 1], [0.5, 1, 0.5, 0]],
};

export default {
  id: 'biosciences-4', name: 'BioSciences 4 (Building 147)',
  replaces: ['w22871394'],

  build({ kit, ground, b }) {
    const bd = b('w22871394'), BASE = bd.y0 - 0.9;
    let seed = 147; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const colliders = [NORTH, ANNEX];

    const panel = (f, u0, u1, y0, y1, o, c, surf = 0) => kit.quad(f.at(u0, y0, o), f.at(u1, y0, o), f.at(u1, y1, o), f.at(u0, y1, o), c, surf, f.n);
    const ledge = (f, u0, u1, y0, y1, o, c, surf = 0, bk = 0) => {
      panel(f, u0, u1, y0, y1, o, c, surf);
      kit.quad(f.at(u0, y1, o), f.at(u1, y1, o), f.at(u1, y1, bk), f.at(u0, y1, bk), c, 0, UPN);
      kit.quad(f.at(u0, y0, o), f.at(u1, y0, o), f.at(u1, y0, bk), f.at(u0, y0, bk), c, 0, V(0, -1, 0));
      for (const [u, s] of [[u0, -1], [u1, 1]]) kit.quad(f.at(u, y0, bk), f.at(u, y0, o), f.at(u, y1, o), f.at(u, y1, bk), c, surf, f.along.clone().multiplyScalar(s));
    };
    const mullions = (f, u0, u1, y0, y1, o, step, c = FRAME) => {
      const n = Math.max(1, Math.round((u1 - u0) / step));
      for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; panel(f, u - 0.04, u + 0.04, y0, y1, o, c); }
      panel(f, u0, u1, y0 + (y1 - y0) * 0.68, y0 + (y1 - y0) * 0.68 + 0.06, o + 0.005, c);
    };

    /** Sloping standing-seam sunshade: from the wall at yTop out and down to a lip at yLip. */
    const hood = (f, u0, u1, yLip, yTop, out) => {
      const A = f.at(u0, yTop, 0.03), Bt = f.at(u1, yTop, 0.03), Cn = f.at(u1, yLip, out), D = f.at(u0, yLip, out);
      kit.quad(A, Bt, Cn, D, HOOD, 0, f.n.clone().add(UPN));
      kit.quad(f.at(u0, yLip - 0.02, 0.03), f.at(u1, yLip - 0.02, 0.03), f.at(u1, yLip - 0.02, out), f.at(u0, yLip - 0.02, out), HOOD_D, 0, V(0, -1, 0));
      ledge(f, u0, u1, yLip - 0.1, yLip + 0.02, out, HOOD_D, 0, out - 0.08);
      for (const [u, s] of [[u0, -1], [u1, 1]]) kit.tri(f.at(u, yTop, 0.03), f.at(u, yLip, out), f.at(u, yLip, 0.03), HOOD_D, 0, f.along.clone().multiplyScalar(s));
      const n = Math.max(1, Math.round((u1 - u0) / 1.2));
      for (let k = 0; k <= n; k++) {
        const u = u0 + (u1 - u0) * k / n;
        kit.beam(f.at(u, yTop + 0.03, 0.05).toArray(), f.at(u, yLip + 0.04, out).toArray(), 0.06, HOOD_D);
      }
    };

    /** The upper storeys on one edge: tan brick, a ribbon window per tier, its hood and the floor band. */
    const tiers = (f, { deep = 0.85, skip = [] } = {}) => {
      const from = DECK;
      const long = f.L > 2.2;
      const openings = long ? TIERS.map((y) => ({ u: 0.3, w: f.L - 0.6, sill: y + 1.05 - from, h: 1.5 })) : [];
      kit.wall(f.p(0), f.p(f.L), from, TOP, BRICK, { surf: SURF.brick, trim: FRAME, depth: 0.3, glass: PANE, openings });
      for (const y of TIERS) {
        if (long) mullions(f, 0.3, f.L - 0.3, y + 1.05, y + 2.55, -0.26, 1.15);
        ledge(f, -0.05, f.L + 0.05, y + 3.0, y + 3.3, 0.08, CONC);
        if (long) {
          let u = 0.05;                                      // the hood breaks where a bay stands out
          for (const [a, c] of [...(y >= TIERS[1] ? skip : []), [f.L - 0.05, f.L]]) { if (a - u > 0.6) hood(f, u, a, y + 2.45, y + 3.18, deep); u = c; }
        }
      }
      ledge(f, -0.06, f.L + 0.06, TOP, TOP + 0.45, 0.1, CONC_D, 0, -0.3);
    };

    // ---------- upper storeys all round ----------
    const main = edges(MAIN);
    main.forEach((f, i) => {
      if (i === 4) { kit.wall(f.p(0), f.p(f.L), NORTH_TOP - 0.4, TOP, BRICK, { surf: SURF.brick }); return; }
      // edge 2 is the lawn front; on edge 5 the hoods break around the bay over the entrance
      tiers(f, { deep: i === 2 ? 1.0 : 0.75, skip: i === 5 ? [[f.L - 7.6, f.L - 0.2]] : [] });
    });

    // ---------- ground floor: two halves with the passage between ----------
    const west = frame(back(SW0), back(NW0));
    const onWest = (p) => Math.abs((p[0] - west.p(0)[0]) * west.n.x + (p[1] - west.p(0)[1]) * west.n.z) < 0.08;
    for (const half of [clip(GROUND, VN, -1), clip(GROUND, VS, 1)]) {
      colliders.push(half);
      half.forEach((p, i) => {
        const q = half[(i + 1) % half.length], f = frame(p, q);
        if (f.L < 0.1) return;
        const va = L(...p)[1], vc = L(...q)[1];
        const passage = (Math.abs(va - VN) < 0.02 && Math.abs(vc - VN) < 0.02) || (Math.abs(va - VS) < 0.02 && Math.abs(vc - VS) < 0.02);
        if (passage || (onWest(p) && onWest(q))) {           // dark glazed lobby walls
          kit.wall(p, q, BASE, UNDER, DARK, { surf: SURF.plain });
          const g = Math.max(ground(...p), ground(...q));
          panel(f, 0.2, f.L - 0.2, g + 0.25, UNDER - 0.2, 0.03, PANE, SURF.glass);
          mullions(f, 0.2, f.L - 0.2, g + 0.25, UNDER - 0.2, 0.06, 1.6);
          if (passage && f.L > 8) for (const k of [0.3, 0.68]) {
            const u = f.L * k, gy = ground(...f.p(u, 0.3));
            panel(f, u - 0.9, u + 0.9, gy, gy + 2.35, 0.08, 0x4a5257, SURF.glass); mullions(f, u - 0.9, u + 0.9, gy, gy + 2.35, 0.1, 0.9, CONC);
          }
          return;
        }
        const g = ground(...f.p(f.L / 2, 0.4)), n = Math.floor((f.L - 0.8) / 3.2);
        const openings = Array.from({ length: Math.max(0, n) }, (_, k) => ({ u: 0.4 + (f.L - 0.8) * (k + 0.5) / n - 0.9, w: 1.8, sill: g + 1.1 - BASE, h: 1.35 }));
        kit.wall(p, q, BASE, UNDER, BRICK, { surf: SURF.brick, trim: FRAME, depth: 0.22, glass: PANE, openings });
        for (const o of openings) mullions(f, o.u, o.u + o.w, g + 1.1, g + 2.45, -0.18, 0.6);
      });
    }

    // passage ceiling, ribs and drum lights
    {
      const uw = L(...west.p(west.L * 0.6))[0], ue = L(-99.1, -152.8)[0];
      const q = [W(uw, VN), W(ue, VN), W(ue, VS), W(uw, VS)];
      kit.flat(q, UNDER, SOFFIT, { down: true });
      for (let u = uw + 2; u < ue - 1; u += 3.4) {
        const a = W(u, VN), c = W(u, VS);
        kit.beam([a[0], UNDER - 0.1, a[1]], [c[0], UNDER - 0.1, c[1]], 0.24, CONC_D);
        for (const v of [VN + 1.6, VS - 1.6]) {
          const [x, z] = W(u + 1.7, v);
          kit.cylinder(x, UNDER - 0.32, z, 0.17, 0.32, WHITE, { seg: 8 });
          kit.flat(oct([x, z], 0.13), UNDER - 0.33, 0xfff0c4, { surf: SURF.lamp, down: true });
        }
      }
    }

    // ---------- the west side: soffit, deck slab, columns and pipe rail ----------
    {
      const f = frame(SW0, NW0);
      kit.quad(f.at(0, UNDER, 0.9), f.at(f.L, UNDER, 0.9), f.at(f.L, UNDER, -1.4), f.at(0, UNDER, -1.4), SOFFIT, 0, V(0, -1, 0));
      ledge(f, -0.1, f.L + 0.1, UNDER, DECK, 0.9, CONC, SURF.stone, -0.05);
      kit.quad(f.at(0, DECK + 0.01, 0.9), f.at(f.L, DECK + 0.01, 0.9), f.at(f.L, DECK + 0.01, 0), f.at(0, DECK + 0.01, 0), CONC_D, 0, UPN);
      for (const h of [0.55, 1.05]) kit.beam(f.at(0, DECK + h, 0.84).toArray(), f.at(f.L, DECK + h, 0.84).toArray(), 0.07, WHITE);
      for (let u = 0.1; u <= f.L; u += 2.3) kit.beam(f.at(u, DECK, 0.84).toArray(), f.at(u, DECK + 1.05, 0.84).toArray(), 0.06, WHITE);
      const count = 9;
      for (let k = 0; k <= count; k++) {
        const u = 0.3 + (f.L - 0.6) * k / count, q = f.p(u, -0.15), v = L(...q)[1];
        if (v > VN - 0.5 && v < VS + 0.5) continue;
        const g = ground(...q) - 0.3;
        kit.box(q[0], g, q[1], 0.48, UNDER - g, 0.48, CONC, { rot: f.rot, surf: SURF.stone });
        colliders.push(oct(q, 0.34));
      }
      // two columns framing the passage mouth
      for (const v of [VN - 0.3, VS + 0.3]) {
        const q = W(L(...f.p(f.L * 0.6))[0] + 0.1, v), g = ground(...q) - 0.3;
        kit.box(q[0], g, q[1], 0.55, UNDER - g, 0.55, CONC, { rot: f.rot, surf: SURF.stone });
        colliders.push(oct(q, 0.38));
      }
    }

    // ---------- the east front: concrete band, ZOOLOGY, and the glazed bay ----------
    {
      const f = main[5];                                     // runs south from the north block
      ledge(f, -0.05, f.L + 0.05, UNDER, DECK + 0.25, 0.14, CONC, SURF.stone);
      const g8 = main[6];
      ledge(g8, -0.05, g8.L + 0.05, UNDER, DECK + 0.25, 0.14, CONC, SURF.stone);
      // letters read left to right for someone facing west, i.e. from south to north on this face
      const pm = frame(W(L(-99.1, -152.8)[0] + 0.4, VS), W(L(-99.1, -152.8)[0] + 0.4, VN));
      ledge(pm, -0.6, pm.L + 0.6, UNDER, DECK + 0.3, 0.0, CONC, SURF.stone, -0.5);
      const word = 'ZOOLOGY', cw = 0.36, gap = 0.19, total = word.length * cw + (word.length - 1) * gap;
      [...word].forEach((ch, k) => {
        const u0 = (pm.L - total) / 2 + k * (cw + gap), y0 = UNDER + 0.2;
        for (const [a, c, d, e] of GLYPH[ch]) kit.beam(pm.at(u0 + a * cw, y0 + c * 0.28, 0.05).toArray(), pm.at(u0 + d * cw, y0 + e * 0.28, 0.05).toArray(), 0.11, 0x1c1a19);
      });
      // the glazed bay over the entrance, on a projecting slab
      const u0 = f.L - 7.6, u1 = f.L - 0.2, y0 = TIERS[1] + 0.35, y1 = TIERS[2] + 2.8;
      ledge(f, u0 - 0.15, u1 + 0.15, y0 - 0.55, y0, 1.45, CONC, SURF.stone);
      for (let k = 0; k <= 4; k++) { const u = u0 + 0.3 + (u1 - u0 - 0.75) * k / 4; ledge(f, u, u + 0.16, y0 - 0.8, y0 - 0.55, 1.2, CONC_D); }
      panel(f, u0, u1, y0, y1, 1.25, PANE, SURF.glass);
      mullions(f, u0 + 0.05, u1 - 0.05, y0, y1, 1.28, 0.82, WHITE);
      for (const [u, s] of [[u0, -1], [u1, 1]]) {
        kit.quad(f.at(u, y0, 0), f.at(u, y0, 1.25), f.at(u, y1, 1.25), f.at(u, y1, 0), BRICK, SURF.brick, f.along.clone().multiplyScalar(s));
      }
      ledge(f, u0 - 0.1, u1 + 0.1, y1, y1 + 0.28, 1.42, CONC_D);
      // downpipes
      for (const u of [u0 - 0.6, 6.0]) ledge(f, u - 0.07, u + 0.07, ground(...f.p(u, 0.3)), TOP, 0.22, 0x5b4a40);
    }

    // roof of the four-storey range, plant, flues and solar panels
    kit.flat(MAIN, TOP, 0xa9a69e);
    for (const [u, v, w, h, d] of [[3, 24, 5, 1.3, 7], [-3, 14, 3, 1.0, 4], [6, -16, 4, 1.5, 5], [-4, -20, 2.5, 0.9, 6]]) {
      const [x, z] = W(u, v);
      kit.box(x, TOP, z, w, h, d, 0xc9c6bc, { rot: -0.0985 });
    }
    for (const [u, v] of [[-2, -3], [-0.8, -3.6], [0.4, -3], [-1.4, -1.8], [-0.2, -1.6], [1.4, -2.2]]) {
      const [x, z] = W(u, v);
      kit.cylinder(x, TOP, z, 0.28, 3.1, 0xd9dbda, { seg: 8 }); kit.cylinder(x, TOP + 3.1, z, 0.38, 0.22, 0x9fa4a6, { seg: 8 });
    }
    for (let v = 4; v < 30; v += 2.2) for (const u of [8, 11.2]) {
      const [x, z] = W(u - 0.5, v - 26);
      kit.box(x, TOP + 0.12, z, 2.9, 0.08, 1.4, 0x2e3a52, { rot: -0.0985 });
    }

    // ---------- the north block: brick, three floors of windows, glasshouses and solar on the roof ----------
    edges(NORTH).forEach((f, i) => {
      if (i >= 3) return;                                    // the edges it shares with the rest
      const g = ground(...f.p(f.L / 2, 0.4)), n = Math.floor((f.L - 1) / 3.3);
      const openings = [1.0, 4.3, 7.6].flatMap((y) => Array.from({ length: n }, (_, k) => ({ u: 0.5 + (f.L - 1) * (k + 0.5) / n - 1.15, w: 2.3, sill: g + y - BASE, h: 1.45 })))
        .filter((o) => BASE + o.sill + o.h < NORTH_TOP - 0.3);
      kit.wall(f.p(0), f.p(f.L), BASE, NORTH_TOP, BRICK, { surf: SURF.brick, trim: FRAME, depth: 0.22, glass: PANE, openings });
      for (const o of openings) mullions(f, o.u, o.u + o.w, BASE + o.sill, BASE + o.sill + o.h, -0.18, 0.77);
      for (const y of [g + 3.2, g + 6.5]) ledge(f, -0.05, f.L + 0.05, y, y + 0.22, 0.08, CONC);
      ledge(f, -0.06, f.L + 0.06, NORTH_TOP, NORTH_TOP + 0.35, 0.1, CONC_D, 0, -0.3);
    });
    kit.flat(NORTH, NORTH_TOP - 0.05, 0xa29e95);
    for (const [v, len] of [[-46.5, 12], [-40, 12], [-33.5, 12]]) {
      const [x, z] = W(-1.5, v), rot = -0.0985;
      kit.box(x, NORTH_TOP, z, len, 1.5, 5.2, 0xb9c8c9, { rot, surf: SURF.glass });
      kit.roof(x, NORTH_TOP + 1.5, z, len, 5.2, 1.5, 0xa3babd, { rot, overhang: 0.12, gableColor: 0xb9c8c9, gableSurf: 1, surf: SURF.glass });
      for (let s = -len / 2; s <= len / 2 + 0.01; s += 1.5) {
        const P = (o, y) => { const q = W(-1.5 + s, v + o); return [q[0], y, q[1]]; };
        kit.beam(P(-2.66, NORTH_TOP), P(-2.66, NORTH_TOP + 1.5), 0.08, WHITE); kit.beam(P(2.66, NORTH_TOP), P(2.66, NORTH_TOP + 1.5), 0.08, WHITE);
        kit.beam(P(-2.66, NORTH_TOP + 1.52), P(0, NORTH_TOP + 3.04), 0.08, WHITE); kit.beam(P(0, NORTH_TOP + 3.04), P(2.66, NORTH_TOP + 1.52), 0.08, WHITE);
      }
    }
    for (let v = -48; v <= -32; v += 2.4) {
      const [x, z] = W(11.5, v);
      kit.box(x, NORTH_TOP + 0.3, z, 6.5, 0.08, 1.5, 0x2e3a52, { rot: -0.0985 });
    }

    // ---------- the low eastern annex ----------
    edges(ANNEX).forEach((f, i) => {
      if (i === 0 || i === ANNEX.length - 1) return;
      const g = ground(...f.p(f.L / 2, 0.4)), openings = i === 1 || i === 2 ? Array.from({ length: Math.floor(f.L / 3.4) }, (_, k) => ({ u: 1 + k * 3.4, w: 1.6, sill: g + 1.1 - BASE, h: 1.3 })).filter((o) => o.u + o.w < f.L - 0.3) : [];
      kit.wall(f.p(0), f.p(f.L), BASE, ANNEX_TOP, BRICK, { surf: SURF.brick, trim: FRAME, depth: 0.2, glass: PANE, openings });
      ledge(f, -0.06, f.L + 0.06, ANNEX_TOP, ANNEX_TOP + 0.25, 0.08, CONC_D, 0, -0.3);
    });
    kit.flat(ANNEX, ANNEX_TOP - 0.05, 0xa29e95);

    // ---------- the white arched footbridge over the service road ----------
    {
      const Z0 = -138.6, Z1 = -135.0, X0 = -101.3, X1 = -89.4, a0 = -99.5, a1 = -91.4;
      const g = ground(-95.5, -137), spring = g + 2.3, crown = g + 3.35, top = g + 4.25;
      const curve = Array.from({ length: 13 }, (_, k) => { const t = k / 6 - 1; return [(a0 + a1) / 2 + t * (a1 - a0) / 2, spring + (crown - spring) * Math.pow(Math.max(0, 1 - t * t), 0.4)]; });
      for (const [z, nz] of [[Z0, -1], [Z1, 1]]) {
        const n = V(0, 0, nz);
        for (let k = 0; k < 12; k++) kit.quad(V(curve[k][0], curve[k][1], z), V(curve[k + 1][0], curve[k + 1][1], z), V(curve[k + 1][0], top, z), V(curve[k][0], top, z), WHITE, 0, n);
        for (const [x0, x1] of [[X0, a0], [a1, X1]]) kit.quad(V(x0, BASE, z), V(x1, BASE, z), V(x1, top, z), V(x0, top, z), WHITE, 0, n);
        for (const h of [0.55, 1.05]) kit.beam([X0, top + h, z - nz * 0.1], [X1, top + h, z - nz * 0.1], 0.07, FRAME);
        for (let x = X0; x <= X1; x += 0.5) kit.beam([x, top, z - nz * 0.1], [x, top + 1.05, z - nz * 0.1], 0.035, FRAME);
      }
      for (let k = 0; k < 12; k++) kit.quad(V(curve[k][0], curve[k][1], Z0), V(curve[k + 1][0], curve[k + 1][1], Z0), V(curve[k + 1][0], curve[k + 1][1], Z1), V(curve[k][0], curve[k][1], Z1), 0xcfccc3, 0, V(0, -1, 0));
      for (const [x, nx] of [[a0, 1], [a1, -1]]) kit.quad(V(x, BASE, Z0), V(x, BASE, Z1), V(x, spring, Z1), V(x, spring, Z0), WHITE, 0, V(nx, 0, 0));
      kit.quad(V(X1, BASE, Z0), V(X1, BASE, Z1), V(X1, top, Z1), V(X1, top, Z0), WHITE, 0, V(1, 0, 0));
      kit.quad(V(X0, top, Z0), V(X1, top, Z0), V(X1, top, Z1), V(X0, top, Z1), CONC_D, 0, UPN);
      for (const [x0, x1] of [[X0, a0], [a1, X1]]) colliders.push([[x0, Z0], [x1, Z0], [x1, Z1], [x0, Z1]]);
    }

    // ---------- the ground about it ----------
    const tuft = (x, z, r, c, lift = 0.55) => {
      const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, 0.75, 1); g.rotateY(rnd() * 6); g.translate(x, ground(x, z) + r * lift, z); kit.add(g, c);
    };
    /** A bed given as a local rectangle: mulch, kerb and shrubs. */
    const bed = (u0, u1, v0, v1, n, size) => {
      const steps = Math.max(1, Math.ceil((u1 - u0) / 2)), P = (u, v, lift) => { const q = W(u, v); return V(q[0], ground(q[0], q[1]) + lift, q[1]); };
      for (let k = 0; k < steps; k++) {
        const a = u0 + (u1 - u0) * k / steps, c = u0 + (u1 - u0) * (k + 1) / steps;
        kit.quad(P(a, v0, 0.07), P(c, v0, 0.07), P(c, v1, 0.07), P(a, v1, 0.07), MULCH, 0, UPN);
        for (const v of [v0, v1]) kit.beam(P(a, v, 0.08).toArray(), P(c, v, 0.08).toArray(), 0.14, CONC_D);
      }
      for (let k = 0; k < n; k++) {
        const q = W(u0 + (u1 - u0) * (k + 0.2 + rnd() * 0.6) / n, v0 + 0.25 + rnd() * Math.max(0.05, v1 - v0 - 0.5));
        tuft(q[0], q[1], size * (0.7 + rnd() * 0.6), SHRUB[k % 3]);
      }
    };
    const sapling = (u, v, h) => {
      const [x, z] = W(u, v), g = ground(x, z);
      kit.cylinder(x, g, z, 0.11, h * 0.65, TRUNK, { seg: 5, rTop: 0.06 });
      for (let k = 0; k < 4; k++) {
        const s = new THREE.IcosahedronGeometry(0.55 + rnd() * 0.35, 0);
        s.translate(x + rnd() * 0.9 - 0.45, g + h * (0.55 + k * 0.14), z + rnd() * 0.9 - 0.45); kit.add(s, LEAF[(k + Math.round(h)) % 3]);
      }
      colliders.push(oct([x, z], 0.16));
    };

    const uw = L(...frame(SW0, NW0).p(33.5))[0];             // u of the west face at the passage
    // brick-paved aprons at both mouths of the passage
    const apron = (u0, u1, v0, v1) => {
      const nu = Math.ceil((u1 - u0) / 1.2), nv = Math.ceil((v1 - v0) / 1.2);
      const P = (u, v) => { const q = W(u, v); return V(q[0], ground(q[0], q[1]) + 0.055, q[1]); };
      for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) {
        const a = u0 + (u1 - u0) * i / nu, c = u0 + (u1 - u0) * (i + 1) / nu, d = v0 + (v1 - v0) * k / nv, e = v0 + (v1 - v0) * (k + 1) / nv;
        kit.quad(P(a, d), P(c, d), P(c, e), P(a, e), [0xb59a7c, 0xab8f74, 0xbda387][(i * 2 + k * 5) % 3], 0, UPN);
      }
    };
    apron(uw - 11, uw + 1.5, VN - 0.9, VS + 1.0);
    apron(L(-99.1, -152.8)[0] - 0.2, L(-99.1, -152.8)[0] + 3.6, VN + 0.1, VS + 0.9);
    // long timber benches on white frames, either side of the western mouth
    for (const v of [VN - 0.5, VS + 0.5]) {
      const u0 = uw - 8, u1 = uw - 2.2, mid = W((u0 + u1) / 2, v), g = ground(...mid), s = v < (VN + VS) / 2 ? -1 : 1;
      const at = (u, dv, y) => { const q = W(u, v + dv * s); return [q[0], g + y, q[1]]; };
      for (const [dv, y] of [[-0.18, 0.46], [0, 0.46], [0.18, 0.46], [0.34, 0.72], [0.38, 0.92]]) kit.beam(at(u0, dv, y), at(u1, dv, y), 0.11, TIMBER);
      for (const u of [u0 + 0.4, (u0 + u1) / 2, u1 - 0.4]) {
        kit.beam(at(u, -0.2, 0), at(u, -0.2, 0.42), 0.08, WHITE); kit.beam(at(u, 0.26, 0), at(u, 0.4, 0.98), 0.08, WHITE); kit.beam(at(u, -0.2, 0.4), at(u, 0.3, 0.4), 0.08, WHITE);
      }
      colliders.push({ r: [W(u0, v - 0.3), W(u1, v - 0.3), W(u1, v + 0.45), W(u0, v + 0.45)], top: g + 0.6 });
    }
    // brick-walled bed on the lawn side of the path, with bicycle hoops beside it
    {
      const v = VN - 2.0;
      for (let u = uw - 13; u < uw - 4; u += 2.25) {
        const a = W(u, v), c = W(u + 2.25, v), f = frame(a, c), y = Math.min(ground(...a), ground(...c));
        kit.box((a[0] + c[0]) / 2, y - 0.2, (a[1] + c[1]) / 2, 2.28, 0.65, 0.3, 0x9a6446, { rot: f.rot, surf: SURF.brick });
      }
      colliders.push({ r: [W(uw - 13, v - 0.16), W(uw - 4, v - 0.16), W(uw - 4, v + 0.16), W(uw - 13, v + 0.16)], top: ground(...W(uw - 8, v)) + 0.45 });
      bed(uw - 13, uw - 4, v - 1.3, v - 0.2, 8, 0.38);
      for (let k = 0; k < 4; k++) {
        const [x, z] = W(uw - 11.5 + k * 0.9, VN - 1.2), g = ground(x, z);
        kit.add(new THREE.TorusGeometry(0.42, 0.035, 5, 10, Math.PI).rotateY(Math.PI / 2 - 0.0985).translate(x, g + 0.35, z), 0x8d9094);
        for (const d of [-0.42, 0.42]) kit.cylinder(x, g, z + d, 0.035, 0.36, 0x8d9094, { seg: 5 });
      }
    }
    bed(uw - 12, uw - 2, VS + 2.0, VS + 4.6, 12, 0.55);
    bed(uw - 2.6, uw - 0.6, VS + 1.4, VS + 14, 14, 0.42);
    for (const [du, v] of [[-10, VS + 3.4], [-4.5, VS + 3.8]]) sapling(uw + du, v, 4.2);
    { // a bollard light and the white bin by the mouth
      const [x, z] = W(uw - 8.8, VS + 1.0), g = ground(x, z);
      kit.cylinder(x, g, z, 0.11, 0.9, 0x5c5f62, { seg: 8 }); kit.cylinder(x, g + 0.9, z, 0.13, 0.14, 0xfff0c4, { seg: 8, surf: SURF.lamp });
      const [bx, bz] = W(uw - 1.3, VN - 0.5), bg = ground(bx, bz);
      kit.box(bx, bg, bz, 0.7, 1.15, 0.5, WHITE, { rot: -0.0985 });
      colliders.push({ r: oct([bx, bz], 0.4), top: bg + 1.2 });
    }
    // east side: kerbed beds of shrubs and young trees against the brick, two timber bollards at the mouth
    const ue = L(-99.1, -152.8)[0];
    bed(ue + 0.7, ue + 7.4, VN - 0.95, VN - 0.05, 9, 0.42);
    for (const [du, v, h] of [[1.8, VN - 0.5, 4.6], [4.2, VN - 0.6, 3.8], [6.4, VN - 0.4, 5.0]]) sapling(ue + du, v, h);
    bed(ue - 0.25, ue + 0.65, VS + 1.0, VS + 6.5, 6, 0.3);
    for (const v of [VN + 0.5, VS - 0.5]) {
      const [x, z] = W(ue + 2.4, v), g = ground(x, z);
      kit.box(x, g, z, 0.17, 0.95, 0.17, 0x7b654a, { rot: -0.0985 });
      colliders.push({ r: oct([x, z], 0.16), top: g + 1 });
    }

    // nothing of the map's planting inside the walls
    const clear = [MAIN, NORTH, ANNEX].map((r) => r.slice());
    return { colliders: colliders.filter((c) => !Array.isArray(c) || c.length > 2), clear };
  },
};
