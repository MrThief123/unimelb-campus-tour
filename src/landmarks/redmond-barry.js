// Redmond Barry Building (115), 1959-61, Rae Featherstone with Eggleston, MacDonald & Secomb. Twelve-storey tan brick
// slab in a concrete grid: aluminium sun hoods on the north face, an arcade with shallow vaults facing the courtyard,
// a slender brick shaft standing above the east end, and a low clock wing to the north-west.
// Local frame: u runs east along the north face, v runs south, (0,0) at the north-west corner of the slab.
// Heights are metres above the median ground.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const ORIGIN = [194.14, -229.1], ANG = Math.atan2(6.30, 46.37), C = Math.cos(ANG), S = Math.sin(ANG), ROT = -ANG;
const W = (u, v) => [ORIGIN[0] + u * C - v * S, ORIGIN[1] + u * S + v * C];

const BRICK = 0xbd9066, BRICK_D = 0xa57c58, CONC = 0xd9d2c2, WHITE = 0xe6e0d2, FRAME = 0x9a9a98, PANE = 0x3a424c,
  SHADE = 0x8f8d88, SOFFIT = 0x7a5a3e, ROOF = 0x9a968e, DARK = 0x35322f, STONE = 0x9a958a;

const G = 4.4, FH = 3.25, FLOORS = 11, TOP = G + FH * FLOORS, PARAPET = TOP + 0.65;   // 12 storeys
const LEN = 60.9, DEPTH = 13.7, BAYS = 14, GRID = 53.8, P = GRID / BAYS;

