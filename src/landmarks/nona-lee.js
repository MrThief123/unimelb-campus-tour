// Nona Lee Sports Centre (103): the long stadium hall on Tin Alley under its pale green truncated-hip roof, the lower
// flat-roofed wing running north beside the running track, tan brick fins all round, and the blue entrance portal.
// References: StudentVIP's two Tin Alley entrance photos (fins, portal, banners, globe lamps), Wikimedia Commons
// "Melbourne CBD from the University of Melbourne stadium, 2021" (north side and roof) and "UniversityOval2023"
// (aerial), and satellite imagery for the roof plan and solar arrays.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const BRICK = 0xae895b, BRICK_BACK = 0x9d7b52, BRICK_DARK = 0x8c6b47, BRICK_PALE = 0xc9c3b4, CAP = 0x4b4744, FRAME = 0x2b2b30, GLASS = 0x333a42;
const ROOF = 0x9db195, ROOF_TOP = 0xc6cdbd, ROOF_END = 0x8fa389, DECK = 0xd3d0c6, COPING = 0xbab5a8;
const PANEL = 0x27314f, PANEL_LIGHT = 0x3a4766, STEEL = 0x8f9296, BLUE = 0x1f2c86, BLUE_DARK = 0x1b2554, SKY_BLUE = 0x5d86bf;
const WHITE = 0xe8e8e4, CONCRETE = 0xb6b0a3, PAVING = 0xa9876a, TIMBER = 0x6d3d24;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// Stroke capitals on a unit box, for the portal lettering.
const GLYPH = {
  S: [[1, .85, .7, 1, .2, 1, 0, .8, .15, .58, .85, .42, 1, .2, .8, 0, .25, 0, 0, .15]],
  P: [[0, 0, 0, 1, .75, 1, 1, .82, 1, .66, .75, .48, 0, .48]],
  O: [[.25, 0, 0, .22, 0, .78, .25, 1, .75, 1, 1, .78, 1, .22, .75, 0, .25, 0]],
  R: [[0, 0, 0, 1, .75, 1, 1, .82, 1, .66, .75, .48, 0, .48], [.55, .48, 1, 0]],
  T: [[0, 1, 1, 1], [.5, 1, .5, 0]],
  C: [[1, .82, .75, 1, .25, 1, 0, .78, 0, .22, .25, 0, .75, 0, 1, .18]],
  E: [[1, 1, 0, 1, 0, 0, 1, 0], [0, .5, .75, .5]],
  N: [[0, 0, 0, 1, 1, 0, 1, 1]],
};

