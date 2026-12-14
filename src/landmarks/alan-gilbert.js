// Alan Gilbert Building 104 (OSM w22870778), 161 Barry Street at Grattan Street, about 2001, with the Victorian
// terrace that stands in front of its east face (OSM "Building 251", w1282341044).
// North: a curved glass curtain wall that leans back to a pointed prow, over a two-storey base of granite piers,
// aluminium louvres and a hexagon-screened frontage. East: a silver grid of double-height bays, a set-back top
// with the university crest, and a tall dark granite portal on the corner.
// Local frame: a = metres west of the north-east corner along Grattan Street, s = metres south of the north face.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const C = {
  alum: 0xb9bdc1, alumDark: 0x9a9fa5, white: 0xe6e8e8, pane: 0x263b4f, glass: 0x35424f, dark: 0x2c3036,
  granite: 0x66656b, graniteDark: 0x48474d, louvre: 0xbcbfc0, tile: 0x35333a, gold: 0xc7a75c, black: 0x34343a,
  roof: 0x3b3a40, blue: 0x1f3f7a, hedge: 0x55602f, planter: 0x2f2e33,
  render: 0xc3b59b, renderDark: 0xa2927a, lace: 0xd9cfb8, iron: 0x4b403a, frieze: 0x7d3a2e, tin: 0x76747a,
};
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = v3(0, 1, 0), DOWN = v3(0, -1, 0);

