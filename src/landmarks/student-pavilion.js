// Student Pavilion (Building 162), Koning Eizenberg with Lyons, 2022. Exposed concrete frame with kinked piers,
// blackbutt cladding, stacked terraces behind galvanised fin balustrades, open stairs on the west, netting scrim
// on the north, tilted metal roofs. Levels and plan positions follow the published floor plans.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const ID = 'w1040958757';
// Building axes: u runs east along the facades, v runs south; origin is the north-east corner.
const OX = 318.62, OZ = -18.73, C = 0.9913, S = 0.1316, ROT = -Math.atan2(S, C);
const xz = (u, v) => [OX + u * C - v * S, OZ + u * S + v * C];

const CONC = 0xb7aea0, SOFFIT = 0xa99c8b, DECK = 0xaaa090, STEEL = 0xc9cbc6, ROOF = 0xc3c6c4;
const TIMBER = [0x9a5c36, 0x87502f, 0xac6d43, 0x76452b, 0xa46238, 0x915a39];
const GLASS = 0x4f5a60, FRAME = 0x2f2c2b, MESH = 0xd8d6cc, KIOSK = 0xdedcd4;
const L2 = 4.4, L3 = 8.4, L4 = 12.4, TOP = 16.5;

export default {
  id: 'student-pavilion', name: 'Student Pavilion', replaces: [ID],
  build({ kit, b }) {
    const bd = b(ID), Y = bd.y, base = bd.y0 - 6;
    const V = (u, v, y) => { const [x, z] = xz(u, v); return new THREE.Vector3(x, Y + y, z); };
    const N = (nu, ny, nv) => new THREE.Vector3(nu * C - nv * S, ny, nu * S + nv * C).normalize();
    const ring = (uv) => uv.map(([u, v]) => xz(u, v));
    const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    const box = (u, v, y0, w, h, d, col, surf = 0) => { const [x, z] = xz(u, v); kit.box(x, Y + y0, z, w, h, d, col, { rot: ROT, surf }); };
    const beam = (a, c, t, col) => kit.beam(V(...a).toArray(), V(...c).toArray(), t, col);
    /** Slab with top, soffit and edges. */
    const deck = (uv, y, t = 0.45, col = CONC) => {
      const r = ring(uv);
      kit.prism(r, Y + y - t, Y + y, col, { cap: false });
      kit.flat(r, Y + y, DECK, { surf: SURF.stone });
      kit.flat(r, Y + y - t, SOFFIT, { down: true });
    };

    // ---- facade strips -------------------------------------------------------------------------------------------
    /** Face from a to b ([u,v]), outward to the right of travel. `spec`: [[width, kind]...] scaled to fit. */
    function face(a, c, y0, y1, spec, seed = 0) {
      const du = c[0] - a[0], dv = c[1] - a[1], L = Math.hypot(du, dv), tu = du / L, tv = dv / L;
      const nu = tv, nv = -tu, n = N(nu, 0, nv);
      const at = (s, y, d = 0) => V(a[0] + tu * s - nu * d, a[1] + tv * s - nv * d, y);
      const quad = (s0, s1, col, surf, d = 0) => kit.quad(at(s0, y0, d), at(s1, y0, d), at(s1, y1, d), at(s0, y1, d), col, surf, n);
      const k = L / spec.reduce((t, q) => t + q[0], 0);
      let s = 0, i = seed;
      for (const [w0, kind] of spec) {
        const w = w0 * k;
        if (kind === 't') {                                   // cladding boards in mixed tones
          const m = Math.max(1, Math.round(w / 0.42));
          for (let j = 0; j < m; j++, i++) quad(s + (w * j) / m, s + (w * (j + 1)) / m, TIMBER[(i * 5 + (i >> 2)) % TIMBER.length], 0);
        } else if (kind === 'c') quad(s, s + w, CONC, 0);
        else {                                                // 'g' window slot, 'G' glazed wall with timber mullions
          const d = 0.2, m = Math.max(1, Math.round(w / 1.25));
          quad(s, s + w, GLASS, SURF.curtain, d);
          for (const [e, sg] of [[s, 1], [s + w, -1]])
            kit.quad(at(e, y0), at(e, y0, d), at(e, y1, d), at(e, y1), FRAME, 0, N(tu * sg, 0, tv * sg));
          for (const [y, sg] of [[y0, 1], [y1, -1]])
            kit.quad(at(s, y), at(s + w, y), at(s + w, y, d), at(s, y, d), FRAME, 0, N(0, sg, 0));
          for (let j = kind === 'G' ? 0 : 1; j < m + (kind === 'G' ? 1 : 0); j++) {
            const p = at(Math.min(L - 0.05, Math.max(0.05, s + (w * j) / m)), y0, 0.08);
            kit.box(p.x, p.y, p.z, 0.09, y1 - y0, 0.16, kind === 'G' ? TIMBER[1] : FRAME, { rot: ROT + Math.atan2(-tv, tu) });
          }
          if (kind === 'G') { const p = at(s, y0 + (y1 - y0) * 0.68, 0.06), q = at(s + w, y0 + (y1 - y0) * 0.68, 0.06); kit.beam(p.toArray(), q.toArray(), 0.1, STEEL); }
        }
        s += w;
      }
    }
    const T = (w) => [w, 't'], g = (w) => [w, 'g'], G = (w) => [w, 'G'];

    // ---- ground floor --------------------------------------------------------------------------------------------
    const gnd = [[-40.5, 3.5], [-3.3, 3.5], [-3.3, 23.5], [-38, 23.5], [-38, 15.7], [-40.5, 15.7]];
    for (let i = 0; i < gnd.length; i++) {
      const a = gnd[i], c = gnd[(i + 1) % gnd.length];
      kit.wall(xz(...a), xz(...c), base, Y, CONC, { surf: 0 });
      face(a, c, 0, L2 - 0.45, [G(1)], i);
    }
    kit.flat(ring(gnd), Y, DECK);
    // east end infill and canopy over the Swanston-side door
    face([-3.3, 3.5], [-3.3, 23.5], 3.0, 3.95, [[1, 'c']]);
    box(-1.4, 17, 3.1, 4.2, 0.35, 9, KIOSK);
    // entry sign on the west glazing: "162 / Student Pavilion"
    box(-40.62, 8.6, 1.0, 0.08, 1.7, 1.1, 0x26333f);
    for (const [y, w, h] of [[2.3, 0.5, 0.22], [1.85, 0.75, 0.11], [1.62, 0.85, 0.11], [1.3, 0.45, 0.07]]) box(-40.68, 8.6, y, 0.04, h, w, P.white);
    // white food kiosk at the south-west, and the white meeting pods on the south side
    function pod(u0, v0, u1, v1, h) {
      box((u0 + u1) / 2, (v0 + v1) / 2, base - Y, u1 - u0, h - (base - Y), v1 - v0, KIOSK);
      box((u0 + u1) / 2, (v0 + v1) / 2, h, u1 - u0 + 0.2, 0.18, v1 - v0 + 0.2, STEEL);
    }
    pod(-41.2, 16.4, -38, 23.4, 3.2);
    for (let v = 17.2; v < 22.5; v += 1.75) box(-41.25, v + 0.6, 1.0, 0.08, 1.4, 1.3, GLASS, SURF.glass);
    box(-41.3, 19.9, 2.55, 0.06, 0.55, 1.5, P.white); box(-41.35, 19.9, 2.7, 0.04, 0.22, 1.0, 0xb23a2c);
    pod(-24.5, 23.5, -13, 25.4, 3.3);
    for (let u = -23.8; u < -14; u += 1.9) box(u + 0.6, 25.43, 0.9, 1.5, 1.8, 0.08, GLASS, SURF.glass);

    // ---- piers: faceted concrete legs that kink as they rise -----------------------------------------------------
    const colliders = [ring(gnd), ring(rect(-41.2, 16.4, -38, 23.4)), ring(rect(-24.5, 23.5, -13, 25.4))];
    function pier(u, v, y0, y1, lean, along = 'u', solid = true) {
      const ym = y0 + (y1 - y0) * 0.58, du = along === 'u' ? 1 : 0, dv = 1 - du;
      const sect = (y, off, w) => {
        const a = w / 2, c = 0.34;
        return [[-a, -c], [a, -c], [a, c], [-a, c]].map(([p, q]) => V(u + off * du + (du ? p : q), v + off * dv + (du ? q : p), y));
      };
      const s = [sect(y0, 0, 0.75), sect(ym, lean, 1.15), sect(y1, lean * 0.35, 0.85)];
      const mid = V(u, v, y0);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, out = s[k][i].clone().add(s[k][j]).multiplyScalar(0.5).sub(sect(k ? ym : y0, k ? lean : 0, 0.1)[0]).setY(0);
        kit.quad(s[k][i], s[k][j], s[k + 1][j], s[k + 1][i], CONC, 0, out.lengthSq() > 1e-4 ? out : mid);
      }
      if (solid) { const r = 0.45; colliders.push(ring(rect(u - r, v - r, u + r, v + r))); }
    }
    for (const u of [-38.7, -31.5, -24.3, -17.2, -10, -2.7]) {
      pier(u, 0.9, base - Y, L2 - 0.4, u % 2 ? 0.7 : -0.7);
      if (u < -24.5 || u > -11) pier(u, 24.0, base - Y, L2 - 0.4, u < -20 ? -0.6 : 0.6);
    }
    pier(-44.6, 2.2, base - Y, L2 - 0.4, 0.8, 'v');
    pier(-44.6, 11.5, base - Y, L2 - 0.4, -0.8, 'v');
    pier(-44.4, 24.4, base - Y, L2 - 0.4, 0.9, 'v');
    for (const [u, v, l] of [[-43.2, 1.2, 0.5], [-42.6, 10.5, -0.6]]) { pier(u, v, L2, L3 - 0.45, l, 'v', false); pier(u, v, L3, L4 - 0.45, -l, 'v', false); }
    pier(-43.6, 22.8, L2, L4 - 0.45, 0.9, 'v', false);
    for (const u of [-38.4, -31.5]) pier(u, 12, L4, 15.7, 0, 'u', false);

    // ---- enclosed levels 2 and 3 ---------------------------------------------------------------------------------
    const W = -39.4;
    deck(rect(W, 0, 0, 24.7), L2, 0.5);
    for (const [y0, y1, k] of [[L2, L3 - 0.4, 0], [L3, L4 - 0.4, 1]]) {
      // south: tall glazing on the west half, blackbutt with narrow slots to the east
      face([0, 24.7], [W, 24.7], y0, y1, k
        ? [T(5.6), g(0.5), T(4.2), g(0.6), T(6), g(0.6), T(2.2), g(2.4), T(1.1), G(16.2)]
        : [T(9), g(1.9), T(5.4), g(0.6), T(2.4), g(1.9), T(1.2), G(17)], k * 7);
      face([W, 0], [0, 0], y0, y1, k
        ? [T(3), g(1.2), T(5), g(2.6), T(4), g(0.6), T(6), G(3.6), T(4), g(1.2), T(5), g(1.8), T(1.4)]
        : [T(1.5), g(2.4), T(5), g(0.6), T(4.5), g(1.2), T(6), g(2.6), T(3.5), G(3.6), T(4), g(1.2), T(3.3)], 3 + k);
      face([0, 0], [0, 24.7], y0, y1, k
        ? [T(3), g(1.3), T(4), G(3.6), T(3.5), g(1), T(5), g(1.4), T(2)]
        : [G(3.6), T(3), g(1), T(4.5), g(2.2), T(4), g(0.8), T(5.6)], 5 + k);
      face([W, 24.7], [W, 0], y0, y1, [G(9), T(2), G(6), T(3), g(1), T(3.7)], k);
    }
    const edge = (y) => { for (const [u0, v0, u1, v1] of [[W, -0.08, 0.08, 0], [0, 0, 0.08, 24.78], [W, 24.7, 0, 24.78]]) kit.prism(ring(rect(u0, v0, u1, v1)), Y + y - 0.4, Y + y + 0.03, CONC); };
    edge(L3); edge(L4);

    // ---- balustrades ---------------------------------------------------------------------------------------------
    /** Galvanised vertical flats along a path of [u,v,y] floor points. */
    function fins(path, { below = 0.55, above = 1.65, gap = 0.27, col = STEEL } = {}) {
      for (let i = 0; i + 1 < path.length; i++) {
        const [au, av, ay] = path[i], [bu, bv, by] = path[i + 1];
        const L = Math.hypot(bu - au, bv - av), n = Math.max(1, Math.round(L / gap));
        const tu = (bu - au) / L, tv = (bv - av) / L, rot = ROT + Math.atan2(-tv, tu);
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n, y = ay + (by - ay) * t;
          const [x, z] = xz(au + (bu - au) * t, av + (bv - av) * t);
          kit.box(x, Y + y - below, z, 0.055, below + above, 0.15, col, { rot });
        }
        beam([au, av, ay + 1.05], [bu, bv, by + 1.05], 0.08, STEEL);
      }
    }
    /** Lighter post-and-rail guard with sagging mesh, as on the first balcony. */
    function guard(path) {
      for (let i = 0; i + 1 < path.length; i++) {
        const [au, av, ay] = path[i], [bu, bv, by] = path[i + 1];
        const n = Math.max(1, Math.round(Math.hypot(bu - au, bv - av) / 1.7));
        for (let j = 0; j <= n; j++) {
          const t = j / n, u = au + (bu - au) * t, v = av + (bv - av) * t, y = ay + (by - ay) * t;
          beam([u, v, y - 0.4], [u, v, y + 1.75], 0.1, STEEL);
        }
        for (const h of [0.45, 1.1, 1.7]) beam([au, av, ay + h], [bu, bv, by + h], h === 1.1 ? 0.08 : 0.035, STEEL);
      }
    }

    // level 2: west balcony wrapping the north-west corner, and north balcony near Swanston Street
    deck([[-44.8, -2.8], [-30, -3.6], [-30, 0], [W, 0], [W, 24.7], [-44.8, 24.7]], L2 - 0.02);
    guard([[-30, 0, L2], [-30, -3.6, L2], [-44.8, -2.8, L2], [-44.8, 24.7, L2], [W, 24.7, L2]]);
    deck(rect(-15.5, -3.2, -2.6, 0), L2 - 0.02);
    guard([[-15.5, 0, L2], [-15.5, -3.2, L2], [-2.6, -3.2, L2], [-2.6, 0, L2]]);
    // south-east concrete balcony parapet at level 2
    deck(rect(-10.8, 24.7, 0.2, 26.3), L2 + 0.1, 0.5);
    box(-5.3, 26.25, L2 - 0.4, 11, 1.55, 0.22, CONC);
    // level 3: finned terrace at the north-west, and the small finned balcony on the south
    deck([[-45, -2.9], [-30, -3.4], [-30, 0], [W, 0], [W, 12.5], [-43.4, 12.5], [-43.4, 7], [-45, 7]], L3);
    fins([[-30, -0.1, L3], [-30, -3.4, L3], [-45, -2.9, L3], [-45, 7, L3]]);
    deck(rect(-10.4, 24.7, -2.4, 27.3), L3);
    fins([[-10.4, 24.7, L3], [-10.4, 27.3, L3], [-2.4, 27.3, L3], [-2.4, 24.7, L3]], { gap: 0.24 });
    // level 4: roof terrace over the whole west end
    const t4 = [[-43.6, -2.6], [-30.1, -2.6], [-24.5, -1.2], [0.15, -1.2], [0.15, 24.85], [-45.2, 24.85], [-43.4, 11.5]];
    deck(t4, L4 + 0.02, 0.5);
    fins([[-45.2, 24.85, L4], [-43.4, 11.5, L4], [-43.6, -2.6, L4], [-30.1, -2.6, L4], [-24.5, -1.2, L4], [0.15, -1.2, L4]]);
    fins([[-25.2, 24.85, L4], [-45.2, 24.85, L4]]);
    // solid concrete upstand below the top windows, south-east and east
    box(-12.5, 24.78, L4 - 0.45, 25.4, 2.05, 0.28, CONC);
    box(0.1, 18.5, L4 - 0.45, 0.28, 2.05, 12.8, CONC);
    guard([[0.15, 12, L4 + 0.1], [0.15, -1.2, L4 + 0.1]]);

    // ---- open stairs ---------------------------------------------------------------------------------------------
    function stair(a, c, w, landing = true) {
      const du = c[0] - a[0], dv = c[1] - a[1], L = Math.hypot(du, dv), su = (-dv / L) * w / 2, sv = (du / L) * w / 2;
      const P4 = (p, s, dy) => V(p[0] + su * s, p[1] + sv * s, p[2] + dy);
      const up = N(0, 1, 0), dn = N(0, -1, 0);
      kit.quad(P4(a, -1, -0.45), P4(a, 1, -0.45), P4(c, 1, -0.45), P4(c, -1, -0.45), SOFFIT, 0, dn);
      for (const s of [-1, 1]) kit.quad(P4(a, s, -0.45), P4(c, s, -0.45), P4(c, s, 0), P4(a, s, 0), CONC, 0, N((-dv / L) * s, 0, (du / L) * s));
      const n = Math.max(2, Math.round(Math.abs(c[2] - a[2]) / 0.19));
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, p = (t) => [a[0] + du * t, a[1] + dv * t];
        const y = a[2] + (c[2] - a[2]) * (c[2] > a[2] ? t0 : t1);
        const p0 = [...p(t0), y], p1 = [...p(t1), y];
        kit.quad(P4(p0, -1, 0), P4(p0, 1, 0), P4(p1, 1, 0), P4(p1, -1, 0), i % 2 ? DECK : 0x9b9284, 0, up);
      }
      for (const s of [-1, 1]) fins([[a[0] + su * s, a[1] + sv * s, a[2]], [c[0] + su * s, c[1] + sv * s, c[2]]], { gap: 0.3 });
      if (landing) for (const p of [a, c]) box(p[0], p[1], p[2] - 0.45, w, 0.44, w, CONC);
    }
    stair([-44.2, 7.5, L3], [-44.2, 17.5, L2], 1.7);        // level 3 down to the first balcony
    stair([-41.4, 12.6, L3], [-44.2, 23.4, L4], 1.8);       // level 3 up to the roof terrace
    deck(rect(-45.2, 16.5, -43.2, 22), L2 - 0.03);
    fins([[-45.2, 18.4, L2], [-45.2, 22, L2], [-43.2, 22, L2]]);
    stair([-33.2, 26.5, 0], [-39.8, 26.5, L2], 2.0);        // ground to level 2 on the south
    deck(rect(-42.5, 24.7, -39.8, 27.5), L2 - 0.04);
    fins([[-39.8, 27.5, L2], [-42.5, 27.5, L2], [-42.5, 24.7, L2]]);
    colliders.push({ r: ring(rect(-37.5, 25.5, -33.4, 27.5)), top: Y + 2.5 });

    // ---- top storey and roofs ------------------------------------------------------------------------------------
    // main pavilion
    const top = [[-25, 2.6], [-2.7, 2.6], [-2.7, 24.6], [-25, 24.6]];
    face(top[2], top[3], L4, TOP, [T(2.7), g(2.1), T(1.2), g(1.4), T(3.1), g(0.8), T(2.5), g(1.4), T(1.3), g(0.7), T(1.6), g(2), g(1.4), g(1.4), T(1.3)].reverse(), 2);
    face(top[0], top[1], L4, TOP, [G(5), T(2), G(6), T(3), G(4), T(2.3)], 4);
    face(top[1], top[2], L4, TOP, [G(6), T(2), g(1.5), T(3), G(7), T(2.5)], 6);
    face(top[3], top[0], L4, TOP, [G(8), T(3), G(8), T(3)], 8);
    // smaller, lower room to its west
    face([-25, 21.2], [-31.7, 21.2], L4, 15.7, [G(2), T(3), g(1), T(0.7)], 9);
    face([-31.7, 21.2], [-31.7, 2.6], L4, 15.7, [G(6), T(2), G(6), T(1.5), g(1.5), T(1.6)], 1);
    face([-31.7, 2.6], [-25, 2.6], L4, 15.7, [T(1), G(4.5), T(1.2)], 3);
    /** Metal roof plate: corner points [u,v,underside], fanned about their centre, with a sloped fascia. */
    function roof(pts, t = 0.75) {
      const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]);
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], d = pts[(i + 1) % pts.length];
        const out = N(d[1] - a[1], 0, a[0] - d[0]);
        const lip = (p) => [p[0] + (p[0] > c[0] ? 0.35 : -0.35), p[1] + (p[1] > c[1] ? 0.35 : -0.35), p[2] + t];
        const a1 = lip(a), d1 = lip(d);
        kit.quad(V(...a), V(...d), V(...d1), V(...a1), ROOF, 0, out);
        kit.tri(V(...a1), V(...d1), V(c[0], c[1], c[2] + t), 0xadb1b0, 0, N(0, 1, 0));
        kit.tri(V(...a), V(...d), V(...c), 0xd2ccc0, 0, N(0, -1, 0));
        beam([a1[0], a1[1], a1[2] + 0.03], [d1[0], d1[1], d1[2] + 0.03], 0.14, STEEL);
      }
    }
    roof([[-25.6, 0.2, TOP + 0.5], [-11, 0.8, TOP], [0.6, -0.4, TOP + 0.9], [0.3, 9, TOP], [1.2, 26, TOP + 1.0], [-25.6, 25.8, TOP]]);
    roof([[-32.6, 1.4, 15.7], [-25.1, 1.4, 15.7], [-25.1, 22.4, 15.7], [-32.6, 22.4, 15.9]], 0.55);
    for (const [u, v] of [[-22, 24.9], [-14, 24.9], [-6, 24.9]]) box(u, v, TOP - 0.25, 0.3, 0.2, 0.15, 0xffd9a0, SURF.lamp);

    // ---- solar pergola over the west terrace ---------------------------------------------------------------------
    for (const u of [-39.8, -33.2]) {
      for (const v of [1, 8, 15, 21.5]) beam([u, v, L4], [u, v, 16.1], 0.18, STEEL);
      beam([u, 0.4, 16.1], [u, 22, 16.1], 0.2, STEEL);
    }
    for (let v = 1.2; v < 22; v += 2.3) {
      beam([-41, v, 16.2], [-32.2, v, 16.2], 0.12, STEEL);
      const q = [V(-40.6, v - 0.55, 16.65), V(-32.6, v - 0.55, 16.65), V(-32.6, v + 0.55, 16.3), V(-40.6, v + 0.55, 16.3)];
      kit.quad(...q, 0x2c3442, 0, N(0, 1, 0.3));
      kit.quad(...q, 0x8b9096, 0, N(0, -1, -0.3));
    }
    // terrace planting and timber benches
    for (let i = 0; i < 16; i++) box(-18 + ((i * 7) % 17), i % 2 ? 1.2 : 0.4, L4, 0.9, 0.35 + (i % 3) * 0.12, 0.5, i % 3 ? P.garden : 0x8d7a45);
    for (const [u, v] of [[-37, 5], [-35, 17], [-41, 4]]) box(u, v, L4, 1.8, 0.5, 0.6, P.timber);
    for (const [u, v] of [[-42, 3], [-42, 14]]) box(u, v, L2, 0.6, 0.55, 1.8, P.timber);

    // ---- netting scrim and light brackets on the north face -------------------------------------------------------
    for (let u = -30; u < -1.5; u += 2.6) {
      const low = L2 + 1.75, high = L4 - 0.5, vb = u > -15.5 && u < -4 ? -3.2 : -0.5;
      const a = [u, vb, low], c = [u + 2.5, vb + 0.0, low], d = [u + 1.9, -1.2, high], e = [u + 0.3, -1.2, high], m = [u + 1.3, -2.2, (low + high) / 2];
      for (const [p, q] of [[a, e], [c, d], [a, m], [m, d], [c, m], [m, e]]) beam(p, q, 0.07, MESH);
      for (let k = 1; k < 7; k++) {
        const t = k / 7, L = (p, q) => p.map((x, i) => x + (q[i] - x) * t);
        beam(L(a, c), L(e, d), 0.028, MESH);
        beam(L(a, e), L(c, d), 0.028, MESH);
      }
    }
    // warm downlights under the balconies
    for (const [u, v, y] of [[-42, 2, L2 - 0.55], [-42, 10, L2 - 0.55], [-30, 1.8, L2 - 0.55], [-9, 1.8, L2 - 0.55], [-42, 5, L3 - 0.55]]) box(u, v, y, 0.3, 0.12, 0.3, 0xffd9a0, SURF.lamp);

    return { colliders, clear: [ring(rect(-48, -4, 2, 28))] };
  },
};
