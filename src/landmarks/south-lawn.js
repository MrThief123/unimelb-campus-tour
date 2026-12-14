// South Lawn: the landscape on the roof of the 1972 underground car park (Bryce Mortlock master plan, garden by
// Ellis Stones and Ronald Rayment). Ground colours (grass, paths, water) are painted by world.js; this file adds what
// stands on them. Positions are OSM nodes/ways or read from aerial imagery.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const BLUESTONE = 0x6a676b, COPING = 0x8a8584, CARVED = 0x9f9992, CARVED_DARK = 0x716e6b, FIGURE = 0x6b645d, MOSS = 0x585c41, CONCRETE = 0xaaa59a;
const TIMBER = 0x94806a, IRON = P.iron, BRONZE = 0x3f5f50, BRONZE_LIGHT = 0x5b8270, BRICK = 0xa9826a;
const SHRUB = [0x46522f, 0x54602f, 0x3c4a32, 0x6b6a32, 0x7a4a2a];
const ROCK = [0x9a8a70, 0x8a7a62, 0xa69478, 0x7d7a5a];

const EAST_PATH = [[60, -71], [55, -29], [54, -22], [46, 32], [45, 37]];       // OSM way 32296533, 8 m wide
const POOL = [[47.75, -21.9], [39.95, 33.5]];                                   // centre line of OSM water way 177480152
const SOUTH_WALL = [[-28.5, 28], [-4, 30.9], [36, 36.6]];                     // OSM wall 177480155

// Trees the map lacks but the aerial shows: the dense planting round the west and south of the lawn, and the second
// plane row east of the wide path.
const EXTRA_TREES = [
  [-40, -20], [-33, -23], [-21, -28], [-13, -44], [-4, -48], [9, -47], [-36, -8], [-34, 6], [-22, 2], [-34, 13],
  [-20, 17], [-37, -14], [-19, 31], [-9, 27], [-3, 33], [10, 36], [20, 34], [31, 39], [-36, 34], [-43, 27],
  [71, -56], [70, -48], [69.5, -40], [69, -32], [70.5, -20], [69.5, -12], [68.5, -4], [67.5, 4], [66, 12], [65, 20], [64, 28],
];

