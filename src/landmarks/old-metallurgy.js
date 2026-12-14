// Old Metallurgy (Building 166): three storeys of golden-cream brick under terracotta hip roofs. Ground and first
// floor windows are tied by stone frames with fluted spandrel panels, a string course carries the top floor and a
// stone cornice the eaves. Two wings round a narrow court, a red-roofed north-west wing with a flat-topped porch on
// the west, and a timber deck (ramp at one end, mapped timber steps at the other) along the south.
// Sources: cream brick from the university's own description; roof shapes and colours from satellite imagery; doors
// and deck from the map. No confirmed ground-level photo of this building: the window treatment follows a same-era
// neighbour (a photo captioned "Walter Boas Building"), so check the elevations against a real view when one turns up.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { flight } from '../levels.js';

const BRICK = 0xc99f62, BRICK_D = 0xac8450, STONE = 0xc2b59a, STONE_D = 0x9b8f78, FRAME = 0xded8c8, PANE = 0x363c44;
const TILE = 0xa9583a, REDROOF = 0x9a392e, FLAT = 0xc9c3b4, TIMBER = 0x8a6645, TIMBER_D = 0x5f4630, IRON = 0x3a3636;

const O = [114.52, 15.17], A = 8.06 * Math.PI / 180, C = Math.cos(A), S = Math.sin(A);
const W = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];        // u east, v south
const rect = (u0, u1, v0, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];

const F = 0.45;                        // ground floor on the north
const D = 0.3;                         // timber deck and south doors
const EAVE = F + 10.0;

// the deck, along the south walls (back edge) out to the boardwalk (front edge)
const DECK = [[141, 52.44], [144.13, 52.88], [144.21, 52.31], [155.55, 53.93], [155.76, 52.47], [166.63, 54],
  [166.4, 55.9], [161, 55.7], [159.2, 56.3], [159.1, 58.95], [157.7, 58.75], [157.9, 56.9], [140.8, 54.8]];
const FRONT = [[166.63, 54], [166.4, 55.9], [161, 55.7], [159.2, 56.3]];
const FRONT_W = [[159.1, 58.95], [157.7, 58.75], [157.9, 56.9], [140.8, 54.8]];
const RAMP = [[133.2, 53.05], [141.1, 53.65]];
const STAIR = [[163.04, 58.47], [159.01, 57.95]];

