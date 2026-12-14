// Sidney Myer Asia Centre (Building 158; Nation Fender Katsalidis, c. 2001). A silver finned box floating over a
// glossy dark-tiled box, two deep balconies on the north end, and the rusted-steel Spirit Wall (Akio Makigawa) with
// its cast shapes wrapping the north-east corner. Front = Swanston Street (east).
// Local frame: u = metres east of the west face, w = metres south of the north end (footprint is ~7 degrees skew).
import { SURF } from '../kit.js';
import * as THREE from 'three';

const C = {
  dark: 0x30343f, darkJoint: 0x525866, darkRoof: 0x3c3d42, soffit: 0x4a4a4e,
  silver: 0xbfc1c4, silverJoint: 0x8f9298, fin: 0xcfd0d0,
  cream: 0xd9cfb6, concrete: 0xbdb4a2, frame: 0x26272b, pane: 0x454c5c, canopy: 0x2c2d33, sign: 0xd4d2c8,
  rust: [0x99502a, 0x8d4626, 0xa3582d, 0x93492b], rustLow: [0x6e3525, 0x743a26, 0x673126, 0x7d3f27],
  cast: 0xa9582a, castSide: 0x6e3422, castDeep: 0x3a1e18, letter: 0xe6e0cc,
};
const O = [322.39, -15.05];
const P = (u, w) => [O[0] + 0.9918 * u - 0.1279 * w, O[1] + 0.1279 * u + 0.9918 * w];
const rect = (u0, u1, w0, w1) => [P(u0, w0), P(u1, w0), P(u1, w1), P(u0, w1)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// stroke letters on a unit cell (x right, y up)
const GLYPH = {
  S: [[1, 1, 0, 1, 0, .5, 1, .5, 1, 0, 0, 0]], I: [[.5, 0, .5, 1]], D: [[0, 0, 0, 1, .65, 1, 1, .7, 1, .3, .65, 0, 0, 0]],
  N: [[0, 0, 0, 1, 1, 0, 1, 1]], E: [[1, 1, 0, 1, 0, 0, 1, 0], [0, .5, .8, .5]], Y: [[0, 1, .5, .5, 1, 1], [.5, .5, .5, 0]],
  M: [[0, 0, 0, 1, .5, .45, 1, 1, 1, 0]], R: [[0, 0, 0, 1, 1, 1, 1, .5, 0, .5], [.45, .5, 1, 0]],
  A: [[0, 0, .5, 1, 1, 0], [.22, .38, .78, .38]], C: [[1, 1, 0, 1, 0, 0, 1, 0]], T: [[0, 1, 1, 1], [.5, 1, .5, 0]],
};

export default {
  id: 'sidney-myer-asia', name: 'Sidney Myer Asia Centre',
  replaces: ['w591457114'],
  build({ kit, b }) {
    const bd = b('w591457114'), y = bd.y, base = bd.y0 - 0.6;

    /** A wall plane from local point a to b, in ring order (north edge west->east, east edge north->south) so it faces out. */
    function face(a, c) {
      const p0 = P(...a), p1 = P(...c), dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz);
      const ux = dx / L, uz = dz / L, n = V(uz, 0, -ux);
      const at = (t, h, off = 0) => V(p0[0] + ux * t + n.x * off, y + h, p0[1] + uz * t + n.z * off);
      const quad = (t0, t1, h0, h1, col, off = 0, surf = 0) =>
        kit.quad(at(t0, h0, off), at(t1, h0, off), at(t1, h1, off), at(t0, h1, off), col, surf, n);
      return { L, n, at, quad, p0, p1 };
    }
    /** Box in the local frame; h measured from bd.y. */
    function box(u0, u1, w0, w1, h0, h1, col, { surf = 0, capCol = col, under = null } = {}) {
      const r = rect(u0, u1, w0, w1);
      kit.prism(r, y + h0, y + h1, col, { surf, capColor: capCol });
      if (under !== null) kit.flat(r, y + h0, under, { down: true });
    }
    /** Extruded 2D shape [(t,h)] standing proud of a face. */
    function relief(f, pts, d0, d1, col, side = C.castSide, holes = []) {
      const v2 = (r) => r.map(([t, h]) => new THREE.Vector2(t, h));
      const all = [pts, ...holes].flat();
      for (const tri of THREE.ShapeUtils.triangulateShape(v2(pts), holes.map(v2))) {
        const [a, c, d] = tri.map((i) => f.at(all[i][0], all[i][1], d1));
        kit.tri(a, c, d, col, 0, f.n);
      }
      for (const [ring, flip] of [[pts, 1], ...holes.map((h) => [h, -1])]) {
        const s = Math.sign(THREE.ShapeUtils.area(v2(ring))) * flip;
        ring.forEach((p, i) => {
          const q = ring[(i + 1) % ring.length], nt = (q[1] - p[1]) * s, nh = -(q[0] - p[0]) * s;
          const along = f.at(1, 0).sub(f.at(0, 0));
          const n = along.multiplyScalar(nt); n.y = nh;
          kit.quad(f.at(p[0], p[1], d0), f.at(q[0], q[1], d0), f.at(q[0], q[1], d1), f.at(p[0], p[1], d1), side, 0, n);
        });
      }
    }
    /** Lettering. t = face position of the viewer's left edge (viewer's right is decreasing t). */
    function text(f, str, t, h, size, col, off = 0.05) {
      const cw = size * 0.56, adv = size * 0.76, sw = size * 0.11;
      for (const ch of str) {
        for (const line of GLYPH[ch] || []) {
          for (let i = 0; i + 3 < line.length; i += 2) {
            const x0 = line[i] * cw, y0 = line[i + 1] * size, x1 = line[i + 2] * cw, y1 = line[i + 3] * size;
            const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), ex = dx / l * sw / 2, ey = dy / l * sw / 2;
            const q = (px, py) => f.at(t - px, h + py, off);
            kit.quad(q(x0 - ex - ey, y0 - ey + ex), q(x1 + ex - ey, y1 + ey + ex), q(x1 + ex + ey, y1 + ey - ex), q(x0 - ex + ey, y0 - ey - ex), col, 0, f.n);
          }
        }
        t -= ch === ' ' ? adv * 0.7 : adv;
      }
    }
    /** Thin panel joints on a face: verticals every `step`, plus staggered horizontals. */
    function joints(f, t0, t1, h0, h1, step, col, { rows = 2.3, skip = null } = {}) {
      const m = Math.max(1, Math.round((t1 - t0) / step)), s = (t1 - t0) / m;
      for (let k = 0; k < m; k++) {
        const a = t0 + k * s;
        const blocked = skip && a + s > skip[0] && a < skip[1];
        const top = blocked ? Math.min(h1, skip[2]) : h1;
        if (k && !(skip && a > skip[0] && a < skip[1])) f.quad(a - 0.025, a + 0.025, h0, h1, col, 0.035);
        for (let h = h0 + rows * (k % 2 ? 0.5 : 1); h < top - 0.2; h += rows) f.quad(a, a + s, h - 0.02, h + 0.02, col, 0.035);
      }
    }
    /** Row of windows. In the glossy tiles they barely read (dim = plain dark pane, every third one real glass). */
    function windows(f, t0, t1, h0, h1, pitch, w, dim = true) {
      for (let t = t0, k = 0; t + w <= t1 + 0.01; t += pitch, k++) {
        const glass = !dim || k % 3 === 1;
        f.quad(t - 0.05, t + w + 0.05, h0 - 0.05, h1 + 0.05, C.frame, 0.045);
        f.quad(t, t + w, h0, h1, glass ? C.frame : C.pane, 0.075, glass ? SURF.glass : SURF.plain);
      }
    }

    const UNDER = 3.8, DARK = 11.6, LOW = 8.8, TOP = 15.6;

    // ---------- Spirit Wall volume (north-east) ----------
    const WALL = 5.4;
    kit.prism(rect(3.3, 17.8, 0, 9), base, y + WALL, C.rust[1], { capColor: C.darkRoof });
    const north = face([3.3, 0], [17.8, 0]), eastA = face([17.8, 0], [17.8, 9]);
    function plates(f, t0, t1, top, split) {
      const m = Math.max(1, Math.round((t1 - t0) / 1.36)), s = (t1 - t0) / m;
      for (let k = 0; k < m; k++) {
        const a = t0 + k * s + 0.02, c = t0 + (k + 1) * s - 0.02;
        f.quad(a, c, -0.7, split - 0.02, C.rustLow[(k * 3 + 1) % 4], 0.035);
        f.quad(a, c, split + 0.02, top, C.rust[(k * 3) % 4], 0.035);
      }
    }
    plates(north, 0, north.L, WALL - 0.02, 3.55);
    plates(eastA, 0, eastA.L, WALL - 0.02, 3.55);
    const NT = (u) => u - 3.3;                                  // north wall: u -> t
    // shelf with five little houses
    box(8.6, 16.6, -0.6, 0, 3.55, 4.3, C.castSide, { under: C.castDeep });
    for (const u of [15.7, 14.2, 12.6, 11.0, 9.4]) {
      const t = NT(u);
      relief(north, [[t - 0.27, 4.3], [t + 0.27, 4.3], [t + 0.27, 4.62], [t, 4.92], [t - 0.27, 4.62]], 0, 0.5, C.cast);
    }
    // letter-slot box
    const slot = (a, c, h0, h1) => [[NT(a), h0], [NT(c), h0], [NT(c), h1], [NT(a), h1]];
    relief(north, slot(13.4, 17.1, 1.05, 2.25), 0, 0.6, C.cast, C.castSide, [slot(13.6, 16.9, 1.45, 1.85)]);
    north.quad(NT(13.6), NT(16.9), 1.45, 1.85, C.castDeep, 0.06);
    // the broken bowl
    relief(north, [[0, -0.95], [0.6, -0.75], [0.95, -0.1], [0.9, 0.55], [0.55, 0.45], [0.35, 0.8], [0.05, 0.2], [-0.25, 0.05],
      [-0.4, 0.75], [-0.85, 0.45], [-0.95, -0.2], [-0.6, -0.75]].map(([a, h]) => [NT(10.9) + a, 1.55 + h]), 0, 0.45, C.cast);
    // three rippling bars, rising toward the viewer's right
    for (let k = -1; k <= 1; k++) {
      const a = [NT(8.55) + k * 0.36, 0.7 + k * 0.5], c = [NT(6.55) + k * 0.36, 3.1 + k * 0.5];
      const dt = c[0] - a[0], dh = c[1] - a[1], l = Math.hypot(dt, dh), nt = -dh / l, nh = dt / l;
      const at = (q, side) => {
        const o = 0.17 * Math.sin(q * Math.PI * 4) + side * 0.2;
        return [a[0] + dt * q + nt * o, a[1] + dh * q + nh * o];
      };
      const qs = Array.from({ length: 11 }, (_, i) => i / 10);
      relief(north, [...qs.map((q) => at(q, -1)), ...qs.reverse().map((q) => at(q, 1))], 0, 0.3, C.cast);
    }
    // the house
    const house = (w, h0, h1, h2) => [[NT(4.45) - w, h0], [NT(4.45) + w, h0], [NT(4.45) + w, h1], [NT(4.45), h2], [NT(4.45) - w, h1]];
    relief(north, house(1.22, 0.3, 2.25, 3.25), 0, 0.55, C.cast, C.castSide, [house(0.45, 0.95, 1.75, 2.25)]);
    north.quad(NT(4.0), NT(4.9), 0.95, 1.9, C.castDeep, 0.06);

    // the great inscribed ring on the east-facing return
    const circle = (t, h, r, n = 20, sx = 1) => Array.from({ length: n }, (_, i) => {
      const a = i / n * Math.PI * 2; return [t + r * sx * Math.cos(a), h + r * Math.sin(a)];
    });
    relief(eastA, circle(3.8, 2.75, 1.85), 0, 0.28, C.cast, C.castSide, [circle(3.8, 2.75, 1.3)]);
    for (let i = 0; i < 26; i++) {                              // raised characters round the ring
      const a = i / 26 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = 0.07 + (i % 3) * 0.025;
      const q = (r, d) => eastA.at(3.8 + c * r - s * d, 2.75 + s * r + c * d, 0.32);
      kit.quad(q(1.4, -w), q(1.74, -w * (i % 2 ? 0.4 : 1.3)), q(1.74, w), q(1.4, w * (i % 4 ? 1 : 0.3)), C.castDeep, 0, eastA.n);
    }
    relief(eastA, [[-0.25, -0.9], [0.3, -0.45], [0.55, 0.35], [0.45, 1], [-0.1, 0.6], [-0.45, -0.1]].map(([a, h]) => [6.9 + a, 1.75 + h]), 0, 0.4, C.cast);

    // ---------- entrance under the sign canopy (north-west) ----------
    const door = face([0, 5], [3.3, 5]);
    box(0, 3.3, 5, 9, -0.7, 3.2, C.frame);
    windows(door, 0.2, 3.2, 0.1, 2.7, 1.0, 0.9, false);
    box(0, 4.2, -0.5, 5, 3.2, 3.85, C.sign, { capCol: C.darkRoof, under: C.soffit });
    const signFace = face([0, -0.5], [4.2, -0.5]);
    text(signFace, 'SIDNEY MYER', 3.75, 3.64, 0.14, C.frame);
    text(signFace, 'ASIA CENTRE', 3.75, 3.27, 0.32, C.frame);
    for (const u of [1.0, 2.4]) box(u - 0.08, u + 0.08, 2, 2.16, 3.16, 3.19, 0xffd79a, { surf: SURF.lamp, under: 0xffd79a });

    // ---------- glossy dark box: north block with the balconies ----------
    // north face with the deep central recess
    const dN = face([1.2, 9], [20.9, 9]), RA = 4.6, RB = 12.9;  // recess, in t
    dN.quad(0, RA, UNDER, DARK, C.dark);
    dN.quad(RB, dN.L, UNDER, DARK, C.dark);
    dN.quad(RA, RB, 10.3, DARK, C.dark);
    dN.quad(RA, RB, UNDER, 10.3, C.cream, -0.9);
    for (const [t, s] of [[RA, 1], [RB, -1]]) {
      kit.quad(dN.at(t, UNDER, 0), dN.at(t, UNDER, -0.9), dN.at(t, 10.3, -0.9), dN.at(t, 10.3, 0), C.cream, 0, dN.at(s, 0).sub(dN.at(0, 0)));
    }
    joints(dN, 0, dN.L, UNDER, DARK, 0.95, C.darkJoint, { skip: [RA, RB, UNDER] });
    for (const [t0, t1] of [[RA - 1.2, RA - 0.1], [RB + 0.1, RB + 1.2]]) dN.quad(t0, t1, 7.4, 10.1, C.frame, 0.06, SURF.glass);
    for (let t = RA + 0.7; t < RB - 0.9; t += 1.15) {
      dN.quad(t, t + 1.05, 7.9, 10.1, C.frame, -0.84, SURF.glass);
      dN.quad(t, t + 1.05, 4.6, 6.2, C.frame, -0.84, SURF.glass);
    }
    function balcony(u0, u1, w, floor, depth) {
      box(u0, u1, w - depth, w + 0.9, floor - 0.75, floor, C.concrete, { capCol: C.concrete, under: C.cream });
      const f = face([u0, w - depth - 0.02], [u1, w - depth - 0.02]);
      f.quad(0.3, f.L - 0.3, floor + 0.08, floor + 1.05, C.frame, 0, SURF.glass);
      for (let t = 0.3; t <= f.L - 0.25; t += (f.L - 0.6) / 6) f.quad(t - 0.025, t + 0.025, floor, floor + 1.05, C.sign, 0.035);
      f.quad(0.3, f.L - 0.3, floor + 1.05, floor + 1.12, C.sign, 0.035);
      for (const u of [u0, u1 - 0.3]) box(u, u + 0.3, w - depth, w, floor, floor + 1.35, C.cream);
    }
    const canopy = (u0, u1, w, h, depth) => {
      box(u0, u1, w - depth, w + 0.1, h, h + 0.28, C.canopy, { under: C.soffit });
      box(u0 - 0.05, u1 + 0.05, w - depth - 0.06, w - depth, h + 0.24, h + 0.34, C.silverJoint);
      for (const u of [u0 + 2, (u0 + u1) / 2, u1 - 2]) box(u - 0.1, u + 0.1, w - 0.6, w - 0.4, h - 0.04, h - 0.01, 0xffd79a, { surf: SURF.lamp, under: 0xffd79a });
    };
    balcony(6.2, 13.8, 9, 7.8, 1.3);
    canopy(4.6, 15.4, 9, 10.3, 1.7);

    // east and west flanks of the north block, and its roof
    const dE = face([20.9, 9], [20.9, 17]), dW = face([1.2, 17], [1.2, 9]);
    dE.quad(0, dE.L, UNDER, DARK, C.dark);
    dW.quad(0, dW.L, 0 - 0.7, DARK, C.dark);
    joints(dE, 0, dE.L, UNDER, DARK, 0.95, C.darkJoint, { skip: [0.9, 7.6, 4.9] });
    joints(dW, 0, dW.L, UNDER, DARK, 0.95, C.darkJoint);
    kit.quad(dE.at(dE.L, LOW, 0), dE.at(dE.L, LOW, -0.5), dE.at(dE.L, DARK, -0.5), dE.at(dE.L, DARK, 0), C.dark, 0, V(-0.128, 0, 0.99));
    kit.flat(rect(1.2, 20.9, 9, 17), y + DARK, C.darkRoof);
    kit.flat(rect(1.2, 20.9, 9, 17), y + UNDER, C.soffit, { down: true });
    // lettering and crest on the Swanston Street face
    text(dE, 'SIDNEY MYER', 6.9, 5.95, 0.36, C.letter);
    text(dE, 'ASIA CENTRE', 7.4, 4.95, 0.8, C.letter);
    relief(dE, [[0.8, 10.2], [1.25, 9.75], [1.7, 10.2], [1.7, 11.0], [0.8, 11.0]], 0, 0.06, C.sign, C.silverJoint);
    dE.quad(0.95, 1.55, 10.35, 10.85, C.dark, 0.09);
    dE.quad(0.6, 1.9, 9.45, 9.55, C.letter, 0.05);

    // ---------- the long lower body ----------
    const sE = face([20.5, 17], [20.5, 52]);
    sE.quad(0, sE.L, UNDER, LOW, C.dark);
    joints(sE, 0, sE.L, UNDER, LOW, 0.95, C.darkJoint);
    windows(sE, 1.2, 33.5, 6.7, 8.1, 2.45, 1.25);
    windows(sE, 2.4, 33.5, 4.4, 5.6, 4.9, 0.75);
    kit.flat(rect(1.2, 20.5, 17, 52), y + UNDER, C.soffit, { down: true });
    // west side: glazed atrium up to the finned box
    const wMid = face([1.2, 52], [1.2, 17]);
    wMid.quad(0, wMid.L, -0.7, LOW, C.frame);
    wMid.quad(0, wMid.L, 0.05, LOW, C.frame, 0.04, SURF.curtain);
    for (const h of [3.4, 6.2]) wMid.quad(0, wMid.L, h, h + 0.2, C.silverJoint, 0.08);

    // ---------- silver box with vertical blades ----------
    const lN = face([2.6, 11], [20.5, 11]), LA = 3.6, LB = 11.6;
    lN.quad(0, LA, DARK, TOP, C.silver);
    lN.quad(LB, lN.L, DARK, TOP, C.silver);
    lN.quad(LA, LB, 14.0, TOP, C.silver);
    lN.quad(LA, LB, DARK, 14.0, C.cream, -0.8);
    for (let t = LA + 0.4; t < LB - 0.9; t += 1.05) lN.quad(t, t + 0.95, DARK + 0.1, 13.8, C.frame, -0.74, SURF.glass);
    for (const [t, s] of [[LA, 1], [LB, -1]]) kit.quad(lN.at(t, DARK, 0), lN.at(t, DARK, -0.8), lN.at(t, 14, -0.8), lN.at(t, 14, 0), C.cream, 0, lN.at(s, 0).sub(lN.at(0, 0)));
    joints(lN, 0, lN.L, DARK, TOP, 0.95, C.silverJoint, { rows: 2.1, skip: [LA, LB, DARK] });
    balcony(6.6, 13.8, 11, DARK, 1.0);
    canopy(5.4, 15, 11, 13.35, 1.6);
    // smooth returns beside and below
    const lE0 = face([20.5, 11], [20.5, 17]), lW0 = face([2.6, 17], [2.6, 11]);
    for (const f of [lE0, lW0]) { f.quad(0, f.L, DARK, TOP, C.silver); joints(f, 0, f.L, DARK, TOP, 0.95, C.silverJoint, { rows: 2.1 }); }

    function finned(f, out) {
      f.quad(0, f.L, LOW, TOP, C.frame);
      f.quad(0, f.L, LOW + 0.3, TOP - 0.4, C.frame, 0.04, SURF.curtain);
      for (const h of [LOW, 11.05, 13.3]) f.quad(0, f.L, h, h + 0.22, C.silverJoint, 0.08);
      const m = Math.round(f.L / 0.78);
      for (let k = 0; k <= m; k++) {
        const t = k * f.L / m, a = f.at(t, 0, out);
        const u = f.at(1, 0).sub(f.at(0, 0));
        kit.box((a.x + f.at(t, 0, 0.1).x) / 2, y + LOW - 0.25, (a.z + f.at(t, 0, 0.1).z) / 2, out - 0.1, TOP - LOW + 0.75, 0.11, C.fin,
          { rot: Math.atan2(u.x, u.z) });
      }
    }
    const lE = face([20.5, 17], [20.5, 52]), lW = face([2.6, 52], [2.6, 17]);
    finned(lE, 0.8); finned(lW, 0.55);
    // end cheeks
    for (const w of [16.8, 52]) box(2.6, 21.3, w, w + 0.2, LOW - 0.25, TOP + 0.5, C.silver, { under: C.silverJoint });
    kit.flat(rect(2.6, 20.5, 11, 52), y + TOP, C.darkRoof);
    kit.flat(rect(1.2, 20.5, 17, 52), y + LOW, C.soffit, { down: true });
    kit.flat(rect(1.2, 2.6, 17, 52), y + LOW + 0.01, C.darkRoof);
    box(6, 15, 24, 40, TOP, TOP + 0.9, C.silverJoint);

    // ---------- south block ----------
    const tE = face([19.55, 52.2], [19.55, 70]), tS = face([19.55, 70], [0, 70]), tW = face([0, 70], [0, 52.2]), tN = face([0, 52.2], [19.55, 52.2]);
    for (const f of [tE, tS, tW]) {
      f.quad(0, f.L, UNDER, DARK, C.dark);
      joints(f, 0, f.L, UNDER, DARK, 0.95, C.darkJoint);
    }
    tN.quad(0, 2.6, UNDER, DARK, C.dark);
    windows(tE, 1.5, 17, 6.7, 8.1, 2.45, 1.25);
    windows(tE, 2.7, 17, 9.4, 10.5, 4.9, 0.75);
    for (const h of [5.0, 8.2]) windows(tW, 1.6, 17, h, h + 1.5, 4.2, 1.2);
    windows(tS, 2, 18, 5.0, 6.5, 3.2, 1.2);
    windows(tS, 2, 18, 8.2, 9.7, 3.2, 1.2);
    kit.flat(rect(0, 19.55, 52.2, 70), y + DARK, C.darkRoof);
    kit.flat(rect(0, 19.55, 52.2, 70), y + UNDER, C.soffit, { down: true });
    box(4.2, 16.5, 70, 73.9, -0.7, DARK, C.dark, { capCol: C.darkRoof });
    // west colonnade canopy toward the lawn
    box(-0.4, 2.5, 52, 70, 3.55, 3.85, C.sign, { under: C.cream });
    const cols = [];
    for (const w of [55, 62, 68.6]) {
      const p = P(0.3, w);
      kit.cylinder(p[0], base, p[1], 0.22, y + 3.55 - base, C.sign, { seg: 8 });
      cols.push(rect(0.08, 0.52, w - 0.22, w + 0.22));
    }

    // ---------- ground floor on the street side ----------
    // Spirit Wall carries on under the dark box, stepped out
    box(17.6, 18.9, 9, 19, -0.7, UNDER, C.rust[1]);
    const eastB = face([18.9, 9], [18.9, 19]);
    plates(eastB, 0, eastB.L, UNDER - 0.02, 2.7);
    plates(face([17.8, 9], [18.9, 9]), 0, 1.1, UNDER - 0.02, 2.7);
    relief(eastB, circle(2.6, 1.85, 1.3), 0, 0.8, C.cast, C.castSide, [circle(2.6, 1.85, 0.48, 12)]);
    relief(eastB, circle(5.6, 1.9, 1.35, 14, 0.45), 0, 0.45, C.cast);
    relief(eastB, circle(7.9, 1.6, 1.0, 14, 0.38), 0, 0.6, C.castSide);
    // glazing
    for (const [u, w0, w1] of [[18.0, 19, 52], [17.6, 52, 70]]) {
      const f = face([u, w0], [u, w1]);
      f.quad(0, f.L, -0.7, UNDER, C.frame);
      const m = Math.round(f.L / 1.6);
      for (let k = 0; k < m; k++) f.quad(k * f.L / m + 0.06, (k + 1) * f.L / m - 0.06, 0.12, 3.35, C.frame, 0.04, SURF.glass);
      f.quad(0, f.L, 2.55, 2.68, C.silverJoint, 0.07);
    }
    box(1.2, 18, 51.9, 52.1, -0.7, UNDER, C.frame);
    const gS = face([17.6, 70], [2.5, 70]), gW = face([2.5, 70], [2.5, 52]);
    for (const f of [gS, gW]) {
      f.quad(0, f.L, -0.7, UNDER, C.frame);
      for (let t = 0.1; t < f.L - 1.4; t += 1.6) f.quad(t, t + 1.48, 0.12, 3.35, C.frame, 0.04, SURF.glass);
    }
    // white concrete brackets under the dark box
    for (let w = 10.5; w < 70; w += 4.55) {
      const edge = w < 17 ? 20.9 : w < 52 ? 20.5 : 19.55, inner = w < 19 ? 18.7 : w < 52 ? 17.9 : 17.5;
      box(inner, edge + 0.45, w, w + 0.55, 3.15, UNDER - 0.02, C.concrete, { under: C.concrete });
      box(edge + 0.05, edge + 0.45, w, w + 0.55, UNDER - 0.02, 4.25, C.concrete);
    }
    // paired V struts by the doors
    const struts = [];
    for (const w of [28.5, 33.1]) {
      const p = P(19.6, w), top = (dw) => { const q = P(19.6, w + dw); return [q[0], y + 3.2, q[1]]; };
      for (const dw of [-1.1, 1.1]) kit.beam([p[0], base, p[1]], top(dw), 0.24, C.concrete);
      struts.push(rect(19.35, 19.85, w - 0.35, w + 0.35));
    }

    return {
      colliders: [
        rect(3.3, 17.8, 0, 9), rect(0, 3.3, 5, 9), rect(1.2, 18, 9, 52), rect(17.8, 18.9, 9, 19),
        rect(2.5, 17.6, 52, 70), rect(4.2, 16.5, 70, 73.9), ...cols, ...struts,
      ],
      clear: [bd.r],
    };
  },
};