export default {
  id: 'south-lawn', name: 'South Lawn', replaces: [],
  build({ kit, world, ground }) {
    const colliders = [];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const t of EXTRA_TREES) if (!world.trees.some((q) => Math.hypot(q[0] - t[0], q[1] - t[1]) < 3)) world.trees.push([...t]);

    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const onPath = (x, z, pad) => world.roads.some((o) => o.p.some((b, i) => {
      if (!i) return false;
      const a = o.p[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) < o.w / 2 + pad;
    }));
    const G = (x, z, up = 0) => V(x, ground(x, z) + up, z);

    // ---------- helpers ----------
    /** Points along a polyline no more than `step` apart. */
    const resample = (pts, step = 3) => pts.slice(1).flatMap((b, i) => {
      const a = pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
      return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }).concat([pts[pts.length - 1]]);
    /** Low wall of width w following the ground, from h0 to h1 above it. */
    const ribbon = (pts, w, h0, h1, color, surf = SURF.plain) => {
      const q = resample(pts);
      const sides = q.map((p, i) => {
        const a = q[Math.max(i - 1, 0)], b = q[Math.min(i + 1, q.length - 1)];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L * w / 2, nz = -(b[0] - a[0]) / L * w / 2;
        return [[p[0] + nx, p[1] + nz], [p[0] - nx, p[1] - nz]];
      });
      for (let i = 0; i < q.length - 1; i++) {
        const [l0, r0] = sides[i], [l1, r1] = sides[i + 1];
        const n = V(l0[0] - r0[0], 0, l0[1] - r0[1]).normalize();
        kit.quad(G(...l0, h1), G(...l1, h1), G(...r1, h1), G(...r0, h1), color, surf, V(0, 1, 0));
        kit.quad(G(...l0, h0), G(...l1, h0), G(...l1, h1), G(...l0, h1), color, surf, n);
        kit.quad(G(...r0, h0), G(...r1, h0), G(...r1, h1), G(...r0, h1), color, surf, n.clone().negate());
      }
      for (const [i, s] of [[0, -1], [q.length - 1, 1]]) {
        const [l, r] = sides[i], a = q[i], b = q[i - s];
        kit.quad(G(...l, h0), G(...r, h0), G(...r, h1), G(...l, h1), color, surf, V(a[0] - b[0], 0, a[1] - b[1]).normalize());
      }
    };
    const segmentRing = (a, b, w) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L * w / 2, nz = -(b[0] - a[0]) / L * w / 2;
      return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
    };
    /** Local frame facing (fx,fz): u = viewer's right, y = absolute height, d = toward the viewer. */
    const frame = (cx, cz, fx, fz) => {
      const L = Math.hypot(fx, fz); fx /= L; fz /= L;
      const rot = Math.atan2(fx, fz), at = (u, d) => [cx + u * fz + d * fx, cz - u * fx + d * fz];
      const pt = (u, y, d) => { const [x, z] = at(u, d); return V(x, y, z); };
      return {
        rot, at, pt,
        box: (u, y, d, w, h, dp, color, surf = 0) => { const [x, z] = at(u, d); kit.box(x, y, z, w, h, dp, color, { rot, surf }); },
        beam: (a, b, t, color) => kit.beam(pt(...a).toArray(), pt(...b).toArray(), t, color),
        quad: (u0, u1, y0, y1, d, color, surf = 0) => kit.quad(pt(u0, y0, d), pt(u1, y0, d), pt(u1, y1, d), pt(u0, y1, d), color, surf, V(fx, 0, fz)),
        ring: (u0, u1, d0, d1) => [at(u0, d0), at(u1, d0), at(u1, d1), at(u0, d1)],
      };
    };
    /** Lumpy low-poly blob: boulders, shrubs, bronze drapery. */
    const blob = (x, y, z, rx, ry, rz, color, { detail = 0, rough = 0.3, rot = rnd() * 6 } = {}) => {
      const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, k = rnd() * 9;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
        const j = 1 + rough * Math.sin(vx * 4.1 + vy * 6.3 + vz * 5.2 + k);
        p.setXYZ(i, vx * j * rx, vy * j * ry, vz * j * rz);
      }
      g.computeVertexNormals();
      kit.add(g, color, 0, new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z));
      g.dispose();
    };
    const boulder = (x, z, r, solid = r > 0.8) => {
      const y = ground(x, z);
      blob(x, y + r * 0.35, z, r, r * 0.7, r * 0.85, ROCK[(rnd() * ROCK.length) | 0], { detail: r > 0.6 ? 1 : 0, rough: 0.16 });
      if (solid) colliders.push({ r: [[x - r * 0.8, z], [x, z - r * 0.7], [x + r * 0.8, z], [x, z + r * 0.7]], top: y + r });
    };
    /** Bush: a small core ringed with loose leaf tufts, so the outline breaks up and it doesn't read as a rock. */
    const shrub = (x, z, r, h, color = SHRUB[(rnd() * SHRUB.length) | 0]) => {
      if (onPath(x, z, r * 0.6)) return;
      const y = ground(x, z) + h * 0.35;
      blob(x, y - h * 0.08, z, r * 0.68, h * 0.48, r * 0.68, color, { rough: 0.3 });
      const tint = new THREE.Color();
      for (let i = 0; i < 24; i++) {
        const t = (i + 0.5) / 24, a = i * 2.39996 + rnd(), up = 1 - t * 1.25, side = Math.sqrt(Math.max(0, 1 - up * up));
        const n = V(Math.cos(a) * side, up, Math.sin(a) * side), c = V(x + n.x * r * 0.86, y + n.y * h * 0.62, z + n.z * r * 0.86);
        const e = V(-n.z, rnd() - 0.5, n.x).normalize(), g = n.clone().cross(e), size = r * (0.2 + rnd() * 0.12);
        const pts = [[1, 0], [-0.6, 0.85], [-0.6, -0.85]].map(([a1, b1]) => c.clone().addScaledVector(e, a1 * size).addScaledVector(g, b1 * size).addScaledVector(n, rnd() * size * 0.5));
        tint.set(color).multiplyScalar(0.9 + rnd() * 0.4);
        kit.tri(...pts, tint.getHex(), SURF.plain, n.clone().setY(n.y * 0.6 + 0.45));
      }
    };

    // ---------- reflecting pool along the wide path ----------
    {
      const [a, b] = POOL, L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      const at = (t, s) => [a[0] + ux * t + uz * s, a[1] + uz * t - ux * s];
      const n = Math.ceil(L / 3);
      for (let i = 0; i < n; i++) {
        const t0 = L * i / n, t1 = L * (i + 1) / n;
        kit.quad(G(...at(t0, -1.05), 0.24), G(...at(t1, -1.05), 0.24), G(...at(t1, 1.05), 0.24), G(...at(t0, 1.05), 0.24), 0x4b626c, SURF.plain, V(0, 1, 0));   // not SURF.glass (stripes at night)
      }
      for (let i = 0; i < 70; i++) {
        const [x, z] = at(rnd() * L, (rnd() - 0.5) * 1.7), a = rnd() * 7, r = 0.07 + rnd() * 0.07, y = ground(x, z) + 0.255;
        kit.tri(...[0, 2.3, 3.9].map((d) => V(x + Math.cos(a + d) * r, y, z + Math.sin(a + d) * r)), [0xc9822f, 0xb4521f, 0xd9a63a][i % 3], SURF.plain, V(0, 1, 0));
      }
      for (const s of [-1.2, 1.2]) ribbon([at(-0.2, s), at(L + 0.2, s)], 0.4, -0.1, 0.3, BLUESTONE);
      for (const t of [0, L]) ribbon([at(t, -1.0), at(t, 1.0)], 0.4, -0.1, 0.3, BLUESTONE);
      colliders.push({ r: segmentRing(at(-0.2, 0), at(L + 0.2, 0), 2.8), top: ground(...at(L / 2, 0)) + 0.3 });
    }

    // ---------- retaining wall along the car park's south edge, planted behind ----------
    ribbon(SOUTH_WALL, 0.45, -0.3, 0.7, BLUESTONE, SURF.stone);
    ribbon(SOUTH_WALL, 0.6, 0.7, 0.82, COPING);
    for (let i = 1; i < SOUTH_WALL.length; i++) colliders.push({ r: segmentRing(SOUTH_WALL[i - 1], SOUTH_WALL[i], 0.6), top: ground(...SOUTH_WALL[i]) + 0.82 });
    for (const [x, z] of resample(SOUTH_WALL, 1.9)) if (x > -24 && x < 34) shrub(x + rnd() - 0.5, z - 1.1 - rnd() * 0.5, 0.8 + rnd() * 0.5, 0.8 + rnd() * 0.8);

    // ---------- west car park entrance: the Atlantes from the Colonial Bank, facing Professors Walk ----------
    {
      const f = frame(-28.9, 24.6, -1, 0), y = ground(-30, 24.6);
      // brick forecourt
      for (let d = 0.3; d < 4; d += 1.25) for (let u = -2.6; u < 2.5; u += 1.3) {
        const c = [[u, d], [u + 1.3, d], [u + 1.3, d + 1.25], [u, d + 1.25]].map(([a, b]) => G(...f.at(a, b), 0.05));
        kit.quad(...c, BRICK, SURF.brick, V(0, 1, 0));
      }
      // body with the arched recess
      const W = 3.0, H = 3.75;
      kit.wall(f.at(W / 2, 0), f.at(-W / 2, 0), y - 0.3, y + H, CARVED,
        { openings: [{ u: 0.42, w: 2.16, sill: 0.02, h: 3.45, arch: 'round' }], depth: 0.55, glass: null, trim: CARVED_DARK, surf: SURF.plain });
      f.box(0, y - 0.3, -0.85, W, H + 0.3, 0.5, CARVED);
      for (const s of [-1, 1]) f.box(s * (W / 2 - 0.1), y - 0.3, -0.35, 0.2, H + 0.3, 0.55, CARVED);
      f.quad(-1.08, 1.08, y, y + 3.4, -0.54, 0xd8d0bc);                        // rendered tympanum
      f.quad(-0.82, 0.82, y, y + 2.25, -0.52, 0x151214);                       // open door into the dark
      f.quad(-0.46, 0.46, y + 2.55, y + 3.0, -0.5, 0x4a3f30);                  // bronze plaque
      // moulded archivolt with its bosses
      const R = 1.22, spring = 0.02 + 3.45 - 1.08 - 0.3, arc = (a, r) => [Math.cos(a) * r, y + spring + 0.3 + Math.sin(a) * r];
      for (let i = 0; i < 10; i++) {
        const [u0, y0] = arc(Math.PI * i / 10, R), [u1, y1] = arc(Math.PI * (i + 1) / 10, R);
        f.beam([u0, y0, 0.05], [u1, y1, 0.05], 0.2, 0x9b9794);
      }
      for (const s of [-1, 1]) { f.box(s * R, y - 0.1, 0.05, 0.2, spring + 0.45, 0.2, 0x9b9794); for (const h of [0.6, 1.5]) f.box(s * R, y + h, 0.17, 0.13, 0.13, 0.05, CARVED_DARK); }
      // swag garland
      const swag = [[-1.55, 4.02], [-1.15, 3.72], [-0.82, 3.98], [-0.4, 3.82], [0, 3.76], [0.4, 3.82], [0.82, 3.98], [1.15, 3.72], [1.55, 4.02]];
      for (let i = 1; i < swag.length; i++) f.beam([swag[i - 1][0], y + swag[i - 1][1], 0.14], [swag[i][0], y + swag[i][1], 0.14], 0.17, CARVED_DARK);
      for (const u of [-1.55, -0.82, 0.82, 1.55]) f.box(u, y + 3.92, 0.18, 0.24, 0.24, 0.12, 0x9b9794);
      // entablature: recessed middle, two breaking forward over the figures
      f.box(0, y + 3.72, -0.55, 3.0, 0.86, 1.0, CARVED);
      f.box(0, y + 4.12, -0.45, 3.1, 0.1, 1.05, 0x9b9794);
      f.box(0, y + 4.58, -0.5, 3.2, 0.2, 1.2, 0x9b9794);
      for (const s of [-1, 1]) {
        const u = s * 1.9;
        f.box(u, y - 0.3, -0.6, 0.8, 4.2, 0.9, CARVED);
        f.box(u, y + 3.9, -0.3, 0.78, 0.9, 0.95, CARVED);
        f.box(u, y + 3.9, -0.3, 0.92, 0.14, 1.08, 0x9b9794);
        f.box(u, y + 4.68, -0.3, 0.98, 0.16, 1.14, 0x9b9794);
        f.box(u, y + 4.84, -0.3, 1.08, 0.1, 1.22, CARVED_DARK);
        // the figure: tapering term, scroll, drapery, torso, bowed head, arms raised to the capital
        const c = f.at(u, 0.14);
        f.box(u, y - 0.1, 0.14, 0.8, 0.26, 0.5, CARVED_DARK);
        kit.cylinder(c[0], y + 0.16, c[1], 0.2, 1.3, CARVED, { seg: 4, rTop: 0.38, rot: f.rot + Math.PI / 4 });
        for (const du of [-0.3, 0.3]) {
          const g = new THREE.CylinderGeometry(0.21, 0.21, 0.16, 8);
          g.rotateX(Math.PI / 2); g.rotateY(f.rot);
          const q = f.pt(u + du, y + 1.62, 0.32);
          kit.add(g, CARVED_DARK, 0, new THREE.Matrix4().makeTranslation(q.x, q.y, q.z)); g.dispose();
        }
        kit.cylinder(c[0], y + 0.85, c[1], 0.05, 1.05, 0x847c74, { seg: 7, rTop: 0.48 });
        kit.cylinder(c[0], y + 1.82, c[1], 0.3, 0.95, FIGURE, { seg: 7, rTop: 0.52 });
        const h = f.at(u - s * 0.06, 0.55);
        blob(h[0], y + 2.84, h[1], 0.28, 0.32, 0.28, FIGURE, { detail: 1, rough: 0.12 });
        if (s > 0) blob(h[0] - 0.1, y + 2.58, h[1], 0.19, 0.3, 0.2, 0x57524d, { rough: 0.25 });   // the bearded one
        for (const a of [-1, 1]) {
          f.beam([u + a * 0.36, y + 2.66, 0.2], [u + a * 0.68, y + 3.1, 0.34], 0.24, FIGURE);
          f.beam([u + a * 0.68, y + 3.1, 0.34], [u + a * 0.08, y + 3.18, 0.54], 0.19, MOSS);
        }
      }
      colliders.push({ r: f.ring(-2.35, 2.35, -1.2, 0.5), top: y + 4.9 });
      // concrete retaining wall with railing to the north, ivy-covered to the south
      for (const [u0, u1, color] of [[-5.4, -2.3, CONCRETE], [2.3, 3.1, 0x46552c]]) {
        f.box((u0 + u1) / 2, y - 0.3, -0.75, u1 - u0, 3.6, 0.45, color);
        f.box((u0 + u1) / 2, y + 3.3, -0.75, u1 - u0, 0.14, 0.55, COPING);
        for (let u = u0 + 0.15; u < u1; u += 0.3) f.box(u, y + 3.4, -0.75, 0.04, 0.95, 0.04, IRON);
        f.box((u0 + u1) / 2, y + 4.32, -0.75, u1 - u0, 0.06, 0.07, IRON);
        colliders.push({ r: f.ring(u0, u1, -1.0, -0.5), top: y + 3.4 });
      }
      for (let u = 2.4; u < 3.2; u += 0.4) for (let h = 0.3; h < 3.4; h += 0.55) {
        const [x, z] = f.at(u, -0.48);
        blob(x, y + h, z, 0.22, 0.38, 0.32, SHRUB[(rnd() * 3) | 0], { rough: 0.35 });
      }
      for (const [u, h, w] of [[-5.1, 2.9, 0.4], [-4.9, 2.4, 0.3], [-4.7, 3.2, 0.35], [-2.7, 3.1, 0.3], [-2.55, 2.6, 0.22], [-4.4, 3.35, 0.25]]) {
        const [x, z] = f.at(u, -0.5);
        blob(x, y + h, z, 0.14, w * 1.3, w, SHRUB[1], { rough: 0.4, rot: 0 });
      }
      // planting that screens the back from the lawn
      for (let u = -5.2; u <= 3; u += 0.95) { const [x, z] = f.at(u, -1.7 - rnd() * 0.6); shrub(x, z, 0.9 + rnd() * 0.4, 1.9 + rnd() * 1.4); }
      boulder(...f.at(-3.7, 0.55), 1.15);
      boulder(...f.at(-2.75, 1.1), 0.4);
      boulder(...f.at(-4.9, 0.9), 0.55);
    }

    // ---------- Ellis Stones Memorial Garden: boulders, shrubs, plaque ----------
    for (const [x, z, r] of [[-31, -6, 1.3], [-29.4, -4.8, 0.6], [-35, -3, 0.9], [-33.5, 2, 0.5], [-30, 3.5, 1.1], [-28.6, 4.6, 0.55],
      [-36.5, 8, 1.2], [-35, 9.5, 0.6], [-31, 11.5, 0.9], [-38, 13.8, 1.0], [-33, 16, 0.7], [-29.6, 15, 1.15], [-28.8, -1, 0.45], [-39, 1, 0.8]]) boulder(x, z, r);
    for (const [x, z] of [[-27, -5], [-28, 1], [-29, 8], [-30, -9], [-33, -6.5], [-37, -4], [-39.5, 4], [-33, 5.5], [-32, 8.5], [-28.5, 11.5],
      [-32.5, 13.5], [-35.5, 14], [-39, 9.5], [-31, 17.5], [-26.5, -2], [-27.5, 16], [-34, -1]]) {
      shrub(x, z, 0.8 + rnd() * 0.7, 0.6 + rnd() * 0.9);
      shrub(x + rnd() * 1.8 - 0.9, z + rnd() * 1.8 - 0.9, 0.45 + rnd() * 0.3, 0.45, rnd() < 0.5 ? 0x8a7a3a : 0x55603a);
    }
    {
      const f = frame(-37, 15, -1, 0.4), y = ground(-37, 15);
      f.box(0, y - 0.1, 0, 0.7, 0.55, 0.45, BLUESTONE);
      f.box(0, y + 0.45, 0, 0.5, 0.05, 0.32, 0x6d5a38);
    }

    // ---------- planted borders (dark spreading junipers, understorey) ----------
    const beds = [
      // line along which to plant, spread, radius, height
      [[[-40, -36.5], [-30, -36], [-19, -39]], 1.6, 0.9, 0.8], [[[-43, -31], [-42, -12]], 1.4, 1.1, 1.1],
      [[[-24, -27], [-20, -14], [-22, -4]], 2.4, 1.0, 1.0], [[[-22, 9], [-24, 20], [-22, 27]], 2.2, 1.1, 1.1],
      [[[-37, -55], [-26, -58]], 4, 1.2, 0.9], [[[-27, -47], [-21, -46]], 2.5, 1.0, 0.8],
      [[[46, -51], [54, -54]], 1.6, 0.9, 0.7], [[[45, -40], [51, -41]], 3, 1.0, 0.7], [[[35, -47], [41, -47]], 0.6, 0.9, 0.7],
      [[[22, -67], [38, -63]], 2.5, 1.1, 0.8], [[[72.5, -54], [72.5, -30]], 0.8, 1.2, 0.8], [[[73.5, -14], [67, 30]], 0.8, 1.2, 0.8],
    ];
    for (const [line, spread, r, h] of beds) for (const [x, z] of resample(line, r * 1.5)) {
      shrub(x + (rnd() - 0.5) * spread, z + (rnd() - 0.5) * spread, r * (0.8 + rnd() * 0.45), h * (0.7 + rnd() * 0.6),
        rnd() < 0.8 ? SHRUB[(rnd() * 3) | 0] : SHRUB[3 + ((rnd() * 2) | 0)]);
    }

    // ---------- Charity Being Kind to the Poor (Tilgner and Raht, c.1893), from the Equitable building ----------
    {
      const f = frame(-34, -33, 0.15, 1), y = ground(-34, -33);
      f.box(0, y - 0.2, 0, 2.9, 0.75, 1.6, 0x77736a, SURF.stone);
      f.box(0, y + 0.55, 0, 2.6, 0.22, 1.35, BRONZE);
      f.box(0, y + 0.15, 0.82, 0.75, 0.22, 0.04, 0x6d5a38);
      const top = y + 0.77;
      const cyl = (u, d, y0, r0, r1, h, color) => { const [x, z] = f.at(u, d); kit.cylinder(x, y0, z, r0, h, color, { seg: 8, rTop: r1 }); };
      const head = (u, d, yy, r) => { const [x, z] = f.at(u, d); blob(x, yy, z, r, r * 1.15, r, BRONZE_LIGHT, { detail: 1, rough: 0.08 }); };
      // Charity, arms spread
      cyl(0, -0.1, top, 0.52, 0.27, 1.55, BRONZE);
      cyl(0, -0.1, top + 1.5, 0.27, 0.34, 0.62, BRONZE_LIGHT);
      cyl(0, -0.1, top + 2.12, 0.34, 0.1, 0.18, BRONZE_LIGHT);
      head(0, -0.05, top + 2.48, 0.2);
      for (const s of [-1, 1]) {
        f.beam([s * 0.28, top + 2.08, -0.1], [s * 0.72, top + 1.75, 0.05], 0.2, BRONZE);
        f.beam([s * 0.72, top + 1.75, 0.05], [s * 1.15, top + 1.42, 0.3], 0.12, BRONZE_LIGHT);
      }
      // the boy
      for (const du of [-0.11, 0.11]) cyl(-0.72 + du, 0.22, top, 0.09, 0.11, 0.65, BRONZE);
      cyl(-0.72, 0.22, top + 0.62, 0.27, 0.2, 0.68, BRONZE);
      head(-0.7, 0.25, top + 1.48, 0.16);
      f.beam([-0.95, top + 1.15, 0.22], [-0.74, top + 1.66, 0.32], 0.1, BRONZE_LIGHT);
      // the kneeling mother and infant
      cyl(0.74, 0.14, top, 0.55, 0.24, 0.75, BRONZE);
      cyl(0.74, 0.14, top + 0.7, 0.24, 0.25, 0.5, BRONZE);
      head(0.68, 0.2, top + 1.38, 0.17);
      f.beam([0.95, top + 1.05, 0.2], [0.55, top + 0.62, 0.55], 0.11, BRONZE_LIGHT);
      cyl(0.5, 0.45, top + 0.42, 0.15, 0.11, 0.34, BRONZE_LIGHT);
      head(0.46, 0.5, top + 0.87, 0.11);
      colliders.push({ r: f.ring(-1.5, 1.5, -0.85, 0.85), top: y + 3.6 });
      for (const [u, d] of [[-2.4, -1.4], [-1.2, -1.9], [0.2, -2.1], [1.5, -1.8], [2.5, -1.1]]) { const [x, z] = f.at(u, d); shrub(x, z, 1.1, 1.7 + rnd()); }
      boulder(...f.at(2.5, 0.2), 0.6, false);
    }

    // ---------- backless timber benches ----------
    const bench = (x, z, fx, fz, len = 3.4) => {
      const f = frame(x, z, fx, fz), y = ground(x, z);
      for (const d of [-0.14, 0.14]) f.box(0, y + 0.42, d, len, 0.08, 0.24, TIMBER);
      for (const u of [-len / 2 + 0.3, len / 2 - 0.3]) { f.box(u, y - 0.1, 0, 0.09, 0.52, 0.09, IRON); f.box(u, y + 0.36, 0, 0.09, 0.06, 0.46, IRON); }
      colliders.push({ r: f.ring(-len / 2, len / 2, -0.28, 0.28), top: y + 0.5 });
    };
    // north of the cross path
    bench(2, -40.6, -0.14, 1); bench(9, -39.6, -0.14, 1); bench(17, -38.5, -0.14, 1);
    // along the diagonal path to Old Quad
    for (const t of [22, 28.5, 35]) bench(15 + 0.683 * t - 1.9, -63 + 0.73 * t + 1.8, 0.73, -0.68);
    // east side of the wide path, facing the pool
    const eastX = (z) => { const i = Math.max(1, EAST_PATH.findIndex((p) => p[1] > z)); const [ax, az] = EAST_PATH[i - 1], [bx, bz] = EAST_PATH[i]; return ax + (bx - ax) * (z - az) / (bz - az); };
    for (const z of [-46, -13, 4, 21]) bench(eastX(z) + 3.3, z, -1, -0.14);
    // the path junction south of Professors Walk end of the lawn (OSM bench nodes)
    bench(16, 38.4, -0.1, -1, 2.4); bench(-49, 13, 1, 0.1, 2.4);

    // ---------- lamps ----------
    const globe = (x, y, z, r = 0.24) => kit.add(new THREE.IcosahedronGeometry(r, 1), 0xf1e8d2, SURF.lamp, new THREE.Matrix4().makeTranslation(x, y, z));
    /** Twin white globes with a blue banner pair. */
    const twinLamp = (x, z, fx, fz) => {
      const f = frame(x, z, fx, fz), y = ground(x, z);
      kit.cylinder(x, y - 0.1, z, 0.09, 4.0, IRON, { seg: 6, rTop: 0.06 });
      f.beam([-0.5, y + 3.75, 0], [0.5, y + 3.75, 0], 0.07, IRON);
      for (const u of [-0.5, 0.5]) { const [gx, gz] = f.at(u, 0); f.box(u, y + 3.75, 0, 0.07, 0.3, 0.07, IRON); globe(gx, y + 4.28, gz, 0.29); }
      f.box(-0.27, y + 2.15, 0, 0.4, 1.1, 0.04, P.white);
      f.box(0.27, y + 2.15, 0, 0.4, 1.1, 0.04, 0x1f3566);
      colliders.push({ r: f.ring(-0.12, 0.12, -0.12, 0.12), top: y + 4 });
    };
    /** Slim dark post with one globe. */
    const lamp = (x, z) => {
      const y = ground(x, z);
      kit.cylinder(x, y - 0.1, z, 0.08, 3.7, IRON, { seg: 6, rTop: 0.05 });
      kit.cylinder(x, y + 3.6, z, 0.12, 0.12, IRON, { seg: 6 });
      globe(x, y + 3.92, z);
      colliders.push({ r: [[x - 0.1, z - 0.1], [x + 0.1, z - 0.1], [x + 0.1, z + 0.1], [x - 0.1, z + 0.1]], top: y + 4 });
    };
    twinLamp(-4, -33.9, 0, 1); twinLamp(41.5, -28, -0.5, 1); twinLamp(11, -61, 0.6, 0.8); twinLamp(-30.5, 30, 0, -1);
    for (const z of [-58, -37, -20, -3, 14, 30]) lamp(eastX(z) + 4.7, z);
    lamp(14, -40); lamp(-17, -42.8); lamp(-48, 2);

    // ---------- "South Lawn" wayfinding board ----------
    {
      const f = frame(40.5, -36.5, -0.4, 1), y = ground(40.5, -36.5);
      for (const u of [-0.75, 0.75]) f.box(u, y - 0.1, 0, 0.07, 1.75, 0.07, IRON);
      f.box(0, y + 0.95, 0, 1.5, 0.72, 0.05, P.white);
      f.box(0, y + 1.49, 0.03, 1.5, 0.18, 0.03, 0x1f3566);
      for (let i = 0; i < 3; i++) f.box(-0.12 + 0.06 * i, y + 1.07 + 0.13 * i, 0.03, 1.05, 0.045, 0.01, 0x3a4668);
      colliders.push({ r: f.ring(-0.8, 0.8, -0.1, 0.1), top: y + 1.7 });
    }

    return { colliders, clear: [] };
  },
};