export default {
  id: 'nona-lee', name: 'Nona Lee Sports Centre',
  replaces: ['w22881693'],

  build({ kit, ground, b }) {
    const bd = b('w22881693'), r = bd.r;
    const BASE = bd.y0 - 0.6, Y = bd.y;
    const HALL = Y + 7.9, WING = Y + 7.6, ANNEX = Y + 4.4;
    const colliders = [{ r, top: Y + 13 }];

    // Site frame: u east along Tin Alley from the south-west corner, v north.
    const O = r[7], L6 = Math.hypot(r[6][0] - O[0], r[6][1] - O[1]);
    const U = [(r[6][0] - O[0]) / L6, (r[6][1] - O[1]) / L6], N = [U[1], -U[0]];
    const xz = (u, v) => [O[0] + U[0] * u + N[0] * v, O[1] + U[1] * u + N[1] * v];
    const uv = (u, v, y) => { const [x, z] = xz(u, v); return V(x, y, z); };
    const siteRot = Math.atan2(-U[1], U[0]);

    // ---------- walls ----------
    /** A straight run of wall p->q facing outward, with helpers measured along it (u) and out from it (d). */
    const face = (p, q) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, nx = uz, nz = -ux;
      const at = (u, y, d = 0) => V(p[0] + ux * u + nx * d, y, p[1] + uz * u + nz * d);
      const rot = Math.atan2(-uz, ux);
      const box = (u, y, d, w, h, dp, color, surf = 0) => { const c = at(u, y, d); kit.box(c.x, y, c.z, w, h, dp, color, { rot, surf }); };
      const rect = (u0, u1, d0, d1) => [at(u0, 0, d0), at(u1, 0, d0), at(u1, 0, d1), at(u0, 0, d1)].map((v) => [v.x, v.z]);
      return { p, q, L, at, box, rect, n: V(nx, 0, nz), rot };
    };
    /** Brick fins with dark caps at the given distances along a face. */
    const fins = (f, us, top) => {
      for (const u of us) {
        f.box(u, BASE, 0.25, 0.58, top + 0.55 - BASE, 0.56, BRICK, SURF.brick);
        f.box(u, top + 0.55, 0.25, 0.68, 0.14, 0.66, CAP);
      }
    };
    const spread = (L, spacing) => {
      const n = Math.max(1, Math.round((L - 0.6) / spacing));
      return Array.from({ length: n + 1 }, (_, i) => 0.3 + (L - 0.6) * i / n);
    };
    const wall = (f, top, openings, extra = {}) => {
      kit.wall(f.p, f.q, BASE, top, BRICK_BACK, { surf: SURF.brick, openings, depth: 0.35, glass: GLASS, trim: BRICK_DARK, mullion: FRAME, ...extra });
      f.box(f.L / 2, top - 0.3, 0.05, f.L, 0.34, 0.12, CAP);          // gutter / coping
    };
    /** Opening whose sill and head are heights above bd.y. */
    const win = (u, w, sill, head) => ({ u, w, sill: Y + sill - BASE, h: head - sill });

    /** Ordinary finned face; `pick(i)` returns [sill, head] for a window in bay i, or nothing. */
    const finned = (i, top, spacing, pick = () => null) => {
      const f = face(r[i], r[(i + 1) % r.length]), us = spread(f.L, spacing), openings = [];
      for (let k = 0; k + 1 < us.length; k++) {
        const s = pick(k, us.length - 1);
        if (s) openings.push(win(us[k] + 0.42, us[k + 1] - us[k] - 0.84, s[0], s[1]));
      }
      wall(f, top, openings);
      fins(f, us, top);
      colliders.push({ r: f.rect(0, f.L, -0.05, 0.55), top });
      return f;
    };

    // North end of the wing: tall glazing between the fins, and the blue balcony at its east end.
    const north = finned(0, WING, 2.9, () => [0.3, 6.3]);
    {
      const u = north.L - 3.0;
      north.box(u, Y + 3.0, 0.8, 4.6, 0.22, 1.1, BLUE_DARK);
      north.box(u, Y + 3.22, 1.3, 4.6, 0.85, 0.1, BLUE);
      for (const s of [-2.25, 2.25]) north.box(u + s, Y + 3.22, 0.8, 0.1, 0.85, 1.1, BLUE);
    }
    finned(1, WING, 2.1, (k) => (k % 3 === 1 ? [0.2, 2.6] : null));
    finned(3, WING, 2.1, (k) => (k % 3 === 2 ? [3.4, 6.2] : null));
    finned(4, HALL, 2.05, (k) => (k % 2 === 1 ? [0.2, 2.7] : null));
    finned(5, HALL, 2.0, (k, n) => (k > 1 && k < n - 2 && k % 3 === 0 ? [1.0, 6.2] : null));
    finned(7, HALL, 2.0, (k) => (k % 4 === 2 ? [0.6, 3.2] : null));
    // North side of the hall, facing the track: windows and doors at ground level.
    const court = finned(8, HALL, 1.95, (k) => (k % 3 !== 0 ? [k % 5 === 1 ? 0.1 : 0.9, 3.0] : null));
    // West side of the wing, facing the track: narrow slots at the south end, full-height glazing toward the north.
    finned(13, WING, 2.05, (k) => (k % 2 ? [0.9, 5.6] : null));
    finned(15, WING, 2.6, () => [0.3, 6.3]);
    finned(17, WING, 2.9, () => [0.3, 6.3]);
    for (const i of [2, 14, 16]) wall(face(r[i], r[(i + 1) % r.length]), WING, []);
    // low stepped annex in the angle between hall and wing
    for (const i of [9, 10, 11, 12]) {
      const f = face(r[i], r[i + 1]);
      wall(f, ANNEX, f.L > 4 ? [win(1.0, 1.4, 0.1, 2.5)] : []);
    }
    const J = [r[13][0], r[9][1] + (r[13][0] - r[9][0]) * U[1] / U[0]];   // where the wing's west wall meets the hall
    kit.flat([r[9], r[10], r[11], r[12], r[13], J], ANNEX, ROOF);

    // ---------- Tin Alley face: fins, tall dark windows, the entrance, banners and globe lamps ----------
    {
      const f = face(r[6], r[7]);                      // u runs west from the south-east corner
      const us = spread(f.L, 1.75), DOOR = f.L - 17.6, HALF = 1.65;
      const openings = [];
      for (let k = 0; k + 1 < us.length; k++) {
        const u0 = us[k] + 0.42, w = us[k + 1] - us[k] - 0.84;
        if (u0 + w > DOOR - HALF - 0.3 && u0 < DOOR + HALF + 0.3) continue;
        if (k % 5 === 1 || k % 5 === 2) openings.push(win(u0, w, 1.1, 5.4));
        else if (k % 5 === 4) openings.push(win(u0, w, 0.2, 2.3));
      }
      wall(f, HALL, openings);
      const free = us.filter((u) => Math.abs(u - DOOR) > HALF + 0.25);
      fins(f, free, HALL);
      colliders.push({ r: f.rect(0, f.L, -0.05, 0.55), top: HALL });
      for (let k = 3; k < free.length; k += 9) {       // tan downpipes with their shoes
        f.box(free[k] + 0.55, BASE, 0.08, 0.14, HALL - 0.4 - BASE, 0.14, BRICK_DARK);
        f.box(free[k] + 0.55, Y + 0.1, 0.3, 0.18, 0.18, 0.5, 0xb9a688);
      }

      // the blue portal: two deep jambs and a lintel, with a short stair climbing inside
      const mid = f.at(DOOR, 0, 0.9), G = ground(mid.x, mid.z), TOP = G + 5.5, D = 1.15;
      for (const s of [-1, 1]) f.box(DOOR + s * (HALF - 0.4), BASE, D / 2, 0.8, TOP - BASE, D, BLUE);
      f.box(DOOR, TOP - 1.0, D / 2, HALF * 2 - 1.6, 1.0, D, BLUE);
      f.box(DOOR, G + 3.3, 0.06, HALF * 2 - 1.6, TOP - 1.0 - G - 3.3, 0.1, FRAME);
      f.box(DOOR, BASE, 0.06, HALF * 2 - 1.6, G + 3.3 - BASE, 0.1, BRICK_PALE, SURF.brick);
      for (let i = 0; i < 4; i++) f.box(DOOR, BASE, D - 0.14 - i * 0.26, HALF * 2 - 1.6, G + 0.05 + (i + 1) * 0.16 - BASE, 0.26, i % 2 ? 0x4a4a4e : 0x5a5a5f);
      const rail = [f.at(DOOR - HALF + 0.95, G + 1.1, D - 0.1), f.at(DOOR - HALF + 0.95, G + 1.75, 0.15)];
      kit.beam(rail[0].toArray(), rail[1].toArray(), 0.12, TIMBER);
      const lamp = f.at(DOOR, TOP - 1.06, 0.6);
      kit.box(lamp.x, lamp.y, lamp.z, 0.26, 0.06, 0.26, 0xfff0c8, { surf: SURF.lamp });
      colliders.push({ r: f.rect(DOOR - HALF, DOOR + HALF, 0, D), top: TOP });

      /** Lettering on the portal front. `map(x,y)` -> [along, height] for unit glyph coordinates. */
      const glyph = (ch, map, t) => {
        for (const line of GLYPH[ch] || []) for (let i = 0; i + 3 < line.length; i += 2) {
          const a = map(line[i], line[i + 1]), c = map(line[i + 2], line[i + 3]);
          kit.beam(f.at(a[0], a[1], D + 0.02).toArray(), f.at(c[0], c[1], D + 0.02).toArray(), t, WHITE);
        }
      };
      // "SPORTS CENTRE" reading downward on the left (west) jamb; a viewer's right is toward smaller u here
      const left = DOOR + HALF - 0.4;
      [...'SPORTS CENTRE'].forEach((ch, i) => {
        const t = TOP - 0.45 - i * 0.37;
        glyph(ch, (x, y) => [left + 0.22 - y * 0.44, t - x * 0.27], 0.075);
      });
      [...'SPORT'].forEach((ch, i) => glyph(ch, (x, y) => [DOOR + 0.45 - i * 0.34 - x * 0.24, TOP - 0.82 + y * 0.34], 0.07));
      f.box(DOOR - 0.15, TOP - 0.34, D + 0.02, 1.25, 0.1, 0.04, WHITE);
      f.box(DOOR - HALF + 0.4, G + 2.9, D + 0.02, 0.34, 0.42, 0.04, WHITE);    // university crest
      f.box(DOOR - HALF + 0.4, G + 2.68, D + 0.02, 0.56, 0.07, 0.04, WHITE);
      f.box(DOOR - HALF + 0.4, G + 1.55, D + 0.02, 0.5, 0.66, 0.04, 0xd9d9d6);  // hours board
      f.box(DOOR - HALF + 0.4, G + 2.0, D + 0.045, 0.4, 0.09, 0.02, 0xc4502c);

      // banners standing out from the fins, and white globe lamps on short arms
      const nearest = (u) => free.reduce((a, c) => (Math.abs(c - u) < Math.abs(a - u) ? c : a));
      [-13, -7, 6.5, 12.5, 28, 40].forEach((off, i) => {
        const u = nearest(DOOR + off), c = f.at(u, 0, 1), g = ground(c.x, c.z);
        f.box(u, g + 3.0, 1.12, 0.06, 2.35, 0.95, BLUE_DARK);
        for (const y of [2.93, 5.36]) {
          f.box(u, g + y, 1.05, 0.07, 0.07, 1.2, STEEL);
          f.box(u, g + y - 0.08, 0.56, 0.34, 0.24, 0.07, STEEL);
        }
        for (const s of [-0.045, 0.045]) {
          if (i % 2) {                                      // wording banners
            f.box(u + s, g + 3.55, 1.0, 0.015, 1.6, 0.2, WHITE);
            f.box(u + s, g + 3.9, 1.25, 0.015, 0.95, 0.1, WHITE);
          } else {                                          // athlete silhouettes
            f.box(u + s, g + 4.75, 1.1, 0.015, 0.26, 0.24, SKY_BLUE);
            f.box(u + s, g + 4.1, 1.04, 0.015, 0.62, 0.34, SKY_BLUE);
            f.box(u + s, g + 3.62, 1.2, 0.015, 0.5, 0.2, SKY_BLUE);
            f.box(u + s, g + 3.15, 1.08, 0.015, 0.1, 0.55, WHITE);
          }
        }
      });
      for (const off of [-10, 3.6, 22, 34]) {
        const u = nearest(DOOR + off), c = f.at(u, 0, 1), g = ground(c.x, c.z);
        f.box(u, g + 4.75, 0.82, 0.08, 0.08, 0.6, FRAME);
        f.box(u, g + 4.72, 1.1, 0.12, 0.45, 0.12, FRAME);
        const s = f.at(u, g + 5.36, 1.1);
        kit.add(new THREE.SphereGeometry(0.25, 8, 6), 0xf4efe0, SURF.lamp, new THREE.Matrix4().setPosition(s.x, s.y, s.z));
      }

      // brick footpath along the wall
      const n = Math.ceil(f.L / 3.5);
      for (let i = 0; i < n; i++) {
        const a = f.L * i / n, c = f.L * (i + 1) / n;
        const P = (u, d) => { const p = f.at(u, 0, d); p.y = ground(p.x, p.z) + 0.05; return p; };
        kit.quad(P(a, 0), P(c, 0), P(c, 2.6), P(a, 2.6), PAVING, SURF.brick, UP);
      }
    }

    // ---------- the hall roof: steep pale green skirts, a low ridged top, hipped at both ends ----------
    {
      const at = (p, y) => V(p[0], y, p[1]);
      const eave = [r[7], r[6], r[5], r[8]].map((p) => at(p, HALL));           // SW, SE, NE, NW
      const SKIRT = HALL + 4.1, RIDGE = HALL + 5.3;
      const deck = [uv(5, 5.8, SKIRT), uv(L6 - 5, 5.8, SKIRT), uv(L6 - 5, 18.6, SKIRT), uv(5.4, 18.6, SKIRT)];
      const ridge = [uv(11, 12.2, RIDGE), uv(L6 - 11, 12.2, RIDGE)];
      const tones = [ROOF, ROOF_END, ROOF, ROOF_END];
      for (let i = 0; i < 4; i++) {
        const a = eave[i], c = eave[(i + 1) % 4], e = deck[(i + 1) % 4], d = deck[i];
        const out = a.clone().add(c).multiplyScalar(0.5).sub(uv(L6 / 2, 12, HALL)).setY(0).normalize().setY(0.9);
        kit.quad(a, c, e, d, tones[i], 0, out);
      }
      kit.quad(deck[0], deck[1], ridge[1], ridge[0], ROOF_TOP, 0, UP);
      kit.quad(deck[3], deck[2], ridge[1], ridge[0], ROOF_TOP, 0, UP);
      kit.tri(deck[0], deck[3], ridge[0], ROOF_TOP, 0, UP);
      kit.tri(deck[1], deck[2], ridge[1], ROOF_TOP, 0, UP);
      // ridge and hip flashings
      const seam = (a, c, color = 0xdfe2d8) => kit.beam([a.x, a.y + 0.04, a.z], [c.x, c.y + 0.04, c.z], 0.16, color);
      seam(ridge[0], ridge[1]);
      for (let i = 0; i < 4; i++) { seam(eave[i], deck[i]); seam(deck[i], deck[(i + 1) % 4]); }
      seam(deck[0], ridge[0]); seam(deck[3], ridge[0]); seam(deck[1], ridge[1]); seam(deck[2], ridge[1]);

      // solar arrays: one on the north skirt, one on the north half of the top
      const panels = (u0, u1, n, pointA, pointB) => {       // pointA/B(u) = lower and upper edge of the array
        const w = (u1 - u0) / n;
        for (let i = 0; i < n; i++) {
          const a = u0 + i * w + 0.07, c = u0 + (i + 1) * w - 0.07, lift = V(0, 0.14, 0);
          const A = pointA(a).add(lift), B = pointA(c).add(lift), C = pointB(c).add(lift), D = pointB(a).add(lift);
          const m0 = A.clone().lerp(D, 0.49), m1 = B.clone().lerp(C, 0.49), m2 = A.clone().lerp(D, 0.52), m3 = B.clone().lerp(C, 0.52);
          const col = i % 3 ? PANEL : PANEL_LIGHT;
          kit.quad(A, B, m1, m0, col, SURF.glass, UP);
          kit.quad(m2, m3, C, D, col, SURF.glass, UP);
        }
      };
      const skirtPoint = (t) => (u) => uv(u, 24.45 + (18.6 - 24.45) * t, HALL + (SKIRT - HALL) * t);
      panels(31, 71.5, 32, skirtPoint(0.08), skirtPoint(0.95));
      const topPoint = (v) => (u) => uv(u, v, RIDGE - (v - 12.2) / (18.6 - 12.2) * (RIDGE - SKIRT));
      panels(14, 66, 40, topPoint(17.9), topPoint(12.8));
      for (const u of [18, 33, 49, 63]) {                  // ridge ventilators
        const p = uv(u, 11.4, RIDGE - 0.2);
        kit.cylinder(p.x, p.y, p.z, 0.45, 0.6, WHITE, { seg: 8 });
        kit.cylinder(p.x, p.y + 0.6, p.z, 0.7, 0.18, 0xd8d8d2, { seg: 8 });
      }
    }

    // ---------- the wing's flat roof with its rows of panels and rooflight spine ----------
    {
      const ring = [r[0], r[1], r[2], r[3], r[4], J, r[14], r[15], r[16], r[17]];
      kit.flat(ring, WING - 0.35, DECK);
      const row = (u0, u1, v) => {
        const A = uv(u0, v, WING - 0.22), B = uv(u1, v, WING - 0.22), C = uv(u1, v + 1.5, WING + 0.12), D = uv(u0, v + 1.5, WING + 0.12);
        kit.quad(A, B, C, D, PANEL, SURF.glass, UP);
        kit.quad(D, C, uv(u1, v + 1.5, WING - 0.34), uv(u0, v + 1.5, WING - 0.34), STEEL, 0, V(N[0], 0, N[1]));
        for (let u = u0 + 1.7; u < u1 - 0.5; u += 1.7)
          kit.beam(uv(u, v, WING - 0.19).toArray(), uv(u, v + 1.5, WING + 0.15).toArray(), 0.07, STEEL);
      };
      for (let v = 28.5, i = 0; v < 61; v += 2.25, i++) {
        row(41, i === 4 ? 47.5 : 50.6, v);
        row(53.2, i < 3 ? 58.5 : 62.4, v);
      }
      const spine = uv(51.9, 45, WING - 0.35);
      kit.box(spine.x, spine.y, spine.z, 1.0, 0.55, 34, COPING, { rot: siteRot });
      for (const [u, v, w, d] of [[60.5, 28.5, 3.2, 2.6], [45, 62, 2.4, 1.2], [56.5, 27, 1.6, 1.6]]) {   // plant
        const p = uv(u, v, WING - 0.35);
        kit.box(p.x, p.y, p.z, w, 0.9, d, 0xc4c2bb, { rot: siteRot });
      }
    }

    // ---------- the blue stair on the track side ----------
    {
      const f = court;                                    // u runs east from the hall's north-west corner
      const u0 = 12.0, u1 = 17.6, H = 3.2;
      const g0 = ground(f.at(u0, 0, 1.4).x, f.at(u0, 0, 1.4).z);
      for (let i = 0; i < 14; i++) {
        const u = u0 + (u1 - u0) * (i + 0.5) / 14;
        f.box(u, g0 + (i + 1) * H / 14 - 0.16, 1.4, 0.44, 0.16, 1.3, CONCRETE);
      }
      for (const d of [0.74, 2.06]) {                     // solid blue balustrades
        kit.quad(f.at(u0, g0, d), f.at(u1, g0 + H - 0.3, d), f.at(u1, g0 + H + 1.05, d), f.at(u0, g0 + 1.05, d), BLUE, 0, f.n);
        kit.quad(f.at(u0, g0, d), f.at(u1, g0 + H - 0.3, d), f.at(u1, g0 + H + 1.05, d), f.at(u0, g0 + 1.05, d), BLUE, 0, f.n.clone().negate());
      }
      f.box(u1 + 0.9, g0 + H - 0.2, 1.4, 1.8, 0.2, 1.4, CONCRETE);
      f.box(u1 + 0.9, g0 + H, 2.06, 1.8, 1.05, 0.08, BLUE);
      f.box(u1 + 1.76, g0 + H, 1.4, 0.08, 1.05, 1.4, BLUE);
      f.box(u1 + 1.6, BASE, 1.9, 0.14, g0 + H - 0.2 - BASE, 0.14, FRAME);
      f.box(u1 + 0.9, g0 + H, 0.06, 1.1, 2.1, 0.1, FRAME);   // upper door
      colliders.push({ r: f.rect(u0, u1 + 1.8, 0, 2.15), top: g0 + H + 1.05 });

      // raised concrete planters in the little forecourt
      for (const [u, w] of [[3.6, 4.2], [22.8, 4.0]]) {
        const c = f.at(u, 0, 2.1), g = ground(c.x, c.z);
        f.box(u, g - 0.4, 2.1, w, 0.95, 1.1, CONCRETE);
        for (let i = 0; i < 4; i++) {
          const p = f.at(u - w / 2 + 0.6 + i * (w - 1.2) / 3, g + 0.5, 2.1);
          kit.dome(p.x, p.y, p.z, 0.5, i % 2 ? 0x6f7b45 : 0x8a6a35, { seg: 7, squash: 0.9 });
        }
        colliders.push({ r: f.rect(u - w / 2, u + w / 2, 1.55, 2.65), top: g + 0.6 });
      }
    }

    // the footpath along Tin Alley is clear of trees in the photos
    const alley = face(r[6], r[7]);
    return { colliders, clear: [r, alley.rect(-2, alley.L + 2, -0.5, 4.5)] };
  },
};
