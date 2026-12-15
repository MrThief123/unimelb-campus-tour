// Building 161, 33 Monash Road (w23717116): a two-storey buff-orange brick block with white-framed ribbon windows, a
// taller blank entrance bay at its east end (AMSI sign, glazed doors, brick steps with three steel handrails) facing
// Monash Road, and a low metal roof. Also the ground around it: the planted court between it and Chemical
// Engineering 1, and the Chemical Engineering lawn to the east (timber benches, bins, clipped hedge, picket fence,
// three-globe lamp and the date palm).
// Sources: Google Street View photospheres (Sept 2017) along Monash Road, the lawn and the court; satellite view.
// The west face and most of the east face are inferred.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const BRICK = 0xbd8a57, BRICK_D = 0x976a42, COPING = 0x8d877c, FRAME = 0xe9e5da, PANE = 0x454f58, CONC = 0xaaa49a;
const ROOF = 0xa9adae, STEEL = 0x8f9496, BLACK = 0x252325, DARK = 0x33302f, TIMBER = 0x9c8466, TIMBER_D = 0x6e5138;
const PAVE = 0xa9806a, LEAF = [0x5f7038, 0x77803c, 0x4f6136, 0x8a7a34], FLOWER = [0xd9661f, 0xc9422a, 0xe0942c];
const GLYPH = {                                            // stroke font on a 2 x 4 grid
  A: '0003 0314 1423 2320 0222', M: '0004 0412 1224 2420', S: '2414 1403 0312 1221 2110 1000', I: '1014 0020 0424',
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default {
  id: 'building-161', name: 'Building 161',
  replaces: ['w23717116'],
  build({ kit, ground, b }) {
    const bd = b('w23717116'), r = bd.r, base = bd.y0 - 0.9, G = 2.2, T = G + 7.8, TB = G + 10.3;
    const UP = V(0, 1, 0), solids = [];
    const face = (p0, p1) => {                             // u runs from p0; o is metres out from the wall
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const at = (u, y, o = 0) => V(p0[0] + ux * u + nx * o, y, p0[1] + uz * u + nz * o);
      const n = V(nx, 0, nz), rot = Math.atan2(-uz, ux);
      const f = {
        L, at, n, rot,
        p: (u, o = 0) => [p0[0] + ux * u + nx * o, p0[1] + uz * u + nz * o],
        g: (u, o = 0.4) => ground(...f.p(u, o)),
        box(u0, u1, y0, y1, o0, o1, col, surf = 0) {
          const q = at((u0 + u1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, u1 - u0, y1 - y0, o1 - o0, col, { rot, surf });
        },
        panel(u0, u1, y0, y1, o, col, surf = 0) { kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), col, surf, n); },
        wall(a, c, y0, y1, holes = [], depth = 0.18) {
          kit.wall(f.p(a), f.p(c), y0, y1, BRICK, {
            surf: SURF.brick, depth, glass: PANE, trim: BRICK_D,
            openings: holes.map((q) => ({ u: q.u0 - a, w: q.u1 - q.u0, sill: q.y0 - y0, h: q.y1 - q.y0 })),
          });
          for (const q of holes) {
            if (q.door) continue;
            const o = -depth + 0.05, cols = Math.max(1, Math.round((q.u1 - q.u0) / 0.8));
            for (let i = 0; i <= cols; i++) {
              const s = q.u0 + ((q.u1 - q.u0) * i) / cols, k = i % 3 ? 0.035 : 0.07;
              f.panel(Math.max(q.u0, s - k), Math.min(q.u1, s + k), q.y0, q.y1, o, FRAME);
            }
            for (const y of [q.y0 + 0.04, q.y0 + (q.y1 - q.y0) * 0.66, q.y1 - 0.04]) f.panel(q.u0, q.u1, y - 0.04, y + 0.04, o + 0.008, FRAME);
            f.box(q.u0 - 0.08, q.u1 + 0.08, q.y0 - 0.12, q.y0, -0.02, 0.09, BRICK_D, SURF.brick);
          }
        },
        coping(a, c, top) { f.box(a - 0.1, c + 0.1, top - 0.1, top + 0.14, -0.2, 0.1, COPING); },
      };
      return f;
    };
    // two storeys of window groups between u = a and c; skip = spans left blank on the ground floor
    const storeys = (f, a, c, { w = 3.6, gap = 0.5, skip = [] } = {}) => {
      const n = Math.max(1, Math.floor((c - a + gap) / (w + gap))), pitch = (c - a) / n, out = [];
      for (let i = 0; i < n; i++) {
        const u0 = a + pitch * i + gap / 2, u1 = a + pitch * (i + 1) - gap / 2;
        if (!skip.some(([s, t]) => u1 > s && u0 < t)) out.push({ u0, u1, y0: G + 1.15, y1: G + 2.75 });
        out.push({ u0, u1, y0: G + 4.55, y1: G + 6.55 });
      }
      return out;
    };
    const downpipe = (f, u, top) => f.box(u - 0.06, u + 0.06, f.g(u) - 0.1, top - 0.2, 0.01, 0.13, STEEL);

    // ------------------------------------------------------------ Monash Road front (u runs east)
    const zN = (x) => r[7][1] + ((x - r[7][0]) / (r[0][0] - r[7][0])) * (r[0][1] - r[7][1]);
    const BX = 177.4;                                      // west side of the entrance bay
    {
      const f = face(r[7], r[0]), U = ((BX - r[7][0]) / (r[0][0] - r[7][0])) * f.L;
      const wing = storeys(f, 0.4, U - 0.2, { w: 4.6, gap: 0.3 });
      f.wall(0, U, base, T, wing);
      f.coping(0, U, T);
      downpipe(f, 0.3, T); downpipe(f, U - 0.15, T);
      // entrance bay, standing 0.3 m proud
      const bay = face(f.p(U, 0.3), f.p(f.L, 0.3)), W = bay.L, g = bay.g(2.6, 1.8), sill = g + 0.62;
      const door = { u0: 0.9, u1: 4.7, y0: sill, y1: sill + 3.0, door: true };
      bay.wall(0, W, base, TB, [door], 0.3);
      bay.coping(0, W, TB);
      for (const [a, c] of [[0, 0.02], [W - 0.02, W]]) bay.box(a, c, base, TB, -0.3, 0, BRICK, SURF.brick);
      // white aluminium doors, sidelights and transom
      for (const u of [door.u0, door.u0 + 0.85, door.u0 + 1.9, door.u0 + 2.95, door.u1]) bay.panel(Math.max(door.u0, u - 0.06), Math.min(door.u1, u + 0.06), sill, door.y1, -0.25, FRAME);
      for (const y of [sill + 0.06, sill + 2.3, door.y1 - 0.06]) bay.panel(door.u0, door.u1, y - 0.06, y + 0.06, -0.24, FRAME);
      for (const u of [door.u0 + 1.75, door.u0 + 2.05]) bay.box(u - 0.02, u + 0.02, sill + 0.9, sill + 1.4, -0.24, -0.18, STEEL);
      // landing and three brick steps with a nosing strip
      bay.box(door.u0 - 0.35, door.u1 + 0.35, base, sill, -0.02, 0.8, BRICK_D, SURF.brick);
      for (let k = 1; k <= 3; k++) {
        bay.box(door.u0 - 0.35, door.u1 + 0.35, base, sill - k * 0.155, 0.8 + (k - 1) * 0.34, 0.8 + k * 0.34, BRICK_D, SURF.brick);
        bay.box(door.u0 - 0.35, door.u1 + 0.35, sill - k * 0.155, sill - k * 0.155 + 0.025, 0.72 + k * 0.34, 0.8 + k * 0.34, CONC);
      }
      bay.box(door.u0 - 0.35, door.u1 + 0.35, g - 0.2, g + 0.07, 1.82, 2.1, 0xc9c2b2);   // tactile strip
      solids.push({ r: [bay.p(door.u0 - 0.35, 0), bay.p(door.u1 + 0.35, 0), bay.p(door.u1 + 0.35, 1.8), bay.p(door.u0 - 0.35, 1.8)], top: sill });
      const rail = (p, q) => kit.beam(p.toArray(), q.toArray(), 0.06, STEEL);
      for (const u of [door.u0 - 0.25, door.u0 + 1.9, door.u1 + 0.25]) {
        rail(bay.at(u, sill + 0.95, 0.25), bay.at(u, sill + 0.95, 0.8));
        rail(bay.at(u, sill + 0.95, 0.8), bay.at(u, g + 0.95, 1.85));
        rail(bay.at(u, sill, 0.25), bay.at(u, sill + 0.95, 0.25));
        rail(bay.at(u, g, 1.85), bay.at(u, g + 0.95, 1.85));
      }
      // the AMSI board: viewer's left is the east (high u)
      const m = 6.15, sy = g + 3.0;
      bay.box(m - 1.25, m + 1.25, sy, sy + 1.15, -0.02, 0.07, 0xf2efe8);
      const P = (x, y) => bay.at(m - x, y, 0.08);
      kit.tri(P(-1.05, sy + 0.82), P(-0.45, sy + 0.82), P(-0.75, sy + 0.32), 0x6b3f86, 0, bay.n);
      kit.tri(P(-0.9, sy + 0.74), P(-0.6, sy + 0.74), P(-0.75, sy + 0.52), 0xf2efe8, 0, bay.n);
      let x = -0.3;
      for (const ch of 'AMSI') {
        const gw = 0.24, h = 0.42, t = 0.065;
        for (const seg of GLYPH[ch].split(' ')) {
          const [ax, ay, cx, cy] = [...seg].map(Number);
          let p = [x + (ax / 2) * gw, sy + 0.45 + (ay / 4) * h], q = [x + (cx / 2) * gw, sy + 0.45 + (cy / 4) * h];
          const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ex = (dx / l) * t / 2, ey = (dy / l) * t / 2;
          p = [p[0] - ex, p[1] - ey]; q = [q[0] + ex, q[1] + ey];
          const Q = (u, v) => bay.at(m - u, v, 0.085);
          kit.quad(Q(p[0] - ey, p[1] + ex), Q(q[0] - ey, q[1] + ex), Q(q[0] + ey, q[1] - ex), Q(p[0] + ey, p[1] - ex), 0x4a4350, 0, bay.n);
        }
        x += gw + 0.09;
      }
      for (const y of [sy + 0.27, sy + 0.14]) bay.panel(m - 0.9, m + 0.3, y, y + 0.045, 0.085, 0x8a8490);
      // yellow-lidded wheelie bin beside the steps, as usual
      const u = door.u1 + 0.75, bg = bay.g(u, 0.6);
      bay.box(u - 0.3, u + 0.3, bg - 0.05, bg + 1.05, 0.15, 0.85, 0x3f4a44);
      bay.box(u - 0.33, u + 0.33, bg + 1.05, bg + 1.15, 0.12, 0.88, 0xd2a522);
      solids.push({ r: [bay.p(u - 0.33, 0.1), bay.p(u + 0.33, 0.1), bay.p(u + 0.33, 0.9), bay.p(u - 0.33, 0.9)], top: bg + 1.15 });
      // shrubs under the wing windows
      for (let s = 3.5; s < U - 1.5; s += 1.35) {
        const [px, pz] = f.p(s, 0.75), sg = ground(px, pz), h = 0.55 + 0.25 * Math.sin(s * 5);
        const col = LEAF[Math.floor(s) % 3];
        kit.dome(px, sg - 0.08, pz, 0.6, col, { seg: 7, squash: h / 0.6 });
        kit.dome(px + 0.45, sg - 0.08, pz + 0.12, 0.34, LEAF[(Math.floor(s) + 1) % 3], { seg: 6 });
      }
    }

    // ------------------------------------------------------------ the other faces
    {
      // east: entrance bay's flank with a stair window, then the lower wall with a side door
      const a = face(r[0], r[1]);
      const stair = { u0: 1.8, u1: 3.4, y0: G + 2.4, y1: G + 8.2 };
      a.wall(0, a.L, base, TB, [stair]);
      a.coping(0, a.L, TB);
      face(r[1], r[2]).wall(0, face(r[1], r[2]).L, base, TB);
      const e = face(r[2], r[3]), g = e.g(5.2, 0.6);
      const door = { u0: 4.6, u1: 5.9, y0: g, y1: g + 2.4, door: true };
      e.wall(0, e.L, base, T, [door, { u0: 1.0, u1: 2.8, y0: G + 4.6, y1: G + 6.5 }], 0.22);
      e.panel(door.u0 + 0.08, door.u1 - 0.08, g, door.y1 - 0.08, -0.16, DARK);
      e.box(door.u0 - 0.3, door.u1 + 0.3, door.y1 + 0.1, door.y1 + 0.3, -0.02, 0.75, CONC);
      e.coping(0, e.L, T);
      downpipe(e, e.L - 0.3, T);
    }
    {
      // south, onto the court
      const s = face(r[3], r[4]), h = storeys(s, 0.6, s.L - 0.6, { w: 3.1, gap: 1.0, skip: [[7.6, 9.4]] });
      s.wall(0, s.L, base, T, h);
      s.coping(0, s.L, T);
      const g = s.g(8.5);
      for (let y = g + 1.7; y < g + 2.5; y += 0.14) s.panel(8.0, 9.0, y, y + 0.07, 0.03, DARK);
      downpipe(s, 0.3, T); downpipe(s, 11.5, T);
      const w = face(r[4], r[5]);
      w.wall(0, w.L, base, T); w.coping(0, w.L, T);
      const s2 = face(r[5], r[6]);
      s2.wall(0, s2.L, base, T, storeys(s2, 0.6, s2.L - 0.6, { w: 3.4, gap: 0.8 }));
      s2.coping(0, s2.L, T);
      downpipe(s2, s2.L - 0.3, T);
      for (let u = 1.0; u < s.L - 0.5; u += 1.1) {          // bed along the wall
        const [x, z] = s.p(u, 0.55), gg = ground(x, z);
        kit.dome(x, gg - 0.06, z, 0.4, LEAF[Math.floor(u * 2) % 4], { seg: 6, squash: 0.9 + 0.7 * Math.abs(Math.sin(u * 3)) });
      }
    }
    {
      // west, on Stationary Lane, with creeper along the top
      const f = face(r[6], r[7]);
      f.wall(0, f.L, base, T, storeys(f, 0.6, f.L - 0.6, { w: 2.6, gap: 0.9 }));
      f.coping(0, f.L, T);
      downpipe(f, 0.3, T);
      for (let u = 0.3; u < f.L - 0.2; u += 0.55) {
        const y = T - 0.2 - 0.5 * Math.abs(Math.sin(u * 4.1)), s = 0.42 + 0.14 * Math.sin(u * 9);
        kit.quad(f.at(u - s, y, 0.13), f.at(u, y - s * 1.3, 0.13), f.at(u + s, y, 0.13), f.at(u, y + s, 0.13), LEAF[Math.floor(u * 3) % 4], 0, f.n);
      }
    }

    // ------------------------------------------------------------ roofs
    {
      const block = [[BX, zN(BX)], r[0], r[1], r[2], [185.2, -27.2], [BX, -28.3]];
      kit.flat(block, TB - 0.25, 0x8f908c);
      for (const [i, j] of [[3, 4], [4, 5], [5, 0]]) {      // the bay's walls where they stand above the wing
        const f = face(block[i], block[j]);
        f.wall(0, f.L, T - 0.4, TB);
        f.coping(0, f.L, TB);
      }
      // low metal roof over the wing, falling to the south, with standing seams
      const north = (x) => V(x, T + 0.45, zN(x) + 0.35), south = (x) => V(x, T - 0.12, x < 168 ? -27.3 : -22.3);
      kit.quad(north(156.8), north(167.9), south(167.9), south(156.8), ROOF, SURF.slate, UP);
      kit.quad(north(167.9), north(BX), south(BX), south(167.9), ROOF, SURF.slate, UP);
      kit.quad(V(BX, T - 0.12, -28.3), V(185.2, T - 0.12, -27.2), V(184.3, T - 0.12, -20), V(BX, T - 0.12, -20.9), ROOF, SURF.slate, UP);
      for (let x = 158.2; x < BX - 0.3; x += 1.5) {
        const a = north(x), c = south(x);
        kit.beam([a.x, a.y + 0.04, a.z], [c.x, c.y + 0.04, c.z], 0.08, 0xc3c6c6);
      }
      for (const [x, z, w, d, h] of [[180, -32.6, 1.8, 1.3, 0.9], [182.6, -31.8, 1.4, 1.2, 1.1], [182, -29, 2.2, 1.0, 0.6]]) {
        kit.box(x, TB - 0.25, z, w, h, d, 0xbcc0bf, { rot: -0.135 });
        kit.cylinder(x, TB - 0.25 + h, z, 0.34, 0.07, DARK, { seg: 8 });
      }
      for (const [x, z] of [[170.5, -28], [173, -27.5]]) kit.cylinder(x, T - 0.1, z, 0.3, 0.9, STEEL, { seg: 8 });
    }

    // ------------------------------------------------------------ flat paving helper
    const strip = (p0, p1, w, col, lift = 0.07) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, n = Math.ceil(L / 3);
      for (let i = 0; i < n; i++) {
        const q = (t, s) => { const x = p0[0] + ux * t - uz * s, z = p0[1] + uz * t + ux * s; return V(x, ground(x, z) + lift, z); };
        const a = (L * i) / n, c = (L * (i + 1)) / n;
        kit.quad(q(a, -w / 2), q(c, -w / 2), q(c, w / 2), q(a, w / 2), col, SURF.brick, UP);
      }
    };
    strip([BX + 2.9, zN(BX + 2.9) - 2.3], [BX + 3.3, -39.3], 4.2, PAVE, 0.06);    // apron from the footway to the steps

    // ------------------------------------------------------------ court between 161 and Chemical Engineering 1
    const solidBox = (cx, cz, w, h, d, rot = 0) => {
      const c = Math.cos(rot), s = Math.sin(rot);
      solids.push({ r: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + (i * w * c) / 2 + (j * d * s) / 2, cz - (i * w * s) / 2 + (j * d * c) / 2]), top: ground(cx, cz) + h });
    };
    // raised timber vegetable beds of the community garden
    for (const [cx, cz, w, d] of [[181.5, -10.4, 3.2, 1.3], [185.6, -10.0, 3.0, 1.3], [189.6, -9.5, 3.2, 1.3], [182.0, -7.9, 2.6, 1.0], [187.6, -7.2, 3.4, 1.0], [192.4, -11.8, 1.4, 2.6]]) {
      const g = ground(cx, cz), rot = -0.135;
      kit.box(cx, g - 0.1, cz, w, 0.5, d, TIMBER_D, { rot });
      kit.box(cx, g + 0.36, cz, w - 0.2, 0.08, d - 0.2, 0x4f3a2a, { rot });
      for (let i = 0; i < Math.round(w * d * 2.2); i++) {
        const u = (((i * 0.618) % 1) - 0.5) * (w - 0.5), v = (((i * 0.383) % 1) - 0.5) * (d - 0.45);
        const x = cx + u * Math.cos(rot) + v * Math.sin(rot), z = cz - u * Math.sin(rot) + v * Math.cos(rot);
        const flower = i % 7 === 3;
        kit.cone(x, g + 0.4, z, 0.22, 0.22 + 0.2 * ((i * 0.77) % 1), flower ? FLOWER[i % 3] : LEAF[i % 4], { seg: 5, rot: i });
      }
      solidBox(cx, cz, w, 0.5, d, rot);
    }
    // timber bench with a back on the path, and a lattice screen against the stair block
    const bench = (cx, cz, len, rot, back = true) => {
      const g = ground(cx, cz), c = Math.cos(rot), s = Math.sin(rot), at = (u, v) => [cx + u * c + v * s, cz - u * s + v * c];
      for (const u of [-len / 2 + 0.35, 0, len / 2 - 0.35]) {
        const [x, z] = at(u, 0);
        kit.box(x, g - 0.1, z, 0.22, 0.52, 0.42, CONC, { rot });
      }
      for (const v of [-0.16, 0.02, 0.2]) { const [x, z] = at(0, v); kit.box(x, g + 0.42, z, len, 0.07, 0.16, TIMBER, { rot }); }
      if (back) for (const y of [0.66, 0.86]) { const [x, z] = at(0, -0.3); kit.box(x, g + y, z, len, 0.15, 0.06, TIMBER, { rot }); }
      if (back) for (const u of [-len / 2 + 0.35, len / 2 - 0.35]) { const [x, z] = at(u, -0.3); kit.box(x, g + 0.4, z, 0.07, 0.6, 0.07, TIMBER_D, { rot }); }
      solidBox(cx, cz, len, 0.5, 0.6, rot);
    };
    bench(179.8, -15.0, 1.9, 2.6);
    for (let z = -12.4; z <= -6; z += 0.4) {
      const x = 195.5 + (z + 13.8) * -0.14, g = ground(x, z);
      kit.box(x, g - 0.1, z, 0.05, 1.9, 0.07, TIMBER);
    }
    for (const y of [0.7, 1.2, 1.75]) kit.beam([195.3, ground(195.3, -12.4) + y, -12.4], [194.4, ground(194.4, -6) + y, -6], 0.06, TIMBER_D);

    // ------------------------------------------------------------ Chemical Engineering lawn
    // L-shaped timber benches on concrete legs at the Monash Road corner
    bench(195.2, -34.0, 3.6, -0.136, false);
    bench(197.3, -32.7, 2.2, Math.PI / 2 - 0.136, false);
    // pair of steel litter and recycling bins
    for (const [x, z] of [[201.3, -33.0], [202.1, -32.9]]) {
      const g = ground(x, z);
      kit.box(x, g - 0.05, z, 0.68, 1.15, 0.68, 0xc9c8c0, { rot: -0.14 });
      kit.box(x, g + 1.1, z, 0.74, 0.1, 0.74, 0x55585a, { rot: -0.14 });
      kit.box(x, g + 0.62, z - 0.352, 0.4, 0.22, 0.02, x < 201.7 ? 0xa83226 : 0x3c6a46, { rot: -0.14 });
      solidBox(x, z, 0.7, 1.2, 0.7);
    }
    // clipped hedge east of the bins
    for (let i = 0; i < 5; i++) {
      const x = 204.0 + i * 1.45, z = -32.3 + i * 0.2, g = ground(x, z);
      kit.box(x, g - 0.1, z, 1.5, 1.0 + 0.04 * (i % 2), 0.9, i % 2 ? 0x55682f : 0x5d7033, { rot: -0.137 });
      solidBox(x, z, 1.5, 0.9, 0.9, -0.137);
    }
    // black picket fence between the lawn and the walk beside the buildings
    {
      const a = [188.6, -30.8], c = [187.2, -20.4], n = 34;
      const at = (t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
      for (let i = 0; i <= n; i++) { const [x, z] = at(i / n), g = ground(x, z); kit.box(x, g - 0.05, z, 0.05, i % 8 ? 0.95 : 1.1, 0.05, BLACK); }
      for (const y of [0.22, 0.82]) { const [x0, z0] = at(0), [x1, z1] = at(1); kit.beam([x0, ground(x0, z0) + y, z0], [x1, ground(x1, z1) + y, z1], 0.05, BLACK); }
      solids.push({ r: [a, c, [c[0] + 0.15, c[1]], [a[0] + 0.15, a[1]]], top: ground(a[0], a[1]) + 1.0 });
    }
    // planting bed with the three-globe lamp and the Canary Island date palm
    {
      const px = 188.4, pz = -34.6, g = ground(px, pz), H = 11.5;
      for (let i = 0; i < 9; i++) {
        const x = px + Math.cos(i * 2.4) * (0.5 + (i % 3) * 0.25), z = pz + Math.sin(i * 2.4) * (0.6 + (i % 4) * 0.3);
        kit.cone(x, ground(x, z) - 0.05, z, 0.45, 0.55 + 0.1 * (i % 3), LEAF[i % 3], { seg: 6, rot: i });
      }
      kit.cylinder(px, g - 0.2, pz, 0.42, H, 0x7a5c42, { seg: 9, rTop: 0.34 });
      for (let y = 0.8; y < H - 1; y += 0.75) kit.cylinder(px, g + y, pz, 0.47 - y * 0.008, 0.2, 0x664c37, { seg: 9 });
      kit.cylinder(px, g + H - 1.0, pz, 0.4, 1.3, 0x8a6a3c, { seg: 9, rTop: 0.8 });
      const top = V(px, g + H + 0.2, pz);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996, lift = [1.9, 1.0, 0.1][i % 3], reach = [2.0, 3.1, 3.4][i % 3], dx = Math.cos(a), dz = Math.sin(a);
        const mid = V(px + dx * reach * 0.6, top.y + lift, pz + dz * reach * 0.6);
        const tip = V(px + dx * reach, top.y + lift - [0.3, 1.0, 1.8][i % 3], pz + dz * reach);
        const side = V(-dz * 0.42, 0, dx * 0.42), col = [0x6f7a34, 0x5d6c2f, 0x80782f][i % 3];
        for (const n of [UP, V(0, -1, 0)]) {
          kit.tri(top, mid.clone().add(side), mid.clone().sub(side), col, 0, n);
          kit.tri(mid.clone().add(side), tip, mid.clone().sub(side), col, 0, n);
        }
      }
      solidBox(px, pz, 0.9, H, 0.9);
      const lx = 188.3, lz = -37.0, lg = ground(lx, lz);
      kit.cylinder(lx, lg - 0.1, lz, 0.08, 4.6, BLACK, { seg: 7 });
      kit.box(lx, lg + 3.95, lz, 1.0, 0.07, 0.07, BLACK);
      for (const [dx, y] of [[-0.5, 4.02], [0.5, 4.02], [0, 4.5]]) kit.dome(lx + dx, lg + y + 0.22, lz, 0.24, 0xf1ead2, { seg: 8, surf: SURF.lamp });
      for (const [dx, y] of [[-0.5, 4.02], [0.5, 4.02], [0, 4.5]]) kit.cylinder(lx + dx, lg + y, lz, 0.13, 0.22, 0xf1ead2, { seg: 8, rTop: 0.24, surf: SURF.lamp });
      solidBox(lx, lz, 0.3, 4.5, 0.3);
    }

    return {
      colliders: [{ r, top: bd.y + bd.h }, ...solids],
      clear: [r, [[186.5, -37.5], [190.5, -37], [190.5, -32.5], [186.5, -33]]],
    };
  },
};
