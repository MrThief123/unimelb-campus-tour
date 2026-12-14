// Beaurepaire Centre (101), Eggleston, Macdonald & Secomb, 1956: three staggered steel portal-frame sheds with cream
// brick ends and glass walls. East: the 25 m pool hall. Middle (tallest): trophy hall / gym upstairs behind glass,
// Leonard French's glass mosaic friezes along north and south, pebble-faced service pods to the north, and his
// painted mural on the curved core inside (here an abstract patchwork, not a copy). West: the two-storey entrance wing.
// References: Victorian Heritage Database (H1045 and National Trust B6318 photos), Wikimedia Commons (2022 south
// front, 2023 aerial), MU Sport's pool and gym photos.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const BRICK = 0xbb8a55, BRICK_DARK = 0x93683f, WHITE = 0xe7e3d8, FRAME = 0xc3c4bf, DARK = 0x2f2c2e, FASCIA = 0x3a3836;
const PLINTH = 0x7b746a, ROOF = 0xd5d3cb, PANEL = 0x343b4a, CEIL = 0x6e4a30, PEBBLE = 0xbcb4a2;
const DECK = 0x9c4a36, WATER = 0x2f93b4, WATER_LINE = 0x1b4f78, COPING = 0xdcd8cc, RED = 0xb23a2e, BLUE = 0x2b4f86;
const MOSAIC = [0xece7da, 0xece7da, 0x22335c, 0xa8322b, 0x26242a, 0x5f7f9c, 0xece7da, 0xd8c9a2];
const MURAL = [0xe6d9bb, 0xb5382c, 0xd09a34, 0x2a2a31, 0x5d7682, 0xc4672c, 0xe6d9bb, 0x8a8f86, 0x7d2a26];

// Local frame aligned with the building: u runs east along it, v south across it; (0,0) = pool hall's SW corner.
const OX = 86.2, OZ = -285.97, CU = 0.9904, SU = 0.1379;
const xz = (u, v) => [OX + u * CU - v * SU, OZ + u * SU + v * CU];
const ROT = Math.atan2(-SU, CU);
const V = (u, y, v) => { const [x, z] = xz(u, v); return new THREE.Vector3(x, y, z); };
const N = (u, y, v) => new THREE.Vector3(u * CU - v * SU, y, u * SU + v * CU);
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);