export default {
  id: 'redmond-barry', name: 'Redmond Barry Building',
  replaces: ['w23023971'],
  build({ kit, b, ground }) {
    const bd = b('w23023971'), Y = bd.y, base = bd.y0 - 0.6 - Y;
    const V3 = (u, v, y) => { const [x, z] = W(u, v); return new THREE.Vector3(x, Y + y, z); };
    const box = (u0, u1, v0, v1, y0, y1, col, surf = 0) => {
      const [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2);
      kit.box(x, Y + y0, z, u1 - u0, y1 - y0, v1 - v0, col, { rot: ROT, surf });
    };
    const N = (u, y, v) => new THREE.Vector3(u * C - v * S, y, u * S + v * C);
    const quad = (pts, col, n, surf = 0) => kit.quad(...pts.map((p) => V3(...p)), col, surf, n);
    const wall = (a, c, y0, y1, col, opt = {}) => kit.wall(W(...a), W(...c), Y + y0, Y + y1, col, { surf: SURF.brick, ...opt });
    // Flat rectangle lying on a wall face a->c: s along the wall, y height, off = how far proud of it.
    const onFace = (a, c) => {
      const du = c[0] - a[0], dv = c[1] - a[1], L = Math.hypot(du, dv), tu = du / L, tv = dv / L, nu = tv, nv = -tu;
      const at = (s, y, off) => [a[0] + tu * s + nu * off, a[1] + tv * s + nv * off, y];
      return { L, at, rect: (s0, s1, y0, y1, off, col, surf = 0) => quad([at(s0, y0, off), at(s1, y0, off), at(s1, y1, off), at(s0, y1, off)], col, N(nu, 0, nv), surf) };
    };

    // ---------------- upper floors: window grid on the north and south faces ----------------
    for (const [a, c, north] of [[[0, 0], [GRID, 0], true], [[GRID, DEPTH], [0, DEPTH], false]]) {
      const openings = [];
      for (let i = 0; i < BAYS; i++) for (let k = 0; k < FLOORS; k++) openings.push({ u: i * P + 0.3, w: P - 0.55, sill: k * FH + 1.1, h: 1.75 });
      wall(a, c, G, TOP, BRICK, { openings, depth: 0.22, glass: PANE, trim: CONC });
      const f = onFace(a, c);
      for (let i = 0; i < BAYS; i++) for (let k = 0; k < FLOORS; k++) {
        const s = i * P + 0.3, w = P - 0.55, y = G + k * FH + 1.1;
        for (const t of [1 / 4, 1 / 2, 3 / 4]) f.rect(s + w * t - 0.04, s + w * t + 0.04, y, y + 1.75, -0.19, WHITE);
        f.rect(s, s + w, y + 1.2, y + 1.27, -0.18, WHITE);
      }
      for (let k = 0; k < FLOORS; k++) f.rect(0, GRID, G + k * FH - 0.09, G + k * FH + 0.09, 0.035, CONC);
    }
    // concrete piers on the bay lines, both faces
    for (let i = 0; i <= BAYS; i++) {
      const u = Math.min(GRID - 0.14, Math.max(0.14, i * P + 0.02));
      box(u - 0.14, u + 0.14, -0.28, 0.02, G, PARAPET, CONC);
      box(u - 0.14, u + 0.14, DEPTH - 0.02, DEPTH + 0.28, G, PARAPET, CONC);
    }
    // aluminium sun hoods over every north window: three tilted louvres between two cheeks
    for (let i = 0; i < BAYS; i++) for (let k = 0; k < FLOORS; k++) {
      const u0 = i * P + 0.24, u1 = (i + 1) * P - 0.18, head = G + k * FH + 2.85;
      for (let j = 0; j < 3; j++) box(u0, u1, -0.42 - j * 0.36, -0.17 - j * 0.36, head + 0.32 - j * 0.17, head + 0.38 - j * 0.17, SHADE);
      for (const u of [u0, u1]) for (const s of [-1, 1]) kit.tri(V3(u, 0, head + 0.55), V3(u, 0, head + 0.25), V3(u, -1.18, head), SHADE, 0, N(s, 0, 0));
    }
    // parapet band and roof
    for (const [v0, v1] of [[-0.12, 0.25], [DEPTH - 0.25, DEPTH + 0.12]]) box(0, GRID, v0, v1, TOP, PARAPET, CONC);
    kit.flat([W(0, 0), W(LEN, 0), W(LEN, DEPTH), W(0, DEPTH)], Y + TOP + 0.02, ROOF);
    box(9, 47, 1.6, 7.6, TOP, TOP + 3.1, 0xb9b5ac);
    for (const u of [13, 19, 33, 41]) box(u, u + 3, 8.4, 10.6, TOP, TOP + 1.3, 0xa8a49c);

    // ---------------- west end: blank tan brick with one white strip of stair windows ----------------
    wall([0, DEPTH], [0, 6.6], G, PARAPET, BRICK);
    wall([0, 4.4], [0, 0], G, PARAPET, BRICK);
    {
      const openings = [];
      for (let k = 0; k < FLOORS; k++) openings.push({ u: 0.55, w: 1.1, sill: k * FH + 0.9, h: 2.0 });
      wall([0, 6.6], [0, 4.4], G, PARAPET, WHITE, { openings, depth: 0.15, glass: PANE, trim: FRAME, surf: 0 });
    }
    wall([0, DEPTH], [0, 3.2], base, G, BRICK);

    // ---------------- east end: glazed slot and the brick shaft rising above the roof ----------------
    for (const [a, c] of [[[GRID, 0.9], [54.6, 0.9]], [[54.6, 12.8], [GRID, 12.8]]]) {
      wall(a, c, base, TOP, 0x565a60, { surf: SURF.curtain });
      const f = onFace(a, c);
      for (let k = 0; k <= FLOORS; k++) f.rect(0, f.L, G + k * FH - 0.12, G + k * FH + 0.12, 0.04, WHITE);
    }
    wall([GRID, 0], [GRID, 0.9], base, PARAPET, BRICK);
    wall([GRID, 12.8], [GRID, DEPTH], base, PARAPET, BRICK);
    const SH = 51.5;
    const shaft = [[54.6, 0.2], [LEN, 0.2], [LEN, 12.9], [54.6, 12.9]];
    for (let i = 0; i < 4; i++) wall(shaft[i], shaft[(i + 1) % 4], base, SH, BRICK);
    kit.flat(shaft.map((p) => W(...p)), Y + SH, ROOF);
    box(54.45, LEN + 0.15, 0.05, 13.05, SH, SH + 0.35, DARK);
    for (const [a, c] of [[[54.7, 0.3], [LEN - 0.1, 0.3]], [[LEN - 0.1, 0.3], [LEN - 0.1, 12.8]], [[LEN - 0.1, 12.8], [54.7, 12.8]], [[54.7, 12.8], [54.7, 0.3]]]) {
      kit.beam(V3(...a, SH + 1.35).toArray(), V3(...c, SH + 1.35).toArray(), 0.08, FRAME);
      for (let t = 0; t < 1; t += 0.25) box(a[0] + (c[0] - a[0]) * t - 0.04, a[0] + (c[0] - a[0]) * t + 0.04, a[1] + (c[1] - a[1]) * t - 0.04, a[1] + (c[1] - a[1]) * t + 0.04, SH + 0.3, SH + 1.35, FRAME);
    }
    box(57.6, 57.75, 6.5, 6.65, SH, SH + 4.2, FRAME);

    // ---------------- north arcade: white columns, shallow segmental vaults, recessed glazing ----------------
    const AD = 3.2, SPRING = 3.05, RISE = 0.85;
    {
      const openings = [];
      for (let i = 0; i < BAYS; i++) openings.push({ u: i * P + 0.55, w: P - 1.1, sill: -base + 0.05, h: 2.85 });
      wall([0, AD], [GRID, AD], base, G, BRICK_D, { openings, depth: 0.2, glass: 0x2c3138, trim: FRAME });
      const f = onFace([0, AD], [GRID, AD]);
      for (let i = 0; i < BAYS; i++) for (const t of [0.35, 0.65]) f.rect(i * P + 0.55 + (P - 1.1) * t - 0.03, i * P + 0.55 + (P - 1.1) * t + 0.03, 0.1, 2.85, -0.17, FRAME);
    }
    const posts = [];
    for (let i = 0; i <= BAYS; i++) {
      const u = Math.min(GRID - 0.22, Math.max(0.22, i * P));
      box(u - 0.22, u + 0.22, -0.2, 0.24, base, SPRING + 0.1, WHITE);
      if (i > 0 && i < BAYS) {
        box(u - 0.65, u + 0.65, -0.5, 0.55, 0.42, 0.52, 0x8a6a48);
        box(u - 0.3, u + 0.3, -0.28, 0.32, base, 0.42, 0x8d8880);
      }
      posts.push([W(u - 0.25, -0.22), W(u + 0.25, -0.22), W(u + 0.25, 0.26), W(u - 0.25, 0.26)]);
    }
    for (let i = 0; i < BAYS; i++) {
      const u0 = i * P, seg = 6;
      for (let j = 0; j < seg; j++) {
        const a = u0 + P * j / seg, c = u0 + P * (j + 1) / seg;
        const ya = SPRING + RISE * Math.sin(Math.PI * j / seg), yc = SPRING + RISE * Math.sin(Math.PI * (j + 1) / seg);
        quad([[a, -0.21, ya], [c, -0.21, yc], [c, -0.21, G], [a, -0.21, G]], WHITE, N(0, 0, -1));
        quad([[a, -0.21, ya], [c, -0.21, yc], [c, AD, yc], [a, AD, ya]], SOFFIT, N(0, -1, 0));
        quad([[a, AD - 0.01, ya], [c, AD - 0.01, yc], [c, AD - 0.01, G], [a, AD - 0.01, G]], CONC, N(0, 0, -1));
      }
    }
    box(0, GRID, -0.3, -0.18, G - 0.12, G + 0.12, CONC);
    // paving in the arcade and courtyard, laid in pieces that follow the ground
    const pave = (u0, u1, v0, v1, col, lift = 0.05) => {
      const nu = Math.ceil((u1 - u0) / 3.9), nv = Math.ceil((v1 - v0) / 3.9);
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const pts = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => {
          const [x, z] = W(u0 + (u1 - u0) * p / nu, v0 + (v1 - v0) * q / nv);
          return new THREE.Vector3(x, ground(x, z) + lift, z);
        });
        kit.quad(...pts, col, SURF.stone, new THREE.Vector3(0, 1, 0));
      }
    };
    pave(0, GRID, -0.6, AD, 0xa88f74, 0.07);

    // ---------------- south side: ground floor and the three low projecting blocks ----------------
    {
      const openings = [];
      for (let i = 0; i < BAYS; i++) openings.push({ u: i * P + 0.6, w: P - 1.2, sill: -base + 1.0, h: 2.2 });
      wall([GRID, DEPTH], [0, DEPTH], base, G, BRICK_D, { openings, depth: 0.2, glass: PANE, trim: CONC });
    }
    const R = bd.r, teeth = [[23, 24, 25, 26], [19, 20, 21, 22], [15, 16, 17, 18]].map((t) => t.map((i) => R[i]).reverse());
    const ringWall = (p0, p1, y1, openings, col = BRICK) =>
      kit.wall(p0, p1, Y + base, Y + y1, col, { surf: SURF.brick, openings, depth: 0.2, glass: PANE, trim: CONC });
    const slots = (L, pitch, w, sill, h) => {
      const out = [], n = Math.floor((L - 0.6) / pitch), m = (L - n * pitch) / 2;
      for (let i = 0; i < n; i++) out.push({ u: m + i * pitch + (pitch - w) / 2, w, sill: sill - base, h });
      return out;
    };
    for (const r0 of teeth) {
      const r = signedArea(r0) > 0 ? r0 : [...r0].reverse();
      for (let i = 0; i < 4; i++) {
        const p0 = r[i], p1 = r[(i + 1) % 4], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        ringWall(p0, p1, 4.3, slots(L, 2.4, 1.2, 1.0, 2.1));
        kit.beam([p0[0], Y + 4.35, p0[1]], [p1[0], Y + 4.35, p1[1]], 0.3, CONC);
      }
      kit.flat(r, Y + 4.32, ROOF);
    }

    // ---------------- north-west clock wing ----------------
    const WH = 12.6, wing = [];
    for (let i = 2; i <= 12; i++) wing.push(R[i]);
    for (let i = 0; i < wing.length - 1; i++) {
      const p0 = wing[i], p1 = wing[i + 1], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const openings = L > 5 ? [...slots(L, 2.3, 0.55, 1.3, 3.1), ...slots(L, 2.3, 0.55, 6.6, 3.3)] : [];
      ringWall(p0, p1, WH, openings);
      kit.beam([p0[0], Y + WH, p0[1]], [p1[0], Y + WH, p1[1]], 0.35, CONC);
    }
    kit.flat(wing, Y + WH - 0.1, ROOF);
    { // clock on the courtyard (east) face
      const p0 = R[9], p1 = R[10], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const tx = (p1[0] - p0[0]) / L, tz = (p1[1] - p0[1]) / L, nx = tz, nz = -tx;
      const at = (s, y, off) => new THREE.Vector3(p0[0] + tx * s + nx * off, Y + y, p0[1] + tz * s + nz * off);
      const n = new THREE.Vector3(nx, 0, nz), cs = L - 1.15, cy = 10.9, ring = (r, a) => [cs + Math.cos(a) * r, cy + Math.sin(a) * r];
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, c = (i + 1) / 16 * Math.PI * 2;
        kit.tri(at(cs, cy, 0.09), at(...ring(0.8, a), 0.09), at(...ring(0.8, c), 0.09), WHITE, 0, n);
        kit.beam(at(...ring(0.86, a), 0.1).toArray(), at(...ring(0.86, c), 0.1).toArray(), 0.12, DARK);
      }
      kit.beam(at(cs, cy, 0.14).toArray(), at(cs, cy + 0.62, 0.14).toArray(), 0.07, DARK);
      kit.beam(at(cs, cy, 0.14).toArray(), at(...ring(0.44, -0.5), 0.14).toArray(), 0.09, DARK);
    }

    // ---------------- courtyard: hexagonal lily pond and stone sculpture ----------------
    const [px, pz] = W(30, -6.2), py = ground(px, pz);
    kit.cylinder(px, py - 0.4, pz, 3.1, 0.78, STONE, { seg: 6, surf: SURF.stone });
    kit.cylinder(px, py + 0.34, pz, 2.7, 0.07, 0x44585a, { seg: 6, surf: SURF.glass });
    for (const [dx, dz, y, r] of [[-0.6, 0.2, 0.75, 0.75], [0.55, -0.1, 0.7, 0.68], [0.05, 0.1, 1.55, 0.62], [-0.1, -0.5, 0.65, 0.55]])
      kit.add(new THREE.DodecahedronGeometry(r, 0), 0x8f8577, SURF.stone, new THREE.Matrix4().makeRotationY(dx * 3).setPosition(px + dx, py + y, pz + dz));

    const ring = (u0, u1, v0, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];
    return {
      colliders: [
        ring(0, GRID, AD, DEPTH), ring(GRID, LEN, 0.2, DEPTH), ...teeth, wing, ...posts,
        { r: ring(27.2, 32.8, -8.9, -3.5), top: py + 1.2 },
      ],
      clear: [bd.r, ring(-1, LEN + 1, -3, DEPTH + 1), ring(26, 34, -10, -2)],
    };
  },
};

function signedArea(r) { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; s += a[0] * c[1] - c[0] * a[1]; } return s / 2; }
