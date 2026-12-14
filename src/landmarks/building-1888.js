// The 1888 Building (198; former Teachers' College, G.B.H. Austin, PWD, 1888-92), Queen Anne: red brick with painted
// render dressings, symmetrical Grattan Street front (porch, two Dutch gables with griffins, central gablet and
// oriel, two mansard-capped towers, end pavilions with rounded bays), slate roofs, and the brick and iron fence.
// Modelled from Wikimedia Commons photos of the south front; the rear, courtyard faces and fence design are inferred.
import { SURF } from '../kit.js';
import { flight } from '../levels.js';
import * as THREE from 'three';

// local frame of the south front: u east along the facade (0 = porch axis), w out to the south
const OX = 263.92, OZ = 132.18, C = 0.9911, S = 0.1333, ROT = Math.atan2(-S, C);
const L = (u, w) => [OX + u * C - w * S, OZ + u * S + w * C];
const B = -1.75, H = (h) => B + h;                 // heights are metres above the lawn at the porch steps
const FLOOR = H(0.62);                              // porch floor, four steps up

const BRICK = 0xa8493a, STONE = 0xd9c291, STONE_D = 0xbda474, FRAME = 0x2b3532, PANE = 0x2f373c, PLINTH = 0x55535a;
const SLATE = 0x5d606b, LEAD = 0x9a9ea3, IRON = 0x26262a, TIMBER = 0x4a3020;

