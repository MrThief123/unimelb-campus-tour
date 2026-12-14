// Gatekeeper's Cottage (Joseph Reed, 1860s-1875), Gate 10 on Grattan Street: straw-coloured brick on a bluestone
// base, Stawell sandstone dressings, steep slate roofs. North side: a wide east wing gable with a nested bay gable,
// a corrugated verandah in the middle and a smaller west gable. The gabled porch with the pointed door faces east.
import { SURF } from '../kit.js';
import * as THREE from 'three';

const BRICK = 0xd1a762, BRICK_D = 0xa9854f, STONE = 0x9c8566, STONE_D = 0x76644f, BLUE = 0x55525a;
const SLATE = 0x6f5b58, RIDGE = 0xbcb8b0, IRON = 0xaeb1b0, DARK = 0x2d2a26, PANE = 0x35353a, CAME = 0x85827a;

export default {
  id: 'gatekeepers-cottage', name: "Gatekeeper's Cottage",
  replaces: ['w23766867'],
  build({ kit, ground, b }) {
    const bd = b('w23766867');
    const base = bd.y0 - 0.9, G = 0.14, EAVE = G + 3.4;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    // local frame: u runs east, v runs south from the footprint's north-west corner, turned 7.5 degrees
    const O = bd.r[3], a = 7.5 * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const P2 = (u, v) => [O[0] + u * ca - v * sa, O[1] + u * sa + v * ca];
    const P = (u, y, v) => { const [x, z] = P2(u, v); return V(x, y, z); };
    const dir = (du, dy, dv) => V(du * ca - dv * sa, dy, du * sa + dv * ca);

    // a wall face from (u,v) to (u,v); walk north faces west->east, east faces north->south and so on
    const face = (a0, a1) => {
      const p0 = P2(...a0), p1 = P2(...a1);
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const at = (s, y, o = 0) => V(p0[0] + ux * s + nx * o, y, p0[1] + uz * s + nz * o);
      const rot = Math.atan2(-uz, ux);
      return {
        p0, p1, L, at, rot, n: V(nx, 0, nz),
        box(s0, s1, y0, y1, o0, o1, c, surf = 0) {
          const q = at((s0 + s1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, s1 - s0, y1 - y0, o1 - o0, c, { rot, surf });
        },
        bar(s0, y0, s1, y1, o, t, c) { kit.beam(at(s0, y0, o).toArray(), at(s1, y1, o).toArray(), t, c); },
        quad(s0, s1, y0, y1, o, c, surf = 0) { kit.quad(at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o), c, surf, this.n); },
      };
    };

    // diamond leadlight: two families of cames clipped to the pane
    const lattice = (f, s0, s1, y0, y1, o) => {
      const W = s1 - s0, H = y1 - y0, step = 0.24, k = 1.35;           // k = rise per unit run
      for (const sign of [1, -1]) for (let c = -W * k + step; c < H; c += step * k) {
        const t0 = Math.max(0, -c / k), t1 = Math.min(W, (H - c) / k);
        if (t1 - t0 < 0.08) continue;
        const u0 = sign > 0 ? s0 + t0 : s1 - t0, u1 = sign > 0 ? s0 + t1 : s1 - t1;
        f.bar(u0, y0 + c + k * t0, u1, y0 + c + k * t1, o, 0.012, CAME);
      }
    };
    // mullioned window: sandstone surround with long-and-short quoins, hood mould, dark frames
    const windowAt = (f, s, w, sill, h, lights = 2, transom = 0.7) => {
      const d = -0.15, top = sill + h;
      f.quad(s, s + w, sill, top, d, PANE, SURF.glass);
      for (let i = 0; i <= lights; i++) f.bar(s + w * i / lights, sill, s + w * i / lights, top, d + 0.05, i % lights ? 0.09 : 0.11, DARK);
      for (const y of [sill, sill + h * transom, top]) f.bar(s, y, s + w, y, d + 0.05, 0.09, DARK);
      for (let i = 0; i < lights; i++) lattice(f, s + w * i / lights + 0.05, s + w * (i + 1) / lights - 0.05, sill + 0.05, top - 0.05, d + 0.015);
      let q = 0;
      for (let y = sill; y < top - 0.05; y += 0.3, q++) {
        const e = q % 2 ? 0.16 : 0.3, y1 = Math.min(y + 0.29, top);
        f.box(s - e, s, y, y1, -0.03, 0.035, STONE);
        f.box(s + w, s + w + e, y, y1, -0.03, 0.035, STONE);
      }
      f.box(s - 0.2, s + w + 0.2, top, top + 0.22, -0.03, 0.05, STONE);                 // lintel
      f.box(s - 0.34, s + w + 0.34, top + 0.22, top + 0.33, -0.02, 0.15, STONE_D);      // hood mould
      for (const e of [s - 0.34, s + w + 0.2]) f.box(e, e + 0.14, top + 0.03, top + 0.22, -0.02, 0.14, STONE_D);
      f.box(s - 0.24, s + w + 0.24, sill - 0.24, sill, -0.04, 0.12, STONE_D);           // sill
    };
    const brickWall = (f, y0, y1, ops = [], color = BRICK) => kit.wall(f.p0, f.p1, y0, y1, color,
      { openings: ops, surf: SURF.brick, trim: STONE, depth: 0.18, glass: null });
    // bluestone plinth and the little white wall vents
    const plinth = (f, vents = true) => {
      const gy = Math.min(ground(f.at(0, 0, 0.1).x, f.at(0, 0, 0.1).z), ground(f.at(f.L, 0, 0.1).x, f.at(f.L, 0, 0.1).z));
      const top = Math.min(G + 0.32, gy + 0.65);              // lower on the falling Grattan Street side
      f.box(-0.06, f.L + 0.06, Math.min(base, gy - 0.3), top, -0.05, 0.07, BLUE, SURF.stone);
      if (vents && f.L > 2.5) for (const s of [0.45, f.L - 0.7]) {
        f.box(s, s + 0.26, top + 0.1, top + 0.28, 0, 0.012, 0xd9d4c6);
        for (const k of [0.07, 0.16]) f.quad(s + k, s + k + 0.03, top + 0.13, top + 0.25, 0.016, DARK);
      }
    };
    // a wall with windows given as [s, width, sillAboveG, height, lights]
    const house = (f, wins = [], vents = true) => {
      brickWall(f, base, EAVE, wins.map(([s, w, sl, h]) => ({ u: s, w, sill: G + sl - base, h })));
      for (const [s, w, sl, h, lights] of wins) windowAt(f, s, w, G + sl, h, lights);
      plinth(f, vents);
    };

    // cross-shaped arrow slit in a stone block
    const slit = (f, s, y) => {
      f.box(s - 0.17, s + 0.17, y - 0.5, y + 0.5, -0.02, 0.03, STONE);
      f.box(s - 0.04, s + 0.04, y - 0.42, y + 0.42, 0.03, 0.045, DARK);
      f.box(s - 0.24, s + 0.24, y - 0.02, y + 0.07, 0.031, 0.048, DARK);
      for (const [ds, dy] of [[0, 0.42], [0, -0.42], [-0.25, 0.025], [0.25, 0.025]]) f.box(s + ds - 0.07, s + ds + 0.07, y + dy - 0.07, y + dy + 0.07, 0.032, 0.05, DARK);
    };
    // gable above a wall face: triangle, raked brick-and-stone coping with teeth, kneelers and apex block
    const gable = (f, y, apex, thick = 0.26) => {
      const m = f.L / 2, rise = apex - y;
      kit.tri(f.at(0, y), f.at(f.L, y), f.at(m, apex), BRICK, SURF.brick, f.n);
      kit.tri(f.at(0, y, -thick), f.at(f.L, y, -thick), f.at(m, apex, -thick), BRICK, SURF.brick, f.n.clone().negate());
      for (const [s0, s1] of [[-0.1, m], [f.L + 0.1, m]]) {
        const y0 = y - 0.02;
        f.bar(s0, y0 + 0.12, s1, apex + 0.13, -thick / 2 + 0.03, 0.17, STONE);
        f.bar(s0, y0 - 0.05, s1, apex - 0.04, -0.02, 0.11, BRICK_D);
        const n = Math.max(4, Math.round(Math.hypot(m, rise) / 0.24));
        for (let i = 1; i < n; i++) {
          const s = s0 + (s1 - s0) * i / n, yy = y0 + (apex - y0) * i / n;
          f.box(s - 0.06, s + 0.06, yy - 0.2, yy - 0.04, -0.05, 0.055, i % 2 ? 0xc09a5c : BRICK_D);
        }
      }
      f.box(-0.22, 0.34, y - 0.22, y + 0.26, -thick - 0.04, 0.14, STONE);
      f.box(f.L - 0.34, f.L + 0.22, y - 0.22, y + 0.26, -thick - 0.04, 0.14, STONE);
      f.box(m - 0.17, m + 0.17, apex - 0.02, apex + 0.3, -thick - 0.02, 0.08, STONE);
      f.box(m - 0.22, m + 0.22, apex + 0.3, apex + 0.4, -thick - 0.06, 0.12, STONE_D);
    };
    const slope = (p, n, color = SLATE, surf = SURF.slate) => kit.quad(p[0], p[1], p[2], p[3], color, surf, n);
    // roof of a north-south wing between gable walls
    const wingRoof = (u0, u1, v0, v1, apex) => {
      const m = (u0 + u1) / 2, h = (u1 - u0) / 2, rise = apex - EAVE - 0.12, ov = 0.22, ey = EAVE - ov * rise / h, ry = EAVE + rise;
      slope([P(u0 - ov, ey, v0), P(u0 - ov, ey, v1), P(m, ry, v1), P(m, ry, v0)], dir(-rise, h, 0));
      slope([P(u1 + ov, ey, v0), P(u1 + ov, ey, v1), P(m, ry, v1), P(m, ry, v0)], dir(rise, h, 0));
      kit.beam(P(m, ry + 0.03, v0 + 0.05).toArray(), P(m, ry + 0.03, v1 - 0.05).toArray(), 0.13, RIDGE);
    };

    // ------------------------------------------------------------ walls (ground plan in u, v)
    const WN = face([0, 0], [5, 0]), WS = face([5, 7.7], [0, 7.7]), WW = face([0, 7.7], [0, 0]);
    const EN = face([10.2, -1.7], [16.1, -1.7]), ES = face([16.1, 7.9], [10.2, 7.9]);
    const EE = face([16.1, -1.7], [16.1, 7.9]), EW = face([10.2, 2.2], [10.2, -1.7]), EWs = face([10.2, 7.9], [10.2, 7.7]);
    const CN = face([5, 2.2], [10.2, 2.2]), CS = face([10.2, 7.7], [5, 7.7]), Wr = face([5, 0], [5, 2.2]);
    house(WN, [[1.95, 1.05, 1.0, 2.0, 2]]);
    house(WS, [[1.95, 1.05, 1.0, 2.0, 2]]);
    house(WW, [[1.6, 0.6, 1.1, 1.6, 1], [5.2, 0.9, 1.0, 1.8, 2]]);
    house(EN); house(ES);
    house(Wr, [], false); house(EWs, [], false);
    // east face, s = v + 1.7
    house(EE, [[1.7, 0.45, 1.0, 1.7, 1], [7.4, 0.9, 1.0, 1.9, 2]]);
    windowAt(CN, 3.45, 0.9, G + 1.0, 1.6, 1);              // under the verandah, toward the east end
    brickWall(CN, base, EAVE, [{ u: 3.45, w: 0.9, sill: G + 1.0 - base, h: 1.6 }]);
    plinth(CN, false);
    // the east wing's side of the verandah recess holds the iron security door
    brickWall(EW, base, EAVE, [{ u: 0.7, w: 1.1, sill: G - base, h: 2.45 }]);
    EW.quad(0.7, 1.8, G, G + 2.45, -0.14, 0x2a2622);
    for (const s of [0.74, 1.0, 1.25, 1.5, 1.76]) EW.bar(s, G, s, G + 2.45, -0.12, 0.04, 0x55524c);
    for (const y of [G + 1.0, G + 2.0]) EW.bar(0.7, y, 1.8, y, -0.12, 0.06, DARK);
    plinth(EW, false);
    house(CS, [[0.9, 0.9, 1.0, 1.8, 2], [3.3, 0.9, 1.0, 1.8, 2]], false);
    // side walls rising to the eaves above the roofs' feet
    for (const f of [WW, EE]) { f.box(0, f.L, EAVE - 0.12, EAVE + 0.02, -0.02, 0.09, BRICK_D); for (let s = 0.35; s < f.L; s += 0.75) f.box(s, s + 0.16, EAVE - 0.3, EAVE - 0.12, -0.02, 0.1, STONE); }

    // ------------------------------------------------------------ gables and roofs
    const W_APEX = G + 7.1, E_APEX = G + 7.45;
    for (const f of [WN, WS]) { gable(f, EAVE, W_APEX); slit(f, f.L / 2, G + 4.75); f.box(f.L / 2 - 0.2, f.L / 2 + 0.2, G + 3.65, G + 3.95, 0, 0.18, STONE_D); }
    for (const f of [EN, ES]) gable(f, EAVE, E_APEX);
    wingRoof(0, 5, 0.12, 7.58, W_APEX);
    wingRoof(10.2, 16.1, -1.58, 7.78, E_APEX);
    // central range: ridge east-west, running into the wing roofs
    {
      const ry = G + 6.2, vm = 4.95, rise = ry - EAVE, h = vm - 2.2;
      slope([P(2.5, EAVE, 2.2), P(13.15, EAVE, 2.2), P(13.15, ry, vm), P(2.5, ry, vm)], dir(0, h, -rise));
      slope([P(2.5, EAVE - 0.2, 7.9), P(13.15, EAVE - 0.2, 7.9), P(13.15, ry, vm), P(2.5, ry, vm)], dir(0, h, rise));
      kit.beam(P(3.6, ry + 0.04, vm).toArray(), P(12, ry + 0.04, vm).toArray(), 0.15, RIDGE);
      // lead valleys where the central roof meets the wings
      const meet = (uRidge, half, apex, y) => half * (apex - 0.12 - y) / (apex - 0.12 - EAVE);
      for (const [um, half, apex, sg] of [[2.5, 2.5, W_APEX, 1], [13.15, 2.95, E_APEX, -1]]) {
        const lo = um + sg * meet(um, half, apex, EAVE), hi = um + sg * meet(um, half, apex, ry);
        kit.beam(P(lo, EAVE + 0.05, 2.2).toArray(), P(hi, ry + 0.05, vm).toArray(), 0.1, RIDGE);
        kit.beam(P(lo, EAVE + 0.05, 7.7).toArray(), P(hi, ry + 0.05, vm).toArray(), 0.1, RIDGE);
      }
    }
    // chimneys: brick shafts, moulded stone caps, pots
    for (const [u, v, top] of [[5.6, 4.95, 8.0], [10.3, 4.95, 8.15], [14.6, 5.6, 7.7]]) {
      const [x, z] = P2(u, v), y = G + top, rot = -a;
      kit.box(x, G + 4.2, z, 0.62, 1.55, 0.62, BRICK, { rot, surf: SURF.brick });
      kit.box(x, G + 5.75, z, 0.74, 0.14, 0.74, STONE, { rot });
      kit.box(x, G + 5.89, z, 0.48, top - 5.89, 0.48, BRICK, { rot, surf: SURF.brick });
      kit.box(x, y - 0.14, z, 0.66, 0.12, 0.66, STONE_D, { rot });
      kit.box(x, y - 0.02, z, 0.76, 0.16, 0.76, STONE, { rot });
      kit.cylinder(x, y + 0.14, z, 0.16, 0.26, STONE_D, { seg: 8, rTop: 0.12 });
    }

    // ------------------------------------------------------------ nested bay gables on the east wing
    const bay = (s0, s1, out, parent, win) => {
      const q = (s, o) => { const p = parent.at(s, 0, o); const du = p.x - O[0], dz = p.z - O[1]; return [du * ca + dz * sa, -du * sa + dz * ca]; };
      const f = face(q(s0, out), q(s1, out)), m = f.L / 2;
      house(f, [[m - win / 2, win, 0.95, 2.15, win > 1.7 ? 3 : 2]]);
      house(face(q(s0, 0), q(s0, out)), [], false); house(face(q(s1, out), q(s1, 0)), [], false);
      gable(f, EAVE, G + 6.05, 0.22);
      slit(f, m, G + 4.85);
      f.box(m - 0.24, m + 0.24, G + 3.85, G + 4.2, 0, 0.22, STONE_D);
      // the bay's own little roof, back to the main gable
      const ry = G + 5.95;
      for (const [s, sg] of [[0, -1], [f.L, 1]]) {
        const n = f.at(1, 0).sub(f.at(0, 0)).multiplyScalar(sg * (ry - EAVE)).setY(m);
        kit.quad(f.at(s, EAVE, -0.1), f.at(s, EAVE, -out), f.at(m, ry, -out), f.at(m, ry, -0.1), SLATE, SURF.slate, n);
      }
    };
    bay(0.8, 5.1, 0.42, EN, 1.95);
    bay(0.8, 5.1, 0.42, ES, 1.6);

    // ------------------------------------------------------------ verandah
    {
      const hi = G + 3.2, lo = G + 2.72;
      kit.quad(P(5, lo, -0.15), P(10.2, lo, -0.15), P(10.2, hi, 2.2), P(5, hi, 2.2), IRON, 0, dir(0, 2.35, -0.48));
      for (let u = 5.15; u < 10.15; u += 0.19) kit.beam(P(u, lo + 0.025, -0.14).toArray(), P(u, hi + 0.025, 2.15).toArray(), 0.04, 0xc6c8c6);
      kit.beam(P(5, lo - 0.08, -0.1).toArray(), P(10.2, lo - 0.08, -0.1).toArray(), 0.16, DARK);
      for (const u of [5.12, 8.3]) kit.beam(P(u, ground(...P2(u, 0)) - 0.1, 0).toArray(), P(u, lo - 0.1, 0).toArray(), 0.11, DARK);
      kit.flat([P2(5, -0.1), P2(10.2, -0.1), P2(10.2, 2.2), P2(5, 2.2)], G + 0.04, 0xa9a296);
      // red-and-white bollard beside the door
      const [x, z] = P2(8.0, 1.5);
      kit.cylinder(x, G, z, 0.07, 1.15, 0xc8452a, { seg: 6 });
      kit.cylinder(x, G + 0.8, z, 0.075, 0.14, 0xe8e2d4, { seg: 6 });
    }
    // downpipes
    for (const [u, v] of [[-0.09, 0.25], [10.11, -1.45], [16.19, 4.95]]) kit.beam(P(u, ground(...P2(u, v)), v).toArray(), P(u, EAVE - 0.1, v).toArray(), 0.1, DARK);

    // ------------------------------------------------------------ east porch with the pointed door
    const PE = face([17.3, 2.2], [17.3, 4.8]), PN = face([16.1, 2.2], [17.3, 2.2]), PS = face([17.3, 4.8], [16.1, 4.8]);
    {
      const eave = G + 3.0, apex = G + 4.75, m = PE.L / 2;
      brickWall(PE, base, eave, [{ u: m - 0.65, w: 1.3, sill: G - base, h: 2.75, arch: 'pointed' }]);
      brickWall(PN, base, eave, [{ u: 0.38, w: 0.42, sill: G + 1.0 - base, h: 1.4 }]);
      brickWall(PS, base, eave);
      windowAt(PN, 0.38, 0.42, G + 1.0, 1.4, 1);
      for (const f of [PE, PN, PS]) plinth(f, false);
      PE.quad(m - 0.65, m + 0.65, G, G + 2.75, -0.175, 0x1f231f);
      for (let s = m - 0.52; s < m + 0.6; s += 0.174) PE.bar(s, G, s, G + 1.9 + 0.75 * (1 - Math.abs(s - m) / 0.65), -0.15, 0.03, 0x39402f);
      // moulded sandstone arch and jambs
      const spring = G + 2.75 - Math.min(0.65 * 1.6, 2.75 * 0.7);
      const arch = (s, out) => { const e = Math.abs(s - m) / (0.65 + out); return spring + (G + 2.75 - spring + out) * Math.sqrt(Math.max(0, 4 - (1 + e) * (1 + e))) / Math.sqrt(3); };
      for (let i = 0; i < 14; i++) {
        const s0 = m - 0.76 + 1.52 * i / 14, s1 = m - 0.76 + 1.52 * (i + 1) / 14;
        PE.bar(s0, arch(s0, 0.11), s1, arch(s1, 0.11), 0.01, 0.22, STONE);
      }
      let q = 0;
      for (let y = G; y < spring - 0.02; y += 0.32, q++) for (const sg of [-1, 1]) {
        const e = q % 2 ? 0.22 : 0.36, s = m + sg * 0.65;
        PE.box(Math.min(s, s + sg * e), Math.max(s, s + sg * e), y, Math.min(y + 0.31, spring), -0.03, 0.04, STONE);
      }
      gable(PE, eave, apex, 0.22);
      slit(PE, m, G + 3.65);
      const um = 3.5, ry = apex - 0.1;
      kit.quad(P(17.2, eave - 0.1, um - 1.4), P(15.9, eave - 0.1, um - 1.4), P(15.9, ry, um), P(17.2, ry, um), SLATE, SURF.slate, dir(0, 1.3, -1.75));
      kit.quad(P(17.2, eave - 0.1, um + 1.4), P(15.9, eave - 0.1, um + 1.4), P(15.9, ry, um), P(17.2, ry, um), SLATE, SURF.slate, dir(0, 1.3, 1.75));
      // bluestone steps down to the drive
      const gy = ground(...P2(18.3, 3.5));
      for (let i = 0; i < 4; i++) PE.box(m - 1.0, m + 1.0, base, G - i * Math.max(0.05, (G - gy) / 4), -0.05 + i * 0.3, 0.3 + i * 0.3, 0x77757a, SURF.stone);
    }

    // ------------------------------------------------------------ garden: clipped hedges, gravel apron, sign
    const flatOn = (u0, u1, v0, v1, c, lift = 0.05) => {
      const nu = Math.ceil((u1 - u0) / 2), nv = Math.ceil((v1 - v0) / 2), at = (u, v) => { const [x, z] = P2(u, v); return V(x, ground(x, z) + lift, z); };
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a0 = u0 + (u1 - u0) * i / nu, a1 = u0 + (u1 - u0) * (i + 1) / nu, b0 = v0 + (v1 - v0) * j / nv, b1 = v0 + (v1 - v0) * (j + 1) / nv;
        kit.quad(at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1), c, 0, V(0, 1, 0));
      }
    };
    flatOn(-1.0, 5, -1.3, 0, 0xc4ae8a); flatOn(5, 10.2, -1.6, -0.1, 0xc4ae8a); flatOn(10.2, 17.1, -3.3, -2.1, 0xc4ae8a, 0.06);
    flatOn(16.2, 19.4, -2.1, 8.6, 0xbfa985);
    const hedges = [];
    for (const [v0, v1] of [[-1.6, 2.1], [5.0, 8.2]]) {
      const [x, z] = P2(18.7, (v0 + v1) / 2), y = ground(x, z);
      kit.box(x, y - 0.2, z, 0.6, 0.85, v1 - v0, 0x4f5e2e, { rot: -a });
      hedges.push({ r: [P2(18.4, v0), P2(19, v0), P2(19, v1), P2(18.4, v1)], top: y + 0.65 });
    }
    // the blue university sign in front of the big gable
    {
      const su = 15.1, sv = -3.7, f = face([su - 0.45, sv], [su + 0.45, sv]), [x, z] = P2(su, sv), y = ground(x, z);
      kit.box(x, y - 0.1, z, 0.12, 1.3, 0.08, 0xd9dad8, { rot: -a });
      f.box(0.05, 0.85, y + 1.6, y + 2.4, -0.04, 0.04, 0x1d2f8f);
      f.box(0.05, 0.85, y + 0.75, y + 1.58, -0.04, 0.04, 0xeceae4);
      f.quad(0.4, 0.52, y + 2.12, y + 2.3, 0.045, 0xeceae4);
      for (const [s, w, h] of [[0.14, 0.55, 1.83], [0.14, 0.34, 1.7]]) f.quad(s, s + w, y + h, y + h + 0.07, 0.045, 0xeceae4);
      for (const h of [1.42, 1.3, 1.18]) f.quad(0.34, 0.76, y + h, y + h + 0.045, 0.045, 0x6a6a70);
      f.quad(0.12, 0.28, y + 1.28, y + 1.48, 0.045, 0x5a5d66);
      f.quad(0.12, 0.78, y + 0.82, y + 1.08, 0.045, 0x8d8a84);
      hedges.push({ r: [P2(su - 0.45, sv - 0.08), P2(su + 0.45, sv - 0.08), P2(su + 0.45, sv + 0.08), P2(su - 0.45, sv + 0.08)], top: y + 2.4 });
    }

    const body = [[0, 0], [5, 0], [5, 2.2], [10.2, 2.2], [10.2, -2.1], [16.1, -2.1], [16.1, 2.2], [17.3, 2.2], [17.3, 4.8], [16.1, 4.8], [16.1, 8.3], [10.2, 8.3], [10.2, 7.7], [0, 7.7]].map(([u, v]) => P2(u, v));
    const post = (u) => ({ r: [P2(u - 0.1, -0.1), P2(u + 0.1, -0.1), P2(u + 0.1, 0.1), P2(u - 0.1, 0.1)], top: G + 2.7 });
    return { colliders: [{ r: body, top: EAVE + 2 }, post(5.12), post(8.3), ...hedges], clear: [body, bd.r, [[22, 108], [31, 108], [31, 120], [22, 120]]] };
  },
};
