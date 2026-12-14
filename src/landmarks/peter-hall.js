// Peter Hall Building (160), Mathematics and Statistics. 1919-23 Public Works Department collegiate gothic:
// red brick, stone-framed mullioned bays with lozenge panels under the top floor, parapets with raised crests,
// a gabled porch-side entrance off Monash Road, a south courtyard, and later (modern) north entrance.
// The footprint is rectilinear in a frame turned 7.4 degrees, so everything is laid out in local (u east, v south).
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const BRICK = 0x964532, BRICK_DARK = 0x7a3527, STONE = 0xc2a778, STONE_DARK = 0x9b8766, PIPE = 0x6e2c26;
const FRAME = 0xb9b4a6, GLASS = 0x2b2a30, ROOF = 0x6a666c;
const CU = 0.9917, SU = 0.1286, OX = 300, OZ = -60;
const W = (u, v) => [OX + CU * u - SU * v, OZ + SU * u + CU * v];
const ROT = Math.atan2(-SU, CU);                  // box rot that lines its x axis up with u

export default {
  id: 'peter-hall', name: 'Peter Hall Building',
  replaces: ['w23716941'],
  build({ kit, ground, b }) {
    const bd = b('w23716941');
    const Y = bd.y, BASE = bd.y0 - 0.6;
    const g = (u, v) => ground(...W(u, v));
    const box = (u, y, v, du, h, dv, col, surf = SURF.plain) => {
      const [x, z] = W(u, v); kit.box(x, y, z, du, h, dv, col, { rot: ROT, surf });
    };

    // A face is a wall line a->c (local); s runs from a. It faces out as footprint edges do, or the other way with
    // flip (used where it is handier to measure s against the footprint's direction).
    const face = (a, c, flip = false) => {
      const du = c[0] - a[0], dv = c[1] - a[1], L = Math.hypot(du, dv), tu = du / L, tv = dv / L, k = flip ? -1 : 1, nu = tv * k, nv = -tu * k;
      const along = Math.abs(tu) > 0.5;
      const pt = (s, out = 0) => W(a[0] + tu * s + nu * out, a[1] + tv * s + nv * out);
      return {
        L, pt,
        // box lying on the face: centre at s along it, `out` proud, w along, t deep
        box(s, y, w, h, t, col, out = t / 2, surf = SURF.plain) {
          box(a[0] + tu * s + nu * out, y, a[1] + tv * s + nv * out, along ? w : t, h, along ? t : w, col, surf);
        },
        wall(s0, s1, y0, y1, col, opts, inset = 0) {
          if (!flip) kit.wall(pt(s0, -inset), pt(s1, -inset), y0, y1, col, opts);
          else kit.wall(pt(s1, -inset), pt(s0, -inset), y0, y1, col, { ...opts, openings: (opts.openings || []).map((o) => ({ ...o, u: s1 - s0 - o.u - o.w })) });
        },
        // flat polygon in the face plane, pts = [[s, y]], standing `out` proud
        poly(pts, col, out = 0.04, surf = SURF.plain, back = false) {
          const v3 = (p) => { const [x, z] = pt(p[0], out); return new THREE.Vector3(x, p[1], z); };
          const [x0, z0] = pt(0, 0), [x1, z1] = pt(0, 1), n = new THREE.Vector3(x1 - x0, 0, z1 - z0).multiplyScalar(back ? -1 : 1);
          for (let i = 1; i + 1 < pts.length; i++) kit.tri(v3(pts[0]), v3(pts[i]), v3(pts[i + 1]), col, surf, n);
        },
      };
    };

    const lowFloor = g(-29.2, -8.6), lowTop = lowFloor - Y + 4.2;     // west entrance, on higher ground

    // ---- window bays ------------------------------------------------------------------------------------------
    // A stone-framed tower of lights. rows = [sill, height, arch] above Y; diamonds = [y0, y1] of the lozenge panel.
    const TALL = { rows: [[1.3, 2.6], [5.0, 2.9], [10.1, 2.2]], diamonds: [8.15, 9.8], top: 12.55 };
    const HALL = { rows: [[1.5, 3.0], [4.75, 2.6]], top: 7.6 };
    function bayOpening(s, w, spec) {
      const sill = spec.rows[0][0];
      return { u: s - w / 2, w, sill: Y + sill - BASE, h: spec.top - sill };
    }
    function bayFill(f, s, w, lights, spec) {
      const y0 = Y + spec.rows[0][0], y1 = Y + spec.top, mw = 0.16, lw = (w - mw * (lights + 1)) / lights;
      const openings = [];
      for (const [sill, h, arch = 'flat'] of spec.rows) {
        for (let i = 0; i < lights; i++) openings.push({ u: mw + i * (lw + mw), w: lw, sill: Y + sill - y0, h, arch });
      }
      f.wall(s - w / 2, s + w / 2, y0, y1, STONE, { openings, depth: 0.14, glass: GLASS, surf: SURF.stone }, 0.14);
      for (const [sill, h, arch] of spec.rows) {                        // white casement bars
        const a = Y + sill, c = a + h * (arch ? 0.68 : 0.95);
        for (let i = 0; i < lights; i++) {
          const m = s - w / 2 + mw + i * (lw + mw) + lw / 2;
          f.poly([[m - 0.03, a], [m + 0.03, a], [m + 0.03, c], [m - 0.03, c]], FRAME, -0.26);
          const t = a + h * 0.64;
          f.poly([[m - lw / 2, t], [m + lw / 2, t], [m + lw / 2, t + 0.07], [m - lw / 2, t + 0.07]], FRAME, -0.25);
        }
      }
      if (spec.diamonds) {
        const [d0, d1] = spec.diamonds, cy = Y + (d0 + d1) / 2, hh = (d1 - d0) * 0.42;
        for (let i = 0; i < lights; i++) {
          const c = s - w / 2 + mw + i * (lw + mw) + lw / 2, hw = lw * 0.45;
          f.poly([[c - hw, cy], [c, cy - hh], [c + hw, cy], [c, cy + hh]], STONE_DARK, -0.11, SURF.stone);
          f.poly([[c - hw * 0.55, cy], [c, cy - hh * 0.6], [c + hw * 0.55, cy], [c, cy + hh * 0.6]], STONE, -0.09, SURF.stone);
        }
        f.box(s, Y + d0, w, 0.14, 0.12, STONE, -0.08);
        f.box(s, Y + d1 - 0.14, w, 0.14, 0.12, STONE, -0.08);
      }
      // surround: sill, hood mould and long-and-short quoins
      f.box(s, y0 - 0.22, w + 0.6, 0.22, 0.16, STONE, 0.06, SURF.stone);
      f.box(s, y1, w + 0.56, 0.3, 0.14, STONE, 0.05, SURF.stone);
      quoins(f, s, w, y0, y1 - y0);
    }
    // toothed stone jambs: a narrow strip each side with every other block running longer, all flat
    function quoins(f, s, w, y, h) {
      for (const side of [-1, 1]) {
        const e = s + side * w / 2, rect = (x0, x1, a, c) => f.poly([[x0, a], [x1, a], [x1, c], [x0, c]], STONE, 0.035, SURF.stone);
        rect(e, e + side * 0.18, y, y + h);
        for (let q = y; q < y + h - 0.2; q += 1.04) rect(e + side * 0.18, e + side * 0.42, q, Math.min(q + 0.5, y + h));
      }
    }

    // ---- a stretch of facade ---------------------------------------------------------------------------------
    // bays: [s, width, lights, spec?]  extra: further openings in the brick  top: parapet height above Y
    function facade(a, c, { top = 13.3, bays = [], spec = TALL, extra = [], from = null, coping = true, plinth = true, flip = false } = {}) {
      const f = face(a, c, flip), y0 = from === null ? BASE : Y + from;
      const openings = [...bays.map(([s, w, , sp]) => bayOpening(s, w, sp || spec)), ...extra];
      f.wall(0, f.L, y0, Y + top, BRICK, { openings, depth: 0.14, glass: null, trim: STONE, surf: SURF.brick });
      for (const [s, w, n, sp] of bays) bayFill(f, s, w, n, sp || spec);
      if (coping) {
        f.box(f.L / 2, Y + top, f.L + 0.3, 0.22, 0.5, STONE_DARK, -0.1, SURF.stone);
        f.box(f.L / 2, Y + top - 0.75, f.L, 0.12, 0.08, BRICK_DARK, 0.03);
      }
      if (plinth && from === null) {
        const gs = [0, 0.5, 1].map((k) => ground(...f.pt(f.L * k, 0.3))), gy = Math.min(...gs);
        const hi = Math.max(Y + 0.75, Math.max(...gs) + 0.4);
        const cuts = openings.filter((o) => BASE + o.sill < hi).sort((p, q) => p.u - q.u);
        let s = 0;
        for (const o of [...cuts, { u: f.L, w: 0 }]) {
          if (o.u - s > 0.1) {
            f.box((s + o.u) / 2, gy - 0.3, o.u - s, hi - gy + 0.3, 0.1, BRICK_DARK, 0.05, SURF.brick);
            f.box((s + o.u) / 2, hi, o.u - s, 0.12, 0.16, BRICK_DARK, 0.06);
          }
          s = o.u + o.w;
        }
      }
      return f;
    }
    // raised crest in the parapet over a bay, with its coping and a small pointed finial
    function crest(f, s, w, top = 13.3) {
      const y = Y + top, hw = w / 2;
      const pts = [[s - hw, y], [s + hw, y], [s + hw, y + 0.55], [s + hw * 0.55, y + 0.55], [s, y + 1.15], [s - hw * 0.55, y + 0.55], [s - hw, y + 0.55]];
      f.poly(pts, BRICK, 0.06, SURF.brick);
      f.poly(pts, BRICK, -0.34, SURF.brick, true);
      for (let i = 2; i < pts.length; i++) {
        const p = f.pt(pts[i][0], -0.1), q = f.pt(pts[(i + 1) % pts.length][0], -0.1);
        kit.beam([p[0], pts[i][1] + 0.08, p[1]], [q[0], pts[(i + 1) % pts.length][1] + 0.08, q[1]], 0.22, STONE_DARK, { surf: SURF.stone });
      }
    }
    function pipe(f, s, top) {
      const [x, z] = f.pt(s, 0.14), y = ground(x, z);
      kit.cylinder(x, y, z, 0.08, Y + top - y, PIPE, { seg: 6 });
      f.box(s, Y + top, 0.45, 0.4, 0.32, PIPE);
    }
    const vents = (f, list) => { for (const [s, h] of list) f.box(s, Y + h, 0.36, 0.36, 0.05, BRICK_DARK); };
    const spread = (L, n, w, lights, m = 0.6) => Array.from({ length: n }, (_, i) => [m + (L - 2 * m) * (i + 0.5) / n, w, lights]);

    // ---- south-west wing and courtyard ------------------------------------------------------------------------
    // south face of the entrance wing (west to east): porch, the cusped bay, then plain brick with the lettering
    const lancets = { rows: [[1.3, 2.7, 'pointed'], [4.9, 2.9, 'pointed'], [8.7, 1.1], [10.1, 2.2]], top: 12.55 };
    const fs = facade([-0.21, 26.17], [15.63, 26.18], { bays: [[1.9, 2.2, 2, { rows: [[5.4, 2.6, 'pointed'], [10.1, 2.2]], top: 12.55 }], [6.6, 3.2, 3, lancets]], flip: true });
    crest(fs, 1.9, 3.0); crest(fs, 6.6, 4.2);
    vents(fs, [[10, 6.2], [10, 9.4], [14.6, 6.2], [14.6, 9.4], [12.3, 11.6]]);
    lettering(fs, 11.9, Y + 3.9);
    facade([-0.2, 18.88], [-0.21, 26.17], { bays: [[3.6, 2.2, 2]], flip: true });
    // east face of that wing: blank brick with a small window, then two narrow bays
    const fe = facade([15.63, 26.18], [15.64, 18.96], { extra: [{ u: 2.0, w: 1.3, sill: Y + 1.4 - BASE, h: 2.3 }], flip: true });
    window2(fe, 2.65, 1.3, Y + 1.4, 2.3, 1);
    vents(fe, [[1.0, 6.5], [1.0, 9.5], [5.0, 6.5], [5.0, 9.5]]);
    pipe(fe, 6.6, 12.4);
    facade([15.64, 18.96], [14.81, 18.95], { plinth: false, flip: true });
    facade([14.81, 18.95], [14.82, 13.5], { bays: [[1.45, 1.7, 2], [4.0, 1.7, 2]], flip: true });
    // back of the courtyard: the two wide bays
    const fb = facade([14.82, 13.5], [28.5, 13.5], { bays: [[3.4, 3.3, 3], [9.6, 3.3, 3]], flip: true });
    pipe(fb, 13.2, 12.4);

    // lower hall wing closing the courtyard to the east, with its row of tall windows
    const fh = facade([28.5, 13.5], [44.45, 13.49], { top: 9.0, spec: HALL, bays: spread(15.95, 5, 1.9, 2, 0.5), flip: true });
    pipe(fh, 0.3, 8.2);
    facade([44.45, 13.49], [44.44, 18.32], { top: 9.0, spec: HALL, flip: true });
    facade([44.44, 18.32], [50.9, 18.37], { top: 9.6, spec: HALL, bays: [[3.2, 3.0, 3]], flip: true });

    // ---- east (Swanston Street) side and north ---------------------------------------------------------------
    const fE = facade([50.9, 18.37], [50.95, -31.34], { top: 9.6, spec: HALL, bays: spread(49.7, 8, 2.8, 3, 1.2), flip: true });
    for (const s of [1.2, 25, 48.5]) pipe(fE, s, 8.8);
    facade([50.95, -31.34], [34.04, -31.33], { top: 9.6, spec: HALL, bays: spread(16.9, 3, 2.6, 3), flip: true });
    facade([34.04, -31.33], [34.05, -35.94], { flip: true });
    northEntrance();
    facade([19.86, -35.93], [19.86, -33.08], { flip: true });
    const fn = facade([19.86, -33.08], [-10.86, -33.07], { bays: spread(30.72, 5, 2.8, 3), flip: true });
    for (const [s] of spread(30.72, 5, 0, 0)) crest(fn, s, 3.6);
    pipe(fn, 0.4, 12.4); pipe(fn, 30.3, 12.4);
    facade([-10.86, -33.07], [-10.87, -31.65], { flip: true });
    facade([-10.87, -31.65], [-10.89, -19.05], { bays: spread(12.6, 2, 2.6, 3), flip: true });
    facade([-10.89, -19.05], [-22.89, -19.03], { bays: spread(12, 2, 2.6, 3), flip: true });
    facade([-22.89, -19.03], [-22.88, -15.87], { flip: true });

    // ---- west side ---------------------------------------------------------------------------------------------
    facade([-22.88, -15.87], [-22.88, -7.29], { from: lowTop, plinth: false, flip: true });     // tall range seen over the low wing
    facade([-22.88, -7.29], [-23.56, -7.29], { from: lowTop, plinth: false, flip: true });
    facade([-23.56, -7.29], [-23.56, 13.01], { from: 8.0, plinth: false, flip: true });
    // south faces of the central range
    facade([0.81, 12.98], [-23.56, 13.01], { bays: spread(24.37, 4, 2.8, 3) });
    facade([0.81, 18.88], [0.81, 12.98], {});
    facade([-0.19, 18.88], [0.81, 18.88], { plinth: false });
    // wall of the tall range above the eastern hall
    facade([28.5, -31.33], [28.5, 13.5], { from: 8.6, plinth: false });
    facade([34.04, -31.33], [28.5, -31.33], { from: 9.6, plinth: false });

    lowWing();
    swHall();
    porch();
    courtyard();

    // ---- roofs -------------------------------------------------------------------------------------------------
    const flat = (pts, h) => kit.flat(pts.map(([u, v]) => W(u, v)), Y + h, ROOF, { surf: SURF.slate });
    flat([[-22.88, -15.87], [-22.89, -19.03], [-10.89, -19.05], [-10.86, -33.07], [19.86, -33.08], [19.86, -35.93], [34.05, -35.94],
      [34.04, -31.33], [28.5, -31.33], [28.5, 13.5], [14.82, 13.5], [14.81, 18.95], [15.64, 18.96], [15.63, 26.18], [-0.21, 26.17],
      [-0.19, 18.88], [0.81, 18.88], [0.81, 12.98], [-23.56, 13.01], [-23.56, -7.29], [-22.88, -7.29]], 12.6);
    flat([[28.5, -31.33], [50.95, -31.34], [50.9, 18.37], [44.44, 18.32], [44.45, 13.49], [28.5, 13.5]], 9.0);
    // hipped slate roofs that show above the parapets
    const hip = (u, v, len, wid, h, rise, alongV) => {
      const [x, z] = W(u, v);
      kit.roof(x, Y + h, z, len, wid, rise, P.slate, { rot: ROT + (alongV ? Math.PI / 2 : 0), hip: wid / 2, overhang: 0, surf: SURF.slate });
    };
    hip(39.5, -8, 40, 17, 9.0, 3.4, true);
    hip(4, -20, 26, 13, 12.6, 2.6, false);
    hip(4, -2, 22, 16, 12.6, 2.8, true);
    // chimney, lift plant and roof rail
    box(-8, Y + 12.6, -8, 1.3, 3.6, 1.3, BRICK, SURF.brick);
    box(-8, Y + 16.2, -8, 1.6, 0.25, 1.6, STONE_DARK);
    box(21, Y + 12.6, 2, 5, 2.2, 6, BRICK, SURF.brick);
    box(21, Y + 14.8, 2, 5.4, 0.2, 6.4, STONE_DARK);

    // ---- local helpers ------------------------------------------------------------------------------------------
    function window2(f, s, w, y, h, lights) {          // small stone-framed casement set in an opening already cut
      const mw = 0.18, lw = (w - mw * (lights + 1)) / lights;
      f.wall(s - w / 2, s + w / 2, y, y + h, STONE, {
        openings: Array.from({ length: lights }, (_, i) => ({ u: mw + i * (lw + mw), w: lw, sill: mw, h: h - 2 * mw })),
        depth: 0.12, glass: GLASS, surf: SURF.stone,
      }, 0.14);
      f.box(s, y - 0.2, w + 0.5, 0.2, 0.14, STONE, 0.05, SURF.stone);
      f.box(s, y + h, w + 0.4, 0.28, 0.1, STONE, 0.03, SURF.stone);
      quoins(f, s, w, y, h);
    }
    function lettering(f, s, y) {                      // "PETER HALL BUILDING / School of Mathematics & Statistics"
      const rows = [[0.62, [5, 4], 0.26], [0.26, [8], 0.26], [-0.2, [6, 2], 0.15], [-0.44, [11], 0.15], [-0.68, [1, 10], 0.15]];
      for (const [dy, words, h] of rows) {
        const cw = h * 0.72, total = words.reduce((n, k) => n + k, words.length - 1) * cw;
        let p = s - total / 2;
        for (const n of words) {
          for (let i = 0; i < n; i++, p += cw) f.box(p + cw / 2, y + dy, cw * 0.62, h * 0.8, 0.04, 0xe8e2d2, 0.03);
          p += cw;
        }
      }
    }

    function porch() {
      // single-storey porch at the west end of the entrance wing; its pointed door faces east, up four steps
      const u0 = -0.6, u1 = 3.3, v0 = 26.2, v1 = 29.3;
      const gy = g(u1 + 1, 27.7), floor = gy + 0.64, top = floor + 3.7;
      const skin = { depth: 0.14, glass: null, trim: STONE, surf: SURF.brick };
      const south = face([u0, v1], [u1, v1], true), east = face([u1, v1], [u1, v0], true), west = face([u0, v0], [u0, v1], true);
      south.wall(0, south.L, BASE, top, BRICK, { ...skin, openings: [{ u: 1.3, w: 1.3, sill: floor + 0.9 - BASE, h: 1.7 }] });
      window2(south, 1.95, 1.3, floor + 0.9, 1.7, 2);
      west.wall(0, west.L, BASE, top, BRICK, skin);
      const c = east.L / 2, sill = floor - BASE;
      east.wall(0, east.L, BASE, top, BRICK, { ...skin, openings: [{ u: c - 1.1, w: 2.2, sill, h: 3.15 }] });
      // stone door case with a tudor arch, then the dim lobby behind
      east.wall(c - 1.1, c + 1.1, floor, floor + 3.15, STONE,
        { openings: [{ u: 0.38, w: 1.44, sill: 0, h: 2.8, arch: 'tudor' }], depth: 0.45, glass: null, surf: SURF.stone }, 0.14);
      east.poly([[c - 0.74, floor], [c + 0.74, floor], [c + 0.74, floor + 2.82], [c - 0.74, floor + 2.82]], 0x231d1b, -0.58);
      east.box(c, floor + 3.15, 2.6, 0.16, 0.2, STONE_DARK, 0.06, SURF.stone);
      quoins(east, c, 2.2, floor, 3.1);
      east.box(c, floor + 3.42, 0.5, 0.2, 0.18, 0x53535a);
      for (const f of [south, east, west]) f.box(f.L / 2, top, f.L + 0.3, 0.2, 0.45, STONE_DARK, -0.08, SURF.stone);
      for (const f of [south, west]) f.box(f.L / 2, BASE, f.L + 0.1, floor + 0.3 - BASE, 0.14, BRICK_DARK, 0.05, SURF.brick);
      kit.flat([W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)], top - 0.15, ROOF, { surf: SURF.slate });
      for (let i = 0; i < 4; i++) {                      // bluestone steps with pale nosings
        const uu = u1 + 0.17 + i * 0.34, h = floor - i * 0.16;
        box(uu, BASE, 27.6, 0.34, h - BASE, 2.5, P.bluestone, SURF.stone);
        box(uu + 0.14, h, 27.6, 0.07, 0.02, 2.5, P.white);
      }
      box(u1 + 0.65, BASE, v1 - 0.22, 1.3, floor + 0.05 - BASE, 0.42, BRICK_DARK, SURF.brick);
      // twin globe lamp on the footpath beside the steps
      const [lx, lz] = W(5.6, 29.4), ly = ground(lx, lz);
      kit.cylinder(lx, ly, lz, 0.07, 3.7, P.iron, { seg: 6 });
      box(5.6, ly + 3.5, 29.4, 1.3, 0.08, 0.08, P.iron);
      for (const du of [-0.65, 0.65]) { const [x, z] = W(5.6 + du, 29.4); kit.dome(x, ly + 3.85, z, 0.24, 0xfff3d6, { seg: 8, surf: SURF.lamp }); kit.cylinder(x, ly + 3.6, z, 0.24, 0.25, 0xfff3d6, { seg: 8, rTop: 0.24, surf: SURF.lamp }); }
      // corbelled brick pier carried up above the porch
      for (let i = 0; i < 4; i++) fs.box(0.35, top + 0.5 + i * 0.16, 0.9, 0.17, 0.1 + i * 0.09, BRICK_DARK);
      fs.box(0.35, top + 1.14, 0.9, Y + 13.3 - (top + 1.14), 0.38, BRICK, 0.19, SURF.brick);
      fs.box(0.35, Y + 13.3, 1.05, 0.5, 0.5, STONE_DARK, 0.1, SURF.stone);
    }

    function northEntrance() {
      // modern glazed entrance: brick piers, ribbon windows, red steel canopy, creeper on the wall above.
      // The ground is about 1.2 m higher here than on the south side, so it is measured from the doorstep.
      const door = g(23.6, -36.5), sill = door + 0.85, head = door + 3.0;
      const panes = [[2.85, 3.9], [7.2, 2.4], [12.85, 1.7]];
      const f = facade([34.05, -35.94], [19.86, -35.93], {
        plinth: false, flip: true,
        extra: [...panes.map(([s, w]) => ({ u: s - w / 2, w, sill: sill - BASE, h: head - sill })), { u: 9.6, w: 1.8, sill: door - BASE, h: head - door }],
      });
      for (const [s, w] of panes) f.wall(s - w / 2, s + w / 2, sill, head, 0x55565a,
        { openings: [{ u: 0.08, w: w / 2 - 0.12, sill: 0.08, h: 1.99 }, { u: w / 2 + 0.04, w: w / 2 - 0.12, sill: 0.08, h: 1.99 }], depth: 0.05, glass: GLASS, surf: SURF.plain }, 0.14);
      f.wall(9.6, 11.4, door, head, 0xb8babd,
        { openings: [{ u: 0.08, w: 0.79, sill: 0.08, h: 2.15 }, { u: 0.93, w: 0.79, sill: 0.08, h: 2.15 }, { u: 0.08, w: 1.64, sill: 2.4, h: 0.52 }], depth: 0.06, glass: GLASS, surf: SURF.plain }, 0.14);
      f.box(10.5, door + 1.0, 1.7, 0.22, 0.02, 0x2c5590, -0.16);
      f.box(f.L / 2, head + 0.2, f.L - 0.4, 0.34, 1.2, 0x7c2a27, 0.6);
      f.box(f.L / 2, head + 0.05, f.L - 0.6, 0.15, 0.9, 0x2f2c2e, 0.45);
      // creeper: a dark mat with a ragged edge, broken up by many small leaf patches
      const y0 = head + 0.6, y1 = y0 + 4.6, greens = [0x4c5e2b, 0x566a30, 0x617236, 0x465628];
      const rnd = (i) => { const q = Math.sin(i * 127.1 + 3.7) * 43758.5453; return q - Math.floor(q); };
      f.poly([[0.8, y0], [f.L - 0.8, y0], [f.L - 0.8, y1 - 0.5], [f.L - 3, y1], [f.L - 5.5, y1 - 0.35], [6, y1 + 0.1], [3.5, y1 - 0.45], [0.8, y1 - 0.1]], greens[0], 0.05);
      for (let i = 0; i < 230; i++) {
        const cs = 0.75 + rnd(i) * (f.L - 1.5), cy = y0 + 0.05 + rnd(i + 500) * (y1 - y0 - 0.15), r = 0.22 + rnd(i + 900) * 0.3;
        f.poly([[cs - r, cy], [cs - r * 0.2, cy - r * 0.8], [cs + r, cy + r * 0.1], [cs + r * 0.1, cy + r * 0.85]], greens[i % 4], 0.07 + (i % 7) * 0.008);
      }
    }

    function lowWing() {
      // west entrance: low brick wing with cream-stone casements and a pointed door at its south end
      const door = lowFloor, sill = door + 1.0, top = door - Y + 4.2;
      const f = facade([-28.52, -7.29], [-28.52, -15.86], {
        top,
        extra: [
          { u: 0.5, w: 1.9, sill: door - BASE, h: 3.0 },
          { u: 3.4, w: 1.0, sill: sill - BASE, h: 1.9 },
          { u: 5.5, w: 2.2, sill: sill - BASE, h: 1.9 },
        ],
      });
      f.wall(0.5, 2.4, door, door + 3.0, STONE,
        { openings: [{ u: 0.32, w: 1.26, sill: 0, h: 2.65, arch: 'tudor' }], depth: 0.4, glass: null, surf: SURF.stone }, 0.14);
      f.poly([[0.8, door], [2.1, door], [2.1, door + 2.67], [0.8, door + 2.67]], 0x231d1b, -0.52);
      window2(f, 3.9, 1.0, sill, 1.9, 1);
      window2(f, 6.6, 2.2, sill, 1.9, 2);
      pipe(f, 8.2, top - 0.7);
      facade([-28.52, -15.86], [-22.88, -15.87], { top, extra: [{ u: 1.7, w: 2.2, sill: sill - BASE, h: 1.9 }] });
      window2(face([-28.52, -15.86], [-22.88, -15.87]), 2.8, 2.2, sill, 1.9, 2);
      kit.flat([W(-28.52, -7.29), W(-28.52, -15.86), W(-22.88, -15.87), W(-22.88, -7.29)], Y + top - 0.3, ROOF, { surf: SURF.slate });
    }

    function swHall() {
      // gabled hall at the south-west: tall windows down the west side, raked parapets on both gables
      const eave = 8.0, ridge = 11.6, uc = -31.47;
      const fw = facade([-39.41, 14.38], [-39.37, -7.28], { top: eave, spec: HALL, bays: spread(21.66, 5, 1.8, 2, 1.2) });
      pipe(fw, 0.5, 7.2); pipe(fw, 21.2, 7.2);
      const gable = (a, c, openings, bays) => {
        const f = facade(a, c, { top: eave, coping: false, bays, spec: HALL, extra: openings });
        const L = f.L, y = Y + eave;
        f.poly([[0, y], [L, y], [L / 2, Y + ridge]], BRICK, 0, SURF.brick);
        for (const [s0, s1] of [[0, L / 2], [L, L / 2]]) {
          const p = f.pt(s0, -0.1), q = f.pt(s1, -0.1);
          kit.beam([p[0], y + 0.1, p[1]], [q[0], Y + ridge + 0.1, q[1]], 0.36, STONE_DARK, { surf: SURF.stone });
        }
        f.box(0.2, y - 0.1, 0.55, 0.45, 0.3, STONE, 0.05); f.box(L - 0.2, y - 0.1, 0.55, 0.45, 0.3, STONE, 0.05);
        f.box(L / 2, Y + 8.6, 0.55, 1.3, 0.08, STONE);
        f.box(L / 2, Y + 8.75, 0.22, 1.0, 0.05, GLASS, 0.1);
        return f;
      };
      // north gable (west entrance side): five blind stone lights high up, lettering beneath
      const fN = gable([-39.37, -7.28], [-23.56, -7.29], [], []);
      const s0 = 4.0, w = 6.2;
      fN.box(s0 + w / 2, Y + 4.7, w + 0.5, 2.6, 0.08, STONE, 0.04, SURF.stone);
      for (let i = 0; i < 5; i++) fN.box(s0 + 0.66 + i * 1.22, Y + 5.0, 0.9, 2.0, 0.05, 0xb3a68a, 0.1);
      for (let i = 0; i <= 5; i++) fN.box(s0 + 0.05 + i * 1.22, Y + 4.95, 0.18, 2.1, 0.14, STONE, 0.11, SURF.stone);
      fN.box(s0 + w / 2, Y + 7.3, w + 0.7, 0.2, 0.2, STONE_DARK, 0.08);
      lettering(fN, 7.8, lowFloor + 2.2);
      vents(fN, [[5.6, lowFloor - Y + 2.0], [10.2, lowFloor - Y + 2.7]]);
      gable([-23.56, 13.01], [-39.41, 14.38], [], spread(15.9, 3, 2.0, 2, 1.6));
      // slate roof between the gables
      const V3 = (u, h, v) => { const [x, z] = W(u, v); return new THREE.Vector3(x, Y + h, z); };
      const n0 = -7.1, n1 = 13.2;
      for (const [ue, nx] of [[-39.4, -1], [-23.56, 1]]) {
        kit.quad(V3(ue, eave - 0.05, n0), V3(uc, ridge - 0.1, n0), V3(uc, ridge - 0.1, n1), V3(ue, eave - 0.05, n1), P.slate, SURF.slate,
          new THREE.Vector3(nx * CU * 0.4, 1, nx * SU * 0.4));
      }
    }

    function courtyard() {
      // south courtyard used by the cafe: turf, timber reel tables and concrete planters
      for (let u = 18; u < 40; u += 3.5) for (let v = 15.5; v < 25; v += 3.2) {
        const pts = [W(u, v), W(u + 3.5, v), W(u + 3.5, v + 3.2), W(u, v + 3.2)].map(([x, z]) => new THREE.Vector3(x, ground(x, z) + 0.06, z));
        kit.quad(...pts, 0x5f7a3c, SURF.plain, new THREE.Vector3(0, 1, 0));
      }
      for (const [u, v] of [[24, 21], [30.5, 18.5], [35, 22.5]]) {
        const [x, z] = W(u, v), y = ground(x, z);
        kit.cylinder(x, y, z, 0.28, 0.62, P.timber, { seg: 8 });
        kit.cylinder(x, y + 0.62, z, 0.7, 0.1, 0x8d6540, { seg: 10 });
        for (const d of [-1.15, 1.15]) { const [sx, sz] = W(u + d, v + 0.3); kit.cylinder(sx, ground(sx, sz), sz, 0.24, 0.46, P.timber, { seg: 7 }); }
      }
      for (const [u, v] of [[19, 15], [26, 14.8], [38, 14.8]]) {
        const [x, z] = W(u, v), y = ground(x, z);
        box(u, y, v, 1.6, 0.85, 0.7, P.concrete);
        kit.dome(x, y + 0.82, z, 0.55, 0x5d6b34, { seg: 7, squash: 1.5 });
      }
    }

    // ramp handrails at the west entrance
    for (const v of [-7.9, -10.1]) {
      const [x0, z0] = W(-31.6, v), [x1, z1] = W(-28.8, v), a = ground(x0, z0) + 1.0, c = ground(x1, z1) + 1.0;
      kit.beam([x0, a, z0], [x1, c, z1], 0.08, 0xb9bcc0);
      for (const [x, z, y] of [[x0, z0, a], [x1, z1, c]]) kit.cylinder(x, y - 1.0, z, 0.04, 1.0, 0xb9bcc0, { seg: 6 });
    }

    const ring = (pts) => pts.map(([u, v]) => W(u, v));
    return {
      colliders: [
        bd.r,
        ring([[-0.6, 26.2], [3.3, 26.2], [3.3, 29.3], [-0.6, 29.3]]),
        ring([[3.3, 26.4], [4.7, 26.4], [4.7, 29.1], [3.3, 29.1]]),
      ],
      clear: [bd.r, ring([[-1, 26], [44, 14], [44, 27], [-1, 30]])],
    };
  },
};
