// Chemical Engineering 1 (Building 165, w23717197) and 2 (Building 167, w23766379).
// Building 165: a buff-brick laboratory slab ribbed with full-height white precast fins and brick piers that rise past
// the roof, grey metal-clad service bays hung off the south side over louvres and roller doors, a dark glazed bay over
// the driveway entrance near the south-west corner, and a white panel-clad west block on raked concrete piers facing
// Stationary Lane. Gas cage and steel stair at the east end.
// Building 167: orange brick with rendered piers, tall steel windows, ivy on the north end, ducts across a flat roof.
// Sources: Google Street View photospheres (Sept 2017 and Aug 2018) from the lanes and garden, satellite view (roofs).
import * as THREE from 'three';
import { SURF, area } from '../kit.js';

const BRICK = 0xb79a73, BRICK_D = 0x8f7657, FIN = 0xe3dccb, CONC = 0xa39d91, CLAD = 0xa9adac, CLAD_L = 0xd9d9d3;
const JOINT = 0x9c9d98, FRAME = 0x55524e, PANE = 0x4a545c, DARK = 0x2b2a2a, MESH = 0x6d7072, STEEL = 0x8d9294;
const ORANGE = 0xb0462c, RED = 0xa83226, YELLOW = 0xd6a521, ROOF = 0xc9c9c2, DUCT = 0xb4b8b8, BLACK = 0x222021;
const ORBRICK = 0xb5754a, ORBRICK_D = 0x935b38, PIER = 0xc29a66, SILL = 0x9d8a6c, WHITE = 0xe6e1d3;
const IVY = [0x5d6b33, 0x6e7436, 0x7d6a2e, 0x8a4a2a, 0x56622f], PAVE = 0xa57b60, KERB = 0x8f8a82;

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// move every edge of a ring `d` metres inwards
function inset(r, d) {
  const n = r.length, sign = area(r) > 0 ? 1 : -1;
  const line = r.map((p, i) => {
    const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
    return { x: p[0] - uz * sign * d, z: p[1] + ux * sign * d, ux, uz };
  });
  return r.map((p, i) => {
    const a = line[(i + n - 1) % n], b = line[i], den = a.ux * b.uz - a.uz * b.ux;
    if (Math.abs(den) < 0.2) return [b.x, b.z];
    const t = ((b.x - a.x) * b.uz - (b.z - a.z) * b.ux) / den;
    return [a.x + a.ux * t, a.z + a.uz * t];
  });
}

