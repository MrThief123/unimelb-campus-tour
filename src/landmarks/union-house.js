// Union House (Building 130), modelled CLOSED as it last stood: the 1960s-70s Eggleston, MacDonald & Secomb straw-brick
// rebuild, with the retained Gothic fragment at the north-east, North Court's glazed wing and the theatre fly tower.
import { obb, SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

const BRICK = 0xc4a06c, BRICK2 = 0xb99563, CONC = 0xa9a08f, CONC_L = 0xbdb6a6, FRAME = 0x55514e;
const DARK = 0x3b4048, ALU = 0xa8a7a2, PAPER = 0xbab5a8, GOTHIC = 0xcbb083, STONE = 0xd9caa6, METAL = 0x9a9c9e;

export default {
  id: 'union-house', name: 'Union House',
  replaces: ['w22952317'],
  build({ kit, ground, b }) {
    const bd = b('w22952317'), r = bd.r;
    const base = bd.y0 - 0.6, G = 5.0, ROOF = G + 12.8, TOP = G + 14;   // G = pavement at the entrance
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // Frame on a wall line: u along p0->p1, o metres outward, y absolute.
    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const at = (u, y, o = 0) => V(p0[0] + ux * u + nx * o, y, p0[1] + uz * u + nz * o);
      const n = V(nx, 0, nz), rot = Math.atan2(-uz, ux);
      return {
        L, at, n, rot, p: (u, o = 0) => { const q = at(u, 0, o); return [q.x, q.z]; },
        // box: u0..u1 along, y0..y1, from o0 to o1 outward
        box(u0, u1, y0, y1, o0, o1, c, surf = 0) {
          const q = at((u0 + u1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, u1 - u0, y1 - y0, o1 - o0, c, { rot, surf });
        },
        quad(u0, u1, y0, y1, o, c, surf = 0) { kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), c, surf, n); },
      };
    };

    // Brick wall with recessed openings; every window is blank and dark (the building is shut: nothing glows).
    const wall = (f, y0, y1, holes, { color = BRICK, surf = SURF.brick, trim = BRICK2 } = {}) => {
      kit.wall(f.p(0), f.p(f.L), y0, y1, color, { surf, trim, glass: null, depth: 0.35,
        openings: holes.map((h) => ({ u: h.u, w: h.w, sill: h.y - y0, h: h.h, arch: h.arch })) });
      for (const h of holes) {
        const d = h.d ?? 0.3, rise = h.arch === 'pointed' ? Math.min(h.w * 0.8, h.h * 0.7) : 0;
        f.quad(h.u, h.u + h.w, h.y, h.y + h.h - rise, -d, h.c ?? DARK, h.s ?? 0);
        if (rise) {   // pointed head: follow the arch so nothing pokes past it
          const N = 6, m = h.u + h.w / 2, y = h.y + h.h - rise;
          const hy = (x) => y + rise * Math.sqrt(Math.max(0, 4 - (1 + Math.abs(x - m) / (h.w / 2)) ** 2)) / Math.sqrt(3);
          for (let i = 0; i < N; i++) {
            const a = h.u + h.w * i / N, c = h.u + h.w * (i + 1) / N;
            kit.quad(f.at(a, y, -d), f.at(c, y, -d), f.at(c, hy(c), -d), f.at(a, hy(a), -d), h.c ?? DARK, 0, f.n);
          }
        }
        for (let i = 1; i < (h.mul || 1); i++) f.box(h.u + h.w * i / h.mul - 0.035, h.u + h.w * i / h.mul + 0.035, h.y, h.y + h.h - rise, -d, -d + 0.07, h.fc ?? ALU);
        if (h.tr) f.box(h.u, h.u + h.w, h.y + h.h * h.tr - 0.04, h.y + h.h * h.tr + 0.04, -d, -d + 0.08, h.fc ?? ALU);
      }
    };
    const coping = (f, y, u0 = 0, u1 = f.L) => f.box(u0, u1, y, y + 0.18, -0.35, 0.1, 0x6a5d52);

    // ------------------------------------------------------------ east front (Student Union lawn side)
    // u runs north -> south; a viewer on the lawn sees u = 0 on the right.
    const E = face(r[4], r[5]);
    const NEQ = E.p(19.5);
    const main = face(E.p(19.5), r[5]);      // u' = u - 19.5
    const piers = [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40.2, 44.3, 48.5];
    const winBays = [16, 20, 24, 28, 32];    // north two of these (16, 20) are the entrance
    const shopBays = [[36, 4.2], [40.2, 4.1], [44.3, 4.2]];
    const holes = [];
    for (const u of winBays) {
      holes.push({ u: u + 0.45, w: 3.1, y: G + 5.15, h: 3.9, mul: 3, tr: 0.45, d: 0.34 });
      holes.push({ u: u + 0.45, w: 3.1, y: G + 10.55, h: 1.25, mul: 3, d: 0.34 });
    }
    for (const u of [24, 28, 32]) holes.push({ u: u + 0.42, w: 3.16, y: G, h: 3.25, mul: 2, tr: 0.82, c: u === 28 ? DARK : PAPER });
    for (const [u, w] of shopBays) holes.push({ u: u + 0.42, w: w - 0.84, y: G, h: 3.25, mul: 2, tr: 0.82, c: u === 40.2 ? DARK : PAPER },
      { u: u + 0.45, w: w - 0.9, y: G + 5.15, h: 3.9, mul: 3, tr: 0.45 });
    for (const u of [0, 4, 8, 12]) holes.push({ u: u + 0.42, w: 3.16, y: u === 4 ? G - 0.1 : G + 4.9, h: u === 4 ? 3.35 : 4.45, d: 0.28, c: 0xa98656, s: SURF.brick });
    holes.push({ u: 0.42, w: 3.16, y: G - 0.1, h: 3.35, c: 0xa98656, s: SURF.brick, d: 0.28 }, { u: 8.42, w: 3.16, y: G - 0.1, h: 3.35, c: 0xa98656, s: SURF.brick, d: 0.28 });
    holes.push({ u: 16.45, w: 3.1, y: G, h: 3.2, mul: 4, d: 0.34 }, { u: 20.45, w: 3.1, y: G, h: 3.2, mul: 4, d: 0.34 });   // entrance doors
    wall(main, base, TOP, holes);
    coping(main, TOP);
    for (const u of piers) {
      main.box(u - 0.38, u + 0.38, base, G + 9.55, -0.05, 0.5, BRICK, SURF.brick);
      main.box(u - 0.43, u + 0.43, G + 9.55, G + 9.95, -0.05, 0.54, CONC_L);
    }
    for (const u of [...winBays.slice(2), 36, 40.2, 44.3]) {            // exposed-aggregate spandrels and toplight canopies
      const w = u >= 36 && u !== 40.2 ? 4.2 : u === 40.2 ? 4.1 : 4;
      main.box(u + 0.38, u + w - 0.38, G + 3.3, G + 5.1, -0.02, 0.08, CONC);
      kit.quad(main.at(u + 0.42, G + 3.25, 0.02), main.at(u + w - 0.42, G + 3.25, 0.02),
        main.at(u + w - 0.42, G + 2.65, 0.45), main.at(u + 0.42, G + 2.65, 0.45), 0x6d7278, 0, main.n.clone().setY(1));
    }
    for (const u of [0, 4, 8, 12]) {            // bare banner bays: bands and empty banner rails
      main.box(u + 0.38, u + 3.62, G + 3.35, G + 4.7, -0.02, 0.07, CONC);
      for (const y of [G + 5.3, G + 8.8]) main.box(u + 1, u + 3, y, y + 0.07, -0.28, -0.18, FRAME);
    }
    // entrance fascia with the white lettering
    main.box(16.38, 19.62, G + 3.25, G + 4.95, -0.02, 0.56, 0x6c6c70);
    main.box(20.38, 23.62, G + 3.25, G + 4.95, -0.02, 0.56, 0x6c6c70);
    const FONT = {   // strokes in a 2 x 4 cell, x right, y up
      u: [[0, 4, 0, 0], [0, 0, 2, 0], [2, 0, 2, 4]], n: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 0]], i: [[1, 0, 1, 3.2], [1, 4.4, 1, 5]],
      o: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 0], [2, 0, 0, 0]], h: [[0, 0, 0, 6], [0, 4, 2, 4], [2, 4, 2, 0]],
      s: [[2, 4, 0, 4], [0, 4, 0, 2], [0, 2, 2, 2], [2, 2, 2, 0], [2, 0, 0, 0]], e: [[2, 0, 0, 0], [0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 2], [2, 2, 0, 2]],
    };
    const word = (text, uLeft, y) => [...text].forEach((ch, k) => {
      for (const [x0, y0, x1, y1] of FONT[ch]) {
        const s = 0.11, t = 0.05, u = uLeft - k * 0.4;      // reading left -> right is decreasing u
        main.box(u - Math.max(x0, x1) * s - t, u - Math.min(x0, x1) * s + t, y + Math.min(y0, y1) * s - t, y + Math.max(y0, y1) * s + t, 0.55, 0.61, P.white);
      }
    });
    word('union', 19.0 + 4, G + 3.75);
    word('house', 19.0, G + 3.75);
    // temporary mesh fencing across the shut doors
    const fence = (f, u0, u1, o) => {
      const n = Math.round((u1 - u0) / 2.2), w = (u1 - u0) / n;
      for (let i = 0; i < n; i++) {
        const a = u0 + i * w + 0.06, c = a + w - 0.12, y = ground(...f.p(a, o)) + 0.12;
        for (const yy of [y + 0.1, y + 1.05, y + 1.95]) kit.beam(f.at(a, yy, o).toArray(), f.at(c, yy, o).toArray(), 0.045, METAL);
        for (let k = 0; k <= 8; k++) { const u = a + (c - a) * k / 8; kit.beam(f.at(u, y, o).toArray(), f.at(u, y + 1.95, o).toArray(), k % 8 ? 0.022 : 0.055, METAL); }
        f.box(a - 0.05, a + 0.35, y - 0.15, y - 0.02, o - 0.3, o + 0.3, 0xc9722d);
      }
    };
    fence(main, 13.5, 26.5, 2.4);
    // steel-framed rooftop rail
    for (let u = 1; u < main.L; u += 3) main.box(u, u + 0.06, TOP + 0.18, TOP + 0.9, -0.9, -0.84, METAL);
    main.box(1, main.L - 1, TOP + 0.86, TOP + 0.92, -0.9, -0.84, METAL);

    // ------------------------------------------------------------ retained Gothic fragment (north-east)
    const GT = G + 8.6;
    const gothic = (f, us, y0 = G) => {
      const hs = [];
      for (const u of us) hs.push({ u, w: 2, y: y0 + 2.9, h: 4.6, arch: 'pointed', mul: 3, tr: 0.45, fc: STONE, d: 0.32 },
        { u: u + 0.25, w: 1.5, y: y0 + 0.5, h: 1.5, mul: 2, fc: STONE });
      wall(f, base, GT, hs, { color: GOTHIC, trim: STONE });
      for (const u of us) {      // stone hood mould and sill
        const hy = (t) => y0 + 2.9 + 4.6 - 1.6 + 1.6 * Math.sqrt(Math.max(0, 4 - (1 + Math.abs(t)) ** 2)) / Math.sqrt(3);
        for (let i = 0; i < 6; i++) {
          const a = -1 + i / 3, c = a + 1 / 3;
          kit.beam(f.at(u + 1 + a * 1.08, hy(a) + 0.08, 0.06).toArray(), f.at(u + 1 + c * 1.08, hy(c) + 0.08, 0.06).toArray(), 0.17, STONE);
        }
        f.box(u - 0.12, u + 2.12, y0 + 2.7, y0 + 2.9, -0.05, 0.14, STONE);
      }
      f.box(0, f.L, GT - 0.6, GT - 0.4, -0.05, 0.14, STONE);
      f.box(0, f.L, GT, GT + 0.22, -0.4, 0.16, STONE);
    };
    const buttress = (f, u) => {
      for (const [y0, y1, o] of [[base, G + 3.2, 1.0], [G + 3.2, G + 6, 0.72], [G + 6, G + 7.9, 0.45]]) {
        f.box(u - 0.35, u + 0.35, y0, y1, -0.05, o, GOTHIC, SURF.brick);
        f.box(u - 0.4, u + 0.4, y1, y1 + 0.16, -0.05, o + 0.05, STONE);
      }
    };
    const GE = face(r[4], NEQ);
    gothic(GE, [1.8, 7.3, 12.8]);
    for (const u of [0.35, 5.9, 11.4, 16.9]) buttress(GE, u);
    const GN = face(r[3], r[4]);
    gothic(GN, [2.6, 9.2, 15.8], 3.9);
    for (const u of [0.4, 7, 13.6, 20]) buttress(GN, u);
    wall(face(r[2], r[3]), base, GT, [{ u: 3, w: 2, y: G + 2.9, h: 3.5, mul: 2 }, { u: 9, w: 2, y: G + 2.9, h: 3.5, mul: 2 }], { color: GOTHIC });
    kit.flat([r[2], r[3], r[4], NEQ], GT, P.lead);
    // the step up from the fragment to the main block
    wall(face(r[2], NEQ), GT - 0.05, TOP, []);
    coping(face(r[2], NEQ), TOP);
    // clipped hedge in front of the fragment
    GE.box(1.5, 18, ground(...GE.p(9, 3)) - 0.3, ground(...GE.p(9, 3)) + 1.0, 2.2, 3.2, 0x4f5a32);

    // ------------------------------------------------------------ North Court: two glazed floors, relief balconies, hoods
    const N = face(r[1], r[2]), NY = 4.0;
    const nh = [];
    const nBays = 9, nw = N.L / nBays;
    for (let i = 0; i < nBays; i++) {
      nh.push({ u: i * nw + 0.3, w: nw - 0.6, y: NY, h: 3.0, mul: 2, d: 0.34 });
      nh.push({ u: i * nw + 0.12, w: nw - 0.24, y: NY + 3.9, h: 3.2, mul: 2, tr: 0.75, fc: CONC_L, d: 0.25 });
      for (const k of [0.22, 0.62]) nh.push({ u: i * nw + nw * k, w: nw * 0.18, y: NY + 8.2, h: 2.4, d: 0.3 });
    }
    wall(N, base, TOP - 0.6, nh, { color: BRICK });
    coping(N, TOP - 0.6);
    N.box(0, N.L, NY + 3.45, NY + 3.9, -0.02, 1.15, CONC_L);           // projecting balcony slab
    N.box(0, N.L, NY + 7.15, NY + 7.75, -0.02, 0.9, 0x4a4542);         // dark eave over the glazed floor
    for (let i = 0; i < nBays; i += 2) {
      const u = i * nw + 0.25, w = nw - 0.5;
      N.box(u, u + w, NY + 3.9, NY + 4.85, 1.0, 1.15, P.white);
      for (let k = 0; k < 7; k++) N.box(u + 0.2 + k * w / 7, u + 0.2 + k * w / 7 + 0.18, NY + 4.0 + (k % 3) * 0.14, NY + 4.55 + (k % 2) * 0.2, 1.15, 1.22, CONC);
    }
    for (let i = 0; i <= nBays; i++) N.box(i * nw - 0.14, i * nw + 0.14, base, NY + 3.45, 0.45, 0.75, CONC_L);
    for (let i = 0; i < nBays; i++) for (const k of [0.22, 0.62]) N.box(i * nw + nw * k - 0.12, i * nw + nw * (k + 0.18) + 0.12, NY + 10.6, NY + 10.8, -0.02, 0.55, CONC_L);

    // ------------------------------------------------------------ remaining faces
    // south and south-east: the same brick colonnade carried round the corner
    for (const i of [5, 7]) {
      const f = face(r[i], r[i + 1]), n = Math.round(f.L / 3.8), w = f.L / n, hs = [];
      for (let k = 0; k < n; k++) hs.push({ u: k * w + 0.5, w: w - 1, y: G, h: 3.1, mul: 2 }, { u: k * w + 0.5, w: w - 1, y: G + 5.15, h: 3.9, mul: 3, tr: 0.45 });
      wall(f, base, TOP, hs); coping(f, TOP);
      for (let k = 0; k <= n; k++) {
        const u = Math.min(f.L - 0.38, Math.max(0.38, k * w));
        f.box(u - 0.36, u + 0.36, base, G + 9.55, -0.05, 0.45, BRICK, SURF.brick);
        f.box(u - 0.41, u + 0.41, G + 9.55, G + 9.95, -0.05, 0.49, CONC_L);
      }
      for (let k = 0; k < n; k++) f.box(k * w + 0.36, (k + 1) * w - 0.36, G + 3.3, G + 5.1, -0.02, 0.08, CONC);
    }
    // the rest are plainer (inferred): rows of windows in straw brick
    for (const i of [0, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]) {
      const f = face(r[i], r[(i + 1) % r.length]), n = Math.floor((f.L - 0.8) / 3.4), hs = [];
      const gy = Math.min(ground(...f.p(0, 0.5)), ground(...f.p(f.L, 0.5)), ground(...f.p(f.L / 2, 0.5)));
      for (let k = 0; k < n; k++) for (let s = 0; s < 3; s++) {
        const y = Math.max(gy, 2.2) + 0.9 + s * 4;
        if (y + 1.9 < TOP - 1) hs.push({ u: (f.L - n * 3.4) / 2 + k * 3.4 + 0.7, w: 2, y, h: 1.9, mul: 3 });
      }
      wall(f, base, TOP - 0.6, hs); coping(f, TOP - 0.6);
      f.box(0, f.L, base, gy + 0.45, -0.02, 0.07, P.bluestone, SURF.stone);
    }

    // ------------------------------------------------------------ roofs and rooftop volumes
    kit.flat([r[0], r[1], r[2], NEQ, ...r.slice(5)], ROOF, 0x8c857a);
    const rot = E.rot - Math.PI / 2;     // building grid: local x ~ east
    const block = (x, z, w, d, y0, y1, c, surf = 0) => kit.box(x, y0, z, w, y1 - y0, d, c, { rot, surf });
    // theatre fly tower behind the front, with its precast concrete crown
    const tc = [E.at(42.5, 0, -16).x, E.at(42.5, 0, -16).z];
    block(...tc, 13, 17, ROOF, G + 18.4, BRICK, SURF.brick);
    block(...tc, 13.3, 17.3, G + 18.4, G + 21, CONC_L);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const c = Math.cos(rot), s = Math.sin(rot), x = sx * 6.4, z = sz * 8.4;
      block(tc[0] + x * c + z * s, tc[1] - x * s + z * c, 0.8, 0.8, ROOF, G + 18.4, CONC_L);
    }
    block(tc[0] - 1, tc[1] - 1, 7, 9, G + 21, G + 23, METAL);
    for (let k = -4; k <= 4; k += 1) block(tc[0] + 2.55, tc[1] - 1 + k, 0.12, 0.12, G + 21, G + 23, 0x85878a);
    block(38, -205, 19, 36, ROOF, ROOF + 1.2, CONC_L);             // upper roof over the hall
    block(73, -189.5, 28, 8, ROOF, ROOF + 2.6, BRICK, SURF.brick);  // raised south range
    block(73, -189.5, 28.4, 8.4, ROOF + 2.6, ROOF + 2.9, P.lead);
    block(99, -220, 9, 7, GT, G + 14.6, CONC);                      // plant room behind the fragment
    kit.roof(19.5, ROOF, -203, 14, 8, 2.4, P.slate, { rot: rot + Math.PI / 2, gableColor: BRICK, gableSurf: SURF.brick });
    kit.roof(11, ROOF, -206, 12, 7, 1.8, 0x8f4a35, { rot: rot + Math.PI / 2, hip: 3, surf: SURF.slate });
    for (const [x, z, w, d] of [[62, -203, 3, 2.2], [68, -209, 2, 2], [55, -196, 4, 2.5], [77, -213, 6, 1.2], [44, -231, 3, 3], [96, -178, 2.4, 2], [90, -173, 1.6, 1.6]])
      block(x, z, w, d, ROOF, ROOF + 1.2, P.concrete);
    for (let u = 34; u < 64; u += 3) E.box(u, u + 2.6, ROOF, ROOF + 0.6, -4.2, -3.4, METAL);    // service duct behind the parapet

    const fp = [[13.4, -0.1], [26.6, -0.1]].map(([u]) => main.p(u, 2.1));
    const fence2 = [fp[0], fp[1], main.p(26.6, 2.7), main.p(13.4, 2.7)];
    return { colliders: [{ r, top: bd.y + 14 }, { r: fence2, top: G + 2.1 }] };
  },
};
