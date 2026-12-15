// BioSciences 3 (Building 143): an interwar cream-brick range of two tall storeys over a grey rendered plinth, which
// stands high on Professors Walk and dies away eastward as the ground rises. Corbelled string courses, a stepped
// parapet, cream multi-pane casements in threes, a canted corner oriel, and on the north front a carved freestone
// doorway up three red brick steps. From Google Street View (user photospheres, "University Hall", taken 2013):
// west and north faces, both north corners and the court on the east. The south faces are hidden and are inferred.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { flight } from '../levels.js';

const BRICK = 0xc7a268, BRICK_D = 0xa9824f, BRICK_L = 0xd3b27a, PLINTH = 0x9d978b, STONE = 0xc3a270, STONE_D = 0xa98a5c;
const CREAM = 0xe2d6b4, PANE = 0x3d474d, DOOR = 0x642634, RED = 0x9a5541, BLUESTONE = 0x6d6a6c, MULCH = 0x5a3a2a;
const SHRUB = [0x6c7a34, 0x7f8438, 0x57692f], IVY = [0x6f7430, 0x9b5a28, 0x8a3626, 0x58662c], BLACK = 0x2a2a2c;

const PL = 4.75;                       // top of the grey plinth (world height; ground runs 3.2 west to 4.6 east)
const LOW = [5.3, 7.55], UP = [9.3, 11.75], MID = 8.2, TOP = 13.0, ROOF = 12.3;
const DOOR_U = 8.6, FLOOR_RISE = 0.45; // the north door on edge 15, three steps up

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UPN = V(0, 1, 0);

/** A frame on the edge p0->p1: u along it, y world height, o metres proud of it. */
const frame = (p0, p1) => {
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L;
  const p = (u, o = 0) => [p0[0] + ux * u + uz * o, p0[1] + uz * u - ux * o];
  return { L, p, n: V(uz, 0, -ux), along: V(ux, 0, uz), rot: Math.atan2(-uz, ux), at: (u, y, o = 0) => { const q = p(u, o); return V(q[0], y, q[1]); } };
};

// the north door in world terms, needed by both terrain() and build()
const north = () => frame([-11.51, -180.81], [6.78, -178.23]);
let doorGround = null;

