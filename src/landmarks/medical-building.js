// Medical Building (181), Grattan Street: the 1960s slab with a long curved south front. Cream concrete mullion-piers
// run past tan brick spandrels and ribbon windows; a white top storey sits under a blue-grey band and a thin eave that
// overhangs all round. On the Kernot Road side a windowless concrete lecture theatre swells out of the junction, and
// the north wing ends in a lower white-panelled block. Reference: Google Street View, 2017-2024 panoramas.
import { SURF } from '../kit.js';
import * as THREE from 'three';

const CREAM = 0xe2d9c4, LEDGE = 0xd3c9b1, BRICK = 0xa8895f, FRAME = 0xd9d4c6, DARK = 0x35373b, PANE = 0x39434c;
const BAND = 0x586270, EAVE = 0xdcd3bf, EDGE = 0x6d6a66, CONC = 0xb2a992, WHITE = 0xddd9cf, JOINT = 0xaaa595, ROOF = 0x8d8880;

// The full-height slab (the OSM outline without the lecture theatre and the north block), positive-area order.
const MAIN = [[-93.42, 79.61], [-51.4, 94.84], [-58.51, 114.22], [-101.64, 98.6], [-115.36, 95.07], [-129.72, 93.67],
  [-175.03, 95.56], [-175.91, 75.04], [-120.75, 72.74], [-117.3, 25.6], [-96.3, 26.6], [-100.2, 66.0]];
const BLANK = new Set([1, 6]);          // the two end walls of the curved wing are plain brick
const INNER = new Set([9]);             // the face against the north block is only seen above its roof
const THEATRE = [[-101.2, 69.4], [-97, 63.8], [-93.06, 59.86], [-91.06, 58.2], [-88.17, 59.84], [-83.36, 64.38],
  [-80.11, 70.39], [-79.26, 73.72], [-81.87, 74.37], [-81.51, 75.75], [-93.42, 79.61]];
const NORTH = [[-115.92, 24.67], [-114.88, 14.21], [-96.22, 16.06], [-97.27, 26.52]];