export default {
  id: 'building-1888', name: '1888 Building',
  replaces: ['w23766711'],
  terrain() {                                         // the porch floor and the steps up to it
    return [
      { ring: [L(-2.8, -0.3), L(2.8, -0.3), L(2.8, 3.85), L(-2.8, 3.85)], y: FLOOR },
      flight(L(0, 5.25), L(0, 3.85), 3.0, B, FLOOR),
    ];
  },
  build({ kit, world, ground, b }) {
    const bd = b('w23766711');
    const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), DOWN = V(0, -1, 0);
    const toU = ([x, z]) => (x - OX) * C + (z - OZ) * S;
    const BASE = bd.y0 - 0.8, TOP = H(10);
    const colliders = [], clear = [];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    const lbox = (u, w, y0, y1, du, dw, c, surf = 0) => { const [x, z] = L(u, w); kit.box(x, y0, z, du, y1 - y0, dw, c, { rot: ROT, surf }); };
    const cyl = (u, w, y0, y1, r, c, o = {}) => { const [x, z] = L(u, w); kit.cylinder(x, y0, z, r, y1 - y0, c, { seg: 6, open: false, ...o }); };
    const P3 = (u, y, w) => { const [x, z] = L(u, w); return [x, y, z]; };
    const v3 = (u, y, w) => V(...P3(u, y, w));
    const OUT = V(-S, 0, C);

    // a wall face p0->p1: s = distance from p0, o = distance proud of the wall
    const face = (p0, p1) => {
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / len, uz = (p1[1] - p0[1]) / len, nx = uz, nz = -ux;
      const at = (s, y, o = 0) => V(p0[0] + ux * s + nx * o, y, p0[1] + uz * s + nz * o);
      const n = V(nx, 0, nz), rot = Math.atan2(-uz, ux);
      return {
        len, at, n, rot, p0, p1,
        panel(s0, s1, y0, y1, o, c, surf = 0) { kit.quad(at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o), c, surf, n); },
        // a box without its back; thin trim also leaves out its ends
        box(s0, s1, y0, y1, o0, o1, c, surf = 0) {
          this.panel(s0, s1, y0, y1, o1, c, surf);
          kit.quad(at(s0, y1, o1), at(s1, y1, o1), at(s1, y1, o0), at(s0, y1, o0), c, surf, UP);
          if (y0 > H(1.2) && o1 > 0.13) kit.quad(at(s0, y0, o1), at(s1, y0, o1), at(s1, y0, o0), at(s0, y0, o0), c, surf, DOWN);
          if (o1 > 0.13) for (const [s, k] of [[s0, -1], [s1, 1]]) kit.quad(at(s, y0, o1), at(s, y1, o1), at(s, y1, o0), at(s, y0, o0), c, surf, V(ux * k, 0, uz * k));
        },
        bar(s0, y0, s1, y1, o, t, c) {          // a flat strip in the wall plane, proud by o + t / 2
          const l = Math.hypot(s1 - s0, y1 - y0) || 1, ds = -(y1 - y0) / l * t / 2, dy = (s1 - s0) / l * t / 2, p = o + t / 2;
          kit.quad(at(s0 - ds, y0 - dy, p), at(s1 - ds, y1 - dy, p), at(s1 + ds, y1 + dy, p), at(s0 + ds, y0 + dy, p), c, 0, n);
        },
        disc(s, y, r, o, c, seg = 8, from = 0, to = Math.PI * 2) {
          for (let i = 0; i < seg; i++) {
            const a = from + (to - from) * i / seg, d = from + (to - from) * (i + 1) / seg;
            kit.tri(at(s, y, o), at(s + Math.cos(a) * r, y + Math.sin(a) * r, o), at(s + Math.cos(d) * r, y + Math.sin(d) * r, o), c, 0, n);
          }
        },
      };
    };
    const south = (u0, u1, w) => face(L(u1, w), L(u0, w));   // south-facing face from u0 (west) to u1; s runs westward

    // ---------- windows and walls ----------
    const G0 = H(1.7), G1 = H(4.4), F0 = H(6.55), F1 = H(9.25);
    const wall = (f, wins, top = TOP, plinth = true) => {
      const ok = wins.filter((w) => w.s - w.w / 2 > 0.05 && w.s + w.w / 2 < f.len - 0.05);
      kit.wall(f.p0, f.p1, BASE, top, BRICK, { surf: SURF.brick, trim: STONE_D, depth: 0.28, glass: PANE,
        openings: ok.map((w) => ({ u: w.s - w.w / 2, w: w.w, sill: w.y0 - BASE, h: w.y1 - w.y0, arch: w.arch || 'flat' })) });
      for (const w of ok) {
        if (w.bare) continue;
        const a = w.s - w.w / 2, c = w.s + w.w / 2, d = -0.22, h = w.y1 - w.y0;
        if (w.plain) { f.panel(a - 0.1, c + 0.1, w.y1, w.y1 + 0.24, 0.05, STONE); f.panel(a - 0.1, c + 0.1, w.y0 - 0.14, w.y0, 0.07, STONE); f.panel(w.s - 0.05, w.s + 0.05, w.y0, w.y1, d, FRAME); continue; }
        f.panel(a - 0.18, a, w.y0, w.y1, 0.05, STONE); f.panel(c, c + 0.18, w.y0, w.y1, 0.05, STONE);
        f.box(a - 0.22, c + 0.22, w.y1, w.y1 + 0.26, -0.02, 0.1, STONE);
        f.box(a - 0.26, c + 0.26, w.y0 - 0.16, w.y0, -0.02, 0.16, STONE);
        f.panel(w.s - 0.05, w.s + 0.05, w.y0, w.y1, d, FRAME);
        f.panel(a, c, w.y0 + h * 0.68, w.y0 + h * 0.68 + 0.1, d + 0.005, FRAME);
              }
      if (plinth) f.box(-0.02, f.len + 0.02, BASE, H(0.95), -0.05, 0.1, PLINTH, SURF.stone);
    };
    // string courses, frieze and cornice
    const courses = (f, e = 0.08) => {
      f.box(-e, f.len + e, H(5.25), H(5.55), -0.02, 0.14, STONE);
      f.box(0, f.len, H(6.1), H(6.39), -0.02, 0.07, STONE);
      f.panel(0, f.len, H(9.55), H(9.8), 0.03, STONE);
      f.box(-e * 3, f.len + e * 3, H(9.82), H(10.02), -0.05, 0.22, STONE_D);
      f.box(-e * 4, f.len + e * 4, H(10.02), H(10.2), -0.1, 0.34, STONE);
    };
    const urn = (p, y, k = 1) => {
      const [x, z] = p;
      kit.cylinder(x, y, z, 0.09 * k, 0.5 * k, STONE, { seg: 4, rTop: 0.29 * k, open: true });
      kit.cylinder(x, y + 0.5 * k, z, 0.29 * k, 0.42 * k, STONE, { seg: 4, rTop: 0.001, open: true });
    };
    // pierced parapet: rail, turned balusters and piers with urns
    const balustrade = (f, y = H(10.2), urns = true) => {
      f.box(0, f.len, y, y + 0.18, -0.25, 0.05, STONE_D);
      f.box(0, f.len, y + 0.82, y + 1.0, -0.28, 0.08, STONE);
      const n = Math.max(1, Math.round(f.len / 3.6));
      for (let k = 0; k <= n; k++) {
        const s = Math.min(f.len - 0.25, Math.max(0.25, f.len * k / n));
        f.box(s - 0.25, s + 0.25, y, y + 1.08, -0.35, 0.14, STONE);
        if (urns && k < n) { const q = f.at(s, 0, -0.1); urn([q.x, q.z], y + 1.08, 0.85); }
      }
      for (let s = 0.6; s < f.len - 0.45; s += 0.45) f.panel(s - 0.09, s + 0.09, y + 0.18, y + 0.82, -0.04, STONE);
    };
    const quoins = (f, s, dir, y0, y1) => {
      for (let y = y0, k = 0; y < y1 - 0.4; y += 0.55, k++) {
        const w = k % 2 ? 0.42 : 0.7;
        f.panel(Math.min(s, s + dir * w), Math.max(s, s + dir * w), y, y + 0.48, 0.05, STONE);
      }
    };
    const pilaster = (f, s, y0, y1, w = 0.5) => {
      f.box(s - w / 2, s + w / 2, y0, y1, -0.02, 0.16, STONE);
      f.box(s - w / 2 - 0.1, s + w / 2 + 0.1, y1 - 0.34, y1, -0.02, 0.24, STONE);
      f.box(s - w / 2 - 0.08, s + w / 2 + 0.08, y0, y0 + 0.3, -0.02, 0.22, STONE);
      for (const k of [-1, 1]) f.disc(s + k * (w / 2), y1 - 0.42, 0.13, 0.25, STONE_D, 6);
    };
    const pediment = (f, s, y, w, h, o = 0.16) => {
      f.box(s - w / 2 - 0.1, s + w / 2 + 0.1, y - 0.12, y, -0.02, o + 0.12, STONE);
      kit.tri(f.at(s - w / 2, y, o), f.at(s + w / 2, y, o), f.at(s, y + h, o), STONE, 0, f.n);
      for (const k of [-1, 1]) f.bar(s + k * w / 2, y, s, y + h, o, 0.16, STONE);
      f.disc(s, y + 0.04, h * 0.45, o + 0.02, STONE_D, 6, 0, Math.PI);
    };
    // carved relief: a scatter of small facets in a panel
    const carving = (f, s0, s1, y0, y1, o) => {
      f.panel(s0, s1, y0, y1, o, STONE);
      for (let s = s0 + 0.2; s < s1 - 0.1; s += 0.38) {
        const y = (y0 + y1) / 2 + (rnd() - 0.5) * (y1 - y0) * 0.3;
        f.disc(s, y, 0.13 + rnd() * 0.09, o + 0.025 + rnd() * 0.02, STONE_D, 4);
      }
    };

    // ---------- outline walls ----------
    const r = bd.r, n = r.length;
    const ORDINARY_BACK = (i) => i <= 17 || i >= 45;
    for (let i = 0; i < n; i++) {
      if ([19, 27, 28, 29, 30, 31, 41, 25, 33].includes(i)) continue;   // custom faces, porch, towers
      const f = face(r[i], r[(i + 1) % n]);
      const cols = Math.floor((f.len - 0.3) / (ORDINARY_BACK(i) ? 4.4 : 3.3)) || (f.len > 2.2 ? 1 : 0);
      const wins = [];
      for (let k = 0; k < cols; k++) {
        const s = f.len * (k + 0.5) / cols;
        const plain = ORDINARY_BACK(i);
        wins.push({ s, w: 1.35, y0: G0, y1: G1, plain }, { s, w: 1.35, y0: F0, y1: F1, plain });
      }
      wall(f, wins);
      if (ORDINARY_BACK(i)) { f.panel(0, f.len, H(5.25), H(5.55), 0.04, STONE); f.box(-0.1, f.len + 0.1, H(9.85), H(10.2), -0.05, 0.25, STONE); }
      else courses(f, 0.04);
      if (ORDINARY_BACK(i)) { f.box(0, f.len, H(10.2), H(10.8), -0.3, 0.02, BRICK, SURF.brick); f.box(0, f.len, H(10.8), H(10.95), -0.34, 0.08, STONE); }
      else if (f.len > 1.4) balustrade(f);
      if (f.len > 4 && !ORDINARY_BACK(i)) { pilaster(f, 0.35, H(6.4), H(9.55), 0.4); quoins(f, 0, 1, H(1), H(5.2)); }
    }

    // doors at the head of the two mapped flights on the west wing
    for (const [i, x, z, y] of [[47, 232.6, 116.55, -1.6], [48, 235.85, 102.55, -1.38]]) {
      const f = face(r[i], r[(i + 1) % n]), d = Math.hypot(x - f.p0[0], z - f.p0[1]), c = Math.min(f.len - 0.8, Math.max(0.8, d));
      f.panel(c - 0.75, c + 0.75, y - 0.3, y + 2.7, 0.14, STONE);
      f.panel(c - 0.55, c + 0.55, y - 0.3, y + 2.45, 0.16, TIMBER);
      f.panel(c - 0.03, c + 0.03, y - 0.3, y + 2.45, 0.17, IRON);
    }

    // ---------- Dutch gables ----------
    // right half of the profile: [offset from the centre line, height]
    const gable = (uc, w, profile, baseY, finial) => {
      const pts = [...profile.map(([d, h]) => [d, h]), ...profile.slice().reverse().map(([d, h]) => [-d, h])];
      const tris = THREE.ShapeUtils.triangulateShape(pts.map(([d, h]) => new THREE.Vector2(d, h)), []);
      for (const t of tris) {
        const q = (k, o) => v3(uc + pts[k][0], H(pts[k][1]), w + o);
        kit.tri(q(t[0], 0.04), q(t[1], 0.04), q(t[2], 0.04), BRICK, SURF.brick, OUT);
        kit.tri(q(t[0], -0.42), q(t[1], -0.42), q(t[2], -0.42), BRICK, SURF.brick, OUT.clone().negate());
      }
      for (let i = 0; i + 1 < pts.length; i++) {
        const [d0, h0] = pts[i], [d1, h1] = pts[i + 1];
        kit.quad(v3(uc + d0, H(h0), w + 0.1), v3(uc + d1, H(h1), w + 0.1), v3(uc + d1, H(h1), w - 0.46), v3(uc + d0, H(h0), w - 0.46), STONE, 0, V((h0 - h1) * C, d1 - d0, (h0 - h1) * S));
        kit.beam(P3(uc + d0, H(h0), w + 0.08), P3(uc + d1, H(h1), w + 0.08), 0.24, STONE);
      }
      const apex = profile[profile.length - 1][1];
      finial?.(uc, w - 0.15, H(apex));
      return baseY;
    };
    // shield-bearing griffin on a gable pedestal
    const griffin = (u, w, y) => {
      lbox(u, w, y, y + 0.16, 0.8, 0.6, STONE);
      cyl(u, w - 0.1, y + 0.16, y + 0.95, 0.28, STONE, { rTop: 0.14 });
      cyl(u, w - 0.02, y + 0.9, y + 1.22, 0.16, STONE, { rTop: 0.1 });
      const f = south(u - 1, u + 1, w + 0.2);
      f.disc(1, y + 0.55, 0.34, 0, STONE_D, 7); f.disc(1, y + 0.55, 0.2, 0.02, STONE, 6);
      for (const k of [-1, 1]) {
        kit.tri(v3(u + k * 0.18, y + 0.45, w - 0.1), v3(u + k * 0.62, y + 1.2, w - 0.15), v3(u + k * 0.2, y + 0.95, w - 0.1), STONE, 0, OUT);
        kit.tri(v3(u + k * 0.18, y + 0.45, w - 0.12), v3(u + k * 0.62, y + 1.2, w - 0.17), v3(u + k * 0.2, y + 0.95, w - 0.12), STONE, 0, OUT.clone().negate());
      }
    };

    // ---------- the two gabled pavilions ----------
    const bayFront = (u0, u1) => {
      const f = south(u0, u1, 0), W = f.len, m = W / 2, uc = (u0 + u1) / 2, hw = W / 2;
      wall(f, [
        { s: m, w: 2.3, y0: G0, y1: G1 },
        { s: m, w: 1.55, y0: F0, y1: F1 }, { s: m - 1.62, w: 0.72, y0: F0, y1: F1 }, { s: m + 1.62, w: 0.72, y0: F0, y1: F1 },
      ]);
      courses(f);
      for (const d of [-2.25, -1.05, 1.05, 2.25]) pilaster(f, m + d, H(6.4), H(9.55), 0.26);
      for (const s of [0.34, W - 0.34]) { pilaster(f, s, H(6.4), H(9.55)); pilaster(f, s, H(1), H(5.2), 0.45); }
      quoins(f, 0, 1, H(1), H(5.2)); quoins(f, W, -1, H(1), H(5.2));
      // carved apron below the triple window on a moulded corbel, hood over the ground window
      f.box(m - 2.4, m + 2.4, H(5.55), H(6.39), -0.02, 0.2, STONE);
      carving(f, m - 0.75, m + 0.75, H(5.66), H(6.3), 0.22);
      for (const d of [-1.62, 1.62]) carving(f, m + d - 0.4, m + d + 0.4, H(5.7), H(6.25), 0.22);
      f.box(m - 2.2, m + 2.2, H(5.0), H(5.25), -0.02, 0.3, STONE_D);
      pediment(f, m, H(4.85) - 0.1, 2.6, 0.55, 0.14);
      pediment(f, m, H(10.3), 2.7, 0.95, 0.18);
      // the curved gable
      gable(uc, 0, [[hw - 0.05, 10.15], [hw - 0.05, 10.75], [hw - 0.45, 10.8], [hw - 0.9, 11.1], [hw - 1.15, 11.6], [hw - 1.2, 12.15], [hw - 1.35, 12.55], [1.5, 12.7], [1.15, 12.95], [0.95, 13.45], [0.85, 13.85]], 10, null);
      const g = south(uc - 1.5, uc + 1.5, 0.08);
      g.panel(1.18, 1.82, H(10.95), H(12.35), 0.02, PANE, SURF.glass);
      g.panel(1.47, 1.53, H(10.95), H(12.35), 0.035, FRAME); g.panel(1.18, 1.82, H(11.9), H(11.97), 0.035, FRAME);
      for (const k of [-1, 1]) { g.box(1.5 + k * 0.47 - 0.13, 1.5 + k * 0.47 + 0.13, H(10.9), H(12.4), -0.02, 0.14, STONE); g.disc(1.5 + k * 0.85, H(11.1), 0.34, 0.05, STONE, 8); g.disc(1.5 + k * 0.85, H(11.1), 0.14, 0.07, STONE_D, 6); }
      g.box(0.8, 2.2, H(12.4), H(12.6), -0.02, 0.2, STONE);
      g.disc(1.5, H(12.6), 0.6, 0.08, STONE, 8, 0, Math.PI);
      g.disc(1.5, H(12.6), 0.38, 0.1, STONE_D, 5, 0, Math.PI);
      g.box(0.6, 2.4, H(10.6), H(10.9), -0.02, 0.18, STONE);
      g.box(0.55, 2.45, H(13.85), H(14.05), -0.5, 0.12, STONE);
      g.box(0.85, 2.15, H(14.05), H(14.65), -0.45, 0.02, STONE);
      for (let k = 0; k < 4; k++) g.panel(1.14 + k * 0.2, 1.22 + k * 0.2, H(14.12), H(14.55), 0.04, STONE_D);
      pediment(g, 1.5, H(14.75), 1.5, 0.45, 0.1);
      griffin(uc, -0.2, H(15.05));
      lbox(uc, -0.2, H(14.65), H(15.05), 0.5, 0.45, STONE);
      for (const s of [0.3, W - 0.3]) { const q = f.at(s, 0, -0.05); lbox(toU([q.x, q.z]), -0.15, H(10.2), H(11.0), 0.55, 0.55, STONE); urn([q.x, q.z], H(11.0), 1.1); }
      // slate roof running back from the gable
      const [x, z] = L(uc, -5.4);
      kit.roof(x, H(10.1), z, 10, W - 0.5, 3.7, SLATE, { rot: ROT + Math.PI / 2, overhang: 0.1, gableColor: BRICK, gableSurf: SURF.brick });
    };
    bayFront(-10, -3.05);
    bayFront(3.05, 10.9);

    // ---------- centre: door, oriel and armorial gablet ----------
    {
      const f = south(-3.05, 3.05, 0), m = f.len / 2;
      wall(f, [
        { s: m, w: 2.2, y0: H(0.62), y1: H(4.0), arch: 'round', bare: true },
        { s: m - 2.15, w: 0.8, y0: F0, y1: F1 }, { s: m + 2.15, w: 0.8, y0: F0, y1: F1 },
      ], TOP, false);
      courses(f, 0);
      f.panel(m - 1.05, m + 1.05, H(0.62), H(2.9), -0.22, TIMBER);
      f.panel(m - 0.04, m + 0.04, H(0.62), H(2.9), -0.2, IRON);
      for (const k of [-0.55, 0.55]) f.panel(m + k - 0.3, m + k + 0.3, H(1.7), H(2.65), -0.2, PANE, SURF.glass);
      // oriel: half octagon on a bowl corbel, under a small dome
      const R = 1.25, oct = (k, r = R) => L(-r * Math.cos(k * Math.PI / 4), r * Math.sin(k * Math.PI / 4) * 0.8);
      const prism = (y0, y1, r0, r1, c, surf = 0) => {
        for (let k = 0; k < 4; k++) {
          const a = oct(k, r0), d = oct(k + 1, r0), e = oct(k + 1, r1), g = oct(k, r1);
          const mid = oct(k + 0.5, 3);
          kit.quad(V(a[0], y0, a[1]), V(d[0], y0, d[1]), V(e[0], y1, e[1]), V(g[0], y1, g[1]), c, surf, V(mid[0] - OX, 0.001, mid[1] - OZ).normalize());
        }
      };
      const cap = (y, r, c) => { for (let k = 0; k < 4; k++) { const a = oct(k, r), d = oct(k + 1, r); kit.tri(V(OX, y, OZ), V(a[0], y, a[1]), V(d[0], y, d[1]), c, 0, UP); } };
      prism(H(5.55), H(6.45), 0.6, R + 0.12, STONE); cap(H(6.45), R + 0.12, STONE);
      prism(H(6.45), H(6.6), R + 0.12, R + 0.12, STONE);
      prism(H(6.6), H(9.0), R, R, FRAME);
      for (let k = 0; k < 4; k++) {
        const g = face(oct(k + 1), oct(k));
        g.panel(0.12, g.len - 0.12, H(6.7), H(8.9), 0.02, PANE, SURF.glass);
        g.panel(g.len / 2 - 0.03, g.len / 2 + 0.03, H(6.7), H(8.9), 0.04, FRAME); g.panel(0.1, g.len - 0.1, H(8.2), H(8.28), 0.045, FRAME);
      }
      for (let k = 0; k <= 4; k++) { const [x, z] = oct(k, R + 0.02); kit.box(x, H(6.6), z, 0.14, 2.4, 0.14, FRAME); }
      prism(H(9.0), H(9.5), R + 0.1, R + 0.1, STONE); prism(H(9.5), H(9.75), R + 0.25, R + 0.25, STONE); cap(H(9.75), R + 0.25, STONE);
      prism(H(9.75), H(10.35), R - 0.05, R - 0.25, STONE); prism(H(10.35), H(10.7), R - 0.25, 0.45, STONE_D); prism(H(10.7), H(10.95), 0.45, 0.05, STONE);
      // gablet with the carved arms between the two gables
      const g = south(-1.7, 1.7, 0.1);
      kit.wall(g.p0, g.p1, TOP, H(12.75), BRICK, { surf: SURF.brick });
      for (const s of [0.3, 3.1]) { pilaster(g, s, H(10.2), H(12.75), 0.36); const q = g.at(s, 0, -0.1); urn([q.x, q.z], H(13.0), 1); }
      g.panel(0.75, 2.65, H(10.3), H(12.6), 0.03, STONE);
      g.disc(1.7, H(11.5), 0.42, 0.07, STONE_D, 7); g.disc(1.7, H(11.45), 0.24, 0.1, STONE, 5);
      for (const k of [-1, 1]) g.bar(1.7 + k * 0.3, H(10.6), 1.7 + k * 0.85, H(12.15), 0.07, 0.14, STONE_D);
      for (let k = 0; k < 9; k++) { const a = -0.6 + k * 0.52; g.disc(1.7 + Math.cos(a) * 0.72, H(11.55) + Math.sin(a) * 0.72, 0.17, 0.09, STONE, 5); }
      g.box(0, 3.4, H(12.75), H(13.0), -0.4, 0.2, STONE);
      g.box(0.85, 2.55, H(13.0), H(13.25), -0.35, 0.05, STONE);
      g.disc(1.7, H(13.25), 0.85, 0.05, STONE, 10, 0, Math.PI);
      g.disc(1.7, H(13.25), 0.6, 0.07, STONE_D, 8, 0, Math.PI);
      { const q = g.at(1.7, 0, -0.12); urn([q.x, q.z], H(14.05), 0.9); }
      for (const k of [-1, 1]) kit.tri(g.at(1.7 + k * 1.7, TOP, 0.02), g.at(1.7 + k * 2.55, TOP, 0.02), g.at(1.7 + k * 1.7, H(12.2), 0.02), STONE, 0, g.n);
    }

    // ---------- porch ----------
    {
      const U = 3.05, D = 3.85, floor = FLOOR, sunk = H(-0.6);   // the doorway runs down past the steps
      const front = south(-U, U, D), m = U;
      // side walls (west faces west, east faces east)
      const sides = [face(L(-U, 0), L(-U, D)), face(L(U, D), L(U, 0))];
      kit.wall(front.p0, front.p1, BASE, H(5.3), STONE, { depth: 0.55, glass: null, back: true, trim: STONE_D, surf: 0,
        openings: [{ u: m - 1.2, w: 2.4, sill: sunk - BASE, h: H(4.35) - sunk, arch: 'round' }] });
      for (const f of sides) { kit.wall(f.p0, f.p1, BASE, H(5.3), STONE, { surf: 0 }); f.panel(0.8, f.len - 0.8, H(1.6), H(4.6), 0.02, BRICK, SURF.brick); }
      // inner faces of the side walls, floor and ceiling
      for (const k of [-1, 1]) {
        kit.quad(v3(k * (U - 0.45), floor, 0), v3(k * (U - 0.45), floor, D - 0.55), v3(k * (U - 0.45), H(5.1), D - 0.55), v3(k * (U - 0.45), H(5.1), 0), STONE_D, 0, V(-k * C, 0, -k * S));
      }
      kit.quad(v3(-U, H(5.1), 0), v3(U, H(5.1), 0), v3(U, H(5.1), D - 0.1), v3(-U, H(5.1), D - 0.1), STONE_D, 0, V(0, -1, 0));
      kit.quad(v3(-U, floor + 0.02, 0), v3(U, floor + 0.02, 0), v3(U, floor + 0.02, D), v3(-U, floor + 0.02, D), 0x77706a, SURF.stone, UP);
      // keystoned arch ring, red brick showing in the spandrels above it
      for (let k = 0; k < 12; k++) {
        const t0 = k / 12 * Math.PI, t1 = (k + 1) / 12 * Math.PI, y = H(3.15);
        const p = (t, rr, o) => front.at(m + Math.cos(t) * rr, y + Math.sin(t) * rr, o);
        kit.quad(p(t0, 1.19, 0.06), p(t0, 1.56, 0.06), p(t1, 1.56, 0.06), p(t1, 1.19, 0.06), k % 2 ? STONE_D : STONE, 0, front.n);
        kit.quad(p(t0, 1.56, 0.02), front.at(m + Math.cos(t0) * 1.56, H(4.72), 0.02), front.at(m + Math.cos(t1) * 1.56, H(4.72), 0.02), p(t1, 1.56, 0.02), BRICK, SURF.brick, front.n);
      }
      // banded piers with pyramid rustication
      const pier = (f, s) => {
        f.box(s - 0.32, s + 0.32, floor, H(4.75), -0.05, 0.14, STONE);
        for (let y = 1.75; y < 4.5; y += 0.6) {
          f.box(s - 0.38, s + 0.38, H(y), H(y + 0.3), -0.02, 0.22, STONE);
          const a = f.at(s - 0.3, H(y + 0.02), 0.225), c = f.at(s + 0.3, H(y + 0.02), 0.225), d = f.at(s + 0.3, H(y + 0.28), 0.225), e = f.at(s - 0.3, H(y + 0.28), 0.225), t = f.at(s, H(y + 0.15), 0.33);
          for (const [p, q] of [[a, c], [c, d], [d, e], [e, a]]) kit.tri(p, q, t, STONE_D, 0, f.n);
        }
        f.box(s - 0.4, s + 0.4, H(1.4), H(1.6), -0.02, 0.24, STONE);
        f.box(s - 0.36, s + 0.36, floor, H(0.75), -0.02, 0.2, PLINTH);
      };
      for (const d of [-2.65, -1.8, 1.8, 2.65]) pier(front, m + d);
      for (const f of sides) { pier(f, 0.4); pier(f, f.len - 0.4); }
      for (const f of [...sides, front]) {
        if (f === front) { f.box(0, m - 1.45, BASE, floor, -0.02, 0.16, PLINTH, SURF.stone); f.box(m + 1.45, f.len, BASE, floor, -0.02, 0.16, PLINTH, SURF.stone); }
        else f.box(0, f.len, BASE, floor, -0.02, 0.16, PLINTH, SURF.stone);
        carving(f, 0.6, f.len - 0.6, H(4.8), H(5.15), 0.04);
        f.box(-0.2, f.len + 0.2, H(5.25), H(5.45), -0.1, 0.26, STONE_D);
        f.box(-0.3, f.len + 0.3, H(5.45), H(5.62), -0.15, 0.36, STONE);
      }
      // parapet: panelled piers with obelisk finials, segmental pediment in front
      const obelisk = (u, w) => { lbox(u, w, H(6.55), H(6.75), 0.42, 0.42, STONE); const [x, z] = L(u, w); kit.cone(x, H(6.75), z, 0.24, 0.62, STONE, { seg: 4, rot: ROT + Math.PI / 4 }); };
      for (const u of [-U + 0.25, -1.9, 1.9, U - 0.25]) { lbox(u, D - 0.2, H(5.62), H(6.55), 0.5, 0.5, STONE); obelisk(u, D - 0.2); }
      for (const k of [-1, 1]) {
        lbox(k * (U - 0.25), D / 2, H(5.62), H(6.55), 0.5, 0.5, STONE); obelisk(k * (U - 0.25), D / 2);
        const f = sides[(k + 1) / 2];
        f.box(0, f.len, H(6.3), H(6.48), -0.35, -0.05, STONE);
        for (let s = 0.35; s < f.len - 0.2; s += 0.42) f.panel(s - 0.1, s + 0.1, H(5.62), H(6.3), -0.18, STONE);
        lbox(k * 2.5, D - 0.2, H(5.62), H(6.35), 0.8, 0.22, STONE);
      }
      front.box(m - 1.65, m + 1.65, H(5.62), H(6.5), -0.35, 0.02, STONE);
      for (let k = 0; k < 9; k++) front.panel(m - 0.75 + k * 0.17, m - 0.69 + k * 0.17, H(5.85), H(6.3), 0.04, STONE_D);
      front.box(m - 1.1, m + 1.1, H(6.5), H(6.66), -0.3, 0.12, STONE);
      for (let k = 0; k < 8; k++) {
        const x = (i) => -0.95 + i * 1.9 / 8, y = (i) => 6.66 + 0.55 * Math.sqrt(Math.max(0, 1 - (x(i) / 1.02) ** 2));
        kit.tri(front.at(m + x(k), H(6.66), 0.02), front.at(m + x(k + 1), H(6.66), 0.02), front.at(m + x(k + 1), H(y(k + 1)), 0.02), STONE, 0, front.n);
        kit.tri(front.at(m + x(k), H(6.66), 0.02), front.at(m + x(k + 1), H(y(k + 1)), 0.02), front.at(m + x(k), H(y(k)), 0.02), STONE, 0, front.n);
        front.bar(m + x(k), H(y(k)), m + x(k + 1), H(y(k + 1)), 0.02, 0.14, STONE);
      }
      for (let i = 0; i < 4; i++) lbox(0, D - 0.05 + (i + 0.5) * 0.34, BASE, floor - i * 0.155, i ? 3.2 : 2.38, 0.36, PLINTH, SURF.stone);
      // bluestone cheek scrolls beside the steps, and a lantern inside
      for (const k of [-1, 1]) { lbox(k * 1.85, D + 0.75, BASE, H(0.55), 0.45, 1.5, PLINTH, SURF.stone); cyl(k * 1.85, D + 1.45, BASE, H(0.7), 0.3, PLINTH); }
      lbox(0, D / 2, H(4.55), H(4.9), 0.3, 0.3, 0xffd9a0, SURF.lamp);
      lbox(0, D / 2, H(4.9), H(5.1), 0.04, 0.04, IRON);
      for (const k of [-1, 1]) colliders.push({ r: [L(k * 1.25, D - 0.6), L(k * U, D - 0.6), L(k * U, D), L(k * 1.25, D)], top: H(6.5) },
        { r: [L(k * (U - 0.5), 0), L(k * U, 0), L(k * U, D - 0.6), L(k * (U - 0.5), D - 0.6)], top: H(6.5) });
      clear.push([L(-14, -1), L(14, -1), L(14, 24), L(-14, 24)]);   // the open lawn view of the porch and gables
    }

    // ---------- towers ----------
    for (const [uc, wf] of [[-12.25, -5.55], [12.65, -5.2]]) {
      const hw = 2.05, wc = wf - hw;
      const corners = [[uc + hw, wf], [uc - hw, wf], [uc - hw, wf - 2 * hw], [uc + hw, wf - 2 * hw]].map(([u, w]) => L(u, w));
      for (let i = 0; i < 4; i++) {
        const f = face(corners[i], corners[(i + 1) % 4]), m = f.len / 2;
        const lower = i === 0 ? [{ s: m, w: 2.1, y0: G0, y1: G1 }, { s: m, w: 2.1, y0: F0, y1: F1 }] : [];
        wall(f, [...lower, { s: m, w: 1.9, y0: H(11.55), y1: H(14.45) }], H(15.6), i === 0);
        if (i === 0) { courses(f); pilaster(f, 0.3, H(6.4), H(9.55), 0.4); pilaster(f, f.len - 0.3, H(6.4), H(9.55), 0.4); carving(f, m - 1, m + 1, H(5.62), H(6.05), 0.1); quoins(f, 0, 1, H(1), H(5.2)); quoins(f, f.len, -1, H(1), H(5.2)); }
        f.box(-0.05, f.len + 0.05, H(10.2), H(10.45), -0.02, 0.16, STONE);
        carving(f, m - 1.15, m + 1.15, H(10.6), H(11.2), 0.06);
        for (const y of [12.3, 13.5]) { f.panel(0.3, m - 1.15, H(y), H(y + 0.22), 0.03, STONE); f.panel(m + 1.15, f.len - 0.3, H(y), H(y + 0.22), 0.03, STONE); }
        for (const [s, d] of [[0, 1], [f.len, -1]]) f.panel(Math.min(s, s + d * 0.3), Math.max(s, s + d * 0.3), H(10.45), H(15.0), 0.05, STONE);
        f.box(-0.1, f.len + 0.1, H(15.0), H(15.35), -0.05, 0.14, STONE_D);
        f.box(-0.28, f.len + 0.28, H(15.55), H(15.85), -0.1, 0.3, STONE);
        pediment(f, m, H(16.0), 2.2, 0.8, 0.14);
        { const q = f.at(0.12, 0, -0.1); kit.cylinder(q.x, H(15.85), q.z, 0.2, 0.45, STONE, { seg: 4 }); kit.cone(q.x, H(16.3), q.z, 0.22, 0.6, STONE, { seg: 4 }); }
      }
      // curved square mansard, lantern, iron cresting and flagpole
      const [cx, cz] = L(uc, wc);
      const prof = [[2.15, 15.85], [2.08, 16.6], [1.88, 17.3], [1.5, 17.95], [1.05, 18.35], [0.85, 18.75]];
      for (let i = 0; i + 1 < prof.length; i++) {
        const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
        kit.cylinder(cx, H(y0), cz, r0 * Math.SQRT2, y1 - y0, i < 4 ? SLATE : LEAD, { seg: 4, rTop: r1 * Math.SQRT2, rot: ROT + Math.PI / 4, surf: i < 4 ? SURF.slate : 0, open: true });
        for (const a of [1, 3, 5, 7]) {
          const t = a * Math.PI / 4 + ROT, c = Math.sin(t), d = Math.cos(t), k = Math.SQRT2 * 1.02;
          const q = (rr, y, e) => V(cx + c * rr * k + d * e, H(y), cz + d * rr * k - c * e);
          kit.quad(q(r0, y0, -0.09), q(r0, y0, 0.09), q(r1, y1, 0.09), q(r1, y1, -0.09), LEAD, 0, V(c, 0.6, d));
        }
      }
      lbox(uc, wc, H(18.75), H(19.6), 1.5, 1.5, LEAD);
      lbox(uc, wc, H(19.6), H(19.82), 1.95, 1.95, LEAD);
      for (const k of [-0.9, 0, 0.9]) for (const [du, dw] of [[k, 0.9], [k, -0.9], [0.9, k], [-0.9, k]]) lbox(uc + du, wc + dw, H(19.82), H(Math.abs(k) > 0.5 ? 20.75 : 20.5), 0.06, 0.06, IRON);
      for (const k of [-0.9, 0.9]) { lbox(uc, wc + k, H(20.3), H(20.37), 1.86, 0.05, IRON); lbox(uc + k, wc, H(20.3), H(20.37), 0.05, 1.86, IRON); }
      cyl(uc, wc, H(19.82), H(25.2), 0.07, IRON, { seg: 4 });
    }

    // ---------- end pavilions with their smaller gables ----------
    for (const i of [19, 41]) {
      const f = face(r[i], r[(i + 1) % n]), m = f.len / 2, uc = (toU(r[i]) + toU(r[(i + 1) % n])) / 2, w = i === 19 ? 2.5 : 1.9;
      wall(f, [{ s: m - 2.4, w: 1.3, y0: G0, y1: G1 }, { s: m + 2.4, w: 1.3, y0: G0, y1: G1 }, { s: m - 2.5, w: 1.3, y0: F0, y1: F1 }, { s: m + 2.5, w: 1.3, y0: F0, y1: F1 }]);
      courses(f);
      quoins(f, 0, 1, H(1), H(9.5)); quoins(f, f.len, -1, H(1), H(9.5));
      // blind aedicule in the middle of the first floor
      f.box(m - 0.55, m + 0.55, H(6.9), H(8.5), -0.02, 0.14, STONE); f.panel(m - 0.3, m + 0.3, H(7.2), H(8.2), 0.16, STONE_D);
      pediment(f, m, H(8.62), 1.3, 0.45, 0.14); f.box(m - 0.75, m + 0.75, H(6.65), H(6.9), -0.02, 0.2, STONE);
      const hw = 3.0;
      gable(uc, w, [[hw, 10.15], [hw, 10.6], [hw - 0.35, 10.7], [hw - 0.55, 11.3], [hw - 0.85, 11.85], [1.5, 12.15], [1.0, 12.2], [0.75, 12.8], [0.35, 13.25], [0.15, 13.45]], 10, (u, wg, y) => {
        lbox(u, wg, y - 0.1, y + 0.35, 0.34, 0.34, STONE); const [x, z] = L(u, wg); kit.cone(x, y + 0.35, z, 0.2, 0.7, STONE, { seg: 4 });
      });
      const g = south(uc - 2, uc + 2, w + 0.08);
      for (const k of [-0.45, 0.45]) {
        g.panel(2 + k - 0.28, 2 + k + 0.28, H(10.65), H(11.55), 0.02, STONE_D); g.disc(2 + k, H(11.55), 0.28, 0.02, STONE_D, 6, 0, Math.PI);
        for (let a = 0; a < 6; a++) { const t = a / 6 * Math.PI, t2 = (a + 1) / 6 * Math.PI; g.bar(2 + k + Math.cos(t) * 0.36, H(11.55) + Math.sin(t) * 0.36, 2 + k + Math.cos(t2) * 0.36, H(11.55) + Math.sin(t2) * 0.36, 0.05, 0.13, STONE); }
      }
      for (const s of [1.15, 2, 2.85]) g.box(s - 0.09, s + 0.09, H(10.4), H(11.55), -0.02, 0.12, STONE);
      g.box(-0.9, 4.9, H(11.0), H(11.16), -0.02, 0.07, STONE);
      for (const s of [0.45, f.len - 0.45]) { const q = f.at(s, 0, -0.1); lbox(toU([q.x, q.z]), w - 0.15, H(10.2), H(11.1), 0.6, 0.55, STONE); urn([q.x, q.z], H(11.1), 1); }
      // balustraded returns beside the gable
      for (const [s0, s1] of [[0.7, m - hw - 0.05], [m + hw + 0.05, f.len - 0.7]]) if (s1 - s0 > 0.6) f.box(s0, s1, H(10.2), H(11.0), -0.3, 0.02, STONE);
      const [x, z] = L(uc, w - 6.5);
      kit.roof(x, H(10.1), z, 12, 7, 3.2, SLATE, { rot: ROT + Math.PI / 2, overhang: 0.1, gableColor: BRICK, gableSurf: SURF.brick });
    }

    // ---------- rounded bays with conical turrets, and the little niche gablets beside them ----------
    for (const [uc, wc, side] of [[-23.7, -6.1, -1], [24.1, -6.3, 1]]) {
      const R = 2.1, N = 5, pt = (k, rr = R) => L(uc + rr * Math.cos(k * Math.PI / N), wc + rr * Math.sin(k * Math.PI / N));
      const ring = [];
      for (let k = 0; k < N; k++) {
        const f = face(pt(k), pt(k + 1)), m = f.len / 2;
        wall(f, [{ s: m, w: 0.8, y0: G0, y1: G1, bare: true }, { s: m, w: 0.8, y0: F0, y1: F1, bare: true }]);
        for (const [y0, y1] of [[G0, G1], [F0, F1]]) {
          f.box(m - 0.5, m + 0.5, y1, y1 + 0.24, -0.02, 0.09, STONE); f.box(m - 0.52, m + 0.52, y0 - 0.15, y0, -0.02, 0.13, STONE);
          for (const d of [-0.5, 0.5]) f.panel(m + d - 0.1, m + d + 0.1, y0, y1, 0.04, STONE);
          f.panel(m - 0.4, m + 0.4, y0 + (y1 - y0) * 0.68, y0 + (y1 - y0) * 0.68 + 0.08, -0.2, FRAME);
        }
        courses(f, 0);
        f.box(0, f.len, H(10.85), H(11.05), -0.2, 0.06, STONE);
        for (let s = 0.2; s < f.len; s += 0.4) f.panel(s - 0.09, s + 0.09, H(10.2), H(10.86), -0.02, STONE);
      }
      for (let k = 0; k <= N; k++) ring.push(pt(k));
      for (let k = 0; k < N; k++) kit.tri(v3(uc, H(10.2), wc), V(ring[k][0], H(10.2), ring[k][1]), V(ring[k + 1][0], H(10.2), ring[k + 1][1]), LEAD, 0, UP);
      colliders.push({ r: ring, top: H(11) });
      const [x, z] = L(uc, wc - 0.5);
      kit.cylinder(x, H(10), z, 1.45, 1.8, SLATE, { seg: 8, surf: SURF.slate });
      kit.cylinder(x, H(11.8), z, 1.7, 0.7, SLATE, { seg: 8, rTop: 1.15, surf: SURF.slate });
      kit.cylinder(x, H(12.5), z, 1.15, 1.6, LEAD, { seg: 8, rTop: 0.12 });
      cyl(uc, wc - 0.5, H(14.0), H(14.9), 0.04, IRON, { seg: 4 });
      // niche gablet on the wing
      const u = uc - side * 3.4, g = south(u - 1, u + 1, -6.25);
      g.box(0.45, 1.55, H(10.2), H(11.5), -0.3, 0.16, STONE);
      g.disc(1, H(11.3), 0.55, 0.18, STONE, 8, 0, Math.PI);
      g.panel(0.68, 1.32, H(11.5), H(12.35), 0.05, BRICK, SURF.brick);
      for (const k of [-1, 1]) g.bar(1 + k * 0.55, H(11.5), 1 + k * 0.2, H(12.5), 0.06, 0.2, STONE);
      g.box(0.7, 1.3, H(12.4), H(12.6), -0.2, 0.14, STONE);
      { const q = g.at(1, 0, -0.02); kit.cone(q.x, H(12.6), q.z, 0.2, 0.8, STONE, { seg: 4 }); }
    }

    // ---------- roofs ----------
    const flatRing = [...r.slice(0, 29), ...r.slice(31)];
    kit.flat(flatRing, TOP - 0.02, 0x6d6c6e);
    const hip = (u, w, len, wid, rise, ns = false) => { const [x, z] = L(u, w); kit.roof(x, H(10.15), z, len, wid, rise, SLATE, { rot: ROT + (ns ? Math.PI / 2 : 0), hip: wid * 0.4, overhang: 0.05 }); };
    hip(0.2, -10.4, 49, 7.8, 3.3);
    hip(-28.3, -19, 40, 9.5, 3.2, true);
    hip(0.4, -26, 25, 8.4, 3.0, true);
    hip(29.8, -10, 22, 8.6, 3.0, true);
    // steep central roof and the little open cupola beside it
    {
      const [x, z] = L(0.9, -10);
      kit.cylinder(x, H(11.5), z, 4.0, 5.6, SLATE, { seg: 4, rTop: 0.12, rot: ROT + Math.PI / 4, surf: SURF.slate });
      cyl(0.9, -10, H(17), H(18.4), 0.05, IRON, { seg: 4 });
      const u = -1.5, w = -8.2;
      cyl(u, w, H(12.2), H(15.3), 0.95, LEAD, { seg: 8 });
      cyl(u, w, H(15.3), H(15.55), 1.1, LEAD, { seg: 8 });
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; lbox(u + Math.cos(a) * 0.82, w + Math.sin(a) * 0.82, H(15.55), H(17), 0.13, 0.13, IRON); }
      cyl(u, w, H(17), H(17.25), 1.08, LEAD, { seg: 8 });
      cyl(u, w, H(17.25), H(17.75), 1.0, SLATE, { seg: 8, rTop: 0.82 });
      cyl(u, w, H(17.75), H(18.25), 0.82, SLATE, { seg: 8, rTop: 0.3 });
      cyl(u, w, H(18.25), H(18.7), 0.16, LEAD, { seg: 6 });
      cyl(u, w, H(18.7), H(20.0), 0.04, IRON, { seg: 4 });
      lbox(u, w, H(19.5), H(19.56), 0.7, 0.05, IRON);
    }
    for (const [u, w, top] of [[-19, -11.5, 15.2], [19, -11.5, 15.2], [-30, -4, 14.6], [31, -4, 14.6], [-30, -24, 14.2]]) {
      lbox(u, w, H(10), H(top), 1.5, 0.8, BRICK, SURF.brick);
      lbox(u, w, H(top - 0.9), H(top - 0.7), 1.72, 1.0, STONE);
      lbox(u, w, H(top), H(top + 0.25), 1.75, 1.05, STONE);
      for (const k of [-0.4, 0.4]) cyl(u + k, w, H(top + 0.25), H(top + 0.75), 0.18, 0x8e4a34, { seg: 5, open: true });
    }

    // ---------- garden shrubs against the front (low, so the facade reads) ----------
    const ico = new THREE.IcosahedronGeometry(1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (const [u, w, s] of [[-31.6, 3.2, 0.9], [-27.6, 3.3, 1.0], [-18, -5, 1.0], [-16, -4.7, 0.8], [-8.9, 1.5, 1.1], [-7.2, 1.3, 0.75], [-4.4, 1.4, 1.0],
      [4.5, 1.4, 1.1], [9.6, 1.5, 0.9], [16.5, -4.8, 0.9], [19.5, -4.6, 1.1], [27.8, 3.8, 0.8], [30.6, 4.0, 1.0], [33.4, 3.8, 0.7]]) {
      const [x, z] = L(u, w), rad = s * (0.75 + rnd() * 0.25);
      M.compose(V(x, ground(x, z) + rad * 0.6, z), Q.setFromEuler(E.set(rnd() * 0.5, rnd() * 6, rnd() * 0.5)), V(rad * 1.35, rad, rad));
      kit.add(ico, [0x3f5230, 0x50602f, 0x465a34, 0x6e4a2a][(rnd() * 4) | 0], 0, M);
    }

    // ---------- Grattan Street fence: brick dwarf wall, piers and iron palisade ----------
    {
      const run = (a, z, gatePiers) => {
        const len = Math.hypot(z[0] - a[0], z[1] - a[1]), ux = (z[0] - a[0]) / len, uz = (z[1] - a[1]) / len, rot = Math.atan2(-uz, ux);
        const at = (s) => [a[0] + ux * s, a[1] + uz * s], bays = Math.max(1, Math.round(len / 3.6)), step = len / bays;
        const pier = (s, tall) => {
          const [x, zz] = at(s), y = ground(x, zz), top = tall ? 2.35 : 1.7;
          kit.box(x, y - 0.4, zz, tall ? 0.66 : 0.48, top + 0.4, tall ? 0.66 : 0.48, BRICK, { rot, surf: SURF.brick });
          kit.box(x, y + top, zz, tall ? 0.84 : 0.62, 0.14, tall ? 0.84 : 0.62, STONE, { rot });
          kit.cone(x, y + top + 0.14, zz, tall ? 0.45 : 0.33, tall ? 0.45 : 0.28, STONE, { seg: 4, rot: rot + Math.PI / 4 });
        };
        for (let k = 0; k <= bays; k++) pier(k * step, gatePiers && ((gatePiers === 1 && k === bays) || (gatePiers === 2 && k === 0)));
        for (let k = 0; k < bays; k++) {
          const [x, zz] = at((k + 0.5) * step), p = at(k * step), q = at((k + 1) * step);
          const y0 = ground(...p), y1 = ground(...q), ym = (y0 + y1) / 2;
          kit.box(x, Math.min(y0, y1) - 0.4, zz, step, ym - Math.min(y0, y1) + 0.9, 0.28, BRICK, { rot, surf: SURF.brick });
          kit.beam([p[0], y0 + 0.62, p[1]], [q[0], y1 + 0.62, q[1]], 0.34, BRICK, { surf: SURF.brick });
          kit.beam([p[0], y0 + 0.82, p[1]], [q[0], y1 + 0.82, q[1]], 0.1, STONE);
          for (const h of [1.02, 1.48]) kit.beam([p[0], y0 + h, p[1]], [q[0], y1 + h, q[1]], 0.05, IRON);
          const np = Math.floor((step - 0.5) / 0.37);
          for (let j = 0; j <= np; j++) {
            const s = 0.3 + j * (step - 0.6) / np, [px, pz] = at(k * step + s), y = y0 + (y1 - y0) * s / step;
            kit.cylinder(px, y + 0.82, pz, 0.032, 0.95, IRON, { seg: 3, rTop: 0.008, open: true });
          }
        }
        const nx = -uz * 0.25, nz = ux * 0.25;
        for (let k = 0; k < bays; k++) {
          const p = at(k * step), q = at((k + 1) * step);
          colliders.push({ r: [[p[0] + nx, p[1] + nz], [p[0] - nx, p[1] - nz], [q[0] - nx, q[1] - nz], [q[0] + nx, q[1] + nz]], top: Math.max(ground(...p), ground(...q)) + 1.7 });
          clear.push([[p[0] + nx * 3, p[1] + nz * 3], [p[0] - nx * 3, p[1] - nz * 3], [q[0] - nx * 3, q[1] - nz * 3], [q[0] + nx * 3, q[1] + nz * 3]]);
        }
      };
      const A = [208.6, 156.8], Z = [286.1, 167.8], onLine = (x) => [x, A[1] + (x - A[0]) / (Z[0] - A[0]) * (Z[1] - A[1])];
      run(A, onLine(245.1), 1);          // gap where the mapped footpath comes through from Grattan Street
      run(onLine(248.0), Z, 2);
    }

    colliders.unshift({ r: flatRing, top: H(11) });
    clear.push(flatRing);
    return { colliders, clear };
  },
};