export default {
  id: 'chemical-engineering', name: 'Chemical Engineering',
  replaces: ['w23717197', 'w23766379'],
  build({ kit, ground, b }) {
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
        wall(a, c, y0, y1, holes = [], col = BRICK, { depth = 0.25, glass = PANE, trim = BRICK_D, surf = SURF.brick } = {}) {
          kit.wall(f.p(a), f.p(c), y0, y1, col, {
            surf, depth, glass, trim, openings: holes.map((q) => ({ u: q.u0 - a, w: q.u1 - q.u0, sill: q.y0 - y0, h: q.y1 - q.y0 })),
          });
        },
        // glazing bars just in front of the pane of an opening
        bars(q, cols, rows, depth = 0.25, col = FRAME, t = 0.05) {
          const o = -depth + 0.04;
          for (let i = 0; i <= cols; i++) {
            const s = q.u0 + ((q.u1 - q.u0) * i) / cols;
            f.panel(Math.max(q.u0, s - t), Math.min(q.u1, s + t), q.y0, q.y1, o, col);
          }
          for (let j = 0; j <= rows; j++) {
            const y = q.y0 + ((q.y1 - q.y0) * j) / rows;
            f.panel(q.u0, q.u1, Math.max(q.y0, y - t), Math.min(q.y1, y + t), o + 0.008, col);
          }
        },
        louvre(u0, u1, y0, y1, o = 0, col = STEEL) {
          f.box(u0 - 0.08, u1 + 0.08, y0 - 0.08, y1 + 0.08, o - 0.05, o + 0.03, FRAME);
          for (let y = y0 + 0.05; y < y1 - 0.1; y += 0.2) f.box(u0, u1, y, y + 0.09, o, o + 0.08, col);
        },
      };
      return f;
    };
    // a strip of brick paving and a kerb along a face, following the ground
    const paving = (f, a, c, o0, o1, kerb = true) => {
      for (let u = a; u < c - 0.05; u += 3) {
        const v = Math.min(c, u + 3);
        const q = (s, o, lift) => { const [x, z] = f.p(s, o); return V(x, ground(x, z) + lift, z); };
        kit.quad(q(u, o0, 0.06), q(v, o0, 0.06), q(v, o1, 0.06), q(u, o1, 0.06), PAVE, SURF.brick, V(0, 1, 0));
        if (kerb) kit.quad(q(u, o1, 0.08), q(v, o1, 0.08), q(v, o1 + 0.18, 0.08), q(u, o1 + 0.18, 0.08), KERB, 0, V(0, 1, 0));
      }
    };
    const bollard = (x, z, col, h = 1.0, r = 0.1) => kit.cylinder(x, ground(x, z) - 0.1, z, r, h + 0.1, col, { seg: 7 });
    const extra = [];                                      // small solids outside the footprints

    // ================================================================ Chemical Engineering 1
    {
      const bd = b('w23717197'), r = bd.r, W = inset(r, 0.45);
      const F = bd.y - 0.4, FH = 3.9, T = F + 15.6, base = bd.y0 - 0.9;
      const edge = (i) => face(W[i], W[(i + 1) % W.length]);
      const coping = (f, top, col = CONC) => f.box(-0.15, f.L + 0.15, top - 0.05, top + 0.18, -0.15, 0.14, col);

      // one full-height white fin, and a brick pier that stops just above the roof
      const fin = (f, u, w = 0.5, top = T + 0.9) => f.box(u - w / 2, u + w / 2, base, top, 0, 0.62, FIN);
      // punched windows on every floor between u0 and u1, each under a concrete hood
      const holesFor = (f, u0, u1, { ground: gf = true, w = 1.25 } = {}) => {
        const m = (u0 + u1) / 2, ww = Math.min(w, u1 - u0 - 0.35), out = [];
        for (let k = gf ? 0 : 1; k < 4; k++) out.push({ u0: m - ww / 2, u1: m + ww / 2, y0: F + FH * k + 1.15, y1: F + FH * k + 3.15 });
        return out;
      };
      const dress = (f, q) => {
        f.bars(q, 1, 3);
        f.box(q.u0 - 0.3, q.u1 + 0.3, q.y1 + 0.02, q.y1 + 0.34, -0.02, 0.36, CONC);
        f.box(q.u0 - 0.05, q.u1 + 0.05, q.y0 - 0.1, q.y0, -0.02, 0.07, SILL);
      };
      const bays = (i, n, { gf = true, piers = true } = {}) => {
        const f = edge(i), pitch = f.L / n, holes = [];
        for (let k = 0; k < n; k++) holes.push(...holesFor(f, pitch * k + (piers ? 1.6 : 0.3), pitch * (k + 1) - 0.25, { ground: gf }));
        f.wall(0, f.L, base, T, holes);
        for (const q of holes) dress(f, q);
        for (let k = 0; k < n; k++) {
          fin(f, pitch * k + 0.3);
          if (piers) f.box(pitch * k + 0.55, pitch * k + 1.6, base, T + 0.45, -0.02, 0.34, BRICK, SURF.brick);
        }
        fin(f, f.L - 0.25);
        coping(f, T);
        return f;
      };

      // ------------------------------------------------------------ north faces
      bays(0, 5, { piers: false });
      bays(19, 3, { piers: false });
      for (const i of [15, 16, 17, 18]) {
        const f = edge(i), holes = holesFor(f, 0.15, f.L - 0.15, { w: 1.9 });
        f.wall(0, f.L, base, T - 0.6, holes);
        for (const q of holes) dress(f, q);
        coping(f, T - 0.6);
        if (i % 2) fin(f, f.L - 0.15, 0.4, T);
      }

      // ------------------------------------------------------------ north-east stair and service block
      for (const i of [1, 2, 3, 4, 5, 6]) {
        const f = edge(i), top = T - 1.2, holes = [];
        if (i === 3) for (let k = 0; k < 4; k++) holes.push({ u0: 0.6, u1: f.L - 0.6, y0: F + FH * k + 1.5, y1: F + FH * k + 2.7 });
        if (i === 2) holes.push({ u0: 3.0, u1: 4.7, y0: f.g(3.8), y1: f.g(3.8) + 2.5 });
        f.wall(0, f.L, base, top, holes);
        for (const q of holes) f.bars(q, i === 3 ? 5 : 2, 1);
        coping(f, top);
        if (i === 2) {
          const g = f.g(3.8);
          f.box(2.4, 5.3, g + 2.75, g + 3.0, -0.02, 0.8, CONC);
          f.box(2.6, 5.1, g - 0.2, g + 0.1, -0.02, 0.7, CONC);
          for (const u of [1.0, 7.6]) f.box(u, u + 0.12, base, top - 0.4, 0, 0.14, BRICK_D);
        }
      }

      // ------------------------------------------------------------ east end: fins, gas cage, steel stair
      {
        const f = bays(7, 3), g = f.g(12, 1.2);
        // grey gas cylinder enclosure: solid sides, mesh doors with bottles behind
        const c0 = 9.4, c1 = 14.4, top = g + 2.9;
        f.box(c0, c0 + 0.12, g - 0.2, top, 0, 1.5, CLAD_L); f.box(c1 - 0.12, c1, g - 0.2, top, 0, 1.5, CLAD_L);
        f.box(c0, c1, top, top + 0.12, 0, 1.6, CLAD_L);
        f.panel(c0, c1, g - 0.2, top, 0.55, DARK);
        for (let u = c0 + 0.45; u < c1 - 0.3; u += 0.42) {
          const [x, z] = f.p(u, 0.95);
          kit.cylinder(x, g - 0.1, z, 0.13, 1.5, u % 2 > 1 ? 0x6d7a6a : 0x8a8d8f, { seg: 6 });
          kit.cylinder(x, g + 1.4, z, 0.05, 0.18, BLACK, { seg: 5 });
        }
        for (let u = c0 + 0.12; u <= c1 - 0.1; u += 0.34) f.box(u, u + 0.035, g - 0.1, top, 1.43, 1.47, STEEL);
        for (const y of [g + 0.1, g + 1.35, top - 0.15]) f.box(c0, c1, y, y + 0.07, 1.45, 1.5, STEEL);
        for (const u of [c0 + 1.25, (c0 + c1) / 2, c1 - 1.3]) f.box(u - 0.06, u + 0.06, g - 0.2, top, 1.42, 1.52, CLAD);
        extra.push({ r: [f.p(c0, 0), f.p(c1, 0), f.p(c1, 1.55), f.p(c0, 1.55)], top });
        // steel stair and landing up to a side door
        const H = 1.1, ld = 4.6;
        f.box(ld - 1.3, ld + 0.1, g + H - 0.1, g + H, 0, 1.3, STEEL);
        f.panel(ld - 1.15, ld - 0.15, g + H, g + H + 2.2, 0.03, DARK);
        for (let k = 0; k < 6; k++) f.box(ld + 0.1 + k * 0.32, ld + 0.4 + k * 0.32, g + H - 0.18 * (k + 1) - 0.06, g + H - 0.18 * (k + 1), 0.2, 1.25, STEEL);
        for (const u of [ld - 1.25, ld, ld + 2.0]) {
          const y = u <= ld ? g + H : g + 0.02;
          f.box(u - 0.03, u + 0.03, y - 0.1, y + 1.0, 1.22, 1.28, STEEL);
          f.box(u - 0.03, u + 0.03, g - 0.2, y, 1.22, 1.28, STEEL);
        }
        const rail = (a, c) => kit.beam(a.toArray(), c.toArray(), 0.06, STEEL);
        for (const h of [0.55, 1.0]) {
          rail(f.at(ld - 1.25, g + H + h, 1.25), f.at(ld, g + H + h, 1.25));
          rail(f.at(ld, g + H + h, 1.25), f.at(ld + 2.0, g + 0.02 + h, 1.25));
        }
        extra.push({ r: [f.p(ld - 1.3, 0), f.p(ld + 2.1, 0), f.p(ld + 2.1, 1.3), f.p(ld - 1.3, 1.3)], top: g + H });
        for (const [u, o] of [[14.9, 1.9], [8.4, 2.1]]) bollard(...f.p(u, o), YELLOW);
      }

      // ------------------------------------------------------------ south face (u runs west from the east end)
      {
        const f = edge(8), L = f.L, MOD = 36.8 / 5, GA = 40.8, GB = 45.6;
        const holes = [];
        for (let k = 0; k < 5; k++) {
          const u = MOD * k;
          holes.push(...holesFor(f, u + 4.5, u + MOD - 0.1, { ground: false }));
          holes.push({ u0: u + 1.0, u1: u + 1.9, y0: F + FH + 1.15, y1: F + FH + 3.15, hidden: true });
        }
        holes.push(...holesFor(f, 38.0, GA - 0.3, { ground: false }));
        const wins = holes.filter((q) => !q.hidden);
        f.wall(0, GA, base, T, wins);
        for (const q of wins) dress(f, q);
        coping(f, T);

        for (let k = 0; k < 5; k++) {
          const u = MOD * k, g = f.g(u + 2.2);
          fin(f, u + 0.3); fin(f, u + 4.2);
          // metal-clad service bay: three faces with panel joints, on a concrete corbel
          const b0 = u + 0.75, b1 = u + 3.75, y0 = F + FH + 0.45, y1 = T - 0.5;
          f.box(b0, b1, y0, y1, -0.02, 1.15, CLAD);
          f.box(b0 - 0.12, b1 + 0.12, y0 - 0.45, y0, -0.02, 1.0, CONC);
          f.box(b0 + 0.25, b1 - 0.25, y0 - 0.7, y0 - 0.45, -0.02, 0.6, CONC);
          for (let y = y0 + 1.9; y < y1 - 0.5; y += 1.95) f.panel(b0, b1, y, y + 0.04, 1.158, JOINT);
          f.panel(u + 2.23, u + 2.27, y0, y1, 1.162, JOINT);
          // ground floor under the bay
          f.box(u + 2.9, u + 3.95, base, y0 - 0.6, -0.02, 0.5, BRICK, SURF.brick);
          if (k < 2) {                                        // roller doors
            f.box(u + 0.6, u + 2.8, g - 0.3, g + 3.05, -0.02, 0.06, 0x7c8083);
            for (let y = g + 0.15; y < g + 3.0; y += 0.17) f.panel(u + 0.65, u + 2.75, y, y + 0.03, 0.07, 0x55595c);
            f.box(u + 0.5, u + 2.9, g + 3.05, g + 3.4, -0.02, 0.14, CONC);
          } else f.louvre(u + 0.8, u + 2.7, g + 0.9, g + 3.0);
          f.box(u + 0.55, u + MOD - 0.1, F + 0.5, F + 0.68, -0.02, 0.1, CONC);   // plinth ledge
          // brick bay: a projecting brick stub with its own hood, pipes and vent plates
          const s0 = u + 4.75, s1 = u + 6.25, sg = f.g(u + 5.5);
          if (k === 4) {
            f.box(s0, s1 + 0.3, sg - 0.1, sg + 2.3, -0.02, 0.18, ORANGE);   // hydrant and sprinkler booster
            f.panel((s0 + s1) / 2 + 0.13, (s0 + s1) / 2 + 0.17, sg, sg + 2.2, 0.19, DARK);
            for (const y of [sg + 1.7, sg + 1.45]) f.panel(s0 + 0.35, s1, y, y + 0.1, 0.19, WHITE);
          } else {
            f.box(s0, s1, base, F + 3.4, -0.02, 0.55, BRICK, SURF.brick);
            f.box(s0 - 0.25, s1 + 0.25, F + 3.4, F + 3.75, -0.02, 0.72, CONC);
            f.box(s1 + 0.3, s1 + 0.75, F + 2.7, F + 3.15, -0.02, 0.1, STEEL);
          }
          f.box(u + MOD - 0.45, u + MOD - 0.35, sg - 0.2, F + 7.6, 0.02, 0.14, k % 2 ? BLACK : STEEL);
        }
        // the sprinkler valve gates beside the glazed bay
        {
          const g = f.g(39);
          fin(f, 37.3); fin(f, GA - 0.25);
          for (const [a, c] of [[37.75, 39.0], [39.3, 40.3]]) {
            f.box(a - 0.08, c + 0.08, g - 0.2, g + 3.5, -0.02, 0.05, STEEL);
            f.panel(a, c, g, g + 2.75, 0.06, MESH);
            f.panel(a, c, g + 2.88, g + 3.42, 0.06, MESH);
            for (let u = a; u <= c + 0.01; u += (c - a) / 2) f.box(u - 0.03, u + 0.03, g, g + 2.75, 0.05, 0.1, STEEL);
            f.panel(a + 0.1, c - 0.1, g + 1.45, g + 1.62, 0.065, WHITE);
          }
          f.box(39.12, 39.2, g, g + 3.2, 0.02, 0.1, RED);
          f.box(39.0, 39.32, g + 3.15, g + 3.45, 0, 0.16, RED);
          for (const u of [38.4, 40.1]) bollard(...f.p(u, 0.9), DUCT, 0.95);
        }
        // dark glazed bay over the driveway entrance
        {
          const g = f.g((GA + GB) / 2), head = g + 3.5, D = 2.6;
          const gl = { u0: GA + 0.15, u1: GB - 0.15, y0: head + 0.3, y1: T - 0.3 };
          f.wall(GA, GB, head, T, [gl], CONC, { depth: 0.3, glass: 0x2f3b48, trim: DARK, surf: SURF.plain });
          f.bars(gl, 3, 9, 0.3, DARK, 0.04);
          for (const y of [F + FH * 2 + 0.2, F + FH * 3 + 0.2]) f.louvre(gl.u0 + 0.1, gl.u1 - 0.1, y, y + 0.55, -0.18, FRAME);
          // recess: back wall, cheeks, red soffit, two orange doors and the department board
          f.panel(GA, GB, base, head, -D, DARK);
          for (const [u, s] of [[GA, 1], [GB, -1]]) kit.quad(f.at(u, base, -D), f.at(u, base, 0), f.at(u, head, 0), f.at(u, head, -D), 0x6a6661, 0,
            V(Math.cos(f.rot) * s, 0, -Math.sin(f.rot) * s));
          kit.quad(f.at(GA, head, -D), f.at(GB, head, -D), f.at(GB, head, 0), f.at(GA, head, 0), 0x8a3528, 0, V(0, -1, 0));
          for (const u of [GA + 2.55, GA + 3.6]) f.panel(u, u + 0.9, g - 0.1, g + 2.4, -D + 0.03, ORANGE);
          f.panel(GA + 0.35, GA + 2.2, g + 1.3, g + 2.1, -D + 0.03, 0x1f2a44);
          f.panel(GA + 0.5, GA + 2.0, g + 1.78, g + 1.84, -D + 0.035, WHITE);
          f.panel(GA + 0.7, GA + 2.0, g + 1.56, g + 1.62, -D + 0.035, WHITE);
          f.box(GA + 0.9, GB - 0.9, head - 0.08, head, -1.3, -1.0, 0xf4e2b0, SURF.lamp);
        }
        // west end of the south face: grey concrete with orange louvred doors, raked piers, white cladding above
        {
          const g = f.g(48.5), head = F + 7.6;
          f.wall(GB, L, base, head, [], CONC, { surf: SURF.stone });
          for (const u of [46.3, 47.9]) {
            f.box(u, u + 1.25, g - 0.2, g + 2.9, -0.02, 0.07, ORANGE);
            for (let y = g + 0.2; y < g + 2.8; y += 0.2) f.panel(u + 0.1, u + 1.15, y, y + 0.05, 0.08, 0x7d3020);
          }
          f.panel(49.4, 49.9, g + 2.6, g + 3.0, 0.02, 0x3c8a58);
          f.panel(49.3, 50.0, g + 2.1, g + 2.45, 0.02, YELLOW);
          for (const u of [45.75, 49.5, L - 0.2]) f.box(u - 0.25, u + 0.25, base, head, -0.02, 0.5, CLAD_L);
          const win = { u0: GB + 0.3, u1: GB + 3.2, y0: head + 1.0, y1: head + 5.6 };
          f.wall(GB, L, head, T, [win], CLAD_L, { depth: 0.3, trim: CLAD, surf: SURF.plain });
          f.bars(win, 2, 3, 0.3);
          coping(f, T, CLAD);
        }
        paving(f, 0, GA, 0.02, 1.25);
        paving(f, GB, L, 0.02, 1.0);
        // flush drain covers and two yellow bollards at the service doors
        for (const u of [MOD - 0.3, MOD * 2 - 0.2]) bollard(...f.p(u, 1.3), YELLOW);
      }

      // ------------------------------------------------------------ west block: white panels on raked piers
      for (const i of [9, 10, 11, 12, 13, 14]) {
        const f = edge(i), head = F + 4.5;
        if (f.L < 1) { f.wall(0, f.L, base, T, [], CLAD_L, { surf: SURF.plain }); continue; }
        const long = i === 11;
        // recessed ground floor
        const back = face(f.p(0, -0.6), f.p(f.L, -0.6));
        const gh = [];
        const nb = Math.max(1, Math.round(f.L / 2.45)), pitch = f.L / nb;
        for (let k = 0; k < nb; k++) {
          const u0 = pitch * k + 0.45, u1 = pitch * (k + 1) - 0.45;
          if (u1 - u0 > 0.6) gh.push({ u0, u1, y0: F + 1.7, y1: F + 3.4 });
        }
        back.wall(0, back.L, base, head, gh, CONC, { depth: 0.2, glass: 0x2a2f34, trim: DARK, surf: SURF.plain });
        kit.quad(f.at(0, head, -0.6), f.at(f.L, head, -0.6), f.at(f.L, head, 0), f.at(0, head, 0), CLAD, 0, V(0, -1, 0));
        for (let k = 0; k <= nb; k++) {                     // raked blade: foot stands out, head meets the cladding
          const u = Math.min(f.L - 0.22, Math.max(0.22, pitch * k)), g = base;
          const a = [f.at(u - 0.2, g, -0.6), f.at(u - 0.2, g, 0.5), f.at(u - 0.2, head, 0.02), f.at(u - 0.2, head, -0.6)];
          const c = a.map((p, j) => f.at(u + 0.2, p.y, [-0.6, 0.5, 0.02, -0.6][j]));
          kit.quad(a[1], c[1], c[2], a[2], FIN);
          const side = V(Math.cos(f.rot), 0, -Math.sin(f.rot));
          kit.quad(a[0], a[1], a[2], a[3], FIN, 0, side.clone().negate());
          kit.quad(c[0], c[1], c[2], c[3], FIN, 0, side);
        }
        if (long) for (let k = 0; k < nb; k++) back.box(pitch * k + 0.4, pitch * (k + 1) - 0.4, F + 0.4, F + 1.55, 0, 0.45, CLAD_L);
        const up = [];
        for (let k = 0; k < nb; k++) for (let j = 0; j < 3; j++) {
          const m = pitch * (k + 0.5), y = head + 1.3 + j * 3.45;
          if (pitch > 1.6) up.push({ u0: m - 0.45, u1: m + 0.45, y0: y, y1: y + 1.25 });
        }
        f.wall(0, f.L, head, T, up, CLAD_L, { depth: 0.2, trim: JOINT, surf: SURF.plain });
        for (let y = head + 1.15; y < T - 0.3; y += 1.72) f.panel(0, f.L, y, y + 0.035, 0.008, JOINT);
        for (let k = 1; k < nb; k++) f.panel(pitch * k - 0.02, pitch * k + 0.02, head, T, 0.012, JOINT);
        coping(f, T, CLAD);
        if (long) paving(f, -0.6, f.L, -0.55, 1.0);
      }

      // ------------------------------------------------------------ roofs and plant
      kit.flat(W, T - 0.7, 0x8d8a82);
      const E = (x, z, w, h, d, col, y = T - 0.7) => kit.box(x, y, z, w, h, d, col, { rot: -0.137 });
      const roofY = T - 0.3;
      // east wing: a light roof deck with lift and plant rooms, hoods and a long duct
      E(188.5, 3.6, 28, 0.4, 12.5, ROOF);
      E(195.5, 1.2, 6.5, 2.0, 5.0, ROOF, roofY); E(195.5, 1.2, 7.0, 0.15, 5.5, CLAD, roofY + 2.0);
      E(181.5, 0.3, 3.2, 1.4, 3.0, CLAD, roofY); E(186.5, 6.0, 2.0, 0.9, 1.6, DUCT, roofY); E(201, 7.5, 2.4, 1.1, 2.0, CLAD_L, roofY);
      for (const [x0, z0, x1, z1] of [[176, 4.2, 193, 6.6], [190, -0.4, 190, 5.8]]) {
        kit.beam([x0, roofY + 0.55, z0], [x1, roofY + 0.55, z1], 0.6, DUCT);
      }
      for (const [x, z, h] of [[179, 7.6, 2.2], [183.5, 8.2, 1.6], [199, 4.0, 2.6]]) {
        kit.cylinder(x, roofY, z, 0.22, h, DUCT, { seg: 7 }); kit.cone(x, roofY + h, z, 0.4, 0.3, STEEL, { seg: 7 });
      }
      // west block: air handlers with fans, ducts and a stair hut
      const fan = (x, z) => {
        E(x, z, 2.1, 1.3, 1.5, CLAD_L);
        for (const s of [-0.5, 0.5]) kit.cylinder(x + s, T + 0.6, z - s * 0.14, 0.38, 0.08, DARK, { seg: 9 });
      };
      fan(159, -13.5); fan(159.6, -10.2); fan(158.4, -2.5); fan(159, -16.8);
      E(166, 2.0, 5.5, 1.2, 9.0, DUCT); E(166, -13, 4.0, 2.8, 4.4, BRICK);
      for (const [a, c, t] of [
        [[161.8, -16], [163.6, -1], 0.8], [[162.9, -16], [164.7, -1], 0.45], [[163.2, -3], [156.5, -4], 0.55], [[157, -9], [156.2, 3], 0.4],
      ]) kit.beam([a[0], T + 0.1, a[1]], [c[0], T + 0.1, c[1]], t, DUCT);
      for (const [x, z] of [[156.8, 4.2], [158.2, 4.4], [157.4, 0.8]]) kit.cylinder(x, T - 0.7, z, 0.3, 1.9, STEEL, { seg: 7 });
      // open rail along the north edge of the west block
      for (let x = 157; x <= 170; x += 1.3) kit.box(x, T, -18.6 + (x - 157) * 0.135, 0.06, 0.9, 0.06, STEEL);
      kit.beam([157, T + 0.9, -18.6], [170, T + 0.9, -16.85], 0.07, STEEL);
    }

    // ================================================================ Chemical Engineering 2
    {
      const bd = b('w23766379'), r = bd.r, base = bd.y0 - 0.9, G = bd.y, T = G + 14.6;
      const coping = (f) => f.box(-0.14, f.L + 0.14, T - 0.08, T + 0.22, -0.2, 0.14, WHITE);
      const lintel = (f, q) => {
        f.box(q.u0 - 0.15, q.u1 + 0.15, q.y1, q.y1 + 0.22, -0.02, 0.07, SILL);
        f.box(q.u0 - 0.1, q.u1 + 0.1, q.y0 - 0.14, q.y0, -0.02, 0.1, SILL);
      };
      // one bay: basement light, tall hall window and two rows of smaller steel windows
      const bay = (f, u0, u1, { basement = true, tall = true } = {}) => {
        const g = f.g((u0 + u1) / 2), m = (u0 + u1) / 2, w = u1 - u0, out = [];
        if (basement) out.push({ u0: u0 + 0.3, u1: u1 - 0.3, y0: g + 0.25, y1: g + 1.05, c: 4, r: 1 });
        if (tall) out.push({ u0: m - w * 0.42, u1: m + w * 0.42, y0: G + 2.4, y1: G + 6.5, c: 4, r: 4 });
        for (const y of [G + 7.9, G + 11.3]) out.push({ u0: m - w * 0.34, u1: m + w * 0.34, y0: y, y1: y + 1.9, c: 4, r: 3 });
        return out;
      };
      const elevation = (f, holes) => {
        f.wall(0, f.L, base, T, holes, ORBRICK, { depth: 0.22, trim: ORBRICK_D });
        for (const q of holes) { f.bars(q, q.c, q.r, 0.22, WHITE, 0.035); lintel(f, q); }
        coping(f);
      };
      const downpipe = (f, u) => { f.box(u - 0.07, u + 0.07, f.g(u) - 0.1, T - 0.5, 0.02, 0.16, FRAME); f.box(u - 0.18, u + 0.18, T - 0.7, T - 0.3, 0, 0.26, FRAME); };
      const tufts = (f, a, c) => {                        // strappy lomandra along the wall base
        for (let u = a; u < c; u += 0.8) {
          const [x, z] = f.p(u, 0.28), g = ground(x, z), foot = V(x, g - 0.03, z);
          for (let i = 0; i < 9; i++) {
            const t = i * 2.4 + u * 3, dx = Math.cos(t), dz = Math.sin(t), h = 0.4 + 0.2 * Math.abs(Math.sin(t * 1.7));
            const tip = V(x + dx * 0.34, g + h, z + dz * 0.34), side = V(-dz * 0.045, 0, dx * 0.045);
            const col = i % 3 ? 0x6d7a3c : 0x837a38;
            for (const s of [1, -1]) kit.tri(foot.clone().add(side), foot.clone().sub(side), tip, col, 0, V(dx * s, 0.5 * s, dz * s));
          }
        }
      };

      // ------------------------------------------------------------ east face on the service lane
      {
        const f = face(r[2], r[3]), N = 7, pitch = f.L / N, holes = [];
        for (let i = 0; i < N; i++) holes.push(...bay(f, pitch * i + 0.45, pitch * (i + 1) - 0.45));
        elevation(f, holes);
        for (let i = 0; i <= N; i++) {
          const u = Math.min(f.L - 0.3, Math.max(0.3, pitch * i));
          f.box(u - 0.3, u + 0.3, base, G + 6.75, -0.02, 0.24, PIER);
        }
        f.box(0, f.L, G + 6.75, G + 6.98, -0.02, 0.09, PIER);
        downpipe(f, pitch * 2 + 0.55); downpipe(f, pitch * 5 + 0.55);
        const hose = pitch * 3, g = f.g(hose);
        f.box(hose - 0.45, hose + 0.45, g + 1.1, g + 2.5, 0.2, 0.42, RED);
        f.panel(hose - 0.3, hose + 0.3, g + 2.15, g + 2.25, 0.43, WHITE);
        f.box(hose + 0.42, hose + 0.47, g + 2.5, T - 1, 0.24, 0.28, ORANGE);
        tufts(f, 0.4, f.L - 0.3);
        // globe lamp on a bracket near the north corner
        f.box(1.1, 1.16, g + 4.2, g + 4.26, 0, 0.75, BLACK);
        const [x, z] = f.p(1.13, 0.8);
        kit.cylinder(x, g + 3.85, z, 0.2, 0.36, 0xf4e8c4, { seg: 8, surf: SURF.lamp });
      }
      // ------------------------------------------------------------ north end: one bay, ivy, the lane sign
      {
        const f = face(r[1], r[2]), c = f.L / 2;
        const holes = [...bay(f, c - 4.6, c - 0.3), ...bay(f, c + 0.9, c + 5.0)];
        elevation(f, holes);
        // ivy: overlapping leaf patches that leave the windows clear
        let h = 17;
        const rnd = () => (h = (h * 137 + 71) % 997) / 997;
        const clear = (u, y, s) => !holes.some((q) => u + s > q.u0 + 0.25 && u - s < q.u1 - 0.25 && y + s > q.y0 + 0.25 && y - s < q.y1 - 0.25);
        for (let y = G + 1.2; y < T - 0.3; y += 0.44) for (let u = 0.3; u < f.L - 0.2; u += 0.44) {
          const uu = u + (rnd() - 0.5) * 0.4, yy = y + (rnd() - 0.5) * 0.4, s = 0.2 + rnd() * 0.18, keep = rnd();
          if (keep < (uu < 3 ? 0.45 : 0.12) || !clear(uu, yy, s)) continue;
          const o = 0.11 + rnd() * 0.08, col = IVY[Math.floor(rnd() * IVY.length)];
          kit.quad(f.at(uu - s, yy, o), f.at(uu, yy - s, o), f.at(uu + s, yy, o), f.at(uu, yy + s, o), col, 0, f.n);
        }
        const g = f.g(f.L - 0.6, 1.2), [x, z] = f.p(f.L - 0.5, 1.1);
        kit.cylinder(x, g - 0.1, z, 0.045, 2.9, STEEL, { seg: 6 });
        f.box(f.L - 0.75, f.L - 0.25, g + 2.2, g + 2.85, 1.11, 1.15, WHITE);
        f.panel(f.L - 0.65, f.L - 0.35, g + 2.45, g + 2.75, 1.157, RED);
        f.panel(f.L - 0.59, f.L - 0.41, g + 2.51, g + 2.69, 1.162, WHITE);
      }
      // ------------------------------------------------------------ south end
      {
        const f = face(r[3], r[4]), holes = [], g = f.g(f.L / 2, 1);
        holes.push(...bay(f, 1.0, 4.6), ...bay(f, 5.4, 9.0));
        const door = { u0: 10.6, u1: 11.8, y0: f.g(11.2), y1: f.g(11.2) + 2.0, c: 1, r: 1 };
        const panel = { u0: 10.3, u1: 12.3, y0: G + 2.4, y1: G + 5.2, c: 3, r: 3 };
        holes.push(door, panel, { u0: 10.3, u1: 12.3, y0: G + 5.6, y1: G + 6.5, c: 3, r: 1 });
        for (const y of [G + 7.9, G + 11.3]) holes.push({ u0: 10.2, u1: 12.4, y0: y, y1: y + 1.9, c: 3, r: 3 });
        elevation(f, holes);
        f.panel(door.u0 + 0.05, door.u1 - 0.05, door.y0, door.y1 - 0.05, -0.15, 0xb89a68);
        f.panel(panel.u0 + 0.06, panel.u1 - 0.06, panel.y0 + 0.05, panel.y0 + 1.6, -0.14, WHITE);
        downpipe(f, 9.7);
        f.box(0.7, 0.76, g + 3.9, g + 3.96, 0, 0.7, BLACK);
        const [x, z] = f.p(0.73, 0.75);
        kit.cylinder(x, g + 3.55, z, 0.2, 0.36, 0xf4e8c4, { seg: 8, surf: SURF.lamp });
      }
      // ------------------------------------------------------------ west side on the narrow lane
      for (const [p0, p1, n] of [[r[4], r[0], 3], [r[0], r[1], 5]]) {
        const f = face(p0, p1), pitch = f.L / n, holes = [];
        const entry = p0 === r[4];                       // the door off Old Metallurgy's timber deck
        for (let i = 0; i < n; i++) holes.push(...bay(f, pitch * i + 0.5, pitch * (i + 1) - 0.5, { basement: false, tall: !(entry && i === 0) }));
        if (entry) {
          const y0 = f.g(0.9, 0.4), door = { u0: 0.35, u1: 1.65, y0, y1: y0 + 2.45, c: 1, r: 1 };
          holes.push(door);
          f.panel(0.45, 1.55, y0 + 1.0, y0 + 1.3, -0.15, 0x1f3f7a);
          f.box(0.15, 1.85, y0 + 2.7, y0 + 2.85, -0.02, 0.45, SILL);
        }
        elevation(f, holes);
        for (let i = 1; i < n; i++) f.box(pitch * i - 0.25, pitch * i + 0.25, base, G + 6.75, -0.02, 0.2, PIER);
        downpipe(f, 0.6);
      }
      // ------------------------------------------------------------ flat roof crowded with ducts
      kit.flat(r, T - 0.45, 0x5d5c5b);
      const a = -0.143, c = Math.cos(a), s = Math.sin(a), cx = 176.0, cz = 36.5;
      const R = (u, v) => [cx + u * c + v * s, cz - u * s + v * c];           // u east, v south
      const box = (u, v, w, h, d, col, y = T - 0.45) => { const [x, z] = R(u, v); kit.box(x, y, z, w, h, d, col, { rot: a }); };
      const duct = (u0, v0, u1, v1, t, y = T + 0.25, col = DUCT) => {
        const [x0, z0] = R(u0, v0), [x1, z1] = R(u1, v1);
        kit.beam([x0, y, z0], [x1, y, z1], t, col);
        for (const [x, z] of [[x0, z0], [x1, z1]]) kit.box(x, T - 0.45, z, t, y - T + 0.45, t, col);
      };
      duct(3.2, -17, 3.2, -6, 0.9); duct(3.2, -6, 4.6, 8, 0.8); duct(-3.8, -12, 3.2, -12, 0.75, T + 0.5); duct(-4.5, 14, 2.5, 14, 0.7);
      duct(1.5, -3, 1.5, 17, 0.35, T + 0.1); duct(-4.2, -16, -4.2, -7, 0.45, T + 0.2); duct(-5, 17, -1, 17, 0.6);
      duct(2.2, -5, 2.2, 6, 0.2, T + 0.05, STEEL); duct(4.6, 10, 4.6, 18, 0.55);
      for (const [u, v] of [[-1.5, -16.5], [1.2, -16.5]]) {
        box(u, v, 2.3, 1.1, 1.7, CLAD_L);
        for (const du of [-0.55, 0.55]) for (const dv of [-0.4, 0.4]) { const [x, z] = R(u + du, v + dv); kit.cylinder(x, T + 0.65, z, 0.3, 0.07, DARK, { seg: 8 }); }
      }
      box(-1.6, 1.5, 4.6, 0.25, 12, 0x74757a); for (let v = -4; v <= 7; v += 1.8) box(-1.6, v, 4.8, 0.08, 0.1, STEEL, T - 0.12);
      box(-4.4, 9.5, 3.4, 1.5, 3.2, 0xb6a98d); box(4.6, -15, 1.4, 1.0, 2.2, ORANGE); box(0.6, -9, 3.0, 1.2, 2.0, CLAD);
      for (const [u, v, h] of [[-5.2, -2, 2.4], [-5.2, 1, 1.9], [0.5, 19, 2.8]]) {
        const [x, z] = R(u, v);
        kit.cylinder(x, T - 0.45, z, 0.25, h, STEEL, { seg: 7 }); kit.cone(x, T - 0.45 + h, z, 0.42, 0.3, DUCT, { seg: 7 });
      }
    }

    const c1 = b('w23717197'), c2 = b('w23766379');
    return {
      colliders: [{ r: c1.r, top: c1.y + c1.h }, { r: c2.r, top: c2.y + c2.h }, ...extra],
      clear: [c1.r, c2.r],
    };
  },
};