export default {
  id: 'medical-building', name: 'Medical Building',
  replaces: ['w449298995'],
  build({ kit, b }) {
    const bd = b('w449298995'), Y = bd.y, base = bd.y0 - 1.5;

    /** Helpers for one wall running a->c, outward to the right of travel. s along it, out from it, h above Y. */
    const face = (a, c) => {
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = uz, nz = -ux;
      const rot = -Math.atan2(uz, ux), n = new THREE.Vector3(nx, 0, nz);
      const P = (s, out, y) => new THREE.Vector3(a[0] + ux * s + nx * out, y, a[1] + uz * s + nz * out);
      const quad = (s0, s1, y0, y1, out, col, surf = 0) =>
        kit.quad(P(s0, out, y0), P(s1, out, y0), P(s1, out, y1), P(s0, out, y1), col, surf, n);
      const box = (s0, s1, y0, y1, o0, o1, col, surf = 0) => {
        const p = P((s0 + s1) / 2, (o0 + o1) / 2, 0);
        kit.box(p.x, y0, p.z, s1 - s0, y1 - y0, o1 - o0, col, { rot, surf });
      };
      return { L, P, quad, box };
    };

    const GF = Y + 4.0, FH = 3.45, TOP = GF + 6 * FH;          // six typical floors above the ground floor
    const ROOFY = Y + 30;
    MAIN.forEach((a, i) => {
      const f = face(a, MAIN[(i + 1) % MAIN.length]), { L, quad, box } = f;
      // the plant storey, band and parapet go round every side
      quad(0, L, TOP, TOP + 3.4, 0, CREAM);
      quad(0, L, TOP + 3.4, ROOFY - 0.5, 0.06, BAND);
      for (let s = 1.0; s < L - 2.4; s += 3.8) quad(s, s + 2.4, TOP + 1.3, TOP + 2.7, 0.04, PANE, SURF.glass);
      if (INNER.has(i)) { quad(0, L, base, TOP, 0, CREAM); return; }
      if (BLANK.has(i)) {
        quad(0, L, base, TOP, 0, BRICK, SURF.brick);
        box(0, L, base, Y + 0.9, -0.1, 0.12, CREAM);
        box(L * 0.62, L * 0.62 + 0.25, Y + 0.9, TOP, -0.1, 0.06, EDGE);
        box(0, L, TOP - 0.2, TOP + 0.15, -0.1, 0.3, LEDGE);
        return;
      }
      const n = Math.max(1, Math.round(L / 3.7)), bay = L / n;
      // ground floor: dark glazing set behind the piers
      quad(0, L, base, Y + 0.5, 0.02, CONC);
      quad(0, L, Y + 0.5, GF - 0.5, 0.02, DARK);
      box(0, L, GF - 0.5, GF, -0.1, 0.45, LEDGE);
      for (let k = 0; k < 6; k++) {
        const y = GF + k * FH;
        quad(0, L, y, y + 1.35, 0.03, BRICK, SURF.brick);
        quad(0, L, y + 1.35, y + FH, 0.02, PANE, SURF.glass);
        box(0, L, y + 1.3, y + 1.45, -0.05, 0.2, LEDGE);                       // sill
        box(0, L, y + FH - 0.12, y + FH + 0.06, -0.05, 0.14, LEDGE);
        for (let j = 0; j < n; j++) for (const t of [0.36, 0.67]) quad(j * bay + t * bay, j * bay + t * bay + 0.08, y + 1.45, y + FH - 0.1, 0.07, FRAME);
      }
      for (let j = 0; j <= n; j++) {                                           // the piers
        const s = Math.min(L - 0.18, Math.max(0.18, j * bay));
        box(s - 0.18, s + 0.18, base, TOP + 3.4, -0.05, 0.55, CREAM);
      }
    });

    // flat roof and its thin overhanging eave, mitred round the outline
    const off = MAIN.map((p, i) => {
      const nrm = (a, c) => { const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); return [dz / L, -dx / L]; };
      const [ax, az] = nrm(MAIN[(i + MAIN.length - 1) % MAIN.length], p), [bx, bz] = nrm(p, MAIN[(i + 1) % MAIN.length]);
      const k = 1.5 / Math.max(0.45, 1 + ax * bx + az * bz);
      return [p[0] + (ax + bx) * k, p[1] + (az + bz) * k];
    });
    MAIN.forEach((p, i) => {
      const j = (i + 1) % MAIN.length, V = (q, y) => new THREE.Vector3(q[0], y, q[1]);
      const dx = MAIN[j][0] - p[0], dz = MAIN[j][1] - p[1], n = new THREE.Vector3(dz, 0, -dx).normalize();
      kit.quad(V(p, ROOFY - 0.5), V(MAIN[j], ROOFY - 0.5), V(off[j], ROOFY - 0.2), V(off[i], ROOFY - 0.2), EAVE, 0, new THREE.Vector3(0, -1, 0));
      kit.quad(V(off[i], ROOFY - 0.2), V(off[j], ROOFY - 0.2), V(off[j], ROOFY + 0.15), V(off[i], ROOFY + 0.15), EDGE, 0, n);
      kit.quad(V(p, ROOFY + 0.15), V(MAIN[j], ROOFY + 0.15), V(off[j], ROOFY + 0.15), V(off[i], ROOFY + 0.15), ROOF, 0, new THREE.Vector3(0, 1, 0));
    });
    kit.flat(MAIN, ROOFY + 0.15, ROOF);
    for (const [x, z, w, d, h] of [[-108, 44, 9, 14, 2.6], [-108, 84, 12, 9, 3.0], [-150, 84, 14, 7, 2.2], [-74, 100, 10, 7, 2.2]])
      kit.box(x, ROOFY, z, w, h, d, CONC);

    // entry canopy on Grattan Street, where the front changes direction
    {
      const f = face([-109, 96.7], [-122, 94.4]);
      f.box(1.5, 11.5, Y + 3.5, Y + 3.8, 0, 3.4, EAVE);
      for (const s of [2.2, 10.8]) f.box(s - 0.12, s + 0.12, base, Y + 3.5, 2.9, 3.14, CREAM);
      f.quad(3.6, 9.4, Y, Y + 3.0, 0.6, PANE, SURF.glass);
      for (let s = 3.6; s <= 9.5; s += 1.45) f.box(s - 0.05, s + 0.05, Y, Y + 3.0, 0.57, 0.67, FRAME);
    }

    // the lecture theatre: board-marked concrete, no windows, a low door at its foot by the bike racks
    const TT = Y + 13.5;
    THEATRE.forEach((a, i) => {
      if (i === THEATRE.length - 1) return;                                    // the back is inside the slab
      const f = face(a, THEATRE[i + 1]);
      f.quad(0, f.L, base, TT, 0, CONC);
      for (let y = Y + 1.6; y < TT - 0.6; y += 1.25) f.quad(0, f.L, y, y + 0.05, 0.03, JOINT);
      for (let s = 1.6; s < f.L - 0.4; s += 2.2) f.quad(s, s + 0.04, base, TT, 0.035, JOINT);
      f.box(0, f.L, TT - 0.25, TT + 0.05, -0.2, 0.12, LEDGE);
      if (i === 6) { f.quad(0.3, f.L - 0.3, Y, Y + 2.5, 0.06, DARK); f.box(0, f.L, Y + 2.5, Y + 2.75, -0.1, 0.5, LEDGE); }
    });
    kit.flat(THEATRE, TT, ROOF);

    // the north block: white panels, three rows of ribbon windows, a glazed foot with a passage through at the west
    const NT = Y + 18.5;
    NORTH.forEach((a, i) => {
      const f = face(a, NORTH[(i + 1) % NORTH.length]), { L } = f;
      if (i === 3) return;
      f.quad(0, L, base, NT, 0, WHITE);
      for (const y of [6.6, 10.4, 14.2]) {
        f.quad(1.2, L - 1.2, Y + y, Y + y + 1.6, 0.04, PANE, SURF.glass);
        for (let s = 1.2; s < L - 1.1; s += 1.7) f.quad(s, s + 0.1, Y + y, Y + y + 1.6, 0.07, FRAME);
      }
      for (let y = 5.4; y < 18; y += 2.0) f.quad(0, L, Y + y, Y + y + 0.04, 0.02, JOINT);
      for (let s = 3.1; s < L - 1; s += 3.1) f.quad(s, s + 0.04, Y + 4.8, NT, 0.025, JOINT);
      f.quad(L * 0.3, L - 0.6, Y, Y + 4.4, 0.05, DARK);
      for (let s = L * 0.3; s <= L - 0.5; s += 1.5) f.box(s - 0.05, s + 0.05, Y, Y + 4.4, 0.02, 0.14, FRAME);
    });
    kit.flat(NORTH, NT, ROOF);
  },
};
