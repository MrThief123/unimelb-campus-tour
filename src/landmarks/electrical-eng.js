// Electrical & Electronic Engineering (Building 193, c.1973; refurbished 2025-26): a long flat-roofed slab of tan
// brick wrapped in precast concrete sill bands and chamfered sun hoods over brown-framed ribbon windows; main
// entrance up wide bluestone steps near the north end of the west side under a dark flat canopy; newer south
// end of smooth precast panels with grey corner windows and a level glazed entry on a concrete plinth.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { flight } from '../levels.js';

const BRICK = 0xa68663, CONC = 0xc3b59b, CONC_D = 0xa2957e, FRAME = 0x4d3f36, PANE = 0x3a4048, ROOF = 0x58524e;
const PANEL = 0xb6aa94, GREY = 0x55565a, BLUE = 0x5d5a5e, NAVY = 0x1d356a, DARK = 0x35302e, PALE = 0xe6e2da;

const O = [81.8, -12.72], A = 8.3 * Math.PI / 180, C = Math.cos(A), S = Math.sin(A);
const W = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];        // u east, v south from the NW corner
const rect = (u0, u1, v0, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];

const F = 1.85;                                   // ground floor at the west and north doors
const LV = [F + 3.6, F + 7.0, F + 10.4];          // upper floor levels
const ROOFY = F + 13.8, TOP = ROOFY + 1.05;
const ENT = { v0: 4.6, v1: 14.6, land: 1.5, run: 2.1 };                    // west entrance steps
const EAST = { v0: 46.1, v1: 49.6, floor: 0.34 };                          // four steps at the south-east jog

const risers = (foot) => Math.max(3, Math.round((F - foot) / 0.16));
const westFoot = (ground) => ground(...W(-ENT.land - ENT.run, (ENT.v0 + ENT.v1) / 2));
const eastFoot = (ground) => ground(...W(22.3 + 1.7, (EAST.v0 + EAST.v1) / 2));

