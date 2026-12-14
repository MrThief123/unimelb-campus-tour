// Ian Potter Museum of Art (OSM w23024027). Three parts, as it stands after the 2025 reopening:
//   - Katsalidis (1998) Swanston Street front, facing east: zinc boxes, a floating concrete band carrying
//     Christine O'Loughlin's four panels of white plaster casts, and a stainless tower behind with an open frame;
//   - the old red-brick wing facing Masson Road (south);
//   - Wood Marsh's concave mirror-steel campus entrance between the two.
// Local frame: u = metres north along the Swanston front from its south corner, d = metres west (into the building).
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const C = {
  zinc: 0x85827d, zincJoint: 0x66635f, steel: 0xd6d3cc, steelJoint: 0xaeaba5, concrete: 0xaaa397, concreteDark: 0x8d877d,
  cast: 0xece7da, castShade: 0xd6cfc0, dark: 0x3a3638, corten: 0x7a4634, red: 0xc8402a, orange: 0xd8652c,
  brick: 0x94432f, brickDark: 0x7c3727, dress: 0xc9a982, frame: 0xe6ded0, mirror: 0xc8cdca, floor: 0xb8b2a6,
};

export default {
  id: 'potter-museum', name: 'Ian Potter Museum of Art',
  replaces: ['w23024027'],
  build({ kit, ground, b }) {
    const bd = b('w23024027');
    const Y = bd.y, base = bd.y0 - 0.6;
    const O = bd.r[3], N = bd.r[2];                              // south and north corners of the east face
    const L = Math.hypot(N[0] - O[0], N[1] - O[1]);
    const a = [(N[0] - O[0]) / L, (N[1] - O[1]) / L], w = [a[1], -a[0]];  // along (north), inward (west)
    const Q = (u, d) => [O[0] + a[0] * u + w[0] * d, O[1] + a[1] * u + w[1] * d];
    const V = (u, d, y) => { const [x, z] = Q(u, d); return new THREE.Vector3(x, Y + y, z); };
    const dirs = { E: [-w[0], -w[1]], W: w, N: a, S: [-a[0], -a[1]] };
    const nv = (k) => new THREE.Vector3(dirs[k][0], 0, dirs[k][1]);

    // Wall between two local points facing `side`. Openings: {c: distance from p (centre), w, sill (above Y), h}.
    const wall = (p, q, side, y0, y1, colour, { openings = [], ...o } = {}) => {
      let A = Q(...p), B = Q(...q);
      const len = Math.hypot(B[0] - A[0], B[1] - A[1]), out = dirs[side];
      const flip = (B[1] - A[1]) * out[0] - (B[0] - A[0]) * out[1] < 0;
      if (flip) [A, B] = [B, A];
      const yb = y0 === 0 ? base : Y + y0;
      kit.wall(A, B, yb, Y + y1, colour, {
        surf: SURF.plain, ...o, openings: openings.map((h) => ({ ...h, u: (flip ? len - h.c : h.c) - h.w / 2, sill: Y + h.sill - yb })),
      });
    };
    // Box in local coordinates.
    const box = (u0, u1, d0, d1, y0, y1, colour, surf = 0) => {
      const r = [Q(u0, d0), Q(u1, d0), Q(u1, d1), Q(u0, d1)];
      kit.prism(r, y0 === 0 ? base : Y + y0, Y + y1, colour, { surf });
      if (y0 > 0) kit.flat(r, Y + y0, colour, { surf, down: true });
    };
    // Thin flat strip on a face (side E/W: plane d, spanning u; side N/S: plane u, spanning d).
    const strip = (side, at, s0, s1, y0, y1, colour, surf = 0) => {
      const p = side === 'E' || side === 'W' ? (s, y) => V(s, at, y) : (s, y) => V(at, s, y);
      kit.quad(p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y1), colour, surf, nv(side));
    };
    const joints = (side, at, s0, s1, y0, y1, step, colour) => {
      for (let s = s0 + step; s < s1 - 0.2; s += step) strip(side, at, s - 0.022, s + 0.022, y0, y1, colour);
    };

    // ---------- Swanston Street front ----------
    // South zinc box: full height to u=7, set back below the concrete band north of that.
    wall([0, 0.6], [5.4, 0.6], 'E', 0, 11.2, C.zinc);
    wall([5.4, 1.1], [7, 1.1], 'E', 0, 11.2, C.dark, { surf: SURF.plain });             // tall slot window
    strip('E', 1.05, 5.55, 6.85, 3.1, 7.6, P.glass, SURF.glass);
    wall([7, 1], [21.4, 1], 'E', 0, 3.0, C.zinc, {
      openings: [8.6, 11.4, 14.2, 17, 19.6].map((c) => ({ c: c - 7, w: 1.5, sill: 0.25, h: 0.7 })), glass: C.dark, depth: 0.2,
    });
    wall([7, 0.6], [21.4, 0.6], 'E', 7.6, 11.2, C.zinc);
    for (const [s0, s1, d, y0, y1] of [[0, 5.4, 0.57, 0, 11.2], [7, 21.4, 0.97, 1.05, 3.0], [7, 21.4, 0.57, 7.6, 11.2]])
      joints('E', d, s0, s1, y0, y1, 0.92, C.zincJoint);
    for (const [s0, s1, d, y] of [[0, 5.4, 0.55, 6.3], [7, 21.4, 0.55, 9.4], [0, 5.4, 0.55, 3.1]])
      strip('E', d, s0, s1, y, y + 0.04, C.zincJoint);
    wall([5.4, 0.6], [5.4, 1.1], 'N', 0, 11.2, C.zinc);
    wall([7, 0.6], [7, 1.1], 'S', 0, 11.2, C.zinc);
    box(-0.02, 21.4, 0.6, 8.4, 10.9, 11.2, C.zinc);                                       // roof of south box
    wall([21.4, 0.6], [21.4, 8.4], 'N', 7.6, 11.2, C.zinc);

    // North ground floor: recessed glazing, slim posts, cafe tables.
    wall([21.4, 2.6], [38.8, 2.6], 'E', 0, 3.0, C.dark, {
      openings: Array.from({ length: 7 }, (_, i) => ({ c: 1.35 + i * 2.45, w: 2.2, sill: 0.15, h: 2.6 })), depth: 0.12, mullion: C.dark,
    });
    wall([21.4, 1], [21.4, 2.6], 'N', 0, 3.0, C.zinc);
    for (const u of [24, 29, 34, 38.5]) kit.cylinder(...[Q(u, 0.5)[0], base, Q(u, 0.5)[1]], 0.11, Y + 3 - base, C.dark, { seg: 6 });
    for (const u of [27, 31.5, 36]) {
      const [x, z] = Q(u, 1.5), y = ground(x, z);
      kit.cylinder(x, y, z, 0.04, 2.4, C.dark, { seg: 5 });
      kit.cone(x, y + 2.1, z, 1.0, 0.5, P.white, { seg: 8 });
      kit.cylinder(x, y + 0.72, z, 0.4, 0.05, P.timber, { seg: 8 });
    }

    // Floating concrete band with four recessed panels.
    const panels = [12.3, 14.65, 17.05, 19.4];
    wall([7, 0], [38.8, 0], 'E', 3.0, 7.6, C.concrete, {
      openings: panels.map((u) => ({ c: u - 7, w: 1.9, sill: 3.4, h: 3.6 })), glass: null, depth: 0.32, surf: SURF.plain, trim: C.concreteDark,
    });
    for (const u of panels) strip('E', 0.32, u - 0.95, u + 0.95, 3.4, 7.0, C.castShade);
    const soffit = (u0, u1, d0, d1, y, colour, down) => kit.flat([Q(u0, d0), Q(u1, d0), Q(u1, d1), Q(u0, d1)], Y + y, colour, { down });
    soffit(7, 38.8, 0, 2.6, 3.0, C.concreteDark, true);
    soffit(7, 38.8, 0, 2.6, 7.6, C.concrete, false);
    for (const [u, side] of [[7, 'S'], [38.8, 'N']]) strip(side, u, 0, 2.6, 3.0, 7.6, C.concrete);
    for (let u = 9.4; u < 38; u += 2.4) strip('E', -0.012, u - 0.012, u + 0.012, 3.0, panels.some((p) => Math.abs(p - u) < 1) ? 3.3 : 7.6, C.concreteDark);
    wall([21.4, 0.9], [38.8, 0.9], 'E', 7.6, 7.75, C.dark);

    // ---------- the plaster casts ----------
    const axis = new THREE.Vector3(0, 1, 0);
    // p(du, dy, out): du to the right (north), dy above ground, out = proud of the band face.
    const castAt = (uc) => (du, dy, out = 0) => V(uc + du, -out, dy);
    const put = (geo, pos, colour, dir = null, scale = null) => {
      const m = new THREE.Matrix4().compose(pos,
        dir ? new THREE.Quaternion().setFromUnitVectors(axis, dir.clone().normalize()) : new THREE.Quaternion(),
        scale || new THREE.Vector3(1, 1, 1));
      kit.add(geo, colour, SURF.plain, m); geo.dispose();
    };
    const rod = (p0, p1, r0, r1, colour, seg = 6) => {
      const d = p1.clone().sub(p0);
      put(new THREE.CylinderGeometry(r1, r0, d.length(), seg), p0.clone().add(p1).multiplyScalar(0.5), colour, d);
    };
    const ball = (pos, r, colour, sx = 1, sy = 1, sz = 1) => put(new THREE.SphereGeometry(r, 7, 5), pos, colour, null, new THREE.Vector3(sx, sy, sz));
    const figure = (p, du, dy, ang, size, out) => {
      const c = Math.cos(ang), s = Math.sin(ang);
      const at = (x, y, o = 0) => p(du + (x * c - y * s) * size, dy + (x * s + y * c) * size, out + o * size);
      rod(at(0, -0.3), at(0, 0.3), 0.15 * size, 0.2 * size, C.cast);
      ball(at(0.04, 0.55, 0.05), 0.14 * size, C.cast);
      rod(at(-0.08, -0.3), at(-0.3, -0.85, 0.12), 0.11 * size, 0.06 * size, C.castShade);
      rod(at(0.1, -0.3), at(0.45, -0.62, 0.2), 0.11 * size, 0.06 * size, C.cast);
      rod(at(0.15, 0.25), at(0.55, 0.55, 0.15), 0.07 * size, 0.045 * size, C.cast);
      rod(at(-0.15, 0.25), at(-0.45, 0.0, 0.1), 0.07 * size, 0.045 * size, C.castShade);
    };
    { // 1: a toppled Doric column
      const p = castAt(panels[0]);
      rod(p(0.5, 3.5, 0.15), p(-0.15, 6.5, 0.5), 0.48, 0.4, C.cast, 10);
      kit.beam(p(-0.52, 6.62, 0.55).toArray(), p(0.2, 6.8, 0.55).toArray(), 0.42, C.cast);
      rod(p(-0.75, 3.5, 0.2), p(0.0, 5.6, 0.2), 0.19, 0.19, C.cast, 8);
      rod(p(-0.3, 4.4, 0.05), p(0.62, 3.75, 0.6), 0.29, 0.29, C.castShade, 10);
      kit.beam(p(-0.85, 5.7, 0.25).toArray(), p(-0.45, 6.0, 0.25).toArray(), 0.38, C.castShade);
      kit.beam(p(0.55, 5.9, 0.15).toArray(), p(0.85, 6.7, 0.15).toArray(), 0.22, C.castShade);
    }
    { // 2: the winged Victory among torsos
      const p = castAt(panels[1]);
      rod(p(0.05, 4.5, 0.35), p(-0.05, 6.0, 0.45), 0.42, 0.2, C.cast, 8);
      ball(p(-0.06, 6.15, 0.48), 0.22, C.cast, 1, 1.2, 1);
      for (const [x0, y0, x1, y1, x2, y2] of [[0, 5.9, 0.9, 6.95, 0.6, 5.7], [0, 5.9, 0.75, 6.5, 0.35, 5.2], [-0.1, 5.8, -0.85, 6.6, -0.7, 5.5]]) {
        const A = p(x0, y0, 0.28), B = p(x1, y1, 0.5), D = p(x2, y2, 0.25);
        kit.tri(A, B, D, C.cast, 0, nv('E'));
      }
      figure(p, -0.45, 4.0, 1.9, 0.95, 0.2); figure(p, 0.45, 3.9, -1.3, 0.85, 0.22); figure(p, -0.55, 5.2, -0.3, 0.7, 0.15);
      ball(p(0.3, 3.65, 0.3), 0.24, C.cast, 1.5, 0.8, 1);
    }
    { // 3: tumbling athletes and the discus thrower
      const p = castAt(panels[2]);
      for (const [du, dy, ang, s, o] of [[-0.2, 6.45, -0.7, 0.9, 0.25], [0.45, 6.25, 0.9, 0.7, 0.15], [-0.4, 5.55, 2.5, 0.95, 0.2],
        [0.3, 5.0, -2.0, 0.9, 0.3], [-0.35, 4.35, 1.4, 0.85, 0.22], [0.4, 3.95, -0.9, 0.8, 0.2], [-0.45, 3.7, 1.7, 0.75, 0.18]])
        figure(p, du, dy, ang, s, o);
      put(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 10), p(0.55, 6.9, 0.35), C.cast, nv('E'));
      rod(p(-0.1, 3.5, 0.1), p(0.55, 4.5, 0.2), 0.22, 0.2, C.castShade, 8);
    }
    { // 4: urns and vases
      const p = castAt(panels[3]);
      for (const [du, dy, r, tx, ty, to] of [[-0.45, 6.55, 0.26, -0.3, 1, 0.4], [0.35, 6.55, 0.34, 0.6, 0.6, 0.8], [-0.35, 5.8, 0.36, 0.2, 0.4, 1],
        [0.4, 5.6, 0.28, -0.8, 0.5, 0.3], [0.0, 4.9, 0.4, 0.3, 0.3, 1], [-0.5, 4.3, 0.34, -0.4, 1, 0.2], [0.45, 4.25, 0.36, 1, -0.2, 0.5],
        [-0.05, 3.75, 0.3, -0.7, -0.6, 0.6], [-0.55, 3.55, 0.22, 0, 1, 0.3], [0.55, 3.55, 0.24, 0.4, -0.7, 0.8]]) {
        const c = p(du, dy, 0.18), d = p(du + tx, dy + ty, 0.18 + to).sub(c).normalize();
        ball(c, r, C.cast);
        rod(c.clone().addScaledVector(d, r * 0.7), c.clone().addScaledVector(d, r * 1.7), r * 0.4, r * 0.5, C.cast, 8);
        put(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.07, 8), c.clone().addScaledVector(d, r * 1.72), C.castShade, d);
      }
    }

    // ---------- lettering (tiny stroke font on a 4 x 6 grid) ----------
    const F = {
      T: '0646 2620', H: '0006 4046 0343', E: '4606 0600 0040 0333', I: '2026', A: '0026 2640 1232', N: '0006 0640 4046',
      P: '0006 0636 3645 4544 4433 3303', O: '0006 0646 4640 4000', R: '0006 0636 3645 4544 4433 3303 2340',
      M: '0006 0623 2346 4640', U: '0600 0040 4046', S: '4606 0603 0343 4340 4000', F: '0006 0646 0333', ' ': '',
    };
    const text = (str, u, d, y, h, colour, t = h * 0.17) => {
      const s = h / 6, adv = (ch) => (ch === 'I' ? 3 : ch === ' ' ? 3.5 : 5.6) * s;
      for (const ch of str) {
        for (const seg of (F[ch] || '').split(' ').filter(Boolean)) {
          const [x0, y0, x1, y1] = [...seg].map(Number), off = ch === 'I' ? -1.5 : 0;
          const p0 = [u + (x0 + off) * s, y + y0 * s], p1 = [u + (x1 + off) * s, y + y1 * s];
          const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ex = (p1[0] - p0[0]) / len * t / 2, ey = (p1[1] - p0[1]) / len * t / 2;
          kit.quad(V(p0[0] - ex + ey, d, p0[1] - ey - ex), V(p1[0] + ex + ey, d, p1[1] + ey - ex),
            V(p1[0] + ex - ey, d, p1[1] + ey + ex), V(p0[0] - ex - ey, d, p0[1] - ey + ex), colour, 0, nv('E'));
        }
        u += adv(ch);
      }
    };
    text('THE IAN POTTER MUSEUM OF ART', 11.3, 0.93, 1.75, 0.5, C.red);
    text('POTTER', 35.6, -0.04, 5.0, 0.42, C.orange);
    for (let u = 21.6; u < 27.4; u += 0.32) strip('E', -0.02, u, u + 0.2, 3.75, 3.92, C.dark);

    // ---------- upper storeys behind the front ----------
    // Dark glazed link with thin floor slabs.
    box(21.4, 24, 6.5, 20, 7.6, 16.4, C.dark);
    box(14, 24, 8.5, 20, 11.2, 16.4, C.dark);
    for (const y of [13.6, 16.4]) box(13.6, 24.2, 7.9, 20.2, y, y + 0.35, C.concrete);
    for (let u = 14.6; u < 23.6; u += 0.9) strip('E', 8.47, u, u + 0.65, 14.1, 16.2, P.glass, SURF.glass);
    // Weathered steel box under the tower's overhang.
    box(23.8, 33, 4.6, 12, 7.6, 10.4, C.corten);
    box(33, 38.7, 6, 12, 7.6, 10.4, C.dark);
    // Stainless tower; the north-east top corner is cut out as a terrace.
    const t0 = 23.8, t1 = 38.7, d0 = 2.4, d1 = 14;
    box(t0, t1, d0, d1, 10.4, 15.4, C.steel);
    box(t0, 32.6, d0, d1, 15.4, 20.9, C.steel);
    box(32.6, t1, 6.2, d1, 15.4, 20.9, C.steel);
    soffit(t0, t1, d0, d1, 10.39, C.concreteDark, true);
    joints('E', d0 - 0.012, t0, t1, 10.4, 15.4, 0.93, C.steelJoint);
    joints('E', d0 - 0.012, t0, 32.6, 15.4, 20.9, 0.93, C.steelJoint);
    joints('N', t1 + 0.012, d0, d1, 10.4, 15.4, 0.93, C.steelJoint);
    joints('S', t0 - 0.012, d0, d1, 16.4, 20.9, 0.93, C.steelJoint);
    for (const y of [13.2, 17.9]) strip('E', d0 - 0.015, t0, y > 15.4 ? 32.6 : t1, y, y + 0.035, C.steelJoint);
    strip('E', 6.17, 32.7, 36, 15.45, 19.4, C.corten);
    strip('N', 32.62, d0 + 0.3, 6.1, 15.45, 19.4, P.glass, SURF.glass);
    strip('E', d0 + 0.05, 32.6, t1, 15.45, 16.45, 0x9fb0ad, SURF.glass);
    strip('N', t1 - 0.05, d0, 6.2, 15.45, 16.45, 0x9fb0ad, SURF.glass);
    box(32, 39.6, 1.5, 6.2, 20.2, 21.1, C.steel);                       // projecting frame
    box(38.6, 39.6, 1.5, 2.7, 15.0, 20.2, C.steel);
    box(34, 39.6, 1.5, 2.7, 15.0, 15.45, C.steel);

    // ---------- gallery block, north and west faces ----------
    box(14, 37.2, 8.4, 28.6, 0, 11.0, C.concrete);
    box(26.8, 37.6, 28.6, 33.4, 0, 8.6, C.zinc);
    box(2.6, 26.8, 27.6, 28.6, 0, 8.6, C.concreteDark);
    wall([38.8, 0.6], [38.8, 9], 'N', 0, 3.0, C.dark, { openings: [1.6, 4.2, 6.8].map((c) => ({ c, w: 2.2, sill: 0.15, h: 2.6 })), mullion: C.dark });
    wall([38.8, 0], [38.8, 2.6], 'N', 3.0, 7.6, C.concrete);
    wall([38.8, 2.6], [38.8, 9], 'N', 3.0, 10.4, C.zinc);
    joints('N', 38.83, 2.6, 9, 3.0, 10.4, 0.92, C.zincJoint);
    wall([21.4, 2.6], [38.8, 2.6], 'E', 7.6, 8.2, C.dark);
    wall([37.2, 9], [37.2, 28.6], 'N', 0, 11.0, C.zinc, { openings: [3, 9, 15].map((c) => ({ c, w: 1.2, sill: 5.5, h: 3.2 })), mullion: C.dark });
    joints('N', 37.23, 9, 28.6, 0, 5.4, 0.92, C.zincJoint);
    wall([37.2, 9], [38.8, 9], 'W', 0, 11.0, C.zinc);
    soffit(21.4, 38.8, 0.6, 9, 10.4, C.concreteDark, false);

    // ---------- red-brick wing on Masson Road ----------
    const su = 1.2, da = 8.4, db = 27.6, nu = 14, H = 10.6;
    const bays = [14.3, 18.45, 22.6], brick = { surf: SURF.brick, trim: C.dress, mullion: C.frame, depth: 0.28 };
    const sWin = [];
    for (const d of bays) for (const off of [-0.8, 0.8]) {
      sWin.push({ c: d + off - da, w: 1.15, sill: 1.55, h: 3.0 }, { c: d + off - da, w: 1.15, sill: 5.7, h: 2.6, arch: 'round' },
        { c: d + off - da, w: 0.9, sill: 0.15, h: 0.65 });
    }
    sWin.push({ c: 26 - da, w: 1.2, sill: 1.55, h: 3.0 }, { c: 26 - da, w: 1.2, sill: 5.7, h: 2.6, arch: 'round' });
    wall([su, da], [su, db], 'S', 0, H, C.brick, { ...brick, openings: sWin });
    for (const d of [12.25, 16.4, 20.5, 24.65, 27.35]) {                 // buttresses with stone weatherings
      box(su - 0.45, su, d - 0.3, d + 0.3, 0, 4.9, C.brickDark, SURF.brick);
      box(su - 0.52, su, d - 0.34, d + 0.34, 4.9, 5.15, C.dress, SURF.stone);
      box(su - 0.25, su, d - 0.27, d + 0.27, 5.15, 7.9, C.brickDark, SURF.brick);
      box(su - 0.3, su, d - 0.3, d + 0.3, 7.9, 8.1, C.dress);
    }
    for (const [y, h] of [[0.95, 0.3], [4.85, 0.22], [9.35, 0.28], [H - 0.2, 0.3]]) box(su - 0.09, su, 11.7, db, y, y + h, C.dress, SURF.stone);
    for (const d of bays) for (const off of [-0.8, 0.8]) for (let i = 0; i < 6; i++) {
      const p = (k) => V(su - 0.06, d + off + Math.cos(k * Math.PI / 6) * 0.68, 7.72 + Math.sin(k * Math.PI / 6) * 0.68);
      kit.beam(p(i).toArray(), p(i + 1).toArray(), 0.16, C.brickDark, { surf: SURF.brick });
    }
    wall([su, db], [nu, db], 'W', 0, H, C.brick, {
      ...brick, openings: [2.6, 6.4, 10.2].flatMap((c) => [{ c, w: 1.1, sill: 1.55, h: 3 }, { c, w: 1.1, sill: 5.7, h: 2.7, arch: 'pointed' }]),
    });
    wall([nu, da], [nu, db], 'N', 0, H, C.brick, { surf: SURF.brick });
    for (const y of [4.85, 9.35]) box(su, nu, db, db + 0.08, y, y + 0.24, C.dress, SURF.stone);
    // Roof: ridge running east-west, parapet gables with pinnacles at each end.
    {
      const um = (su + nu) / 2, eave = 10.5, ridge = 14.2;
      for (const [e, side] of [[su + 0.3, 'S'], [nu - 0.3, 'N']])
        kit.quad(V(e, da, eave), V(e, db, eave), V(um, db, ridge), V(um, da, ridge), P.slate, SURF.slate,
          nv(side).multiplyScalar(ridge - eave).setY(um - su));
      for (const d of [da, db - 0.02]) {
        const side = d === da ? 'E' : 'W';
        kit.tri(V(su, d, H), V(nu, d, H), V(um, d, ridge + 0.35), C.brick, SURF.brick, nv(side));
        for (const u of [su, nu]) kit.beam(V(u, d, H).toArray(), V(um, d, ridge + 0.4).toArray(), 0.28, C.dress, { surf: SURF.stone });
      }
      for (const [u, d] of [[su + 0.15, db - 0.15], [su + 0.15, da + 3.6], [nu - 0.15, db - 0.15]]) {
        box(u - 0.28, u + 0.28, d - 0.28, d + 0.28, H, 12.3, C.brick, SURF.brick);
        const [x, z] = Q(u, d);
        kit.cone(x, Y + 12.3, z, 0.42, 1.0, C.dress, { seg: 4, surf: SURF.stone });
      }
      for (const d of [11.6, 16.6]) {                                    // the chimneys seen over the zinc box
        box(um - 0.45, um + 0.45, d - 0.6, d + 0.6, 12.5, 15.3, C.brick, SURF.brick);
        box(um - 0.55, um + 0.55, d - 0.7, d + 0.7, 15.3, 15.6, C.dress, SURF.stone);
      }
    }

    // South face of the front strip: brick bay between the entrance and the Swanston corner.
    wall([0.02, 2.4], [0.02, da], 'S', 0, 10.9, C.brick, {
      ...brick, openings: [3.55, 5.35, 7.2].flatMap((d) => [1.3, 4.6, 7.9].map((sill) => ({ c: d - 2.4, w: 1.35, sill, h: 2.4 }))),
    });
    for (const y of [4.0, 7.3, 10.6]) box(-0.07, 0.02, 2.4, da, y, y + 0.28, C.dress, SURF.stone);
    wall([0.02, da], [su, da], 'W', 0, 10.9, C.brick, { surf: SURF.brick });
    // Stainless/zinc corner that wraps round from Swanston Street.
    box(-0.45, 0.6, 0.1, 2.4, 0, 3.4, C.steel);
    box(-0.25, 0.6, 0.35, 2.4, 3.4, 8.6, C.zinc);
    box(-0.45, 0.6, 0.1, 2.4, 8.6, 11.3, C.steel);
    for (const y of [1.6, 5.2, 6.9, 10]) strip('S', y < 3.4 || y > 8.6 ? -0.47 : -0.27, 0.35, 2.4, y, y + 0.04, C.steelJoint);

    // ---------- Wood Marsh entrance: concave mirror steel with an arched door ----------
    const pc = 8.6, hw = 3.15, ah = 1.72, spring = 4.55, top = 7.6;
    const face = (d) => -0.55 - 0.8 * ((d - pc) / hw) ** 2;              // u of the mirror surface (negative = south)
    const arch = (d) => (Math.abs(d - pc) < ah ? spring + Math.sqrt(ah * ah - (d - pc) ** 2) : 0);
    const ds = [-hw, -2.75, -2.3, -ah, -1.55, -1.2, -0.65, 0, 0.65, 1.2, 1.55, ah, 2.3, 2.75, hw].map((v) => v + pc);
    const tint = [0xbfc4bd, 0x98a088, 0xd5dad8, 0x8f8479];               // faked reflections: sky, leaves, brick
    for (let i = 0; i < ds.length - 1; i++) {
      const p = ds[i], q = ds[i + 1], lowP = arch(p + 1e-4), lowQ = arch(q - 1e-4);
      const n = nv('S').addScaledVector(nv('W'), (face(q) - face(p)) / (q - p)).normalize();
      const cuts = lowP || lowQ ? [[lowP, lowQ, top, top, 0xd8ddda]]
        : [[0, 0, 2.2, 2.2, tint[(i * 3 + 1) % 4]], [2.2, 2.2, 5, 5, tint[(i + 2) % 4]], [5, 5, top, top, 0xd4dad9]];
      for (const [a0, a1, b0, b1, colour] of cuts)
        kit.quad(V(face(p), p, a0), V(face(q), q, a1), V(face(q), q, b1), V(face(p), p, b0), colour, SURF.plain, n);
      kit.quad(V(face(p), p, top), V(face(q), q, top), V(1.2, q, top), V(1.2, p, top), C.zinc, 0, new THREE.Vector3(0, 1, 0));
    }
    for (const d of [pc - hw, pc + hw]) strip(d < pc ? 'E' : 'W', d, face(d), 1.2, 0, top, C.dark);
    const du = -0.2;                                                      // door plane, proud of the brick behind
    // polished rim of the arch and its reveals
    const rim = [V(face(pc + ah), pc + ah, 0)];
    for (let i = 0; i <= 10; i++) {
      const d = pc + ah * Math.cos(i * Math.PI / 10);
      rim.push(V(face(d), d, spring + ah * Math.sin(i * Math.PI / 10)));
    }
    rim.push(V(face(pc - ah), pc - ah, 0));
    for (let i = 0; i < rim.length - 1; i++) {
      const p = rim[i], q = rim[i + 1];                               // reveal from the mirror back to the doors
      const back = (v) => v.clone().addScaledVector(nv('N'), du + 0.08 - ((v.x - O[0]) * a[0] + (v.z - O[1]) * a[1]));
      kit.quad(p, q, back(q), back(p), 0x8c8a84, SURF.plain);
      kit.beam(p.toArray(), q.toArray(), 0.14, 0xe8e6df);
    }
    strip('S', du + 0.08, pc - ah, pc + ah, 0, spring + ah, 0xd9cfbd, SURF.lamp);
    strip('S', du + 0.04, pc - ah, pc + ah, 0, 3.0, P.glass, SURF.glass);
    for (const d of [pc - ah + 0.1, pc - 0.04, pc + ah - 0.18]) strip('S', du, d, d + 0.08, 0, 3.0, C.frame);
    strip('S', du - 0.04, pc - ah, pc + ah, 3.0, 3.55, C.mirror);
    // forecourt paving
    {
      const ring = Array.from({ length: 12 }, (_, i) => {
        const t = i / 11 * Math.PI;
        return Q(face(pc) - 0.2 - Math.sin(t) * 3.2, pc + Math.cos(t) * 3.4);
      });
      const y = Math.max(...ring.map((p) => ground(p[0], p[1]))) + 0.05;
      kit.flat(ring, y, C.floor);
    }

    const rect = (u0, u1, d0_, d1_) => [Q(u0, d0_), Q(u1, d0_), Q(u1, d1_), Q(u0, d1_)];
    return {
      colliders: [bd.r, rect(-1.4, 1.3, pc - hw, pc + hw)],
      clear: [bd.r, rect(-5, 1.3, 4.5, 12.5), rect(0, 39, -1.2, 1)],
    };
  },
};