export default {
  id: 'biosciences-3', name: 'BioSciences 3 (Building 143)',
  replaces: ['w22952324'],

  terrain({ world, ground }) {
    const f = north();
    doorGround = ground(...f.p(DOOR_U, 1.3));
    // the plane trees of Professors Walk and the two that frame the doorway, which the map lacks
    world.trees.push([-27.3, -177], [-26.4, -163.5], [-9.6, -182.1], [3.2, -180.4]);
    return [flight(f.p(DOOR_U, 1.25), f.p(DOOR_U, 0.3), 2.7, doorGround, doorGround + FLOOR_RISE),
      flight(f.p(DOOR_U, 0.3), f.p(DOOR_U, 0), 2.7, doorGround + FLOOR_RISE, doorGround + FLOOR_RISE)];
  },

  build({ kit, ground, b }) {
    const bd = b('w22952324'), ring = bd.r, BASE = bd.y0 - 0.9;
    let seed = 143; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const floor = (doorGround ?? ground(...north().p(DOOR_U, 1.3))) + FLOOR_RISE;
    const colliders = [ring];

    const faces = ring.map((p, i) => frame(p, ring[(i + 1) % ring.length]));
    const panel = (f, u0, u1, y0, y1, o, c, surf = 0) => kit.quad(f.at(u0, y0, o), f.at(u1, y0, o), f.at(u1, y1, o), f.at(u0, y1, o), c, surf, f.n);
    /** A slab standing out from the face: front, top, underside and both ends. */
    const ledge = (f, u0, u1, y0, y1, o, c, surf = 0, back = 0) => {
      panel(f, u0, u1, y0, y1, o, c, surf);
      kit.quad(f.at(u0, y1, o), f.at(u1, y1, o), f.at(u1, y1, back), f.at(u0, y1, back), c, 0, UPN);
      kit.quad(f.at(u0, y0, o), f.at(u1, y0, o), f.at(u1, y0, back), f.at(u0, y0, back), c, 0, V(0, -1, 0));
      for (const [u, s] of [[u0, -1], [u1, 1]]) kit.quad(f.at(u, y0, back), f.at(u, y0, o), f.at(u, y1, o), f.at(u, y1, back), c, surf, f.along.clone().multiplyScalar(s));
    };
    const box = (f, u0, u1, y0, y1, o0, o1, c, surf = 0) => {
      const q = f.p((u0 + u1) / 2, (o0 + o1) / 2);
      kit.box(q[0], y0, q[1], u1 - u0, y1 - y0, o1 - o0, c, { rot: f.rot, surf });
    };

    const D = 0.18;
    /** Casement group: cream frame, mullions, transom, glazing bars, stone sill and brick head. */
    const casement = (f, { u, w, y0, y1, vent = false }) => {
      const a = u - w / 2, c = u + w / 2, d = -D + 0.035, n = Math.max(1, Math.round(w / 0.85)), lw = w / n, T = y1 - 0.62;
      panel(f, a, a + 0.09, y0, y1, d, CREAM); panel(f, c - 0.09, c, y0, y1, d, CREAM);
      panel(f, a, c, y1 - 0.09, y1, d + 0.004, CREAM); panel(f, a, c, y0, y0 + 0.11, d + 0.004, CREAM);
      panel(f, a, c, T - 0.06, T + 0.06, d + 0.008, CREAM);
      for (let i = 0; i < n; i++) {
        if (i) panel(f, a + lw * i - 0.075, a + lw * i + 0.075, y0, y1, 0.012 - D * 0.3, CREAM);
        const mid = a + lw * (i + 0.5);
        panel(f, mid - 0.018, mid + 0.018, y0, y1, d, CREAM);
        for (const k of [1 / 3, 2 / 3]) panel(f, a + lw * i, a + lw * (i + 1), y0 + (T - y0) * k - 0.015, y0 + (T - y0) * k + 0.015, d + 0.002, CREAM);
      }
      if (vent) {                                            // a louvred panel in one top light
        panel(f, a + 0.1, a + lw - 0.08, T + 0.08, y1 - 0.1, d + 0.015, 0xbdb9ac);
        for (let k = 0; k < 4; k++) panel(f, a + 0.14, a + lw - 0.12, T + 0.12 + k * 0.1, T + 0.16 + k * 0.1, d + 0.02, 0x77736a);
      }
      ledge(f, a - 0.14, c + 0.14, y0 - 0.13, y0, 0.1, STONE);
      ledge(f, a - 0.16, c + 0.16, y1, y1 + 0.24, 0.05, BRICK_D, SURF.brick);
    };

    /** One whole face: brick wall with its openings, plinth, string courses and parapet. */
    const elevation = (i, wins, extra = [], { piers = [], plinth = true } = {}) => {
      const f = faces[i];
      kit.wall(f.p(0), f.p(f.L), BASE, TOP, BRICK, { surf: SURF.brick, trim: BRICK_D, depth: D, glass: PANE,
        openings: [...wins, ...extra].map((w) => ({ u: w.u - w.w / 2, w: w.w, sill: w.y0 - BASE, h: w.y1 - w.y0 })) });
      for (const w of wins) casement(f, w);
      if (plinth) {
        const gaps = extra.filter((q) => q.y0 < PL).map((q) => [q.u - q.w / 2, q.u + q.w / 2]).sort((p, q) => p[0] - q[0]);
        let u = 0;
        for (const [a, c] of [...gaps, [f.L, f.L]]) {
          if (a - u > 0.05) { ledge(f, u - (u ? 0 : 0.07), a + (a >= f.L ? 0.07 : 0), BASE, PL, 0.07, PLINTH); }
          u = c;
        }
        // corbelled brickwork over the plinth
        for (const [y, h, o] of [[PL, 0.13, 0.17], [PL + 0.13, 0.12, 0.12], [PL + 0.25, 0.1, 0.07]]) {
          let s = 0;
          for (const [a, c] of [...gaps, [f.L, f.L]]) {
            if (a - s > 0.05) ledge(f, s - (s ? 0 : o), a + (a >= f.L ? o : 0), y, y + h, o, y > PL ? BRICK : BRICK_D, SURF.brick);
            s = c;
          }
        }
      }
      // the mid string course (dentilled) and the parapet
      const over = extra.filter((q) => q.y1 > MID - 0.2 && q.y0 < MID).map((q) => [q.u - q.w / 2, q.u + q.w / 2]);
      let s = 0;
      for (const [a, c] of [...over, [f.L, f.L]]) {
        if (a - s > 0.05) {
          ledge(f, s - (s ? 0 : 0.14), a + (a >= f.L ? 0.14 : 0), MID + 0.3, MID + 0.45, 0.14, BRICK_L, SURF.brick);
          ledge(f, s, a, MID, MID + 0.12, 0.08, BRICK_D, SURF.brick);
          for (let u = s + 0.15; u < a - 0.15; u += 0.3) panel(f, u, u + 0.14, MID + 0.12, MID + 0.3, 0.06, BRICK_D);
        }
        s = c;
      }
      ledge(f, -0.1, f.L + 0.1, TOP - 0.85, TOP - 0.68, 0.1, BRICK_D, SURF.brick);
      ledge(f, -0.08, f.L + 0.08, TOP - 0.02, TOP + 0.16, 0.08, STONE, 0, -0.3);
      for (const u of piers) {                                 // brick piers, stepping above the parapet
        ledge(f, u - 0.28, u + 0.28, PL + 0.35, TOP + 0.34, 0.11, BRICK_L, SURF.brick, -0.25);
        ledge(f, u - 0.34, u + 0.34, TOP + 0.34, TOP + 0.48, 0.16, STONE, 0, -0.3);
      }
      return f;
    };

    const pair = (u, w, vent = false, low = LOW, up = UP) => [{ u, w, y0: low[0], y1: low[1], vent }, { u, w, y0: up[0], y1: up[1] }];

    // ---------- Professors Walk (west) and the small returns ----------
    elevation(4, [...pair(2.7, 3.2), ...pair(7.4, 3.2, true)], [], { piers: [0.32, 5.05, 9.75] });
    elevation(5, pair(0.65, 0.6));
    elevation(6, [...pair(2.95, 3.4)], [], { piers: [0.35, 5.55] });
    elevation(7, pair(0.65, 0.6));
    elevation(8, [...pair(2.6, 3.2), ...pair(7.2, 3.4, true)], [], { piers: [0.3, 4.9, 9.6] });

    // ---------- south (hidden from the photos) ----------
    const row = (i, n, w) => { const L = faces[i].L; return Array.from({ length: n }, (_, k) => pair(L * (k + 0.5) / n, w)).flat(); };
    elevation(0, [...row(0, 6, 3.0).filter((q) => Math.abs(q.u - 7.3) > 1.5 || q.y0 > MID)], [{ u: 7.3, w: 1.6, y0: BASE + 0.05, y1: 7.3 }]);
    elevation(1, row(1, 3, 3.0), [], { piers: [0.3, faces[1].L - 0.3] });
    elevation(2, pair(1.75, 1.6));
    elevation(3, row(3, 4, 3.2), [], { piers: [0.3, 10.1, faces[3].L - 0.3] });

    // ---------- the two end pavilions of the north front ----------
    for (const i of [9, 10, 12, 13, 14, 16, 17, 18, 20, 21]) elevation(i, []);
    elevation(11, pair(3.15, 3.4), [], { piers: [0.3, 5.95] });
    elevation(19, pair(3.9, 2.6), [], { piers: [0.3, 6.0] });

    // canted oriel on the north-east corner: a sloped brick apron, lights on three sides, a corbelled head
    {
      const f = faces[19], out = 0.55, pts = [[0.55, 0], [0.95, out], [1.75, out], [2.15, 0]];
      const p = (k, y, o = 0) => f.at(pts[k][0], y, pts[k][1] + o);
      const y0 = PL + 0.62, y1 = LOW[1] + 0.05;
      for (let k = 0; k < 3; k++) {
        const g = frame(f.p(pts[k][0], pts[k][1]), f.p(pts[k + 1][0], pts[k + 1][1]));
        panel(g, 0, g.L, y0, y1, 0, BRICK, SURF.brick);
        panel(g, 0.06, g.L - 0.06, y0 + 0.14, y1 - 0.14, 0.02, CREAM);
        panel(g, 0.13, g.L - 0.13, y0 + 0.22, y1 - 0.22, 0.035, PANE, SURF.glass);
        panel(g, g.L / 2 - 0.02, g.L / 2 + 0.02, y0 + 0.2, y1 - 0.2, 0.05, CREAM);
        for (const t of [0.3, 0.52, 0.74]) panel(g, 0.12, g.L - 0.12, y0 + (y1 - y0) * t, y0 + (y1 - y0) * t + 0.04, 0.05, CREAM);
        ledge(g, -0.04, g.L + 0.04, y0 - 0.1, y0, 0.07, STONE);
        // apron sloping back to the string course, and the little roof above
        kit.quad(p(k, y0 - 0.1), p(k + 1, y0 - 0.1), f.at(pts[k + 1][0], PL + 0.35, 0.12), f.at(pts[k][0], PL + 0.35, 0.12), BRICK_D, SURF.brick, f.n.clone().add(V(0, 0.8, 0)));
        kit.quad(p(k, y1, 0.05), p(k + 1, y1, 0.05), f.at(pts[k + 1][0], y1 + 0.45), f.at(pts[k][0], y1 + 0.45), STONE_D, 0, f.n.clone().add(UPN));
      }
    }

    // ---------- the north front and its freestone doorway (edge 15, u runs east) ----------
    {
      const u = DOOR_U, gy = floor - FLOOR_RISE;
      const wins = [...pair(2.9, 3.9, true), ...pair(13.2, 3.4), { u: 16.7, w: 2.2, y0: LOW[0], y1: LOW[1] }, { u: 16.7, w: 2.2, y0: UP[0], y1: UP[1] },
        { u, w: 3.8, y0: 10.0, y1: UP[1] }];
      const f = elevation(15, wins, [{ u, w: 2.0, y0: floor, y1: floor + 2.75 }], { piers: [0.3, 5.75, 11.15, 18.15], plinth: false });
      // a low grey plinth, broken at the door
      for (const [a, c] of [[0, u - 2.35], [u + 2.35, f.L]]) {
        ledge(f, a, c, BASE, gy + 0.3, 0.07, PLINTH);
        ledge(f, a, c, gy + 0.3, gy + 0.55, 0.11, BRICK_D, SURF.brick);
      }
      // maroon leaves with small lights, boarded
      panel(f, u - 0.98, u + 0.98, floor, floor + 2.72, -D + 0.025, DOOR);
      panel(f, u - 0.012, u + 0.012, floor, floor + 2.72, -D + 0.04, BLACK);
      for (const s of [-1, 1]) {
        for (const k of [0.32, 0.62]) panel(f, u + s * k - 0.008, u + s * k + 0.008, floor + 0.1, floor + 2.65, -D + 0.035, 0x4c1c28);
        panel(f, u + s * 0.46 - 0.1, u + s * 0.46 + 0.1, floor + 1.65, floor + 2.15, -D + 0.05, PANE, SURF.glass);
        panel(f, u + s * 0.12 - 0.025, u + s * 0.12 + 0.025, floor + 1.15, floor + 1.35, -D + 0.05, 0xb59a54);
      }
      // jambs: two stepped piers each side with a slit light between them
      for (const s of [-1, 1]) {
        const at = (a, c, y0, y1, o, col) => ledge(f, Math.min(u + s * a, u + s * c), Math.max(u + s * a, u + s * c), y0, y1, o, col, SURF.stone);
        at(1.0, 1.3, gy, floor + 4.55, 0.24, STONE);
        at(1.3, 1.6, gy, floor + 4.55, 0.1, STONE_D);
        panel(f, u + s * 1.45 - 0.08, u + s * 1.45 + 0.08, floor + 0.3, floor + 2.75, 0.115, PANE, SURF.glass);
        at(1.6, 2.15, gy, floor + 3.9, 0.34, STONE);
        at(1.66, 2.09, floor + 3.9, floor + 4.3, 0.26, STONE_D);
        at(1.76, 1.99, floor + 4.3, floor + 4.7, 0.18, STONE);
      }
      ledge(f, u - 1.3, u + 1.3, floor + 2.76, floor + 2.98, 0.3, STONE_D, SURF.stone);
      // the range of narrow lights above the doors
      panel(f, u - 1.0, u + 1.0, floor + 2.98, floor + 3.85, 0.04, PANE, SURF.glass);
      for (let k = 0; k <= 7; k++) ledge(f, u - 1.04 + k * 0.29, u - 0.96 + k * 0.29, floor + 2.98, floor + 3.85, 0.14, STONE, SURF.stone);
      // inscription band, attic panel and medallion
      ledge(f, u - 1.3, u + 1.3, floor + 3.85, floor + 4.4, 0.22, STONE, SURF.stone);
      for (let k = 0; k < 22; k++) if (k % 7 !== 5) panel(f, u - 1.1 + k * 0.1, u - 1.04 + k * 0.1, floor + 4.03, floor + 4.2, 0.232, 0x8b7048);
      ledge(f, u - 1.62, u + 1.62, floor + 4.4, floor + 5.15, 0.14, STONE, SURF.stone);
      for (const k of [-1.3, -0.62, 0.62, 1.3]) ledge(f, u + k - 0.07, u + k + 0.07, floor + 4.4, floor + 5.45, 0.22, STONE_D, SURF.stone);
      ledge(f, u - 0.42, u + 0.42, floor + 4.55, floor + 5.4, 0.2, STONE_D, SURF.stone);
      const m = f.at(u, floor + 4.98, 0.215), disc = new THREE.CircleGeometry(0.3, 12);
      disc.rotateY(Math.atan2(f.n.x, f.n.z)); disc.translate(m.x, m.y, m.z); kit.add(disc, 0x9a7d52);
      // three red brick steps between bluestone blocks
      for (let k = 0; k < 3; k++) box(f, u - 1.45, u + 1.45, gy - 0.3, gy + (3 - k) * 0.15, k ? 0.35 + (k - 1) * 0.35 : -D, 0.35 + k * 0.35, k === 1 ? 0xa65f47 : RED, SURF.brick);
      for (const s of [-1, 1]) {
        box(f, u + s * 1.9 - 0.45, u + s * 1.9 + 0.45, gy - 0.3, gy + 0.45, 0, 0.95, BLUESTONE, SURF.stone);
        colliders.push({ r: [f.p(u + s * 1.9 - 0.45, 0), f.p(u + s * 1.9 + 0.45, 0), f.p(u + s * 1.9 + 0.45, 0.95), f.p(u + s * 1.9 - 0.45, 0.95)], top: gy + 0.45 });
      }
    }

    // ---------- downpipes ----------
    for (const [i, u] of [[4, 0.85], [8, 0.8], [11, 5.4], [19, 5.45], [0, 2.6], [15, 11.75]]) {
      const f = faces[i], lo = ground(...f.p(u, 0.4));
      box(f, u - 0.06, u + 0.06, lo, TOP - 0.9, 0.08, 0.2, CREAM);
      box(f, u - 0.15, u + 0.15, TOP - 1.15, TOP - 0.85, 0.06, 0.28, CREAM);
    }

    // ---------- planting beds, edged in bluestone ----------
    const tuft = (x, z, r, c) => {
      const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, 0.75, 1); g.rotateY(rnd() * 6); g.translate(x, ground(x, z) + r * 0.55, z); kit.add(g, c);
    };
    const bed = (i, u0, u1, o0, o1, { n, size = 0.34, flowers = false, edge = true }) => {
      const f = faces[i], steps = Math.max(1, Math.ceil((u1 - u0) / 2));
      for (let k = 0; k < steps; k++) {
        const a = u0 + (u1 - u0) * k / steps, c = u0 + (u1 - u0) * (k + 1) / steps;
        const P = (u, o, lift) => { const q = f.p(u, o); return V(q[0], ground(q[0], q[1]) + lift, q[1]); };
        kit.quad(P(a, o0, 0.07), P(c, o0, 0.07), P(c, o1, 0.07), P(a, o1, 0.07), MULCH, 0, UPN);
        if (edge) kit.beam(P(a, o1, 0.08).toArray(), P(c, o1, 0.08).toArray(), 0.16, BLUESTONE, { surf: SURF.stone });
      }
      for (let k = 0; k < n; k++) {
        const u = u0 + (u1 - u0) * (k + 0.2 + rnd() * 0.6) / n, o = o0 + 0.25 + rnd() * Math.max(0.05, o1 - o0 - 0.5), q = f.p(u, o);
        tuft(q[0], q[1], size * (0.7 + rnd() * 0.6), SHRUB[k % 3]);
        if (flowers) for (let j = 0; j < 5; j++) {
          const w = f.p(u + rnd() * 0.9 - 0.45, o1 - 0.15 - rnd() * 0.4), y = ground(w[0], w[1]) + 0.2 + rnd() * 0.12;
          kit.flat([[w[0] - 0.07, w[1]], [w[0], w[1] - 0.07], [w[0] + 0.07, w[1]], [w[0], w[1] + 0.07]], y, 0xeae6da);
        }
      }
    };
    bed(4, 0.5, 9.6, 0.08, 1.25, { n: 0 });
    bed(6, 0.2, 5.7, 0.08, 1.1, { n: 0 });
    bed(8, 0.3, 6.2, 0.08, 1.25, { n: 0 });
    bed(15, 0.2, 6.2, 0.1, 1.9, { n: 11, size: 0.5, flowers: true });
    bed(15, 11.0, 18.2, 0.1, 1.9, { n: 12, size: 0.55, flowers: true });
    bed(0, 0.3, 5.8, 0.08, 1.7, { n: 6, size: 0.45 });

    // ---------- things on the walk ----------
    {                                                        // meter cabinet, drinking fountain, bike hoops
      const f = faces[6];
      box(faces[8], 0.9, 2.3, ground(...faces[8].p(1.6, 0.4)), ground(...faces[8].p(1.6, 0.4)) + 1.05, 0.08, 0.5, BLACK);
      const q = f.p(1.0, 1.7), g = ground(q[0], q[1]);
      kit.cylinder(q[0], g, q[1], 0.17, 1.05, 0x2d5fa8, { seg: 8 }); kit.cylinder(q[0], g + 1.05, q[1], 0.21, 0.07, 0xb9bcc0, { seg: 8 });
      colliders.push({ r: oct(q, 0.22), top: g + 1.1 });
      for (let k = 0; k < 3; k++) {
        const h = faces[8], u = 6.9 + k * 1.0, a = h.p(u, 0.45), c = h.p(u, 1.15), y = ground(...c);
        kit.beam([a[0], y, a[1]], [a[0], y + 0.85, a[1]], 0.06, 0x8d9094); kit.beam([c[0], y, c[1]], [c[0], y + 0.85, c[1]], 0.06, 0x8d9094);
        kit.beam([a[0], y + 0.85, a[1]], [c[0], y + 0.85, c[1]], 0.06, 0x8d9094);
      }
    }
    {                                                        // the globe lamp beside the north door
      const q = faces[15].p(5.6, 2.15), g = ground(q[0], q[1]);
      kit.cylinder(q[0], g, q[1], 0.07, 3.6, 0x3a3b3e, { seg: 6 });
      kit.add(new THREE.SphereGeometry(0.27, 10, 6).translate(q[0], g + 3.82, q[1]), 0xf2ecd8, SURF.lamp);
      colliders.push({ r: oct(q, 0.14), top: g + 4 });
    }
    // two salvaged stone pinnacles standing in the eastern bed
    for (const u of [3.4, 4.7]) {
      const q = faces[0].p(u, 1.15), g = ground(q[0], q[1]), rot = faces[0].rot;
      kit.box(q[0], g - 0.1, q[1], 0.78, 0.5, 0.78, 0x8f8678, { rot, surf: SURF.stone });
      kit.box(q[0], g + 0.4, q[1], 0.54, 0.95, 0.54, 0xb3a78e, { rot, surf: SURF.stone });
      kit.box(q[0], g + 1.35, q[1], 0.82, 0.16, 0.82, 0x8f8678, { rot });
      kit.cylinder(q[0], g + 1.51, q[1], 0.36, 0.28, 0x766f65, { seg: 8, rTop: 0.24 });
      kit.cone(q[0], g + 1.79, q[1], 0.24, 0.3, 0x766f65);
      colliders.push({ r: oct(q, 0.42), top: g + 2 });
    }
    // the yellow doors on the east court
    {
      const f = faces[0];
      panel(f, 6.55, 8.05, BASE, 7.25, -D + 0.04, 0xd3a02c);
      panel(f, 7.28, 7.32, BASE, 7.25, -D + 0.05, BLACK);
      for (const u of [6.9, 7.7]) panel(f, u - 0.14, u + 0.14, floor + 1.2, floor + 1.9, -D + 0.055, PANE, SURF.glass);
      ledge(f, 6.3, 8.3, 7.32, 7.55, 0.3, STONE);
    }
    // Boston ivy creeping along the upper east side and round the north-east corner
    const ivy = (f, u0, u1, y0, y1, count) => {
      for (let k = 0; k < count; k++) {
        const u = u0 + rnd() * (u1 - u0), y = y0 + Math.pow(rnd(), 1.6) * (y1 - y0), r = 0.1 + rnd() * 0.14, o = 0.16 + rnd() * 0.04;
        kit.tri(f.at(u - r, y, o), f.at(u + r, y + r * 0.3, o), f.at(u + r * 0.1, y + r * 1.4, o), IVY[y < MID + 1 ? 0 : k % 4], 0, f.n);
        kit.tri(f.at(u - r * 0.8, y + r, o + 0.01), f.at(u + r * 0.4, y - r * 0.5, o + 0.01), f.at(u + r, y + r * 0.9, o + 0.01), IVY[(k + 1) % 4], 0, f.n);
      }
    };
    ivy(faces[0], 0.2, 29, MID + 0.2, MID + 1.0, 650);
    ivy(faces[0], 2, 13, MID + 0.8, TOP - 0.3, 260);
    ivy(faces[19], 3.4, 6.2, MID + 0.2, TOP - 0.5, 150);

    // ---------- roof: flat, with the glasshouses of the western half and plant ----------
    kit.flat(ring, ROOF, 0xbcb7aa);
    for (const [cx, cz, L] of [[-14.5, -176, 11], [-14.8, -169.8, 11], [-15.6, -163.6, 9]]) {
      const rot = -0.14;
      kit.box(cx, ROOF, cz, L, 0.9, 4.6, 0xd8d6cc, { rot });
      kit.roof(cx, ROOF + 0.9, cz, L, 4.6, 1.15, 0x9fb4b8, { rot, overhang: 0.1, gableColor: 0xb7c6c8, gableSurf: 1, surf: SURF.glass });
      for (let s = -L / 2; s <= L / 2 + 0.01; s += 1.4) {
        const x = cx + Math.cos(rot) * s, z = cz - Math.sin(rot) * s, w = (o, y) => [x + Math.sin(rot) * o, y, z + Math.cos(rot) * o];
        kit.beam(w(-2.34, ROOF + 0.92), w(0, ROOF + 2.08), 0.07, 0xe2e2da); kit.beam(w(0, ROOF + 2.08), w(2.34, ROOF + 0.92), 0.07, 0xe2e2da);
      }
    }
    for (const [x, z, w, h, d] of [[-4, -170, 1.8, 1.2, 1.8], [-4.5, -165.5, 1.6, 0.9, 2.4], [3, -173, 6, 0.5, 1.2], [4, -160, 2.2, 1.0, 1.6]])
      kit.box(x, ROOF, z, w, h, d, 0xcfccc2, { rot: -0.14 });

    return { colliders };
  },
};

function oct([x, z], r) { return Array.from({ length: 8 }, (_, k) => [x + r * Math.cos(k * Math.PI / 4), z + r * Math.sin(k * Math.PI / 4)]); }
