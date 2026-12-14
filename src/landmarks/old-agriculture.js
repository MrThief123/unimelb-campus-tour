// Old Agriculture (Building 142, "Land and Environment"): interwar red brick, two storeys over a basement, white
// multi-pane sashes, banded brick corner piers, white bracketed eaves and hipped terracotta tiles. From Street View
// (user photospheres, "University Hall", Aug 2018): the west entrance stoop under its flat hood, the west wing with
// basement garage and gilt lettering, the grey-plinthed south side with its sunken path and steps, the brick service
// yard at the south-east, and the black steel canopy and raised terrace on the north-east, facing the System Garden.
// The north-western range is screened by trees and by Building 125: its bays are inferred from the rest.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { flight } from '../levels.js';

const BRICK = 0xa4503a, BRICK_D = 0x843c2e, BRICK_L = 0xb25a41, WHITE = 0xe6e0d2, PANE = 0x39414a, TILE = 0xab5a3c;
const RENDER = 0xa7a39a, PAVE = [0xa98b72, 0x9d8069, 0xb29579], CONC = 0xbdb8ac, PIPE = 0x7e3a30, BLACK = 0x2a2a2c;
const TIMBER = 0xb58a54, DOOR = 0x6a2e28, GOLD = 0xc9a44c, STEEL = 0x8d9094, HEDGE = 0x4c5a30, BLUE = 0x1f4a86;

const F = 1.5, EAVE = 8.4;                       // ground floor and eaves (world heights)
const LOW = [F + 0.9, F + 2.85], UP = [F + 3.95, F + 6.15];
const T = -0.6;                                  // north-east terrace
const DROP = 0.6;                                // south path, at the foot of its eastern steps

// The footprint is rectilinear once turned 5.65 degrees: U runs east, V south, about (-140, -215).
const C = 0.99514, S = 0.09845;
const W = (U, V) => [-140 + U * C - V * S, -215 + U * S + V * C];
const local = (x, z) => [(x + 140) * C + (z + 215) * S, -(x + 140) * S + (z + 215) * C];
const PLAN = [[-5.55, 8.6], [-12.86, 8.6], [-12.86, -2.63], [-5.55, -2.63], [-5.55, -31.48], [8.53, -31.48], [8.53, 16.4],
  [17.85, 16.4], [17.85, 30], [-4.8, 30], [-4.8, 16.4], [-5.55, 16.4]];
const rect = (U0, U1, V0, V1) => [W(U0, V0), W(U1, V0), W(U1, V1), W(U0, V1)];
const clamp01 = (t) => Math.max(0, Math.min(1, t));

// west entrance stoop: foot, 13 risers, landing at floor level
const STAIR = { v: 10.9, w: 3.4, run: 0.31, n: 13, foot: -6.75 - 12 * 0.31 };
let footY = 0, southBase = null;