export default {
  id: 'electrical-eng', name: 'Electrical & Electronic Engineering',
  replaces: ['w22979220'],
  terrain({ ground }) {
    const vm = (ENT.v0 + ENT.v1) / 2, em = (EAST.v0 + EAST.v1) / 2;
    const foot = westFoot(ground), n = risers(foot), tread = ENT.run / n;   // ramps run one tread high of the steps, so they stay under them
    return [
      { ring: rect(-ENT.land + tread, 0.6, ENT.v0 + 0.3, ENT.v1 - 0.3), y: F - 0.04 },
      flight(W(-ENT.land - ENT.run + tread, vm), W(-ENT.land + tread, vm), ENT.v1 - ENT.v0 - 0.6, foot - 0.03, F - 0.04),
      { ring: rect(21.9, 22.5, EAST.v0 + 0.2, EAST.v1 - 0.2), y: EAST.floor - 0.04 },
      flight(W(24.1, em), W(22.5, em), EAST.v1 - EAST.v0 - 0.4, eastFoot(ground) - 0.03, EAST.floor - 0.04),
    ];
  },
  build({ kit, ground, b }) {
    const bd = b('w22979220'), base = bd.y0 - 1.6;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // a face from local a to local c, outward to the walker's left-hand normal (same order as the OSM ring).
    // s runs from a (the viewer's right) to c (the viewer's left); o is metres out from the wall.
    const face = (a, c) => {
      const p0 = W(...a), p1 = W(...c);
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const at = (s, y, o = 0) => V(p0[0] + ux * s + nx * o, y, p0[1] + uz * s + nz * o);
      const p = (s, o = 0) => [p0[0] + ux * s + nx * o, p0[1] + uz * s + nz * o];
      const n = V(nx, 0, nz), rot = Math.atan2(-uz, ux);
      return {
        L, at, p, n, rot, p0, p1, g: (s, o = 0.5) => ground(...p(s, o)),
        box(s0, s1, y0, y1, o0, o1, col, surf = 0) {
          const q = at((s0 + s1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, s1 - s0, y1 - y0, o1 - o0, col, { rot, surf });
        },
        panel(s0, s1, y0, y1, o, col, surf = 0) { kit.quad(at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o), col, surf, n); },
        wall(y0, y1, col, ops, opt = {}) {
          kit.wall(p0, p1, y0, y1, col, {
            surf: SURF.brick, depth: 0.25, glass: PANE, trim: FRAME, ...opt,
            openings: ops.map((w) => ({ u: w.s0, w: w.s1 - w.s0, sill: w.y0 - y0, h: w.y1 - w.y0 })),
          });
        },
      };
    };
    // vertical and horizontal glazing bars just in front of a recessed pane
    const bars = (f, w, n, col, depth = 0.25, transom = 0) => {
      const o = -depth + 0.04;
      for (let i = 0; i <= n; i++) {
        const s = w.s0 + (w.s1 - w.s0) * i / n;
        f.panel(Math.max(w.s0, s - 0.045), Math.min(w.s1, s + 0.045), w.y0, w.y1, o, col);
      }
      f.panel(w.s0, w.s1, w.y0, w.y0 + 0.08, o + 0.005, col);
      f.panel(w.s0, w.s1, w.y1 - 0.08, w.y1, o + 0.005, col);
      if (transom) f.panel(w.s0, w.s1, w.y0 + (w.y1 - w.y0) * transom - 0.035, w.y0 + (w.y1 - w.y0) * transom + 0.035, o + 0.005, col);
    };
    // precast sun hood: flat underside, short nose, sloping top, chamfered ends
    const hood = (f, s0, s1, y, depth = 1.0) => {
      const c = 0.6, yn = y + 0.24, yt = y + 0.72;
      const b0 = f.at(s0, y, 0), b1 = f.at(s1, y, 0), t0 = f.at(s0, yt, 0.02), t1 = f.at(s1, yt, 0.02);
      const l0 = f.at(s0 + c, y, depth), l1 = f.at(s1 - c, y, depth), u0 = f.at(s0 + c, yn, depth), u1 = f.at(s1 - c, yn, depth);
      const side = (sg) => V((f.p1[0] - f.p0[0]) / f.L * sg, 0, (f.p1[1] - f.p0[1]) / f.L * sg).add(f.n);
      kit.quad(b0, b1, l1, l0, CONC_D, 0, V(0, -1, 0));
      kit.quad(l0, l1, u1, u0, CONC, 0, f.n);
      kit.quad(u0, u1, t1, t0, CONC, 0, f.n.clone().add(V(0, 1.6, 0)));
      kit.quad(b0, l0, u0, t0, CONC, 0, side(-1));
      kit.quad(b1, l1, u1, t1, CONC, 0, side(1));
    };
    // projecting window box on a solid brick bay
    const oriel = (f, s0, s1, y) => {
      f.box(s0, s1, y + 0.75, y + 1.05, -0.02, 0.65, CONC);
      f.box(s0, s1, y + 2.35, y + 2.75, -0.02, 0.65, CONC);
      f.box(s0, s0 + 0.18, y + 1.05, y + 2.35, -0.02, 0.6, CONC);
      f.box(s1 - 0.18, s1, y + 1.05, y + 2.35, -0.02, 0.6, CONC);
      f.panel(s0 + 0.18, s1 - 0.18, y + 1.05, y + 2.35, 0.45, PANE, SURF.glass);
      f.panel((s0 + s1) / 2 - 0.04, (s0 + s1) / 2 + 0.04, y + 1.05, y + 2.35, 0.48, FRAME);
    };
    const parapet = (f, col = CONC, ends = 0.3) => {
      f.box(-ends, f.L + ends, ROOFY - 0.4, TOP, -0.3, 0.32, col);
      f.box(-ends - 0.04, f.L + ends + 0.04, TOP, TOP + 0.14, -0.36, 0.38, CONC_D);
    };

    // ------------------------------------------------------------ banded faces of the 1970s slab
    // solid: [s0, s1] stretches of plain brick (with window boxes); doors: openings at ground level
    const banded = (f, { solid = [], doors = [], floor = F, lower = true } = {}) => {
      const ops = [], free = [];
      let a = 0;
      for (const [s0, s1] of [...solid].sort((p, q) => p[0] - q[0])) { if (s0 - a > 1.5) free.push([a, s0]); a = s1; }
      if (f.L - a > 1.5) free.push([a, f.L]);
      const bays = [];
      for (const [s0, s1] of free) {
        const n = Math.max(1, Math.round((s1 - s0) / 5.9));
        for (let i = 0; i < n; i++) bays.push([s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n]);
      }
      const clear = (s0, s1) => !doors.some((d) => d.s0 < s1 + 0.2 && d.s1 > s0 - 0.2);
      for (const [s0, s1] of bays) {
        for (const L of LV) ops.push({ s0: s0 + 0.32, s1: s1 - 0.32, y0: L + 1.0, y1: L + 2.35, n: 5 });
        // ground floor: full-height brown-framed glazing between concrete columns
        if (clear(s0 + 0.35, s1 - 0.35)) ops.push({ s0: s0 + 0.35, s1: s1 - 0.35, y0: floor + 0.45, y1: floor + 2.95, n: 4, t: 0.76 });
        // lower ground, where the lawn falls away
        const g = f.g((s0 + s1) / 2);
        if (lower && F - g > 1.65 && clear(s0, s1)) ops.push({ s0: s0 + 0.8, s1: s1 - 0.8, y0: Math.max(g + 0.45, F - 1.5), y1: F - 0.45, n: 3 });
      }
      ops.push(...doors);
      f.wall(base, ROOFY, BRICK, ops);
      for (const w of ops) bars(f, w, w.n, w.col || FRAME, 0.25, w.t || 0);
      for (const [s0, s1] of bays) {
        for (const L of LV) {
          f.box(s0 + 0.04, s1 - 0.04, L - 0.45, L + 1.0, -0.02, 0.34, CONC);
          f.box(s0 + 0.04, s1 - 0.04, L + 0.93, L + 1.0, -0.02, 0.4, CONC_D);
          hood(f, s0 + 0.06, s1 - 0.06, L + 2.35);
        }
      }
      // narrow concrete fins between bays, and the ground-floor columns under them
      const marks = [...new Set(bays.flat().map((s) => Math.round(s * 100) / 100))];
      for (const s of marks) {
        const q = [Math.max(0, s - 0.2), Math.min(f.L, s + 0.2)];
        f.box(q[0], q[1], LV[0] - 0.45, ROOFY - 0.3, -0.02, 0.16, CONC);
        if (clear(q[0], q[1])) f.box(q[0], q[1], f.g(s, 0.1) - 0.3, LV[0] - 0.45, -0.02, 0.24, CONC);
      }
      for (const [s0, s1] of solid) for (const L of LV) if (s1 - s0 > 3) oriel(f, (s0 + s1) / 2 - 1.15, (s0 + s1) / 2 + 1.15, L);
      parapet(f);
    };

    // west side (main front): s = 0 at the south end, f.L at the north-west corner
    const west = face([-0.1, 47.2], [0, 0]), WL = west.L, sv = (v) => WL - v;
    const door = { s0: sv(13), s1: sv(6.2), y0: F, y1: F + 2.85, n: 6, t: 0.8 };
    banded(west, { solid: [[sv(5.8), WL]], doors: [door] });
    // entrance: dark flat canopy, blue name strip, steps and cheek walls
    west.box(door.s0 - 0.5, door.s1 + 0.7, F + 3.0, F + 3.3, -0.02, 1.9, DARK);
    west.box(door.s0 - 0.5, door.s1 + 0.7, F + 2.94, F + 3.0, 1.7, 1.92, GREY);
    for (const s of [door.s0 + 1.2, door.s1 - 1.2]) west.box(s - 0.12, s + 0.12, F + 2.95, F + 2.99, 0.7, 0.95, 0xfff0c8, SURF.lamp);
    west.panel(door.s0, door.s1, F + 1.0, F + 1.22, -0.18, NAVY);
    for (const s of [door.s0 + 2.0, door.s1 - 2.0]) west.box(s - 0.03, s + 0.03, F + 0.85, F + 1.5, -0.19, -0.12, PALE);

    // lettering on the brick bay beside the door (s decreases as it reads)
    const FONT = { E: '111100110100111', L: '100100100100111', C: '111100100100111', T: '111010010010010', R: '110101110101101', I: '111010010010111', A: '010101111101101', O: '111101101101111', N: '101111111111101', G: '111100101101111', '&': '010101010101011' };
    const lettering = (f, text, s, y, px) => {
      for (const ch of text) {
        if (ch !== ' ') for (let k = 0; k < 15; k++) if (FONT[ch][k] === '1') {
          const col = k % 3, row = (k / 3) | 0;
          f.panel(s - (col + 1) * px, s - col * px, y - (row + 1) * px, y - row * px, 0.04, 0x2e2420);
        }
        s -= px * 4;
      }
    };
    lettering(west, 'ELECTRICAL & ELECTRONIC', WL - 0.25, F + 2.75, 0.058);
    lettering(west, 'ENGINEERING', WL - 1.6, F + 2.3, 0.058);

    {
      const foot = westFoot(ground), n = risers(foot), r = (F - foot) / n, tread = ENT.run / n;
      const a = sv(ENT.v1), c = sv(ENT.v0);
      west.box(a, c, base, F, -0.05, ENT.land, BLUE, SURF.stone);
      for (let i = 0; i < n - 1; i++) {
        const o0 = ENT.land + i * tread, top = F - (i + 1) * r;
        west.box(a, c, base, top, o0, o0 + tread + 0.02, BLUE);
        west.box(a, c, top - 0.03, top + 0.004, o0 + tread - 0.05, o0 + tread + 0.035, 0x8f8a86);
      }
      for (const s of [a - 0.18, c + 0.18]) {
        const hi = f0(s, 0.3), lo = f0(s, ENT.land + ENT.run);
        west.box(s - 0.18, s + 0.18, base, Math.max(F, hi) + 0.32, -0.02, ENT.land, CONC);
        west.box(s - 0.18, s + 0.18, base, Math.max((F + foot) / 2, lo) + 0.28, ENT.land, ENT.land + ENT.run, CONC);
      }
      for (const s of [a + 0.12, (a + c) / 2, c - 0.12]) {
        const q = (o, y) => west.at(s, y, o).toArray();
        kit.beam(q(ENT.land - 0.2, F + 0.95), q(ENT.land + ENT.run, foot + 0.95), 0.07, GREY);
        for (const [o, y] of [[ENT.land - 0.2, F], [ENT.land + ENT.run, foot]]) kit.beam(q(o, y), q(o, y + 0.95), 0.06, GREY);
      }
      function f0(s, o) { return ground(...west.p(s, o)); }
    }

    // north end: solid brick with window boxes and two glazed doors (mapped entrances)
    const nw = face([0, 0], [13.3, -0.6]), ne = face([13.3, 0], [20, 0]);
    const north = (f, s, w) => {
      const d = { s0: s - w / 2, s1: s + w / 2, y0: F, y1: F + 2.6, n: 2, t: 0.82 };
      banded(f, { solid: [[0, f.L]], doors: [d], lower: false });
      f.box(d.s0 - 0.35, d.s1 + 0.35, F + 2.75, F + 2.98, -0.02, 1.0, DARK);
      f.box(d.s0 - 0.3, d.s1 + 0.3, base, F, -0.02, 0.55, BLUE);
      f.box(d.s0 - 0.55, d.s1 + 0.55, base, F - 0.15, 0.5, 0.9, BLUE);
    };
    north(nw, nw.L - 2.6, 2.2);             // s runs from the viewer's right, so this door is by the NW corner
    north(ne, 3.3, 2.2);
    banded(face([13.3, -0.6], [13.3, 0]), { solid: [[0, 0.6]] });

    banded(face([20, 0], [20, 45.6]), { solid: [[0, 5.8]] });              // east side

    // ------------------------------------------------------------ newer south end: precast panels, grey glazing
    const G = -0.35;                        // its ground floor, level with the lawn on the south
    const precast = (a, c, { wins = [], ground0 = [], doors = [] } = {}) => {
      const f = face(a, c), ops = [...doors];
      for (const [s0, s1] of wins) for (const L of LV) ops.push({ s0, s1, y0: L + 0.55, y1: L + 2.7, lites: true });
      for (const [s0, s1] of ground0) ops.push({ s0, s1, y0: G + 0.55, y1: G + 2.9, lites: true });
      f.wall(base, ROOFY, PANEL, ops, { surf: SURF.plain, depth: 0.16, trim: GREY });
      for (const w of ops) {
        const n = Math.max(1, Math.round((w.s1 - w.s0) / 1.35));
        bars(f, w, n, GREY, 0.16, w.t || 0);
        if (!w.lites) continue;
        const h = w.y1 - w.y0;
        for (const k of [0.34, 0.67]) f.box(w.s0, w.s1, w.y0 + h * k - 0.03, w.y0 + h * k + 0.03, -0.14, 0.14, GREY);
        f.panel(w.s0 + 0.05, Math.min(w.s1, w.s0 + 1.3), w.y0 + 0.08, w.y1 - 0.08, -0.1, 0xb9c2c4);      // frosted light
      }
      // open joints between the panels
      for (const y of [LV[0] - 0.35, LV[1] - 0.35, LV[2] - 0.35, F + 1.15]) f.panel(0, f.L, y, y + 0.05, 0.006, 0x6f675a);
      f.panel(0, f.L, base, G + 0.55, 0.05, 0xa9a49c, SURF.stone);
      parapet(f, PANEL, 0.05);
      return f;
    };
    precast([20, 45.6], [22.3, 45.6]);
    const jog = precast([22.3, 45.6], [22.3, 50], { wins: [[0.3, 4.1]], doors: [{ s0: 1.0, s1: 3.2, y0: EAST.floor, y1: EAST.floor + 2.6, n: 2, t: 0.82 }] });
    precast([22.3, 50], [19.8, 50]);
    precast([19.8, 50], [19.8, 62.8], { wins: [[0.3, 3.6], [9.2, 12.5]], ground0: [[4.6, 8.4], [9.2, 12.5]] });
    const sL = 19.1, du = 19.8 - 10.7;       // south face runs east to west; wheelchair entrance near u = 10.7
    const south = precast([19.8, 62.8], [0.7, 62.8], {
      wins: [[0.3, 4.2], [sL - 4.2, sL - 0.3]], ground0: [[0.4, 3.4], [3.9, du - 1.9], [du + 1.9, sL - 0.4]],
      doors: [{ s0: du - 1.5, s1: du + 1.5, y0: G + 0.04, y1: G + 2.9, n: 2 }],
    });
    south.panel(du - 1.5, du + 1.5, G + 1.05, G + 1.55, -0.09, NAVY);
    south.panel(du - 1.3, du + 0.2, G + 1.3, G + 1.37, -0.085, PALE);
    south.panel(du - 1.3, du - 0.3, G + 1.15, G + 1.21, -0.085, PALE);
    south.box(du - 2.0, du + 2.0, G + 3.05, G + 3.2, -0.02, 1.3, GREY);
    south.box(sL - 2.6, sL - 0.8, G - 0.3, G + 1.15, 0.05, 0.4, DARK);       // hydrant booster cabinet
    precast([0.7, 62.8], [0.7, 47.2], { wins: [[0.3, 3.6], [12, 15.3]], ground0: [[0.5, 4.2], [5, 9], [10, 15.2]] });
    precast([0.7, 47.2], [-0.1, 47.2]);
    // planting against the plinth beside the south door
    for (const s of [1, 2.2, 3.4, du - 2.8, du + 2.8, du + 4, du + 5.2]) {
      const q = south.p(s, 0.55), gy = ground(...q);
      for (let k = 0; k < 3; k++) kit.cone(q[0] + (k - 1) * 0.22, gy - 0.05, q[1] + (k % 2) * 0.15, 0.3, 0.65 + k * 0.1, 0x5e6e3a, { seg: 5 });
    }

    // the four steps at the south-east jog
    {
      const foot = eastFoot(ground), n = 4, r = (EAST.floor - foot) / n;
      jog.box(0.2, 4.2, base, EAST.floor, -0.02, 0.6, BLUE);
      if (r > 0.02) for (let i = 0; i < n - 1; i++) jog.box(0.2, 4.2, base, EAST.floor - (i + 1) * r, 0.6 + i * 0.4, 1.0 + i * 0.4, BLUE);
      jog.box(0.6, 3.6, EAST.floor + 2.75, EAST.floor + 2.92, -0.02, 1.1, GREY);
      for (const s of [0.25, 4.15]) kit.beam(jog.at(s, EAST.floor + 0.95, 0.4).toArray(), jog.at(s, foot + 0.95, 1.8).toArray(), 0.06, GREY);
    }

    // ------------------------------------------------------------ roof
    kit.flat(rect(0, 20, 0, 45.8), ROOFY + 0.05, ROOF);
    kit.flat(rect(0.7, 19.8, 45.8, 62.8), ROOFY + 0.06, 0x8b8c8e);
    kit.flat(rect(19.8, 22.3, 45.6, 50), ROOFY + 0.07, 0x8b8c8e);
    const rbox = (u0, u1, v0, v1, y0, y1, col, surf = 0) => kit.box(...[W((u0 + u1) / 2, (v0 + v1) / 2)].map(([x, z]) => [x, y0, z])[0], u1 - u0, y1 - y0, v1 - v0, col, { rot: -A, surf });
    rbox(4.5, 15.5, 7, 17, ROOFY, ROOFY + 2.7, 0x4b4540);                 // plant room
    rbox(4.3, 15.7, 6.8, 17.2, ROOFY + 2.7, ROOFY + 2.9, DARK);
    rbox(11, 15, 9, 15, ROOFY + 2.9, ROOFY + 3.5, 0xbfc0bc);
    for (let i = 0; i < 4; i++) rbox(6, 8.5, 9 + i * 2, 10.4 + i * 2, ROOFY + 2.9, ROOFY + 3.3, 0x8d8f91);
    rbox(7, 13, 24, 40, ROOFY, ROOFY + 0.5, 0x6a6460);

    return {
      colliders: [bd.r,
        ...[ENT.v0 - 0.18, ENT.v1 + 0.18].map((v) => ({ r: rect(-ENT.land - ENT.run, 0, v - 0.2, v + 0.2), top: F + 1.2 })),
      ],
      clear: [rect(-ENT.land - ENT.run - 0.8, 0, ENT.v0 - 0.8, ENT.v1 + 0.8), rect(22, 25, 45, 51)],
    };
  },
};
