// University Square, Carlton, south of Grattan Street. From Street View (2017-2025): a raised central lawn under elm
// rows, edged by pale stepped seat walls; a pale concrete forecourt on Pelham Street; planted strips, timber benches and
// slim silver lamp posts along Leicester Street; the grey stone pavilions over the car park stairs at the north end.
// The raised terrace and its flights come from levels.js; this file dresses them.
import { SURF, insideRing } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import { toSegment } from '../levels.js';
import { V, face, drape } from './us-kit.js';

const COPE = 0xbab6ad, COPE2 = 0xa6a29a, CONC = 0xc2b59c, STRIPE = 0xc9c1ae, MULCH = 0x6e4c34, STEEL = 0xb9bec2, WOOD = 0x8f7052, IRON = 0x45484b;
// the outer edge of the raised lawn, south-west corner round to the north-east (the walled edges of the terrace)
const EDGE = [[-38, 347], [-16, 352], [-1, 356], [9, 359], [15, 356.5], [23, 342], [33.5, 339.5], [35, 338], [37, 322], [39, 304], [42, 286], [44, 271], [46, 255]];

export default {
  id: 'university-square', name: 'University Square',
  replaces: ['w189187021', 'w189187022', 'w1459957633'],  // the last is mapped as a building but there is none
  build({ kit, world, ground, b }) {
    const colliders = [], clear = [];
    let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const flights = (world.steps || []).filter((s) => s.p.some(([x, z]) => x > -45 && x < 60 && z > 250 && z < 370));
    const atStair = (x, z, m = 1.8) => flights.some((s) => s.p.some((q, i) => i && toSegment(x, z, s.p[i - 1], q)[0] < m));
    const square = world.areas.filter((a) => a.name === 'University Square');

    // ---------- ground finishes ----------
    for (const a of world.areas) {
      const [cx, cz] = a.r.reduce((s, p) => [s[0] + p[0] / a.r.length, s[1] + p[1] / a.r.length], [0, 0]);
      if (cx < -40 || cx > 75 || cz < 225 || cz > 385) continue;
      if (a.k === 'garden') drape(kit, ground, a.r, MULCH, { lift: 0.06 });
      else if (a.k === 'paving' && cz > 325) drape(kit, ground, a.r, CONC, { lift: 0.045 });
    }
    // planting in the beds round the edges (the big middle bed is bare mulch under the elms)
    const beds = world.areas.filter((a) => a.k === 'garden' && a.r.every(([x, z]) => z > 225 && z < 375 && x > -45 && x < 75) && a.r.some(([x, z]) => x > 25 || z > 340 || z < 240));
    const tuft = (x, z, r, color) => {
      const y = ground(x, z);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + rnd(), e = V(-Math.sin(a) * 0.06, 0, Math.cos(a) * 0.06);
        const c = V(x + Math.cos(a) * 0.08, y, z + Math.sin(a) * 0.08), t = V(x + Math.cos(a) * r, y + r * (0.8 + rnd() * 0.7), z + Math.sin(a) * r);
        kit.tri(c.clone().add(e), c.clone().sub(e), t, color, SURF.plain, V(0, 1, 0));
      }
    };
    for (const a of beds) {
      const xs = a.r.map((p) => p[0]), zs = a.r.map((p) => p[1]);
      for (let x = Math.min(...xs); x < Math.max(...xs); x += 1.35) for (let z = Math.min(...zs); z < Math.max(...zs); z += 1.35) {
        const px = x + rnd() * 0.8, pz = z + rnd() * 0.8;
        if (!insideRing(px, pz, a.r) || atStair(px, pz)) continue;
        tuft(px, pz, 0.35 + rnd() * 0.35, [0x8b8a45, 0xb29a54, 0x6d7a3e, 0x9a6b34][(rnd() * 4) | 0]);
      }
    }
    // the north plaza: pale wedges fanning across the dark paving
    for (const [x, x2] of [[-14, -11], [-5, -3.5], [4, 4], [13, 11.5], [22, 19]]) {
      const n = 10;
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, at = (t, s) => { const px = x + (x2 - x) * t + s * (0.9 - 0.75 * t), pz = 203 + 31 * t; return V(px, ground(px, pz) + 0.07, pz); };
        kit.quad(at(t0, -1), at(t0, 1), at(t1, 1), at(t1, -1), STRIPE, SURF.plain, V(0, 1, 0));
      }
    }

    // ---------- the stepped seat walls round the raised lawn ----------
    for (let e = 1; e < EDGE.length; e++) {
      const a = EDGE[e - 1], c = EDGE[e], L = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L;
      let nx = -uz, nz = ux;                                      // toward the outside of the lawn
      const probe = [(a[0] + c[0]) / 2 + nx, (a[1] + c[1]) / 2 + nz];
      if (square.some((s) => insideRing(probe[0] - nx * 3, probe[1] - nz * 3, s.r)) === false) { nx = -nx; nz = -nz; }
      const n = Math.ceil(L / 0.9);
      /** A coping block from arc length u0 to u1, its centre line `o` outside the edge, following the slope. */
      const cope = (u0, u1, o, w, t0, t1, h, color) => {
        const p = (u, s, y) => V(a[0] + ux * u + nx * (o + s), y, a[1] + uz * u + nz * (o + s));
        const out = V(nx, 0, nz), h2 = w / 2;
        kit.quad(p(u0, -h2, t0), p(u1, -h2, t1), p(u1, h2, t1), p(u0, h2, t0), color, SURF.plain, V(0, 1, 0));
        for (const [s2, m] of [[h2, out], [-h2, out.clone().negate()]]) kit.quad(p(u0, s2, t0 - h), p(u1, s2, t1 - h), p(u1, s2, t1), p(u0, s2, t0), color, SURF.plain, m);
        for (const [u, t, d] of [[u0, t0, -1], [u1, t1, 1]]) kit.quad(p(u, -h2, t - h), p(u, h2, t - h), p(u, h2, t), p(u, -h2, t), color, SURF.plain, V(ux * d, 0, uz * d));
      };
      const levels = (u) => [ground(a[0] + ux * u - nx * 0.7, a[1] + uz * u - nz * 0.7), ground(a[0] + ux * u + nx * 1.0, a[1] + uz * u + nz * 1.0)];
      for (let i = 0; i < n; i++) {
        const u0 = (L * i) / n, u1 = (L * (i + 1)) / n, um = (u0 + u1) / 2, x = a[0] + ux * um, z = a[1] + uz * um;
        if (atStair(x, z)) continue;
        const [i0, o0] = levels(u0 + 0.02), [i1, o1] = levels(u1 - 0.02);
        cope(u0, u1, 0, 0.72, i0 + 0.1, i1 + 0.1, 0.3, COPE);
        if ((i0 + i1 - o0 - o1) / 2 > 0.3) {
          cope(u0, u1, 0.68, 0.62, o0 + 0.23, o1 + 0.23, 0.45, COPE2);
          const px = x + nx * 0.68, pz = z + nz * 0.68, h = L / n / 2;
          colliders.push({ r: [[px - ux * h - nx * 0.3, pz - uz * h - nz * 0.3], [px + ux * h - nx * 0.3, pz + uz * h - nz * 0.3], [px + ux * h + nx * 0.3, pz + uz * h + nz * 0.3], [px - ux * h + nx * 0.3, pz - uz * h + nz * 0.3]], top: (o0 + o1) / 2 + 0.3 });
        }
      }
    }

    // ---------- benches on the lawn, lamps, bike hoops, fountain ----------
    const bench = (x, z, yaw) => {                                // yaw: which way the sitter faces, 0 = south
      const y = ground(x, z), c = Math.cos(yaw), s = Math.sin(yaw), at = (u, w) => [x + u * c + w * s, z - u * s + w * c];
      const box = (u, v, w, sx, sy, sz, color) => { const [px, pz] = at(u, w); kit.box(px, y + v, pz, sx, sy, sz, color, { rot: yaw }); };
      for (const w of [-0.15, 0.06, 0.24]) box(0, 0.43, w, 2.1, 0.06, 0.18, WOOD);
      for (const v of [0.6, 0.78]) box(0, v, -0.3 - (v - 0.6) * 0.2, 2.1, 0.14, 0.05, WOOD);
      for (const u of [-0.9, 0.9]) { box(u, -0.08, 0.03, 0.08, 0.52, 0.55, IRON); box(u, 0.43, -0.31, 0.07, 0.48, 0.06, IRON); }
      colliders.push({ r: [at(-1.1, -0.35), at(1.1, -0.35), at(1.1, 0.35), at(-1.1, 0.35)], top: y + 0.8 });
    };
    for (const [x, z] of [[41.5, 263], [40, 274], [38, 287], [36.4, 299], [34.8, 312], [33, 327]]) bench(x, z, -Math.PI / 2 + 0.13);
    for (const [x, z] of [[41.6, 269], [34, 318]]) bench(x - 4.5, z, Math.PI / 2 + 0.13);
    for (const [x, z] of [[-30, 344.5], [-19, 347], [-8, 350], [3, 353], [28, 336]]) bench(x, z, Math.atan2(-0.24, -1));

    const lamp = (x, z) => {
      const y = ground(x, z);
      kit.cylinder(x, y - 0.1, z, 0.09, 6.4, STEEL, { seg: 6, rTop: 0.06 });
      kit.cylinder(x, y + 6.3, z, 0.17, 0.75, 0xfff1d8, { seg: 8, rTop: 0.22, surf: SURF.lamp });
      kit.cylinder(x, y + 7.05, z, 0.27, 0.1, STEEL, { seg: 8 });
      colliders.push({ r: [[x - 0.15, z - 0.15], [x + 0.15, z - 0.15], [x + 0.15, z + 0.15], [x - 0.15, z + 0.15]], top: y + 7 });
    };
    for (const [x, z] of [[55, 250], [52, 282], [49, 312], [45.5, 348], [27, 366], [-13, 363], [-34, 340], [-22, 236], [30, 240]]) lamp(x, z);

    const hoop = (x, z, dx, dz) => {
      const y = ground(x, z), p = (s, h) => [x + dx * s, y + h, z + dz * s];
      for (const s of [-0.35, 0.35]) kit.beam(p(s, -0.05), p(s, 0.78), 0.05, STEEL);
      kit.beam(p(-0.35, 0.78), p(0.35, 0.78), 0.05, STEEL);
    };
    for (let i = 0; i < 7; i++) hoop(36 + i * 1.3, 364 + i * 0.18, 0.14, -0.99);
    for (let i = 0; i < 5; i++) hoop(-36 + i * 1.3, 352 + i * 0.28, 0.21, -0.98);
    {   // the old stone drinking fountain at the Pelham-Leicester corner
      const x = 45.5, z = 358, y = ground(x, z), S = 0xa59a86;
      kit.box(x, y - 0.1, z, 2.2, 0.35, 2.2, P.bluestone, { surf: SURF.stone });
      kit.box(x, y + 0.25, z, 1.1, 1.3, 1.1, S, { surf: SURF.stone });
      kit.box(x, y + 1.55, z, 1.45, 0.22, 1.45, S);
      kit.box(x, y + 1.77, z, 0.8, 0.8, 0.8, S, { surf: SURF.stone });
      kit.cone(x, y + 2.57, z, 0.65, 0.55, S, { seg: 4, rot: Math.PI / 4 });
      for (const s of [-1, 1]) kit.cylinder(x + s * 0.75, y + 0.8, z, 0.18, 0.16, S, { seg: 8, rTop: 0.34 });
      colliders.push({ r: [[x - 1.1, z - 1.1], [x + 1.1, z - 1.1], [x + 1.1, z + 1.1], [x - 1.1, z + 1.1]], top: y + 3 });
    }

    // ---------- the car park stair pavilions ----------
    for (const [id, white] of [['w189187021', false], ['w189187022', true]]) {
      const bd = b(id), r = bd.r, y = bd.y, base = bd.y0 - 0.6, top = y + 6.2;
      for (let e = 0; e < r.length; e++) {
        const f = face(kit, r[e], r[(e + 1) % r.length]), rows = Math.round((top - base) / 0.52), h = (top - base) / rows;
        f.panel(0, f.L, base, top, 0x55565a, 0);
        for (let j = 0; j < rows; j++) for (let u = -rnd(); u < f.L;) {      // rough-coursed grey stone
          const w = 0.6 + rnd() * 1.1, a = Math.max(0, u), c = Math.min(f.L, u + w - 0.05);
          if (c - a > 0.1) f.panel(a, c, base + j * h, base + (j + 1) * h - 0.05, [0x86858a, 0x76757b, 0x939095, 0x7f7a74][(rnd() * 4) | 0], 0.04, SURF.stone);
          u += w;
        }
      }
      kit.flat(r, top, P.concrete);
      kit.box((r[0][0] + r[2][0]) / 2, top, (r[0][1] + r[2][1]) / 2, 8.2, 0.18, 4.9, 0xaaa69c, { rot: Math.atan2(-(r[0][1] - r[3][1]), r[0][0] - r[3][0]) });
      const s = face(kit, r[1], r[2]);                              // south face
      s.panel(2.2, 5.8, y - 0.2, y + 2.9, 0x2f373e, 0.09, SURF.glass);
      for (const u of [2.2, 4, 5.8]) s.block(u - 0.05, u + 0.05, y - 0.2, y + 2.9, 0.09, 0.16, STEEL);
      s.block(1.8, 6.2, y + 2.95, y + 3.15, 0, 1.4, 0xd8d8d4);
      if (white) {   // the lift lobby: white box with the University crest, facing the plaza to the west
        const w = face(kit, r[2], r[3]);
        w.block(0.4, 4.3, y + 3.2, y + 6.6, -0.2, 0.7, 0xe6e4de);
        w.panel(1.6, 3.1, y + 4.4, y + 6, 0x173e73, 0.74);
        w.panel(2.27, 2.43, y + 4.6, y + 5.8, P.white, 0.77); w.panel(1.85, 2.85, y + 5.3, y + 5.46, P.white, 0.77);
        w.block(0, w.L, y + 2.8, y + 3.05, 0, 2, 0xd8d8d4);
        w.panel(0.4, 4.3, y - 0.2, y + 2.8, 0x3a454d, 0.09, SURF.glass);
      }
      colliders.push({ r, top }); clear.push(r);
    }

    // young trees along the planted edge on Leicester Street (nature.js draws them with the mapped ones)
    for (const [x, z] of [[55.5, 258], [53.5, 276], [52, 297], [50.5, 317], [49, 333]]) world.trees.push([x, z]);

    return { colliders, clear };
  },
};