export default {
  id: 'old-agriculture', name: 'Old Agriculture Building',
  replaces: ['w22881637'],

  terrain({ ground }) {
    const base = southBase = ground;
    footY = base(...W(STAIR.foot - 0.3, STAIR.v));
    const drop = (x, z) => base(x, z) - DROP * clamp01((local(x, z)[0] + 4.8) / 19.8);
    const terrace = (x, z) => {                              // level on top, a short ramp down on its outer sides
      const [U, V] = local(x, z), k = clamp01(1 - Math.max(U - 11.7, -23 - V, V + 5, 0) / 1.1);
      const g = base(x, z);
      return g + (Math.max(T, g) - g) * k;
    };
    return [
      flight(W(STAIR.foot, STAIR.v), W(STAIR.foot + STAIR.n * STAIR.run, STAIR.v), STAIR.w + 0.5, footY, F),
      { ring: rect(STAIR.foot + STAIR.n * STAIR.run, -5.55, STAIR.v - STAIR.w / 2 - 0.25, STAIR.v + STAIR.w / 2 + 0.25), y: F },
      { ring: rect(-4.8, 15, 30, 32.7), y: drop },
      flight(W(15, 31.35), W(16.4, 31.35), 2.7, base(...W(15, 31.35)) - DROP, base(...W(16.4, 31.35))),
      { ring: rect(8.53, 12.8, -24.1, -3.9), y: terrace },
    ];
  },

  build({ kit, world, ground, b }) {
    const bd = b('w22881637'), BASE = bd.y0 - 0.9;
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UPN = V3(0, 1, 0), DOWN = V3(0, -1, 0);
    const base = southBase || ground;
    let seed = 142; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // ---------- face helper: u along the edge, y world height, o metres proud of the wall ----------
    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L;
      const p = (u, o = 0) => [p0[0] + ux * u + uz * o, p0[1] + uz * u - ux * o];
      const n = V3(uz, 0, -ux), rot = Math.atan2(-uz, ux), at = (u, y, o = 0) => { const q = p(u, o); return V3(q[0], y, q[1]); };
      return {
        L, p, at, n, rot, g: (u, o = 0.4) => ground(...p(u, o)),
        panel(u0, u1, y0, y1, o, c, surf = 0) { kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), c, surf, n); },
        ledge(u0, u1, y0, y1, o, c, surf = 0, back = 0) {
          this.panel(u0, u1, y0, y1, o, c, surf);
          kit.quad(at(u0, y1, o), at(u1, y1, o), at(u1, y1, back), at(u0, y1, back), c, 0, UPN);
          kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y0, back), at(u0, y0, back), c, 0, DOWN);
        },
        box(u0, u1, y0, y1, o0, o1, c, surf = 0) {
          const q = p((u0 + u1) / 2, (o0 + o1) / 2);
          kit.box(q[0], y0, q[1], u1 - u0, y1 - y0, o1 - o0, c, { rot, surf });
        },
      };
    };
    const faces = PLAN.map((q, i) => face(W(...q), W(...PLAN[(i + 1) % PLAN.length])));

    const D = 0.2;                                           // window recess
    // white sash window dressing: frame, glazing bars, brick sill and soldier-course head
    const sash = (f, w) => {
      const a = w.u - w.w / 2, c = w.u + w.w / 2, { y0, y1 } = w, d = -D + 0.04;
      f.panel(a, a + 0.1, y0, y1, d, WHITE); f.panel(c - 0.1, c, y0, y1, d, WHITE);
      f.panel(a, c, y1 - 0.1, y1, d, WHITE); f.panel(a, c, y0, y0 + 0.12, d, WHITE);
      f.panel(a, c, (y0 + y1) / 2 - 0.05, (y0 + y1) / 2 + 0.05, d + 0.01, WHITE);
      const lights = w.lights || 1;
      for (let i = 1; i < lights; i++) f.panel(a + w.w * i / lights - 0.07, a + w.w * i / lights + 0.07, y0, y1, d + 0.02, WHITE);
      for (let i = 0; i < lights; i++) for (const k of [1 / 3, 2 / 3]) {
        const u = a + w.w * (i + k) / lights; f.panel(u - 0.017, u + 0.017, y0, y1, d + 0.005, WHITE);
      }
      for (const k of [0.25, 0.75]) f.panel(a, c, y0 + (y1 - y0) * k - 0.015, y0 + (y1 - y0) * k + 0.015, d + 0.007, WHITE);
      f.panel(a - 0.04, a + 0.03, y0, y1, 0.015, WHITE); f.panel(c - 0.03, c + 0.04, y0, y1, 0.015, WHITE);
      f.panel(a - 0.04, c + 0.04, y1 - 0.02, y1 + 0.07, 0.02, WHITE);
      f.ledge(a - 0.12, c + 0.12, y0 - 0.16, y0, 0.11, BRICK_D);
      if (y1 < EAVE - 0.6) f.panel(a - 0.12, c + 0.12, y1 + 0.07, y1 + 0.34, 0.012, BRICK_D, SURF.brick);
    };
    const elevation = (i, wins, extra = []) => {
      const f = faces[i];
      kit.wall(f.p(0), f.p(f.L), BASE, EAVE, BRICK, { surf: SURF.brick, trim: BRICK_D, depth: D, glass: PANE,
        openings: [...wins, ...extra].map((w) => ({ u: w.u - w.w / 2, w: w.w, sill: w.y0 - BASE, h: w.y1 - w.y0 })) });
      for (const w of wins) sash(f, w);
      return f;
    };
    const two = (us, w = 1.1, lights = 1) => us.flatMap((u) => [LOW, UP].map(([y0, y1]) => ({ u, w, y0, y1, lights })));
    const upper = (us, w = 1.1, lights = 1) => us.map((u) => ({ u, w, y0: UP[0], y1: UP[1], lights }));
    // basement lights wherever the ground falls well below the ground floor
    const basement = (i, us, w = 1.0) => us.map((u) => ({ u, w, g: faces[i].g(u) })).filter((q) => F - q.g > 1.55)
      .map((q) => ({ u: q.u, w: q.w, y0: q.g + 0.55, y1: Math.min(F - 0.15, q.g + 1.6), lights: 2 }));
    const spread = (L, n, a = 0, z = 0) => Array.from({ length: n }, (_, k) => a + (L - a - z) * (k + 0.5) / n);

    // banded brick corner pier: proud courses on one face, running from corner end u0 to u1
    const bands = (i, u0, u1) => {
      const f = faces[i], g = Math.min(f.g(u0, 0.2), f.g(u1, 0.2)) + 0.1;
      for (let y = EAVE - 0.95; y > g; y -= 0.52) f.ledge(u0 - (u0 < 0.01 ? 0.07 : 0), u1 + (u1 > f.L - 0.01 ? 0.07 : 0), Math.max(g, y), y + 0.38, 0.07, BRICK_L, SURF.brick);
    };
    const pipe = (i, u, y0 = null) => {
      const f = faces[i], lo = y0 ?? f.g(u);
      f.box(u - 0.06, u + 0.06, lo, EAVE - 0.3, 0.02, 0.15, PIPE);
      f.box(u - 0.14, u + 0.14, EAVE - 0.55, EAVE - 0.22, 0.02, 0.24, PIPE);
    };

    // ---------- the entrance bay (edge 11; u runs north from the step in the wall) ----------
    const ent = faces[11], du = 16.4 - STAIR.v;              // door centre
    const door = { u: du, w: 3.0, y0: F, y1: F + 3.0 };
    elevation(11, [...two([1.35, 3.05], 1.1), ...upper([du], 3.0, 3)], [door]);
    {
      const a = du - 1.5, d = -D + 0.03;
      for (const u of [a, a + 0.36, a + 0.68, du + 0.82, du + 1.14, du + 1.43]) ent.panel(u, u + 0.07, F, F + 3, d, WHITE);
      for (const y of [F + 0.02, F + 0.5, F + 0.95, F + 1.4, F + 1.85, F + 2.3, F + 2.62, F + 2.93]) {
        ent.panel(a, du - 0.82, y, y + 0.05, d + 0.005, WHITE); ent.panel(du + 0.82, du + 1.5, y, y + 0.05, d + 0.005, WHITE);
      }
      for (const u of [-0.55, -0.18, 0.18, 0.55]) ent.panel(du + u - 0.025, du + u + 0.025, F + 2.3, F + 3, d + 0.006, WHITE);
      for (const y of [F + 2.3, F + 2.62, F + 2.93]) ent.panel(du - 0.82, du + 0.82, y, y + 0.06, d + 0.008, WHITE);
      for (const s of [-1, 1]) {                             // timber leaves with glazed lights
        const c = du + s * 0.41;
        ent.panel(c - 0.39, c + 0.39, F, F + 2.28, d + 0.012, DOOR);
        ent.panel(c - 0.25, c + 0.25, F + 0.95, F + 2.08, d + 0.02, PANE, SURF.glass);
        ent.panel(c - 0.015, c + 0.015, F + 0.95, F + 2.08, d + 0.025, DOOR); ent.panel(c - 0.25, c + 0.25, F + 1.5, F + 1.54, d + 0.025, DOOR);
      }
      // flat concrete hood
      ent.box(a - 0.55, ent.L, F + 3.12, F + 3.36, 0, 1.55, WHITE);
      ent.box(a - 0.55, ent.L, F + 3.36, F + 3.42, 0, 1.6, CONC);
      ent.box(du - 0.5, du + 0.5, F + 3.02, F + 3.12, 0.5, 0.8, 0xfff0c0, SURF.lamp);
    }

    // ---------- south range, west face (edge 9; u runs north from the south-west corner) ----------
    {
      const us = spread(13.6, 5, 1.1, 1.1);
      elevation(9, [...two(us, 1.05), ...basement(9, us)]);
      bands(9, 0, 0.95); bands(9, 12.6, 13.6); bands(10, 0, faces[10].L);
      elevation(10, []);
      pipe(9, 1.15);
    }
    // ---------- west wing ----------
    {
      // south face, beside the stair
      elevation(0, [...two([1.0], 0.8), ...upper([3.6, 5.6], 0.9)]);
      bands(0, 6.3, 7.31);
      // west front: basement garage and window band, gilt school name, upper windows
      const f = faces[1], g = f.g(2.3, 0.6);                 // u runs north from the south-west corner
      const garage = { u: 2.5, w: 2.7, y0: g, y1: F - 0.3 };
      const strip = { u: 6.5, w: 4.2, y0: Math.max(g + 0.75, F - 1.15), y1: F - 0.3, lights: 4 };
      elevation(1, [strip, ...upper([2.6, 5.6, 8.7], 1.9, 2), { u: 8.7, w: 1.9, y0: LOW[0], y1: LOW[1], lights: 2 }], [garage]);
      f.ledge(1.05, 8.75, F - 0.3, F - 0.08, 0.14, WHITE);
      f.panel(8.6, 8.75, g, F - 0.3, 0.05, WHITE);
      f.panel(1.15, 3.85, g, F - 0.3, -D + 0.03, 0x66686a);
      for (let y = g + 0.14; y < F - 0.4; y += 0.14) f.panel(1.2, 3.8, y, y + 0.03, -D + 0.04, 0x4a4c4e);
      f.panel(2.9, 2.96, g, F - 0.3, -D + 0.05, BLACK);
      // two rows of small gilt letters
      for (const [y, a, z] of [[F + 1.45, 1.5, 6.0], [F + 1.0, 2.1, 5.7]]) for (let u = a; u < z; u += 0.19) if (rnd() > 0.12) f.panel(u, u + 0.12, y, y + 0.26, 0.02, GOLD);
      bands(1, 0, 1.0); bands(1, f.L - 1.0, f.L);
      // north face
      elevation(2, [...two([2.0, 5.0], 1.1), ...basement(2, [2.0, 5.0])]);
      bands(2, 0, 1.0);
    }
    // ---------- north-western range (inferred) and the party wall ----------
    {
      const us = spread(faces[3].L, 8, 1.0, 1.2);
      elevation(3, [...two(us), ...basement(3, us)]);
      bands(3, faces[3].L - 1.0, faces[3].L);
      pipe(3, 7.6); pipe(3, 18.4);
      elevation(4, []);
    }
    // ---------- east: main range (edge 5; u = V + 31.48, runs south) ----------
    {
      const f = faces[5];
      const doors = [13.3, 17.2, 21.0].map((u) => ({ u, w: 1.7, y0: T + 0.05, y1: T + 2.85 }));
      const wide = [8.6, 24.6].map((u) => ({ u, w: 1.9, y0: T + 0.05, y1: T + 2.85 }));
      const stairWin = [36.2, 37.9].map((u) => ({ u, w: 1.05, y0: F + 1.7, y1: UP[1], lights: 1 }));
      const low = [1.8, 4.6, 29.2, 31.8, 40.6, 43.4, 46.2].map((u) => ({ u, w: 1.1, y0: f.g(u) + 1.0, y1: f.g(u) + 2.95 }));
      const up = upper([1.8, 4.6, 7.6, 10.4, 13.2, 16, 18.8, 21.6, 24.4, 27.2, 29.9, 32.8, 40.6, 43.4, 46.2], 1.1);
      elevation(5, [...low, ...up, ...stairWin], [...doors, ...wide]);
      for (const q of [...doors, ...wide]) {                 // timber-framed glass doors and dark glazed bays
        const a = q.u - q.w / 2, c = q.u + q.w / 2, d = -D + 0.04, col = q.w > 1.8 ? BLACK : TIMBER;
        for (const u of [a, q.u - 0.05, c - 0.1]) f.panel(u, u + 0.1, q.y0, q.y1, d, col);
        for (const y of [q.y0, q.y1 - 0.45, q.y1 - 0.1]) f.panel(a, c, y, y + 0.1, d + 0.005, col);
      }
      // white back door to the courtyard
      f.panel(34.0, 35.1, f.g(34.5), f.g(34.5) + 2.4, 0.03, WHITE);
      f.panel(34.15, 34.95, f.g(34.5) + 1.1, f.g(34.5) + 2.15, 0.045, PANE, SURF.glass);
      bands(5, 0, 1.0);
      pipe(5, 6.1); pipe(5, 26, T); pipe(5, 34.0, f.g(34) + 2.5); pipe(5, 45);
      // small pediment with a louvre over the eaves
      const a = 36.0, z = 39.8, m = (a + z) / 2;
      kit.tri(f.at(a, EAVE + 0.1, 0.5), f.at(z, EAVE + 0.1, 0.5), f.at(m, EAVE + 1.5, 0.5), WHITE, 0, f.n);
      kit.tri(f.at(a + 0.55, EAVE + 0.3, 0.53), f.at(z - 0.55, EAVE + 0.3, 0.53), f.at(m, EAVE + 1.12, 0.53), 0xbdb6a6, 0, f.n);
      for (const [s, e] of [[a, m], [m, z]]) kit.quad(f.at(s, s === m ? EAVE + 1.5 : EAVE + 0.1, 0.55), f.at(e, e === m ? EAVE + 1.5 : EAVE + 0.1, 0.55),
        f.at(e, e === m ? EAVE + 1.5 : EAVE + 0.1, -2.6), f.at(s, s === m ? EAVE + 1.5 : EAVE + 0.1, -2.6), TILE, SURF.slate, UPN);

      // black steel canopy on thin posts, over the terrace
      const u0 = 6.8, u1 = 26.4, top = T + 3.45;
      f.box(u0, u1, top, top + 0.14, 0, 3.0, BLACK);
      f.box(u0 - 0.1, u1 + 0.1, top + 0.14, top + 0.3, 0, 3.15, 0x39393c);
      for (let u = u0 + 1.2; u < u1; u += 4.2) f.box(u - 0.07, u + 0.07, T - 0.1, top, 2.55, 2.69, BLACK);
      // glazed display bay at the south end
      f.box(u1 - 0.1, u1 + 3.0, ground(...f.p(u1 + 1.4, 1)) - 0.3, T + 1.0, 0, 1.9, CONC);
      f.box(u1 - 0.05, u1 + 2.95, T + 1.0, T + 2.7, 0, 1.85, 0x6f8890, SURF.glass);
      for (const u of [u1 - 0.05, u1 + 0.95, u1 + 1.95, u1 + 2.95]) f.box(u - 0.035, u + 0.035, T + 1.0, T + 2.7, 1.82, 1.9, BLACK);
      f.box(u1 - 0.15, u1 + 3.1, T + 2.7, top + 0.1, 0, 2.0, BLACK);
      // terrace paving and its white kerb
      for (let u = u0 + 0.5; u < u1; u += 1.6) f.box(u, Math.min(u + 1.6, u1 + 0.4), T - 0.5, T + 0.05, 0, 3.1, rnd() < 0.5 ? CONC : 0xb0ab9f);
      for (let u = u0 + 0.5; u < u1 - 3; u += 2) f.box(u, Math.min(u + 2, u1 - 3), T - 0.6, T + 0.14, 3.1, 3.3, WHITE);
      f.box(10, 11.8, T + 0.05, T + 0.5, 0.15, 0.6, TIMBER); f.box(10, 11.8, T + 0.5, T + 0.95, 0.08, 0.18, TIMBER);   // bench
      // red vent pipes through the roof
      for (const u of [9, 19.5, 30]) f.box(u - 0.06, u + 0.06, EAVE, EAVE + 2.6, -1.7, -1.58, PIPE);
    }
    // ---------- south-east: courtyard face of the south range (edge 6, u runs east) ----------
    {
      const f = faces[6], g = f.g(6.5);
      const doorR = { u: 6.6, w: 1.25, y0: g, y1: g + 2.45 };
      elevation(6, [...upper([2.0, 4.6, 6.8], 0.95), { u: 2.0, w: 1.0, y0: LOW[0] - 0.4, y1: LOW[1] - 0.4 }, { u: 4.3, w: 0.8, y0: LOW[0], y1: LOW[1] - 0.4 }], [doorR]);
      f.panel(doorR.u - 0.62, doorR.u + 0.62, g, g + 2.42, -D + 0.05, 0x97382a);
      f.ledge(5.7, 7.5, g - 0.1, g + 0.1, 0.45, BRICK_D);
      bands(6, f.L - 1.0, f.L);
    }
    // ---------- south range: east end (edge 7, u runs south) with the brick service yard ----------
    {
      const f = faces[7];
      elevation(7, two([2.2, 4.9, 7.8, 10.8], 1.05));
      bands(7, 0, 0.9); bands(7, f.L - 0.9, f.L);
      pipe(7, 12.0);
      const y = Math.max(f.g(1, 1.1), f.g(9, 1.1)) + 2.05;
      f.box(0.9, 9.4, BASE, y, 0.85, 1.1, BRICK, SURF.brick);
      for (const u of [0.9, 9.15]) f.box(u, u + 0.25, BASE, y, 0, 0.85, BRICK, SURF.brick);
      for (let u = 1.0; u < 9.4; u += 0.28) f.box(u, u + 0.035, y, y + 0.45, 0.96, 1.0, BLACK);
      f.panel(6.6, 7.5, y - 1.45, y - 0.75, 1.12, 0x1d1c1e);
    }
    // ---------- south face (edge 8, u runs west from the south-east corner) ----------
    {
      const f = faces[8], us = [2.0, 8.4, 11.0, 13.6, 16.2, 18.8, 20.9];
      const lows = us.filter((u) => u > 6).map((u) => ({ u, w: 1.05, y0: LOW[0], y1: LOW[1] }));
      const lt = { u: 4.6, w: 1.7, y0: base(...f.p(4.6, 1)) - DROP * 0.9, y1: F + 1.9 };
      elevation(8, [...upper([2.0, 4.6, 8.4, 11.0, 13.6, 16.2, 18.8, 20.9]), ...lows, { u: 2.0, w: 1.05, y0: LOW[0], y1: LOW[1] }], [lt]);
      // grey rendered plinth, split round the theatre door
      for (const [a, z] of [[0, 3.6], [5.6, f.L - 1.0]]) f.ledge(a, z, BASE, F + 0.25, 0.05, RENDER, SURF.stone);
      for (const u of [lt.u - 0.85, lt.u - 0.04, lt.u + 0.77]) f.panel(u, u + 0.08, lt.y0, lt.y1, -D + 0.04, WHITE);
      f.panel(lt.u - 0.85, lt.u + 0.85, lt.y1 - 0.5, lt.y1 - 0.4, -D + 0.05, WHITE);
      // swept white hood on a post
      const hood = [[0, F + 2.55], [0.9, F + 2.35], [1.8, F + 2.45], [2.5, F + 2.75]];
      for (let i = 0; i + 1 < hood.length; i++) {
        const [o0, y0] = hood[i], [o1, y1] = hood[i + 1];
        kit.quad(f.at(2.9, y0, o0), f.at(6.3, y0, o0), f.at(6.3, y1, o1), f.at(2.9, y1, o1), WHITE, 0, UPN);
        kit.quad(f.at(2.9, y0 - 0.1, o0), f.at(6.3, y0 - 0.1, o0), f.at(6.3, y1 - 0.1, o1), f.at(2.9, y1 - 0.1, o1), CONC, 0, DOWN);
      }
      for (const u of [2.95, 6.25]) f.box(u - 0.04, u + 0.04, f.g(u, 0.2), F + 2.5, 0.05, 0.13, WHITE);
      bands(8, 0, 0.95); bands(8, f.L - 0.95, f.L);
      pipe(8, 21.5);
    }

    // ---------- eaves: white soffit, gutter and brackets ----------
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      if (i === 4 || f.L < 1) continue;
      const a = [2, 3, 7, 8, 9].includes(i) || i === 0 || i === 1 ? -0.4 : 0, z = f.L + ([0, 1, 5, 6, 7, 8].includes(i) ? 0.4 : 0);
      f.ledge(a, z, EAVE - 0.34, EAVE - 0.14, 0.07, WHITE);
      f.ledge(a, z, EAVE - 0.06, EAVE + 0.16, 0.45, WHITE);
      for (let u = 0.3; u < f.L - 0.1; u += 0.85) f.ledge(u, u + 0.2, EAVE - 0.22, EAVE - 0.06, 0.36, WHITE);
    }

    // ---------- hipped terracotta roofs ----------
    // a0..a1 along the ridge, b0..b1 across (local U/V); alongV swaps them; h0/h1 = which ends are hipped
    const roof = (a0, a1, b0, b1, alongV, h0, h1, rise) => {
      const P = (a, c, y) => { const q = alongV ? W(c, a) : W(a, c); return V3(q[0], y, q[1]); };
      const hw = (b1 - b0) / 2, m = (b0 + b1) / 2, y = EAVE + 0.16, top = y + rise;
      const r0 = a0 + (h0 ? hw : 0), r1 = a1 - (h1 ? hw : 0);
      const out = (c) => { const q = P(a0, m + c, hw); return q.sub(P(a0, m, -rise)); };
      kit.quad(P(a0, b0, y), P(a1, b0, y), P(r1, m, top), P(r0, m, top), TILE, SURF.slate, out(-rise));
      kit.quad(P(a0, b1, y), P(a1, b1, y), P(r1, m, top), P(r0, m, top), TILE, SURF.slate, out(rise));
      for (const [end, a, r, h] of [[-1, a0, r0, h0], [1, a1, r1, h1]]) {
        const n = P(a + end, m, 0).sub(P(a, m, 0)); n.y = 0.5;
        kit.tri(P(a, b0, y), P(a, b1, y), P(r, m, top), h ? TILE : BRICK, h ? SURF.slate : SURF.brick, n);
      }
      kit.beam(P(r0, m, top + 0.02).toArray(), P(r1, m, top + 0.02).toArray(), 0.22, 0x8c4631);
      for (const [r, a, h] of [[r0, a0, h0], [r1, a1, h1]]) if (h) for (const c of [b0, b1]) kit.beam(P(r, m, top).toArray(), P(a, c, y + 0.03).toArray(), 0.18, 0x8c4631);
    };
    roof(-31.48, 30.4, -6.0, 8.98, true, false, true, 3.0);      // long north-south range
    roof(-5.2, 18.3, 15.95, 30.45, false, true, true, 2.9);      // south range
    roof(-13.3, 1.5, -3.08, 9.05, false, true, false, 2.5);      // west wing
    for (const [U, V, w, d] of [[5, -8, 0.9, 1.4], [-2, -24, 1.2, 0.9], [6, 21, 1.0, 1.0]]) {   // chimneys
      const q = W(U, V);
      kit.box(q[0], EAVE + 0.5, q[1], w, 3.0, d, BRICK, { rot: -0.0987, surf: SURF.brick });
      kit.box(q[0], EAVE + 3.5, q[1], w + 0.16, 0.14, d + 0.16, CONC, { rot: -0.0987 });
    }

    // ---------- the stoop ----------
    const colliders = [{ r: PLAN.map((q) => W(...q)), top: EAVE + 3 }];
    const along = (U0, U1, V0, V1) => face(W(U0, (V0 + V1) / 2), W(U1, (V0 + V1) / 2));
    {
      const { v, w, run, n, foot } = STAIR, rise = (F - footY) / n;
      const f = along(foot, -5.55, v - w / 2, v + w / 2);    // u runs east, up the flight
      for (let i = 0; i < n; i++) {
        const u0 = i * run, u1 = i === n - 1 ? f.L : (i + 1) * run, y = footY + rise * (i + 1);
        f.box(u0, u1, footY - 0.5, y, -w / 2, w / 2, i % 2 ? PAVE[1] : PAVE[0], SURF.stone);
        f.box(u0 - 0.02, u0 + 0.07, y - 0.05, y + 0.008, -w / 2, w / 2, PAVE[2]);
      }
      // brick cheek walls stepping down with the flight, stone capped, with handrails
      for (const s of [-1, 1]) {
        const V0 = s < 0 ? 8.6 : v + w / 2, V1 = s < 0 ? v - w / 2 : v + w / 2 + 0.45, c = along(foot, -5.55, V0, V1), h = (V1 - V0) / 2;
        for (const [u0, u1] of [[0.55, 2.0], [2.0, 3.7], [3.7, c.L]]) {
          const y = Math.min(F, footY + rise * (u1 / run)) + 0.55;
          c.box(u0, u1, footY - 0.5, y, -h, h, BRICK, SURF.brick);
          c.box(u0, u1, y, y + 0.1, -h - 0.04, h + 0.04, BRICK_D);
        }
        const rv = -s * (w / 2 - 0.12);                      // face offset is positive to the north here
        const p0 = f.p(0.15, rv), p1 = f.p((n - 1) * run, rv), p2 = f.p(f.L - 0.2, rv);
        kit.beam([p0[0], footY + 1.05, p0[1]], [p1[0], F + 0.95, p1[1]], 0.07, BLACK);
        kit.beam([p1[0], F + 0.95, p1[1]], [p2[0], F + 0.95, p2[1]], 0.07, BLACK);
        for (const [p, y] of [[p0, footY], [p1, F], [p2, F]]) kit.beam([p[0], y, p[1]], [p[0], y + 1.0, p[1]], 0.06, BLACK);
        colliders.push({ r: rect(foot + 0.5, -5.55, V0, V1), top: F + 1.4 });
      }
    }

    // ---------- the south path: steps at its east end, a low brick wall and hedge along the oak lawn ----------
    {
      const f = along(15, 16.4, 30.1, 32.6), lo = base(...W(15, 31.35)) - DROP, hi = base(...W(16.4, 31.35)), n = 4;
      for (let i = 0; i < n; i++) f.box(i * f.L / n, (i + 1) * f.L / n, lo - 0.6, lo + (hi - lo) * (i + 1) / n + 0.01, -1.25, 1.25, PAVE[i % 2], SURF.stone);
      for (const o of [-1.1, 1.1]) {
        const p0 = f.p(0, o), p1 = f.p(f.L, o);
        kit.beam([p0[0], lo + 0.95, p0[1]], [p1[0], hi + 0.95, p1[1]], 0.06, STEEL);
        for (const [p, y] of [[p0, lo], [p1, hi]]) kit.beam([p[0], y, p[1]], [p[0], y + 0.95, p[1]], 0.05, STEEL);
      }
      const wall = along(1.5, 16.4, 32.65, 32.95);
      for (let u = 0; u < wall.L - 0.01; u += 1.86) {
        const u1 = Math.min(wall.L, u + 1.86), g = base(...wall.p((u + u1) / 2));
        wall.box(u, u1, g - 1.0, g + 0.35, -0.16, 0.16, BRICK, SURF.brick);
        wall.box(u, u1, g + 0.35, g + 0.43, -0.2, 0.2, BRICK_D);
        wall.box(u + 0.02, u1 - 0.02, g - 0.1, g + 0.72 + rnd() * 0.1, -0.95, -0.2, HEDGE);   // south of the wall
      }
      colliders.push({ r: rect(1.5, 16.4, 32.65, 33.9), top: 2.5 });
    }

    // ---------- forecourt: lawn, brick paths and bark beds (painted ground), shrubs and signs ----------
    world.areas.push({ k: 'grass', r: [[-143, -173], [-159, -200], [-160.6, -213], [-157.4, -225], [-153.8, -234.5], [-151, -245],
      [-141, -245], [-145, -200], [-146.5, -184]] });
    for (const r of [rect(-7.4, -5.0, 17, 29.6), rect(-7.6, -5.5, -24, -4)]) world.areas.push({ k: 'garden', r });
    for (const [pts, w] of [
      [[[-9.8, 11], [-14, 11.5], [-19.8, 14]], 3.6],                        // from the foot of the stair to Royal Parade
      [[[-12.5, -3], [-11.8, 6], [-11.8, 16], [-10.5, 25], [-7, 31.5]], 2.2],   // across the front to the south path
      [[[-12, 14], [-15, 22], [-17.5, 27]], 2.0],
    ]) world.roads.push({ p: pts.map((q) => W(...q)), w, k: 'footway', s: 'paving_stones' });
    const shrub = (U, V, r, c, flowers) => {
      const q = W(U, V), g = ground(...q);
      kit.dome(q[0], g - 0.05, q[1], r, c, { seg: 7, squash: 1.25 });
      if (flowers) for (let i = 0; i < 26; i++) {
        const a = rnd() * 6.28, e = 0.15 + rnd() * 1.2, s = 0.09;
        const p = V3(q[0] + Math.cos(a) * Math.cos(e) * r * 1.03, g + Math.sin(e) * r * 1.28, q[1] + Math.sin(a) * Math.cos(e) * r * 1.03);
        kit.quad(p.clone().add(V3(-s, 0, 0)), p.clone().add(V3(0, s, 0)), p.clone().add(V3(s, 0, 0)), p.clone().add(V3(0, 0, s)), flowers, 0, p.clone().sub(V3(q[0], g, q[1])));
      }
    };
    shrub(-7.2, 14.1, 1.05, 0x3f5232, 0xf0ece0);             // white camellia beside the stair
    for (const [U, V, r] of [[-5.6, 18.5, 0.6], [-5.7, 22.4, 0.85], [-5.8, 24.1, 0.95], [-5.6, 27.6, 0.55], [-6.3, -8, 0.7], [-6.4, -12.5, 0.85], [-6.3, -20, 0.75]])
      shrub(U, V, r, rnd() < 0.5 ? 0x4e6234 : 0x5c6c38);
    for (const [U, V, w] of [[-10.0, 14.6, 1.7], [-6.4, 28.8, 0.6]]) {   // blue faculty signs facing Royal Parade
      const q = W(U, V), g = ground(...q), rot = -0.0987 - Math.PI / 2;
      const tall = w < 1;
      for (const s of tall ? [0] : [-0.7, 0.7]) { const p = W(U, V + s); kit.box(p[0], g, p[1], 0.08, tall ? 1.0 : 0.8, 0.08, BLACK); }
      kit.box(q[0], g + (tall ? 1.0 : 0.75), q[1], w, tall ? 1.3 : 0.8, 0.07, BLUE, { rot });
      const p = W(U - 0.05, V);
      kit.box(p[0], g + (tall ? 1.15 : 1.05), p[1], w * 0.7, tall ? 0.45 : 0.1, 0.02, WHITE, { rot });
    }

    return {
      colliders: [...colliders,
        { r: [faces[7].p(0.9, 0), faces[7].p(0.9, 1.1), faces[7].p(9.4, 1.1), faces[7].p(9.4, 0)], top: 3 },
        { r: [faces[5].p(26.3, 0), faces[5].p(26.3, 1.9), faces[5].p(29.4, 1.9), faces[5].p(29.4, 0)], top: 3 },
        ...[8, 12.2, 16.4, 20.6, 24.8].map((u) => ({ r: [faces[5].p(u - 0.1, 2.52), faces[5].p(u - 0.1, 2.72), faces[5].p(u + 0.1, 2.72), faces[5].p(u + 0.1, 2.52)], top: 3 }))],
      clear: [PLAN.map((q) => W(...q)), rect(8.53, 12.2, -26, 1), rect(-13.5, -5.5, 7.5, 14)],
    };
  },
};