export default {
  id: 'beaurepaire', name: 'Beaurepaire Centre',
  replaces: ['w22881690'],

  build({ kit, ground, b }) {
    const bd = b('w22881690'), base = bd.y0 - 0.9;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pick = (l) => l[Math.floor(rnd() * l.length)];

    const quad = (a, b2, c, d, color, n, surf = 0) => kit.quad(V(...a), V(...b2), V(...c), V(...d), color, surf, n);
    const box = (u, y, v, w, h, d, color, surf = 0) => { const [x, z] = xz(u, v); kit.box(x, y, z, w, h, d, color, { rot: ROT, surf }); };
    const flat = (u0, u1, v0, v1, y, color, surf = 0, n = UP) =>
      quad([u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1], color, n, surf);
    const bar = (a, c, t, color) => { const p = V(...a), q = V(...c); kit.beam([p.x, p.y, p.z], [q.x, q.y, q.z], t, color); };
    const wall = (u0, v0, u1, v1, y0, y1, color, opts) => kit.wall(xz(u0, v0), xz(u1, v1), y0, y1, color, opts);
    const gAt = (u, v) => ground(...xz(u, v));

    /**
     * A facade on a constant-v line (side = -1 north, +1 south) as open glazing framing, so the hall shows through:
     * mullions dividing each bay, transoms, and a reflective clerestory strip on top.
     */
    const glazing = (u0, u1, v, bays, y0, y1, transoms, panes, top = 0.75) => {
      const bw = (u1 - u0) / bays;
      for (let i = 0; i < bays; i++) for (let k = 1; k < panes; k++) {
        const u = u0 + bw * (i + k / panes);
        bar([u, y0, v], [u, y1, v], 0.08, FRAME);
      }
      for (const y of [y0 + 0.05, ...transoms, y1 - top]) bar([u0, y, v], [u1, y, v], 0.1, FRAME);
      for (const s of [-1, 1]) quad([u0, y1 - top, v + s * 0.02], [u1, y1 - top, v + s * 0.02], [u1, y1, v + s * 0.02], [u0, y1, v + s * 0.02],
        0x55606a, N(0, 0, s), SURF.glass);
      for (let i = 0; i < bays; i++) for (let k = 1; k < panes * 2; k++) {
        const u = u0 + bw * (i + k / (panes * 2));
        bar([u, y1 - top, v], [u, y1, v], 0.05, FRAME);
      }
    };

    /** White steel portal legs standing proud of the glass at each bay line, with a dark downpipe beside. */
    const columns = (u0, u1, v, side, bays, y0, y1) => {
      for (let i = 0; i <= bays; i++) {
        const u = u0 + (u1 - u0) * i / bays;
        box(u, y0, v + side * 0.27, 0.42, y1 - y0, 0.54, WHITE);
        box(u + 0.3, y0, v + side * 0.12, 0.12, y1 - y0 - 0.2, 0.12, DARK);
      }
    };

    /** Shallow gable roof over u0..u1 x v0..v1: white deck, timber-lined ceiling, dark fascia, solar panels. */
    const roof = (u0, u1, v0, v1, eave, rise, panels) => {
      const vm = (v0 + v1) / 2, o = 0.55, th = 0.32;
      for (const [ve, s] of [[v0 - o, -1], [v1 + o, 1]]) {
        const slope = N(0, vm - v0, s * rise);
        quad([u0, eave + th, ve], [u1, eave + th, ve], [u1, eave + th + rise, vm], [u0, eave + th + rise, vm], ROOF, slope);
        quad([u0, eave, ve], [u1, eave, ve], [u1, eave + rise, vm], [u0, eave + rise, vm], CEIL, DOWN);
        quad([u0, eave, ve], [u1, eave, ve], [u1, eave + th, ve], [u0, eave + th, ve], FASCIA, N(0, 0, s));
        for (const u of [u0, u1]) {
          const nu = N(u === u0 ? -1 : 1, 0, 0);
          quad([u, eave, ve], [u, eave + th, ve], [u, eave + th + rise, vm], [u, eave + rise, vm], WHITE, nu);
        }
        // panel rows
        const at = (f) => ({ v: ve + (vm - ve) * f, y: eave + th + rise * f + 0.06 });
        if (panels) for (const [f0, f1] of [[0.14, 0.46], [0.54, 0.86]]) {
          const a = at(f0), c = at(f1);
          for (let u = u0 + 1.6; u + 3.4 < u1 - 1; u += 3.8) quad([u, a.y, a.v], [u + 3.4, a.y, a.v], [u + 3.4, c.y, c.v], [u, c.y, c.v], PANEL, slope);
        }
      }
    };
    const gable = (u, side, v0, v1, eave, rise, color) =>
      kit.tri(V(u, eave, v0), V(u, eave, v1), V(u, eave + rise, (v0 + v1) / 2), color, SURF.brick, N(side, 0, 0));
    /** White portal outline around a brick end wall. */
    const endFrame = (u, side, v0, v1, y0, eave, rise) => {
      const x = u + side * 0.1, vm = (v0 + v1) / 2;
      for (const v of [v0, v1]) box(x, y0, v, 0.34, eave - y0, 0.45, WHITE);
      bar([x, eave - 0.14, v0], [x, eave + rise - 0.14, vm], 0.32, WHITE);
      bar([x, eave + rise - 0.14, vm], [x, eave - 0.14, v1], 0.32, WHITE);
    };

    // ====================================================================== pool hall (east)
    const PU = 31.1, VN = -17.6, VS = 0, FLOOR = 0.66, EAVE = 6.25, RISE = 0.55;
    // concrete plinth under the glass
    wall(0, VN, PU, VN, base, FLOOR, PLINTH, { surf: SURF.plain });
    wall(PU, VS, 0, VS, base, FLOOR, PLINTH, { surf: SURF.plain });
    for (const [v, s] of [[VN, -1], [VS, 1]]) box(PU / 2, FLOOR - 0.08, v + s * 0.06, PU, 0.14, 0.2, COPING);
    glazing(0, PU, VN + 0.04, 6, FLOOR, EAVE, [FLOOR + 1.05, FLOOR + 3.0], 3);
    glazing(0, PU, VS - 0.04, 6, FLOOR, EAVE, [FLOOR + 1.05, FLOOR + 3.0], 3);
    columns(0, PU, VN, -1, 6, base, EAVE + 0.1);
    columns(0, PU, VS, 1, 6, base, EAVE + 0.1);
    roof(0, PU + 0.3, VN, VS, EAVE, RISE, true);
    for (let i = 1; i < 6; i++) {                                 // white rafters seen from below
      const u = PU * i / 6;
      bar([u, EAVE - 0.12, VN], [u, EAVE + RISE - 0.16, VN / 2], 0.28, WHITE);
      bar([u, EAVE + RISE - 0.16, VN / 2], [u, EAVE - 0.12, VS], 0.28, WHITE);
    }
    // east end: cream brick with a glazed door at the north corner
    wall(PU, VN, PU, VS, base, EAVE, BRICK, { surf: SURF.brick, depth: 0.25, mullion: FRAME, openings: [
      { u: 0.6, w: 1.9, sill: FLOOR - base, h: 2.5 }, { u: 7, w: 5.5, sill: FLOOR - base + 3.9, h: 0.9 }] });
    gable(PU, 1, VN, VS, EAVE, RISE, BRICK);
    endFrame(PU, 1, VN, VS, base, EAVE, RISE);
    // inside: tiled deck, the pool, lane ropes, starting blocks
    flat(0, PU - 0.05, VN + 0.08, VS - 0.08, FLOOR, DECK);
    for (let u = 0.9; u < PU - 0.6; u += 1.7) for (let v = VN + 0.8; v < VS - 0.5; v += 1.5) {
      if (u > 2.5 && u < 28.6 && v > -15.3 && v < -2.3) continue;
      flat(u, u + 0.42, v, v + 0.42, FLOOR + 0.035, COPING);
    }
    const P0 = 3, P1 = 28, Q0 = -14.8, Q1 = -2.8, lane = (Q1 - Q0) / 6;
    flat(P0, P1, Q0, Q1, FLOOR + 0.05, WATER, SURF.lamp);
    for (const [u0, u1, v0, v1] of [[P0 - 0.3, P1 + 0.3, Q0 - 0.3, Q0], [P0 - 0.3, P1 + 0.3, Q1, Q1 + 0.3], [P0 - 0.3, P0, Q0, Q1], [P1, P1 + 0.3, Q0, Q1]])
      box((u0 + u1) / 2, FLOOR, (v0 + v1) / 2, u1 - u0, 0.14, v1 - v0, COPING);
    for (let i = 0; i < 6; i++) {
      const v = Q0 + lane * (i + 0.5);
      flat(P0 + 2, P1 - 2, v - 0.14, v + 0.14, FLOOR + 0.085, WATER_LINE);
      for (const u of [P0 + 2, P1 - 2]) flat(u - 0.14, u + 0.14, v - 0.55, v + 0.55, FLOOR + 0.095, WATER_LINE);
      box(P1 + 0.65, FLOOR, v, 0.55, 0.55, 0.55, WHITE);
      if (i) for (let u = P0, k = 0; u < P1 - 0.01; u += 2.5, k++)
        box(u + 1.25, FLOOR + 0.07, Q0 + lane * i, 2.5, 0.09, 0.11, k < 2 || k > 7 ? RED : k % 2 ? BLUE : COPING);
    }
    for (const u of [6, 12, 18, 24]) box(u, FLOOR, -1.1, 2.2, 0.45, 0.45, 0x7d8b80);   // benches

    // ====================================================================== middle block (tallest)
    const MU = -30.75, F1 = 3.45, TOP = 9.15, MR = 0.6, mb = (0 - MU) / 6;
    for (const [v, s] of [[VN, -1], [VS, 1]]) {
      const [a, c] = s < 0 ? [MU, 0] : [0, MU];
      const openings = [];
      for (let i = 0; i < 6; i++) {
        const u = i * mb + 0.55;
        const entrance = s > 0 && i === 5;                      // the Tin Alley doors, by the re-entrant corner
        if (entrance) openings.push({ u, w: mb - 1.1, sill: gAt(MU + 2.5, v + 0.5) - base + 0.02, h: 2.7 });
        else {
          openings.push({ u, w: mb - 1.1, sill: 1.6 - base, h: 1.15 });             // green-tinted strip under the frieze
          if (s > 0) openings.push({ u: u + 0.3, w: mb - 1.7, sill: -0.55 - base, h: 1.0 });
        }
      }
      wall(a, v, c, v, base, F1, BRICK, { surf: SURF.brick, depth: 0.22, glass: 0x4f625c, trim: BRICK_DARK, mullion: FRAME, openings });
      // mosaic frieze: a projecting band of small glass tiles, one panel per bay
      box(MU / 2, F1 - 0.62, v + s * 0.2, -MU, 1.12, 0.4, FASCIA);
      const face = v + s * 0.42;
      for (let i = 0; i < 6; i++) {
        const u0 = MU + i * mb + 0.3, cols = 14, cw = (mb - 0.6) / cols;
        for (let j = 0; j < 4; j++) for (let k = 0; k < cols;) {
          const span = Math.min(cols - k, 1 + Math.floor(rnd() * 2.2)), y = F1 - 0.55 + j * 0.245;
          quad([u0 + k * cw, y, face], [u0 + (k + span) * cw, y, face], [u0 + (k + span) * cw, y + 0.245, face], [u0 + k * cw, y + 0.245, face],
            pick(MOSAIC), N(0, 0, s));
          k += span;
        }
      }
      glazing(MU, 0, v - s * 0.02, 6, F1 + 0.5, TOP, [F1 + 1.55, F1 + 3.7], 3);
      columns(MU, 0, v + s * 0.12, s, 6, base, TOP + 0.1);
    }
    { // leaves and frames of the glazed entrance doors
      const y = gAt(MU + 2.5, 0.5), v = -0.14;
      for (let k = 0; k <= 4; k++) { const u = MU + 0.55 + (mb - 1.1) * k / 4; bar([u, y, v], [u, y + 2.7, v], k % 2 ? 0.05 : 0.1, FRAME); }
      bar([MU + 0.55, y + 2.15, v], [MU + mb - 0.55, y + 2.15, v], 0.08, FRAME);
    }
    // sun blades on the north glass
    for (const y of [F1 + 3.75, TOP - 0.05]) box(MU / 2, y, VN - 0.55, -MU, 0.09, 0.55, FRAME);
    flat(MU, 0, VN + 0.05, VS - 0.05, F1 + 0.5, 0x3d2c28);
    // end walls above the lower neighbours; the east one is also the pool hall's brick wall
    wall(0, VN, 0, VS, base, TOP, BRICK, { surf: SURF.brick, depth: 0.2, openings: [
      { u: 2, w: 1.3, sill: FLOOR - base, h: 2.3 }, { u: 8, w: 1.5, sill: FLOOR - base, h: 2.3 }, { u: 13.6, w: 1.3, sill: FLOOR - base, h: 2.3 },
      { u: 5, w: 7.5, sill: FLOOR - base + 3.8, h: 0.9 }] });
    wall(MU, VS, MU, VN, base, TOP, BRICK, { surf: SURF.brick });
    for (const [u, s] of [[0, 1], [MU, -1]]) { gable(u, s, VN, VS, TOP, MR, BRICK); endFrame(u, s, VN, VS, s > 0 ? EAVE + 0.3 : 5.6, TOP, MR); }
    roof(MU - 0.2, 0.2, VN, VS, TOP, MR, true);
    for (let i = 1; i < 6; i++) {
      const u = MU + mb * i;
      bar([u, TOP - 0.14, VN], [u, TOP + MR - 0.18, VN / 2], 0.3, WHITE);
      bar([u, TOP + MR - 0.18, VN / 2], [u, TOP - 0.14, VS], 0.3, WHITE);
    }
    // a roof flue, as on the skyline in the heritage photos
    { const [x, z] = xz(-24, -9); kit.cylinder(x, TOP + 0.8, z, 0.55, 1.2, 0x9d9c98, { seg: 8 }); kit.cylinder(x, TOP + 1.9, z, 0.75, 0.25, 0x9d9c98, { seg: 8 }); }

    // ---------- the curved core with the mural (abstract), and gym machines ----------
    {
      const cu = -5.5, cv = -9, ru = 2.4, rv = 3.9, y0 = F1 + 0.5, y1 = TOP - 0.1, SEG = 26, ROWS = 6;
      const pt = (i, y, o = 0) => { const a = (i / SEG) * Math.PI * 2; return [cu + Math.cos(a) * (ru + o), y, cv + Math.sin(a) * (rv + o)]; };
      const nrm = (i) => { const a = (i / SEG) * Math.PI * 2; return N(Math.cos(a) / ru, 0, Math.sin(a) / rv).normalize(); };
      const ys = Array.from({ length: SEG }, () => Array.from({ length: ROWS + 1 }, (_, j) => y0 + (y1 - y0) * (j + (j && j < ROWS ? rnd() - 0.5 : 0)) / ROWS));
      for (let i = 0; i < SEG; i++) for (let j = 0; j < ROWS; j++) {
        const k = (i + 1) % SEG, a = V(...pt(i, ys[i][j])), c = V(...pt(i + 1, ys[k][j])), d = V(...pt(i + 1, ys[k][j + 1])), e = V(...pt(i, ys[i][j + 1])), n = nrm(i + 0.5);
        const flip = rnd() < 0.5;
        kit.tri(a, c, flip ? d : e, pick(MURAL), SURF.lamp, n);
        kit.tri(flip ? a : c, d, e, pick(MURAL), SURF.lamp, n);
      }
      for (let m = 0; m < 9; m++) {                               // sun / ball shapes
        const i = m * 2.9 + rnd(), y = y0 + 0.8 + rnd() * (y1 - y0 - 1.6), r = 0.35 + rnd() * 0.4;
        for (const [rr, o, col] of [[r, 0.07, pick(MURAL)], [r * 0.55, 0.11, pick(MURAL)]]) {
          const ring = Array.from({ length: 10 }, (_, q) => V(...pt(i + Math.cos(q / 10 * Math.PI * 2) * rr * 1.3, y + Math.sin(q / 10 * Math.PI * 2) * rr, o)));
          for (let q = 1; q < 9; q++) kit.tri(ring[0], ring[q], ring[q + 1], col, SURF.lamp, nrm(i));
        }
      }
      for (const v of [VS - 1.7, VN + 1.7]) for (let u = MU + 2; u < -10; u += 1.9) {    // treadmills along the glass
        box(u, y0, v, 0.8, 0.3, 1.8, DARK); box(u, y0 + 0.3, v + Math.sign(v - cv) * 0.75, 0.7, 1.1, 0.14, 0x55545a);
      }
    }

    // ---------- pebble-faced service pods on the north side ----------
    for (let i = 0; i < 4; i++) {
      const u = MU + mb * (i + 0.5) + 0.2, w = 3.5, d = 2.1, v = VN - d / 2, y1 = gAt(u, VN - d) + 2.9;
      box(u, base, v, w, y1 - base, d, PEBBLE);
      box(u, y1, v, w + 0.2, 0.16, d + 0.2, FASCIA);
      for (let k = 0; k < 110; k++) {
        const pu = u - w / 2 + 0.1 + rnd() * (w - 0.35), y = y1 - 0.2 - rnd() * 2.8, f = VN - d - 0.035, s = 0.08 + rnd() * 0.12;
        quad([pu, y, f], [pu + s * 1.4, y, f], [pu + s * 1.2, y + s, f], [pu + s * 0.2, y + s, f], pick([0xded8ca, 0x857c70, 0xa08f76, 0xd6ccb8, 0x6f6a66]), N(0, 0, -1));
      }
    }

    // ---------- outside stair up to the trophy hall, north side by the pool hall ----------
    const stairRing = [];
    {
      const v = VN - 1.75, foot = 9.5, head = 1.2, y0 = gAt(foot, v), y1 = F1 + 0.5, n = 20;
      for (let i = 0; i < n; i++) {
        const u = foot - (foot - head) * (i + 0.5) / n, y = y0 + (y1 - y0) * (i + 1) / n;
        box(u, y - 0.12, v, (foot - head) / n + 0.05, 0.12, 1.5, 0x8d857a);
      }
      for (const s of [-0.76, 0.76]) {
        bar([foot, y0, v + s], [head, y1 - 0.15, v + s], 0.26, WHITE);
        bar([foot, y0 + 1.05, v + s], [head, y1 + 1.0, v + s], 0.09, WHITE);
        for (let i = 0; i <= 6; i++) { const t = i / 6, u = foot + (head - foot) * t, y = y0 + (y1 - y0) * t; bar([u, y, v + s], [u, y + 1.05, v + s], 0.07, WHITE); }
      }
      box(-0.5, y1 - 0.2, v + 0.15, 3.4, 0.2, 1.9, WHITE);
      bar([-2.2, y1 + 1, v - 0.76], [1.2, y1 + 1, v - 0.76], 0.09, WHITE);
      bar([-2.2, y1 + 1, v - 0.76], [-2.2, y1 + 1, VN], 0.09, WHITE);
      for (const u of [-2.1, 1]) bar([u, gAt(u, v), v - 0.6], [u, y1 + 1, v - 0.6], 0.14, WHITE);
      box(-1.1, y1, VN - 0.05, 1.2, 2.2, 0.12, DARK);
      stairRing.push(xz(-2.3, VN - 2.6), xz(foot - 0.3, VN - 2.6), xz(foot - 0.3, VN - 0.4), xz(-2.3, VN - 0.4));
    }

    // ====================================================================== west wing (entrance, offices)
    const W0 = -61.5, W1 = MU, WN = -14.4, WS = 8.95, WT = 5.6;
    const faces = [[W0, WN, W1, WN], [W1, VS, W1, WS], [W1, WS, W0, WS], [W0, WS, W0, WN]];
    for (const [u0, v0, u1, v1] of faces) {
      const L = Math.hypot(u1 - u0, v1 - v0), bays = Math.max(1, Math.round(L / 5)), w = L / bays, north = v0 === WN && v1 === WN;
      const at = (s) => [u0 + (u1 - u0) * s / L, v0 + (v1 - v0) * s / L];
      const openings = [], doorBay = north ? bays - 1 : v0 === WS ? 1 : -1;
      for (let i = 0; i < bays; i++) {
        openings.push({ u: i * w + 0.35, w: w - 0.7, sill: 3.1 - base, h: 1.9 });
        const g = Math.max(gAt(...at(i * w + 1)), gAt(...at(i * w + w - 1)));
        if (i === doorBay) openings.push({ u: i * w + 0.5, w: north ? w - 1 : 1.3, sill: g - base + 0.02, h: 2.45 });
        else if (i % 3 !== 2) openings.push({ u: i * w + 0.9, w: w - 1.8, sill: g - base + 1.0, h: 1.05 });
      }
      wall(u0, v0, u1, v1, base, WT, BRICK, { surf: SURF.brick, depth: 0.28, glass: 0x565d60, mullion: WHITE, openings });
      // white frames and sun screens at the upper windows
      const ou = (v1 - v0) / L, ov = -(u1 - u0) / L;              // outward normal in (u, v)
      for (let i = 0; i <= bays; i++) { const [u, v] = at(i * w); box(u + ou * 0.08, 2.9, v + ov * 0.08, 0.26, WT - 2.9, 0.26, WHITE); }
      for (const y of [2.9, 5.0]) bar([u0 + ou * 0.1, y, v0 + ov * 0.1], [u1 + ou * 0.1, y, v1 + ov * 0.1], 0.2, WHITE);
      for (let i = 0; i < bays; i++) for (let k = 1; k < 5; k++) {
        const [u, v] = at(i * w + 0.35 + (w - 0.7) * k / 5);
        bar([u + ou * 0.03, 3.1, v + ov * 0.03], [u + ou * 0.03, 5.0, v + ov * 0.03], 0.05, FRAME);
      }
    }
    flat(W0, W1, WN, VS, WT + 0.05, ROOF); flat(W0, W1, VS, WS, WT + 0.05, ROOF);
    for (const [u0, v0, u1, v1] of faces) bar([u0, WT + 0.15, v0], [u1, WT + 0.15, v1], 0.42, FASCIA);
    for (let u = W0 + 2; u < W1 - 5; u += 4.6) for (const v of [-9.6, -2.4, 4.6]) quad([u, WT + 0.12, v - 2.4], [u + 3.9, WT + 0.12, v - 2.4], [u + 3.9, WT + 0.42, v + 2], [u, WT + 0.42, v + 2], PANEL, UP);

    // entrance canopies: north (oval side) and south (Tin Alley), thin slabs on slim posts
    const canopy = (u0, u1, v0, v1, postV) => {
      const y = Math.max(gAt(u0, postV), gAt(u1, postV)) + 2.75;
      box((u0 + u1) / 2, y, (v0 + v1) / 2, u1 - u0, 0.24, v1 - v0, FASCIA);
      flat(u0, u1, v0, v1, y - 0.02, CEIL, 0, DOWN);
      for (const u of [u0 + 0.25, u1 - 0.25]) box(u, gAt(u, postV) - 0.2, postV, 0.12, y - gAt(u, postV) + 0.2, 0.12, DARK);
    };
    canopy(W1 - 10, W1 - 0.2, WN - 2.2, WN, WN - 2.0);
    canopy(MU + 0.2, MU + 5.6, VS, VS + 2.3, VS + 2.1);
    box(W1 + 0.04, 1.3, 4.7, 0.08, 0.7, 2.4, 0x17365f);           // MU Sport sign by the door
    box(W1 + 0.09, 1.52, 4.7, 0.03, 0.24, 1.8, WHITE);
    { const u = -38, y = gAt(u, WS + 0.3); box(u, y + 0.6, WS + 0.14, 1.4, 1.1, 0.28, 0xb0241c); }   // fire hose cupboard

    // ====================================================================== far-west annex (plain, not heritage)
    {
      const ring = [[-81.4, -19.1], [-71.1, -19.1], [-71.1, -14.5], [W0, -14.4], [W0, -7.8], [-70.9, -7.8], [-70.9, -3.9], [-81.4, -3.9]];
      const top = bd.y + 3.7;
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length];
        if (p[0] === W0 && q[0] === W0) return;                    // shared with the west wing
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        wall(p[0], p[1], q[0], q[1], base, top, BRICK_DARK, { surf: SURF.brick, depth: 0.2, openings: L > 8 ? [{ u: L / 2 - 1.5, w: 3, sill: top - base - 1.7, h: 0.9 }] : [] });
      });
      kit.flat(ring.map(([u, v]) => xz(u, v)), top, 0x4a4446);
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; bar([p[0], top, p[1]], [q[0], top, q[1]], 0.3, FASCIA); });
    }

    // ---------- colliders: the building outline, the pods and the stair ----------
    const pods = Array.from({ length: 4 }, (_, i) => {
      const u = MU + mb * (i + 0.5) + 0.2;
      return [xz(u - 1.75, VN - 2.1), xz(u + 1.75, VN - 2.1), xz(u + 1.75, VN), xz(u - 1.75, VN)];
    });
    return { colliders: [bd.r, ...pods, stairRing] };
  },
};