export default {
  id: 'alan-gilbert', name: 'Alan Gilbert Building',
  replaces: ['w22870778', 'w1282341044'],
  build({ kit, ground, b }) {
    const bd = b('w22870778'), terr = b('w1282341044');
    const low = bd.y0 - 0.8;
    const O = bd.r[2];                                             // north-east corner
    const len = Math.hypot(bd.r[1][0] - O[0], bd.r[1][1] - O[1]);
    const A = [(bd.r[1][0] - O[0]) / len, (bd.r[1][1] - O[1]) / len];   // west
    const S = [A[1], -A[0]];                                       // south
    const Av = v3(A[0], 0, A[1]), Sv = v3(S[0], 0, S[1]);
    const E = Av.clone().negate(), W = Av, N = Sv.clone().negate(), So = Sv;
    const xz = (a, s) => [O[0] + A[0] * a + S[0] * s, O[1] + A[1] * a + S[1] * s];
    const Y = -0.5;                                                // pavement at the corner
    const pt = (a, s, h) => { const [x, z] = xz(a, s); return v3(x, Y + h, z); };
    const gh = (a, s) => ground(...xz(a, s)) - Y;                   // ground, relative to Y
    const ring = (a0, a1, s0, s1) => [xz(a0, s0), xz(a1, s0), xz(a1, s1), xz(a0, s1)];
    // box in local coordinates; h0 = null means "down into the ground"
    const box = (a0, a1, s0, s1, h0, h1, col, surf = 0) =>
      kit.prism(ring(a0, a1, s0, s1), h0 === null ? low : Y + h0, Y + h1, col, { surf });
    // planes: east/west face at a given a (u = s), north/south face at a given s (u = a)
    const eq = (a, s0, s1, h0, h1, col, surf = 0, n = E) => kit.quad(pt(a, s0, h0), pt(a, s1, h0), pt(a, s1, h1), pt(a, s0, h1), col, surf, n);
    const nq = (s, a0, a1, h0, h1, col, surf = 0, n = N) => kit.quad(pt(a0, s, h0), pt(a1, s, h0), pt(a1, s, h1), pt(a0, s, h1), col, surf, n);
    const flatq = (a0, a1, s0, s1, h, col, n = UP, surf = 0) => kit.quad(pt(a0, s0, h), pt(a1, s0, h), pt(a1, s1, h), pt(a0, s1, h), col, surf, n);
    const beam = (p, q, t, col) => kit.beam(p.toArray(), q.toArray(), t, col);

    // =================== the glass "sail" along Grattan Street ===================
    // Section (s, h): up the leaning north face to the apex, then back down to the south.
    const FRONT = [[0, 11], [0, 19.5], [0.7, 25], [1.6, 29], [2.9, 33], [4.7, 37], [6.4, 40.7]];
    const BACK = [[15.5, 35.8], [17.5, 28.2]];
    // lengthwise pieces: [a0, a1, height factor, set-back]; the second one is the dark vertical slot
    const PIECES = [[0, 25, 1, 0], [25, 29.5, 0.9, 2.2], [29.5, 49, 0.96, 0.25], [49, len, 0.91, 0]];
    const scaled = (h, k) => (h > 19.5 ? 19.5 + (h - 19.5) * k : h);
    const tone = (h) => (h < 19.5 ? 0x2b4560 : h < 29 ? 0x35587a : h < 37 ? 0x41688e : 0x4f789c);
    for (const [a0, a1, k, off] of PIECES) {
      const slot = off > 1;
      const sec = [...FRONT, ...BACK].map(([s, h]) => [s + (h < 37 || s < 10 ? off : 0), scaled(h, k)]);
      const cols = Math.max(1, Math.round((a1 - a0) / 1.55)), cw = (a1 - a0) / cols;
      for (let i = 0; i < sec.length - 1; i++) {
        const [s0, h0] = sec[i], [s1, h1] = sec[i + 1];
        const n = Sv.clone().multiplyScalar(-(h1 - h0)).addScaledVector(UP, s1 - s0).normalize();
        const at = (a, t, out = 0) => pt(a, s0 + (s1 - s0) * t, h0 + (h1 - h0) * t).addScaledVector(n, out);
        kit.quad(at(a0, 0), at(a1, 0), at(a1, 1), at(a0, 1), slot ? 0x22303e : tone((h0 + h1) / 2), SURF.plain, n);
        const rows = Math.max(1, Math.round(Math.hypot(s1 - s0, h1 - h0) / 1.8));
        // a scatter of panes catching the sky (and lit at night)
        for (let c = 0; c < cols; c++)
          for (let r = 0; r < rows; r++)
            if ((c * 7 + r * 11 + i * 5) % 9 === 0)
              kit.quad(at(a0 + c * cw, r / rows, 0.03), at(a0 + (c + 1) * cw, r / rows, 0.03),
                at(a0 + (c + 1) * cw, (r + 1) / rows, 0.03), at(a0 + c * cw, (r + 1) / rows, 0.03), C.glass, SURF.glass, n);
        for (let c = 0; c <= cols; c++) {                                   // glazing bars
          const a = a0 + c * cw, w = c % 4 === 0 ? 0.09 : 0.035;
          if (!slot || c === 0 || c === cols)
            kit.quad(at(a - w, 0, 0.07), at(a + w, 0, 0.07), at(a + w, 1, 0.07), at(a - w, 1, 0.07), C.white, SURF.plain, n);
        }
        for (let r = 0; r < rows; r++) {
          const t = r / rows, d = (r === 0 ? 0.14 : 0.055) / Math.hypot(s1 - s0, h1 - h0);
          kit.quad(at(a0, t, 0.09), at(a1, t, 0.09), at(a1, t + d, 0.09), at(a0, t + d, 0.09), C.white, SURF.plain, n);
        }
      }
      beam(pt(a0, sec[6][0], sec[6][1]), pt(a1, sec[6][0], sec[6][1]), 0.35, C.white);   // the crest of the prow
      // the sill at the foot of the glass, and the back of the sail where it rises over the roof
      nq(off - 0.12, a0, a1, 10.65, 11.15, C.alum);
      flatq(a0, a1, off - 0.12, off + 0.02, 11.15, C.alum);
      nq(17.5, a0, a1, 20.6, scaled(28.2, k), 0x2b4560, 0, So);
    }
    // a glazed wall in the (s, h) plane at distance a: any outline, with its bars clipped to it
    const glassShape = (a, sec, n, col, bars = true) => {
      for (const t of THREE.ShapeUtils.triangulateShape(sec.map(([s, h]) => new THREE.Vector2(s, h)), []))
        kit.tri(...t.map((i) => pt(a, sec[i][0], sec[i][1])), col, SURF.plain, n);
      if (!bars) return;
      const out = a + (n === E ? -0.06 : 0.06);
      for (const axis of [0, 1]) {                                          // 0: upright bars, 1: level bars
        const vals = sec.map((q) => q[axis]), step = axis ? 1.8 : 1.55;
        for (let c = Math.min(...vals) + step; c < Math.max(...vals) - 0.2; c += step) {
          const cuts = [];
          sec.forEach((p, i) => {
            const q = sec[(i + 1) % sec.length];
            if ((p[axis] > c) !== (q[axis] > c)) cuts.push(p[1 - axis] + (q[1 - axis] - p[1 - axis]) * (c - p[axis]) / (q[axis] - p[axis]));
          });
          cuts.sort((x, y) => x - y);
          for (let i = 0; i + 1 < cuts.length; i += 2) {
            if (axis) kit.quad(pt(out, cuts[i], c), pt(out, cuts[i + 1], c), pt(out, cuts[i + 1], c + 0.08), pt(out, cuts[i], c + 0.08), C.white, 0, n);
            else kit.quad(pt(out, c - 0.04, cuts[i]), pt(out, c + 0.04, cuts[i]), pt(out, c + 0.04, cuts[i + 1]), pt(out, c - 0.04, cuts[i + 1]), C.white, 0, n);
          }
        }
      }
      sec.forEach((p, i) => { const q = sec[(i + 1) % sec.length]; beam(pt(out, p[0], p[1]), pt(out, q[0], q[1]), 0.24, C.white); });
    };
    const capOf = (k) => [[0, 11], ...FRONT.slice(1), ...BACK, [8, 25], [8, 11]].map(([s, h]) => [s, scaled(h, k)]);
    glassShape(0, capOf(1), E, 0x375a7c);                              // the prow, seen from University Square
    glassShape(len, capOf(0.91), W, 0x375a7c);
    for (const [a, k, n] of [[25, 1, W], [29.5, 0.96, E]])             // cheeks of the slot
      glassShape(a, [...FRONT, [9, 39], [9, 11]].map(([s, h]) => [s, scaled(h, k)]), n, 0x22303e, false);
    // underside of the prow where it oversails the grid, and its south return
    flatq(0, len, 0, 8, 11, C.graniteDark, DOWN);
    kit.quad(pt(0, 8, 25), pt(0, 17.5, 28.2), pt(10.4, 17.5, 28.2), pt(10.4, 8, 25), 0x2b4560, SURF.plain, DOWN.clone().addScaledVector(Sv, 0.3));
    for (const a of [2.6, 5.2, 7.8]) beam(pt(a, 8, 24.95), pt(a, 17.5, 28.15), 0.08, C.white);
    nq(8, 0, 10.4, 11, 25, 0x2b4560, 0, So);
    for (const h of [14.6, 18.2, 21.8]) nq(8.05, 0, 10.4, h, h + 0.12, C.white, 0, So);
    for (const a of [2.6, 5.2, 7.8]) nq(8.05, a, a + 0.07, 11, 25, C.white, 0, So);

    // =================== east face: the grid of double-height bays ===================
    const GA = 10, S0 = 8, S1 = 37, bays = 4, bw = (S1 - S0) / bays;
    eq(GA + 0.55, S0, S1, -2.5, 20.6, C.pane);
    for (let i = 0; i <= bays; i++) {
      const s = S0 + i * bw;
      box(GA, GA + 0.55, Math.max(S0, s - 0.35), Math.min(S1, s + 0.35), null, 20.6, C.alum);
    }
    for (const h of [4.2, 12.4, 20.6]) box(GA - 0.08, GA + 0.55, S0, S1, h - 0.7, h, C.alum);
    for (let i = 0; i < bays; i++) {
      const s0 = S0 + i * bw + 0.35, s1 = s0 + bw - 0.7;
      for (const [h0, h1] of [[4.2, 11.7], [12.4, 19.9]]) {
        const mid = (h0 + h1) / 2;
        eq(GA + 0.45, s0, s1, mid - 0.3, mid + 0.15, C.dark);                  // floor slab behind the glass
        for (let k = 1; k < 4; k++) eq(GA + 0.4, s0 + (s1 - s0) * k / 4 - 0.06, s0 + (s1 - s0) * k / 4 + 0.06, h0, h1, C.dark);
        for (const h of [h0 + 2.4, mid + 2.45]) eq(GA + 0.42, s0, s1, h, h + 0.09, C.alumDark);
        for (let k = 0; k < 4; k++) if ((i + k + (h0 > 10 ? 1 : 0)) % 3 === 0)    // pale blinds
          eq(GA + 0.5, s0 + (s1 - s0) * k / 4 + 0.1, s0 + (s1 - s0) * (k + 1) / 4 - 0.1, h0 + 0.1, h0 + 2.35, 0x7e98a2);
        for (let k = 0; k < 4; k++) if ((i * 3 + k) % 4 === 1)                   // panes catching the sky
          eq(GA + 0.5, s0 + (s1 - s0) * k / 4 + 0.08, s0 + (s1 - s0) * (k + 1) / 4 - 0.08, mid + 0.25, h1 - 0.05, C.glass, SURF.glass);
      }
    }
    // roof terrace: balustrade and the fin walls standing on the grid
    eq(GA + 0.12, S0 + 8, S1, 20.6, 21.7, 0x6d7f8a, SURF.glass);
    eq(GA + 0.08, S0 + 8, S1, 21.7, 21.78, C.white);
    for (let i = 2; i <= bays; i++) {
      const s = Math.min(S0 + i * bw, S1 - 0.15);
      const p = [pt(GA, s - 0.13, 20.6), pt(GA, s - 0.13, 22.4), pt(13.5, s - 0.13, 24.2), pt(13.5, s - 0.13, 20.6)];
      const q = [pt(GA, s + 0.13, 20.6), pt(GA, s + 0.13, 22.4), pt(13.5, s + 0.13, 24.2), pt(13.5, s + 0.13, 20.6)];
      kit.quad(...p, C.alum, 0, N); kit.quad(...q, C.alum, 0, So);
      kit.quad(p[0], p[1], q[1], q[0], C.alum, 0, E); kit.quad(p[1], p[2], q[2], q[1], C.alum, 0, UP);
    }
    flatq(GA, 13.5, S0, S1, 20.65, C.roof);

    // set-back top: glass, then the pale crest wall at the south end
    const TA = 13.5, H2 = 31;
    eq(TA, S0, 17.5, 20.6, 28.2, C.pane);
    eq(TA, 17.5, 26.6, 20.6, H2 - 0.6, C.pane);
    for (let s = S0 + 1.8; s < 26.6; s += 1.85) eq(TA - 0.04, s, s + 0.11, 20.6, s < 17.5 ? 28.2 : H2 - 0.6, C.alumDark);
    for (const h of [23.2, 24.9, 27.4]) eq(TA - 0.06, S0, 26.6, h, h + (h === 24.9 ? 0.4 : 0.1), h === 24.9 ? C.dark : C.alumDark);
    box(TA - 0.7, TA + 0.2, 17.5, 21.9, H2 - 0.7, H2 - 0.3, C.alum);
    box(TA - 0.7, TA + 0.2, 22.2, 26.6, H2 - 0.7, H2 - 0.3, C.alum);
    box(TA - 0.25, TA + 1, 26.6, S1, 20.6, H2, C.alum);
    for (let h = 22; h < H2 - 0.5; h += 1.45) eq(TA - 0.28, 26.6, S1, h, h + 0.035, C.alumDark);
    for (let s = 28; s < S1 - 0.5; s += 1.5) eq(TA - 0.28, s, s + 0.035, 20.6, H2, C.alumDark);
    {   // crest and name
      const c = 31.8, f = TA - 0.34;
      const shield = [[-1.1, 30], [1.1, 30], [1.1, 28.2], [0.65, 27.3], [0, 26.9], [-0.65, 27.3], [-1.1, 28.2]];
      for (let i = 1; i < shield.length - 1; i++)
        kit.tri(...[shield[0], shield[i], shield[i + 1]].map(([s, h]) => pt(f, c + s, h)), C.graniteDark, 0, E);
      eq(f - 0.03, c - 0.16, c + 0.16, 27.8, 29.6, C.white);
      for (const k of [-1, 1]) kit.tri(pt(f - 0.03, c, 29), pt(f - 0.03, c + k * 0.9, 29.8), pt(f - 0.03, c + k * 0.55, 28.4), C.white, 0, E);
      const words = (s0, h, text, size) => { let s = s0; for (const ch of text) { if (ch !== ' ') eq(f, s, s + size * 0.56, h, h + size, C.graniteDark); s += size * (ch === ' ' ? 0.55 : 0.74); } };
      eq(f, c - 1.35, c + 1.35, 26.55, 26.75, C.graniteDark);
      words(c - 2.4, 25.75, 'THE UNIVERSITY OF', 0.39);
      words(c - 2.55, 24.8, 'MELBOURNE', 0.74);
    }
    // roofs, plant and the flat white canopy
    flatq(TA, len, 17.5, S1, H2 - 0.3, C.roof);
    flatq(10.4, len, 8, 17.5, 20.7, C.roof);
    box(15, 32, 16.5, 25.5, H2 - 0.3, 35.2, C.roof);
    box(14, 24, 27, 33.5, H2 + 0.5, H2 + 1.1, C.white);
    box(16, 22, 28.5, 32, H2 - 0.3, H2 + 0.5, C.roof);
    box(40, 62, 21, 33, H2 - 0.3, H2 + 2.6, C.alumDark);
    nq(17.5, TA, len, 20.6, H2 - 0.3, C.alumDark, 0, N);

    // =================== south and west sides ===================
    const sideWall = (p, q, h) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor((L - 0.6) / 3.6), openings = [];
      for (let i = 0; i < n; i++)
        for (let k = 0; k < Math.floor(h / 4.1); k++)
          openings.push({ u: (L - n * 3.6) / 2 + i * 3.6 + 0.35, w: 2.9, sill: Y - low + 1.1 + k * 4.1, h: 2.1 });
      kit.wall(p, q, low, Y + h, C.alum, { openings, depth: 0.2, glass: C.glass, trim: C.dark, surf: SURF.plain });
    };
    sideWall(xz(GA, S1), xz(12, 40), H2);
    sideWall(xz(12, 40), xz(len + 3, 40), H2);
    sideWall(xz(len + 3, 40), xz(len + 3, 23), H2);
    sideWall(xz(len + 3, 23), xz(len, 23), H2);
    sideWall(xz(len, 23), xz(len, 0.9), 11);
    flatq(len, len + 3, 23, 40, H2 - 0.3, C.roof);
    eq(len, 17.5, 23, 11, H2, C.alum, 0, W);

    // =================== ground floor along Grattan Street ===================
    const G = 1.0;                                                  // set back under the glass
    nq(G + 0.3, 7, len, low - Y, 11, C.dark);
    const glazing = (a0, a1, h0, h1, step, s = G + 0.22) => {
      nq(s, a0, a1, h0, h1, C.glass, SURF.glass);
      for (let a = a0; a <= a1 + 0.01; a += step) nq(s - 0.05, Math.max(a0, a - 0.04), Math.min(a1, a + 0.04), h0, h1, C.alum);
    };
    const pier = (a) => { box(a - 0.38, a + 0.38, 0.1, G + 0.35, null, 11, C.granite); };
    // louvred stretch: glass behind, long aluminium blades from first-floor level up
    glazing(7.4, 29.6, 0.1, 10.6, 1.85);
    for (let h = 3.7; h < 10.3; h += 0.42) {
      nq(0.28, 7.6, 29.4, h, h + 0.12, C.louvre);
      flatq(7.6, 29.4, 0.28, 0.55, h + 0.12, C.louvre);
    }
    for (let a = 7.6; a <= 29.5; a += 3.65) box(a - 0.05, a + 0.05, 0.3, 0.6, 3.6, 10.6, C.alumDark);
    for (const a of [7.4, 14.8, 22.2, 29.8, 37.4]) pier(a);
    // doors
    glazing(30.2, 37, 0.1, 10.6, 1.13);
    box(30.2, 37, 0.45, G + 0.2, 3.4, 3.75, C.alum);
    for (const a of [31.9, 33.6, 35.3]) nq(G + 0.12, a - 0.09, a + 0.09, 0.1, 3.4, C.dark);
    // shop frontage: black tiled plinth, hexagon screens in white, gold and black, glass above
    for (const [a0, a1] of [[37.8, 47.4], [48.2, 57.8], [58.6, len - 0.4]]) {
      const top = 1.45;
      box(a0, a1, 0.55, G + 0.25, null, top, C.tile);
      for (let a = a0 + 0.4; a < a1; a += 0.4) nq(0.53, a, a + 0.02, gh(a, 0.3), top, C.graniteDark);
      for (const h of [0.65, 1.05]) nq(0.52, a0, a1, h, h + 0.02, C.graniteDark);
      glazing(a0, a1, top, 10.6, 1.9);
      const r = 0.43, dx = r * Math.sqrt(3), rows = 7;
      for (let j = 0; j < rows; j++)
        for (let i = 0; a0 + (j % 2) * dx / 2 + i * dx + dx <= a1; i++) {
          const ca = a0 + (j % 2) * dx / 2 + i * dx + dx / 2, ch = top + r + j * r * 1.5;
          const t = (i * 7 + j * 13 + Math.round(a0)) % 11;
          const col = t < 4 ? C.white : t < 7 ? C.gold : t === 7 ? C.black : null;
          if (col === null) continue;
          const v = (k) => pt(ca + Math.sin(k * Math.PI / 3) * r * 0.9, G + 0.06, ch + Math.cos(k * Math.PI / 3) * r * 0.9);
          for (let k = 1; k < 5; k++) kit.tri(v(0), v(k), v(k + 1), col, 0, N);
        }
      nq(G - 0.02, a0 + 0.6, a0 + 1.7, 2.1, 2.55, C.blue);
      box(a0, a1, 0.5, G + 0.2, 6.3, 6.6, C.graniteDark);
    }
    for (const a of [48, 58.2, len - 0.3]) pier(a);
    nq(0.9, 7, len, 10.4, 11, C.graniteDark);

    // =================== the corner portal ===================
    const PH = 11.3;
    box(-0.7, 0.5, 6.1, 7.25, null, PH, C.granite);                 // east posts
    box(-0.7, 0.5, -0.45, 0.75, null, PH, C.granite);               // the corner post
    box(5.9, 7.1, -0.45, 0.75, null, PH, C.granite);                // north post
    box(-0.7, 0.5, 0.75, 6.1, PH - 1.15, PH, C.granite);
    box(0.5, 5.9, -0.45, 0.75, PH - 1.15, PH, C.granite);
    for (const h of [2.4, 4.8, 7.2, 9.6]) {                          // stone joints
      for (const [s0, s1] of [[-0.45, 0.75], [6.1, 7.25]]) eq(-0.73, s0, s1, h, h + 0.035, C.graniteDark);
      for (const [a0, a1] of [[-0.7, 0.5], [5.9, 7.1]]) nq(-0.48, a0, a1, h, h + 0.035, C.graniteDark);
    }
    eq(1.6, 0.9, 7.2, -1, 11, C.glass, SURF.glass);
    nq(1.6, 0.9, 7, -1, 11, C.glass, SURF.glass);
    for (const s of [0.95, 2.2, 3.45, 4.7, 5.95]) eq(1.55, s, s + 0.07, 0, 10.2, C.alum);
    for (const a of [1.6, 3.0, 4.4, 5.8]) nq(1.55, a, a + 0.07, 0, 10.2, C.alum);
    for (const h of [3.1, 5.7, 8.2]) { eq(1.53, 0.9, 7.2, h, h + (h === 5.7 ? 0.35 : 0.08), C.alum); nq(1.53, 0.9, 7, h, h + (h === 5.7 ? 0.35 : 0.08), C.alum); }
    box(0.05, 0.25, 3.3, 3.5, null, 10.2, C.white);                 // slender steel column and tie
    box(-0.05, 0.15, 0.75, 6.1, 5.75, 5.95, C.white);
    box(3.3, 3.5, 0.05, 0.25, null, 10.2, C.white);
    flatq(0, 7, 0, 7.2, PH - 0.05, C.roof);

    // =================== Barry Street entrance, "161" ===================
    const EA = 3.2;
    box(EA + 1.6, GA, 7.25, 13.9, null, 11, C.dark);                 // lobby block, its doors set back
    eq(EA + 1.55, 7.6, 13.5, -1.6, 3.2, C.glass, SURF.glass);
    for (const s of [8.6, 9.9, 11.2, 12.5]) eq(EA + 1.5, s, s + 0.08, -1.4, 3.2, C.alum);
    eq(EA + 1.45, 9.95, 11.15, -1.2, 2.3, C.glass, SURF.lamp);
    box(EA - 0.2, EA + 1.6, 7.25, 13.9, 3.2, 4.0, C.white);          // address band
    for (let s = 8.1, i = 0; i < 15; i++, s += 0.34) if (i !== 3 && i !== 9) eq(EA - 0.23, s, s + 0.23, 3.42, 3.8, C.graniteDark);
    box(EA, EA + 1.6, 7.25, 13.9, 4.0, 4.6, C.alumDark);
    eq(EA + 0.2, 7.6, 13.5, 4.6, 9.4, 0x5d6e78, SURF.glass);
    for (let k = 0; k <= 4; k++) { const s = 7.6 + k * 1.475; eq(EA + 0.14, s - 0.05, s + 0.05, 4.6, 9.4, C.white); }
    for (const h of [4.6, 6.2, 7.8, 9.35]) eq(EA + 0.12, 7.6, 13.5, h, h + 0.08, C.white);
    box(EA, EA + 1.6, 7.25, 13.9, 9.4, 11, C.granite);
    box(EA, EA + 1.6, 13.35, 13.9, null, 11, C.granite);
    flatq(EA, GA, 7.25, 13.9, 11.02, C.roof);
    for (const s of [8.2, 9.3]) { const g = gh(1.9, s); box(1.7, 2.1, s, s + 0.75, g - 0.1, g + 1.7, C.blue); }
    // cafe planters in front of the portal
    for (let s = 0.8; s < 6; s += 1.75) {
      const g = gh(-1.6, s + 0.8);
      box(-2, -1.35, s, s + 1.6, g - 0.3, g + 0.55, C.planter);
      box(-1.95, -1.4, s + 0.08, s + 1.52, g + 0.55, g + 0.85, C.hedge);
    }

    // =================== Building 251: the two-storey terrace with its cast-iron verandah ===================
    const TF = 2.2, WALL = 4.1, T0 = 14, T1 = 40;
    const TY = Math.max(gh(1.6, 18), gh(1.6, 30)) - 0.1;            // verandah floor, a step above the street
    // front wall with arched openings (walking south, outward = east)
    {
      const houses = 4, hw = (T1 - T0) / houses, openings = [];
      for (let i = 0; i < houses; i++) {
        const u = i * hw;
        openings.push({ u: u + 0.7, w: 1.25, sill: TY - (low - Y) + 0.05, h: 3.1, arch: 'round' });
        for (const d of [2.7, 4.6]) openings.push({ u: u + d, w: 1.0, sill: TY - (low - Y) + 0.9, h: 2.3, arch: 'round' });
        for (const d of [0.9, 3.0, 5.0]) openings.push({ u: u + d, w: 0.95, sill: TY - (low - Y) + 4.5, h: 2.4, arch: 'round' });
      }
      kit.wall(xz(WALL, T0), xz(WALL, T1), low, Y + TY + 8.1, C.render, { openings, depth: 0.25, glass: 0x403a3c, trim: C.lace, surf: SURF.stone, mullion: C.iron });
    }
    nq(T0, TF + 0.9, GA, low - Y, TY + 8.6, P.redBrick, SURF.brick);          // the red brick north end
    nq(T0, WALL, GA, TY + 8.6, TY + 9.3, P.redBrick, SURF.brick);
    nq(T1, TF + 0.9, GA, low - Y, TY + 8.6, P.brownBrick, SURF.brick, So);
    eq(GA - 0.3, T0, T1, TY, TY + 8.4, P.brownBrick, SURF.brick, W);
    kit.quad(pt(WALL, T0, TY + 8.2), pt(WALL, T1, TY + 8.2), pt(GA - 0.3, T1, TY + 9.3), pt(GA - 0.3, T0, TY + 9.3), P.slate, SURF.slate, UP.clone().addScaledVector(E, 0.2));
    // parapet: cornice, balusters, pediments and urns
    box(WALL - 0.3, WALL + 0.25, T0, T1, TY + 8.1, TY + 8.45, C.lace, SURF.stone);
    box(WALL - 0.18, WALL + 0.18, T0, T1, TY + 9.35, TY + 9.6, C.lace, SURF.stone);
    for (let s = T0 + 0.25; s < T1; s += 0.5) box(WALL - 0.08, WALL + 0.08, s, s + 0.18, TY + 8.45, TY + 9.35, C.lace);
    for (let i = 0; i <= 4; i++) {
      const s = Math.min(T0 + i * 6.5, T1 - 0.3);
      box(WALL - 0.3, WALL + 0.3, s - 0.02, s + 0.3, TY + 8.45, TY + 9.85, C.render, SURF.stone);
      const [x, z] = xz(WALL, s + 0.14);
      kit.cylinder(x, Y + TY + 9.85, z, 0.09, 0.2, C.lace, { seg: 6 });
      kit.cylinder(x, Y + TY + 10.05, z, 0.12, 0.35, C.lace, { seg: 6, rTop: 0.27 });
      kit.cone(x, Y + TY + 10.4, z, 0.2, 0.25, C.lace, { seg: 6 });
    }
    for (const c of [T0 + 3.25, T1 - 9.75]) {                                  // two raised pediments
      box(WALL - 0.22, WALL + 0.22, c - 1.3, c + 1.3, TY + 8.45, TY + 10.1, C.render, SURF.stone);
      kit.tri(pt(WALL - 0.24, c - 1.5, TY + 10.1), pt(WALL - 0.24, c + 1.5, TY + 10.1), pt(WALL - 0.24, c, TY + 11.2), C.lace, SURF.stone, E);
      eq(WALL - 0.26, c - 0.45, c + 0.45, TY + 8.9, TY + 9.8, C.renderDark, SURF.stone);
    }
    // verandah: floor, upper deck, tin roof, iron posts, lace friezes and balustrade
    box(TF, WALL, T0, T1, null, TY, 0x6f6a68);
    box(TF, WALL, T0, T1, TY + 3.85, TY + 4.15, C.frieze);
    kit.quad(pt(TF - 0.1, T0, TY + 7.35), pt(TF - 0.1, T1, TY + 7.35), pt(WALL, T1, TY + 7.95), pt(WALL, T0, TY + 7.95), C.tin, SURF.plain, UP.clone().addScaledVector(E, 0.3));
    eq(TF - 0.1, T0, T1, TY + 7.2, TY + 7.36, C.lace);
    for (let i = 0; i <= 8; i++) {
      const s = T0 + 0.1 + i * (T1 - T0 - 0.3) / 8;
      box(TF + 0.04, TF + 0.16, s, s + 0.1, TY, TY + 7.3, C.iron);
      for (const h of [3.85, 7.2]) for (const d of [-1, 1]) {
        if ((i === 0 && d < 0) || (i === 8 && d > 0)) continue;
        kit.tri(pt(TF + 0.1, s + 0.05, TY + h), pt(TF + 0.1, s + 0.05 + d * 1.0, TY + h), pt(TF + 0.1, s + 0.05, TY + h - 0.95), C.lace, 0, E);
      }
    }
    for (const h of [3.45, 6.8]) eq(TF + 0.09, T0, T1, TY + h, TY + h + 0.4, C.lace);
    eq(TF + 0.08, T0, T1, TY + 5.15, TY + 5.25, C.iron);
    for (let s = T0 + 0.2; s < T1 - 0.1; s += 0.24) eq(TF + 0.1, s, s + 0.09, TY + 4.15, TY + 5.15, C.lace);
    // low iron front fence with a gap at each door
    for (let s = T0; s < T1 - 0.1; s += 0.22) {
      if (((s - T0) % 6.5) > 0.5 && ((s - T0) % 6.5) < 2.0) continue;
      const g = gh(TF - 0.35, s);
      box(TF - 0.36, TF - 0.31, s, s + 0.05, g - 0.1, g + 1.0, C.iron);
    }

    return {
      colliders: [bd.r, terr.r, ring(-0.7, 0.5, -0.45, 7.25), ring(-2, -1.35, 0.8, 6)],
    };
  },
};