export default {
  id: 'old-metallurgy', name: 'Old Metallurgy',
  replaces: ['w23766378'],
  terrain({ ground }) {
    // inset from the deck's open edge so the step in the ground mesh stays under the boards
    const inner = [[141, 52.44], [144.13, 52.88], [144.21, 52.31], [155.55, 53.93], [155.76, 52.47], [166.3, 54],
      [166, 55.4], [161, 55.3], [159.15, 55.9], [159.1, 58.65], [158.0, 58.5], [158.2, 56.6], [141, 54.3]];
    return [
      flight(RAMP[0], RAMP[1], 1.3, ground(...RAMP[0]) - 0.03, D - 0.04),
      { ring: inner, y: D - 0.04 },
      flight(STAIR[0], STAIR[1], 1.3, ground(...STAIR[0]), D - 0.04),
    ];
  },
  build({ kit, ground, b }) {
    const bd = b('w23766378'), base = bd.y0 - 0.9;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    const face = (p0, p1) => {                 // s runs from p0 (viewer's right) to p1; o is out from the wall
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const at = (s, y, o = 0) => V(p0[0] + ux * s + nx * o, y, p0[1] + uz * s + nz * o);
      const n = V(nx, 0, nz), rot = Math.atan2(-uz, ux);
      return {
        L, at, p0, p1, n,
        p: (s, o = 0) => [p0[0] + ux * s + nx * o, p0[1] + uz * s + nz * o],
        box(s0, s1, y0, y1, o0, o1, col, surf = 0) {
          const q = at((s0 + s1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, s1 - s0, y1 - y0, o1 - o0, col, { rot, surf });
        },
        panel(s0, s1, y0, y1, o, col, surf = 0) { kit.quad(at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o), col, surf, n); },
        // a projecting moulding: front and top/bottom only
        ledge(s0, s1, y0, y1, o, col) {
          this.panel(s0, s1, y0, y1, o, col);
          kit.quad(at(s0, y1, o), at(s1, y1, o), at(s1, y1, -0.02), at(s0, y1, -0.02), col, 0, V(0, 1, 0));
          kit.quad(at(s0, y0, o), at(s1, y0, o), at(s1, y0, -0.02), at(s0, y0, -0.02), col, 0, V(0, -1, 0));
        },
      };
    };
    const DEPTH = 0.26;
    const casement = (f, w) => {
      const o = -DEPTH + 0.04, m = (w.s0 + w.s1) / 2, t = w.y0 + (w.y1 - w.y0) * 0.66;
      f.panel(m - 0.07, m + 0.07, w.y0, w.y1, o, FRAME);
      f.panel(w.s0, w.s0 + 0.07, w.y0, w.y1, o, FRAME); f.panel(w.s1 - 0.07, w.s1, w.y0, w.y1, o, FRAME);
      f.panel(w.s0, w.s1, w.y0, w.y0 + 0.08, o + 0.004, FRAME); f.panel(w.s0, w.s1, w.y1 - 0.08, w.y1, o + 0.004, FRAME);
      f.panel(w.s0, w.s1, t, t + 0.06, o + 0.004, FRAME);
    };
    // one elevation: bays of paired windows. plain = courtyard and returns; doors = [{s, w}] at floor `fl`
    const elevation = (p0, p1, { plain = false, doors = [], fl = F, pitch = 2.85, eave = EAVE } = {}) => {
      const f = face(p0, p1);
      const n = Math.floor((f.L - 0.5) / pitch), lead = (f.L - n * pitch) / 2, ws = 1.7;
      const bays = Array.from({ length: n }, (_, i) => lead + pitch * (i + 0.5));
      if (!n && f.L > 2) bays.push(f.L / 2);
      const w = n ? ws : Math.min(ws, f.L - 0.9);
      const openings = [], frames = [];
      const clearOfDoor = (s) => !doors.some((d) => Math.abs(d.s - s) < (d.w + w) / 2 + 0.25);
      for (const s of bays) {
        const s0 = s - w / 2, s1 = s + w / 2, low = clearOfDoor(s);
        if (low) openings.push({ s0, s1, y0: F + 0.95, y1: F + 2.9 });
        const hi = [{ s0, s1, y0: F + 4.0, y1: F + 6.0 }, { s0, s1, y0: F + 7.15, y1: F + 8.95 }];
        openings.push(...hi);
        frames.push({ s, s0, s1, low });
      }
      const all = openings.concat(doors.map((d) => ({ s0: d.s - d.w / 2, s1: d.s + d.w / 2, y0: fl, y1: fl + 2.75, door: true })));
      kit.wall(p0, p1, base, eave, BRICK, {
        surf: SURF.brick, depth: DEPTH, glass: PANE, trim: STONE_D,
        openings: all.map((q) => ({ u: q.s0, w: q.s1 - q.s0, sill: q.y0 - base, h: q.y1 - q.y0 })),
      });
      for (const q of openings) casement(f, q);
      for (const { s0, s1, low } of frames) {
        f.ledge(s0 - 0.14, s1 + 0.14, F + 7.0, F + 7.15, 0.13, STONE);
        f.ledge(s0 - 0.1, s1 + 0.1, F + 8.95, F + 9.12, 0.07, STONE);
        if (plain) { f.ledge(s0 - 0.1, s1 + 0.1, F + 3.86, F + 4.0, 0.1, STONE); f.ledge(s0 - 0.1, s1 + 0.1, F + 0.81, F + 0.95, 0.1, STONE); continue; }
        // tall stone frame over two storeys with a fluted spandrel
        const bot = low ? F + 0.8 : F + 2.9;
        f.ledge(s0 - 0.17, s0, bot, F + 6.1, 0.09, STONE);
        f.ledge(s1, s1 + 0.17, bot, F + 6.1, 0.09, STONE);
        f.ledge(s0 - 0.24, s1 + 0.24, F + 6.0, F + 6.2, 0.14, STONE);
        if (low) f.ledge(s0 - 0.2, s1 + 0.2, F + 0.78, F + 0.95, 0.15, STONE);
        f.panel(s0, s1, F + 2.9, F + 4.0, 0.035, STONE);
        for (let k = 0; k < 4; k++) { const s = s0 + 0.16 + k * (s1 - s0 - 0.32) / 3; f.panel(s - 0.05, s + 0.05, F + 3.08, F + 3.82, 0.045, STONE_D); }
      }
      if (f.L > 1.2) {
        // darker brick plinth, broken at doors
        let a = 0;
        for (const d of [...doors].sort((p, q) => p.s - q.s).concat({ s: f.L, w: 0 })) {
          const c = d.s - d.w / 2;
          if (c > a + 0.05) { f.panel(a, c, base, F + 0.35, 0.05, BRICK_D, SURF.brick); f.ledge(a, c, F + 0.35, F + 0.44, 0.09, STONE_D); }
          a = d.s + d.w / 2;
        }
      }
      // string course and eaves cornice
      f.ledge(-0.06, f.L + 0.06, F + 6.45, F + 6.7, 0.13, STONE);
      f.ledge(-0.14, f.L + 0.14, eave - 0.55, eave - 0.3, 0.14, STONE);
      f.ledge(-0.3, f.L + 0.3, eave - 0.3, eave + 0.02, 0.3, STONE);
      return f;
    };
    const doorway = (f, s, w, fl, hood = true) => {
      const s0 = s - w / 2, s1 = s + w / 2, o = -DEPTH + 0.04;
      f.panel(s0, s1, fl, fl + 2.15, o, TIMBER_D);
      for (const k of [s - w / 4, s + w / 4]) f.panel(k - w * 0.17, k + w * 0.17, fl + 0.95, fl + 1.95, o + 0.01, PANE, SURF.glass);
      f.panel(s - 0.025, s + 0.025, fl, fl + 2.15, o + 0.02, IRON);
      f.panel(s0, s1, fl + 2.15, fl + 2.25, o + 0.02, FRAME);
      f.panel(s - 0.03, s + 0.03, fl + 2.25, fl + 2.75, o + 0.02, FRAME);
      f.ledge(s0 - 0.22, s0, fl, fl + 2.85, 0.1, STONE); f.ledge(s1, s1 + 0.22, fl, fl + 2.85, 0.1, STONE);
      f.ledge(s0 - 0.3, s1 + 0.3, fl + 2.75, fl + 3.0, 0.16, STONE);
      if (hood) f.box(s0 - 0.35, s1 + 0.35, fl + 3.0, fl + 3.14, -0.02, 0.75, STONE);
    };

    // ------------------------------------------------------------ elevations, walking the footprint ring
    const r = bd.r, edge = (i) => [r[i], r[(i + 1) % r.length]];
    const court = new Set([7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
    const porch = new Set([25, 26, 27]);
    // south doors on the deck, at the mapped entrances
    const south = { 23: () => [{ s: 2.0, w: 1.6 }], 21: (L) => [{ s: L - 5.3, w: 1.9 }], 19: (L) => [{ s: L / 2 + 0.6, w: 1.7 }] };
    for (let i = 0; i < r.length; i++) {
      if (porch.has(i)) continue;
      const [p0, p1] = edge(i);
      const doors = south[i] ? south[i](Math.hypot(p1[0] - p0[0], p1[1] - p0[1])) : [];
      const f = elevation(p0, p1, { plain: court.has(i), doors, fl: D });
      for (const d of doors) doorway(f, d.s, d.w, D);
    }

    // ---- porch on the west: flat stone-capped block with the doorway, the main wall carrying on above it
    const PT = F + 4.3;
    {
      elevation(W(0, 21.7), W(0, 17.5), { plain: true });          // main wall behind and above the porch
      kit.wall(W(-0.4, 21.7), W(0, 21.7), PT, EAVE, BRICK, { surf: SURF.brick });     // return above the porch roof
      for (const i of [25, 26, 27]) {
        const [p0, p1] = edge(i), f = face(p0, p1);
        const d = i === 26 ? [{ u: f.L / 2 - 0.95, w: 1.9, sill: -0.3 - base, h: 2.95 }]
          : [{ u: f.L / 2 - 0.4, w: 0.8, sill: F + 1.1 - base, h: 1.5 }];
        kit.wall(p0, p1, base, PT, BRICK, { surf: SURF.brick, depth: DEPTH, glass: PANE, trim: STONE_D, openings: d });
        if (i !== 26) casement(f, { s0: f.L / 2 - 0.4, s1: f.L / 2 + 0.4, y0: F + 1.1, y1: F + 2.6 });
        f.ledge(-0.16, f.L + 0.16, PT - 0.75, PT - 0.55, 0.16, STONE);
        f.box(-0.08, f.L + 0.08, PT, PT + 0.16, -0.3, 0.1, STONE);
        f.panel(0, f.L, base, -0.05, 0.05, BRICK_D, SURF.brick);
        if (i === 26) {
          doorway(f, f.L / 2, 1.9, -0.3, false);
          f.ledge(f.L / 2 - 1.45, f.L / 2 + 1.45, 2.75, 3.05, 0.3, STONE);
          f.box(f.L / 2 - 1.2, f.L / 2 + 1.2, base, -0.3, -0.05, 0.35, STONE_D);
          for (const s of [f.L / 2 - 1.55, f.L / 2 + 1.55]) f.box(s - 0.13, s + 0.13, 2.05, 2.4, 0.02, 0.26, 0xf4dfa8, SURF.lamp);
        }
      }
      kit.flat(rect(-2.9, 0, 17.5, 21.7), PT + 0.02, FLAT);
    }

    // ---- north: small stone-corniced bay with a lamp at the junction with the north-west wing
    {
      const [p0, p1] = edge(1), f = face(p0, p1);
      f.box(0, 1.5, base, F + 3.5, -0.05, 0.7, BRICK, SURF.brick);
      f.box(-0.1, 1.66, F + 3.5, F + 3.8, -0.05, 0.86, STONE);
      f.box(-0.02, 1.54, base, F + 0.4, -0.02, 0.74, BRICK_D, SURF.brick);
      f.box(0.62, 0.9, F + 2.35, F + 2.75, 0.7, 0.95, IRON);
      f.box(0.66, 0.86, F + 2.4, F + 2.66, 0.72, 0.97, 0xf4dfa8, SURF.lamp);
      for (const s of [6.0, 14.6]) kit.beam(f.at(s, 0.2, 0.12).toArray(), f.at(s, EAVE - 0.4, 0.12).toArray(), 0.12, IRON);   // downpipes
    }

    // lawn strip between the north footpath and the wall
    for (let u = 14.4; u < 36; u += 3.6) {
      const q = [[u, 1.5], [Math.min(36, u + 3.6), 1.5], [Math.min(36, u + 3.6), 2.8], [u, 2.8]].map(([a, c]) => W(a, c));
      kit.quad(...q.map(([x, z]) => V(x, ground(x, z) + 0.06, z)), 0x8b8a3e, 0, V(0, 1, 0));
    }

    // ------------------------------------------------------------ roofs
    kit.flat(bd.r, EAVE - 0.02, 0x7d6a58);
    const hipRoof = (u0, u1, v0, v1, rise, col, alongV = false) => {
      const [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2), len = alongV ? v1 - v0 : u1 - u0, wid = alongV ? u1 - u0 : v1 - v0;
      kit.roof(x, EAVE, z, len, wid, rise, col, { rot: -A + (alongV ? Math.PI / 2 : 0), hip: wid / 2, overhang: 0.4 });
      // ridge capping
      const rl = Math.max(0, len / 2 - wid / 2), ca = alongV ? [0, 1] : [1, 0];
      const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
      const e0 = W(uc - ca[0] * rl, vc - ca[1] * rl), e1 = W(uc + ca[0] * rl, vc + ca[1] * rl);
      kit.beam([e0[0], EAVE + rise, e0[1]], [e1[0], EAVE + rise, e1[1]], 0.24, col === TILE ? 0x8c4630 : 0x7e2d25);
    };
    hipRoof(0, 12.5, 0, 22.5, 3.1, REDROOF, true);
    hipRoof(9, 54, 3.0, 15, 3.0, TILE);
    hipRoof(-0.4, 39, 22, 33.2, 2.9, TILE);
    hipRoof(34.4, 46.2, 18.9, 32.9, 3.3, TILE, true);
    hipRoof(42, 57.1, 19.2, 31.1, 2.9, TILE);
    const rbox = (u0, u1, v0, v1, y0, y1, col, surf = 0) => { const [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2); kit.box(x, y0, z, u1 - u0, y1 - y0, v1 - v0, col, { rot: -A, surf }); };
    rbox(10, 17.6, 14, 23.5, EAVE, EAVE + 1.7, FLAT);                       // white-topped flat block of the west range
    rbox(9.9, 17.7, 13.9, 23.6, EAVE + 1.7, EAVE + 1.82, STONE_D);
    rbox(11, 13, 16, 19, EAVE + 1.82, EAVE + 2.5, 0x8d8f91);
    rbox(17.6, 22, 17.4, 22.5, EAVE, EAVE + 0.5, FLAT);
    // rooflights on the north slope and a round vent at the court end
    for (const u of [19, 24, 37, 41]) {
      rbox(u, u + 1.4, 5.0, 6.4, EAVE + 0.55, EAVE + 1.35, STONE);
      rbox(u + 0.1, u + 1.3, 4.96, 5.04, EAVE + 0.8, EAVE + 1.28, PANE, SURF.glass);
    }

    // ------------------------------------------------------------ timber deck, ramp, rails
    kit.prism(DECK, base, D, TIMBER_D, { capColor: TIMBER });
    for (let x = 141.6; x < 166.2; x += 0.55) {                             // board joints
      const zs = [];
      for (let i = 0; i < DECK.length; i++) {
        const [ax, az] = DECK[i], [bx, bz] = DECK[(i + 1) % DECK.length];
        if ((ax - x) * (bx - x) < 0) zs.push(az + (bz - az) * (x - ax) / (bx - ax));
      }
      if (zs.length < 2) continue;
      zs.sort((p, q) => p - q);
      kit.quad(V(x, D + 0.006, zs[0]), V(x + 0.04, D + 0.006, zs[0]), V(x + 0.04, D + 0.006, zs.at(-1)), V(x, D + 0.006, zs.at(-1)), TIMBER_D, 0, V(0, 1, 0));
    }
    const colliders = [bd.r];
    const rail = (a, c, ya, yc) => {
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 1.6));
      for (let k = 0; k <= n; k++) {
        const t = k / n, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, y = ya + (yc - ya) * t;
        kit.box(x, y, z, 0.07, 1.0, 0.07, IRON);
      }
      for (const h of [1.0, 0.55]) kit.beam([a[0], ya + h, a[1]], [c[0], yc + h, c[1]], h === 1 ? 0.08 : 0.04, h === 1 ? TIMBER_D : IRON);
      const nx = -(c[1] - a[1]) / L * 0.12, nz = (c[0] - a[0]) / L * 0.12;
      colliders.push({ r: [[a[0] + nx, a[1] + nz], [c[0] + nx, c[1] + nz], [c[0] - nx, c[1] - nz], [a[0] - nx, a[1] - nz]], top: Math.max(ya, yc) + 1.1 });
    };
    for (const line of [FRONT, FRONT_W]) for (let i = 1; i < line.length; i++) rail(line[i - 1], line[i], D, D);
    // ramp up to the west end
    {
      const [a, c] = RAMP, g = ground(a[0], a[1]), y0 = g + 0.03, dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
      const nx = -dz / L * 0.85, nz = dx / L * 0.85;
      const P = (p, s, y) => V(p[0] + nx * s, y, p[1] + nz * s);
      kit.quad(P(a, 1, y0), P(a, -1, y0), P(c, -1, D + 0.005), P(c, 1, D + 0.005), TIMBER, 0, V(0, 1, 0));
      for (const s of [1, -1]) kit.quad(P(a, s, base), P(c, s, base), P(c, s, D), P(a, s, y0), TIMBER_D, 0, V(nx * s, 0, nz * s));
      kit.quad(P(a, 1, base), P(a, -1, base), P(a, -1, y0), P(a, 1, y0), TIMBER_D, 0, V(-dx, 0, -dz));
      for (const s of [1, -1]) rail([a[0] + nx * s, a[1] + nz * s], [c[0] + nx * s, c[1] + nz * s], y0, D);
    }
    // low planting along the western part of the south wall
    for (let u = 1; u < 24; u += 1.15) {
      const [x, z] = W(u, 33.75 + (u % 2) * 0.1), y = ground(x, z);
      kit.cylinder(x, y - 0.1, z, 0.55, 0.55 + (u % 3) * 0.12, u % 3 < 1.5 ? 0x56602c : 0x6a6a30, { seg: 6, rTop: 0.3 });
    }

    return { colliders, clear: [DECK, rect(-6, -2.5, 16, 23)] };
  },
};
