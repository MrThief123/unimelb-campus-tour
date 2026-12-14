// The System Garden (1856, McCoy and Bateman) and the surviving octagonal tower of its conservatory.
// Plan from OpenStreetMap (concentric kerbs, wedge beds, paths, pond, palms) and aerial imagery (curved west wall,
// rockery, lawns, canopy). Tower from University of Melbourne Archives photos of 1966 and 1986.
import * as THREE from 'three';
import { area, insideRing, SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const BOX = [-140, -272, -58, -184];                                  // the garden and its edges
const TOWER = [-91.7, -213.6];
// Lawn inside the curved wall and between the science buildings
const LAWN = [[-126.4, -205.5], [-126.5, -212.6], [-126.4, -218.3], [-125.8, -221.8], [-124.7, -226], [-122.6, -231], [-120.1, -235.3],
  [-116.5, -239.6], [-112.9, -242.8], [-108, -248], [-105, -252.5], [-103.6, -268.5], [-90, -268.6], [-77, -266.8], [-64.6, -266],
  [-64.5, -251], [-60.5, -243], [-62.5, -231], [-64.8, -225], [-67.6, -210], [-70.6, -189.5], [-83, -192], [-93.6, -200.4], [-118, -202.8]];
// The curved garden wall on the west side (gate where the mapped path passes through)
const WALL = [[-126.2, -205.8], [-126.5, -209], [-126.6, -212.6], [-126.4, -215.9], [-126.1, -219.6], [-125.6, -222.6], [-124.6, -226.2],
  [-122.6, -231], [-120.1, -235.3], [-116.5, -239.6], [-113, -242.7]];
const ROCKERY = [[-119.6, -216.1], [-111.6, -215.8], [-112.4, -209.6], [-116.2, -204.2], [-118.3, -207.2]];
const SOIL = 0x5e4532, BARK = 0x6a5444, STONE = 0x8e8780, ROCK = 0xc9bfae, TIMBER = 0x7a5a3c;
const G1 = 0x5f7040, G2 = 0x7d8a4a, G3 = 0x47603c, SILVER = 0x9aab95, GOLD = 0xc99a35, RUSSET = 0xa8502a, RED = 0x8f3226, PLUM = 0x6e3f55;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

export default {
  id: 'system-garden', name: 'System Garden',
  replaces: [],
  build({ kit, world, ground }) {
    let seed = 1856;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const inBox = ([x, z]) => x > BOX[0] && x < BOX[2] && z > BOX[1] && z < BOX[3];
    const colliders = [];

    // ---------- the painted ground (buildGround runs after the landmarks) ----------
    const gardens = world.areas.filter((a) => a.k === 'garden' && a.r.every(inBox));
    world.areas.push({ k: 'grass', r: LAWN });
    for (const a of gardens) world.areas.push({ k: 'garden', r: a.r });   // repaint the beds over the lawn
    for (const a of world.areas.filter((q) => q.k === 'water' && q.r.every(inBox))) world.areas.push({ k: 'water', r: a.r });
    const paths = [];
    for (const r of world.roads) {
      // the mapped pedestrian area is stroked 5 m wide round its outline, which would pave a band across the lawn
      if (r.k === 'pedestrian' && r.p.some(([x, z]) => Math.hypot(x + 115.4, z + 223.1) < 2)) r.w = 0.01;
      if (r.k === 'pedestrian' || !r.p.every(inBox)) continue;
      if (r.s === 'grass') { r.w = 0.01; continue; }                     // mown paths: lawn shows through
      if (r.s === 'compacted' || r.s === 'woodchips' || !r.s) { r.s = 'gravel'; r.w = Math.min(r.w, 1.9); }
      else r.w = Math.min(r.w, Math.hypot(r.p[0][0] - TOWER[0], r.p[0][1] - TOWER[1]) < 9 ? 1.2 : 1.9);
      paths.push(r);
    }
    for (const p of [[[-63.2, -238.8], [-68.4, -240.3], [-72.3, -246], [-71.9, -249.5], [-76, -256], [-84, -262], [-96, -263], [-103.4, -261]],
      [[-68.4, -240.3], [-68.3, -232.5], [-66.8, -228]]]) {
      const r = { p, w: 1.6, k: 'footway', s: 'gravel' }; world.roads.push(r); paths.push(r);
    }

    const onPath = (x, z, pad = 0.35) => paths.some((r) => r.p.some((a, i) => {
      const b = r.p[i + 1]; if (!b) return false;
      const dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) < r.w / 2 + pad;
    }));

    // ---------- primitives ----------
    // gravel paths lie on top of the painted ground, which would give them cobbles
    const gravel = (x0, z0, x1, z1, w, color = 0xb39a74, lift = 0.045) => {
      const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / 2.5)), nx = (-dz / L) * w / 2, nz = (dx / L) * w / 2;
      const q = (x, z) => V(x, ground(x, z) + lift, z);
      for (let k = 0; k < n; k++) {
        const ax = x0 + (dx * k) / n, az = z0 + (dz * k) / n, bx = x0 + (dx * (k + 1)) / n, bz = z0 + (dz * (k + 1)) / n;
        kit.quad(q(ax + nx, az + nz), q(bx + nx, bz + nz), q(bx - nx, bz - nz), q(ax - nx, az - nz), color, 0, UP);
      }
    };
    /** A level-with-the-ground disc (path joints, the rockery grit). */
    const patch = (x, z, r, color, lift = 0.046, n = 8) => {
      const q = (i) => { const a = (i / n) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; return V(px, ground(px, pz) + lift, pz); };
      for (let i = 0; i < n; i++) kit.tri(V(x, ground(x, z) + lift, z), q(i), q(i + 1), color, 0, UP);
    };
    const P3 = (x, y, z) => V(x, ground(x, z) + y, z);
    /** Low blob of foliage: a squashed, jittered icosahedron (20 triangles). */
    const blob = (x, y, z, r, color, sq = 0.75) => {
      const g = new THREE.IcosahedronGeometry(r, 0), p = g.attributes.position, j = rnd() * 9;
      for (let i = 0; i < p.count; i++) {
        const k = 0.8 + 0.4 * Math.abs(Math.sin(p.getX(i) * 9.1 + p.getY(i) * 7.7 + p.getZ(i) * 5.3 + j));
        p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * sq, p.getZ(i) * k);
      }
      g.computeVertexNormals();
      kit.add(g, color, 0, new THREE.Matrix4().makeTranslation(x, ground(x, z) + y, z));
      g.dispose();
    };
    /** Pointed blade from (x,y,z) heading a, reaching out and up (strap leaves, grasses, agaves). */
    const blade = (x, y, z, a, out, up, w, color) => {
      const c = Math.cos(a), s = Math.sin(a), sx = -s * w / 2, sz = c * w / 2;
      kit.tri(V(x + sx, y, z + sz), V(x - sx, y, z - sz), V(x + c * out, y + up, z + s * out), color, 0, UP);
    };
    const tuft = (x, z, n, out, up, w, color, y = 0) => {
      const gy = ground(x, z) + y;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + rnd(), k = 0.5 + rnd() * 0.6;
        blade(x, gy, z, a, out * k, up * (1.5 - k), w, color);
      }
    };
    /** Drooping frond: three tapering pieces. */
    const frond = (x, y, z, a, len, rise, droop, w, color) => {
      const c = Math.cos(a), s = Math.sin(a);
      const at = (t) => V(x + c * len * t, y + rise * t - droop * t * t, z + s * len * t);
      const ws = [w * 0.25, w, w * 0.72, 0.02];
      for (let i = 0; i < 3; i++) {
        const p = at(i / 3), q = at((i + 1) / 3), a0 = ws[i] / 2, a1 = ws[i + 1] / 2;
        kit.quad(V(p.x - s * a0, p.y, p.z + c * a0), V(q.x - s * a1, q.y, q.z + c * a1),
          V(q.x + s * a1, q.y, q.z - c * a1), V(p.x + s * a0, p.y, p.z - c * a0), color, 0, UP);
      }
    };
    const crown = (x, y, z, n, len, rise, droop, w, colors) => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996, t = i / n;                             // young fronds stand, old ones hang
        frond(x, y, z, a, len * (0.85 + rnd() * 0.3), rise * (1.25 - t * 1.3), droop * (0.5 + t), w, colors[i % colors.length]);
      }
    };
    const trunk = (x, z, r0, r1, h, color, seg = 7) => kit.cylinder(x, ground(x, z) - 0.3, z, r0, h + 0.3, color, { seg, rTop: r1, open: true });

    // plants
    const cycad = (x, z) => { trunk(x, z, 0.2, 0.17, 0.55, 0x5a4634, 6); crown(x, ground(x, z) + 0.55, z, 11, 1.15, 0.9, 0.7, 0.3, [G3, G1]); };
    const treeFern = (x, z, h) => { trunk(x, z, 0.14, 0.11, h, 0x4f3b2c, 5); crown(x, ground(x, z) + h, z, 11, 1.7, 0.8, 1.2, 0.55, [G2, G1]); };
    const cordyline = (x, z, h) => { trunk(x, z, 0.14, 0.09, h, 0x8a7662, 5); const y = ground(x, z) + h; for (let i = 0; i < 26; i++) blade(x, y, z, i * 2.39996, 0.95 * Math.cos((i / 26) * 1.3), -0.25 + 1.2 * (i / 26), 0.13, i % 3 ? G1 : G2); };
    const conifer = (x, z, h, r, color = 0x3f5538) => {
      trunk(x, z, 0.2, 0.08, h * 0.5, BARK, 5);
      for (let i = 0; i < 5; i++) kit.cone(x, ground(x, z) + h * (0.14 + i * 0.16), z, r * (1 - i * 0.15), h * 0.28, color, { seg: 8, rot: i });
    };
    const birch = (x, z, h) => {
      trunk(x, z, 0.16, 0.07, h * 0.85, 0xd9d2c2, 6);
      for (let i = 0; i < 11; i++) { const a = i * 2.4; blob(x + Math.cos(a) * (0.4 + rnd()), h * (0.5 + i * 0.047), z + Math.sin(a) * (0.4 + rnd()), 0.6 + rnd() * 0.25, i % 3 ? GOLD : 0xd8b449, 0.8); }
    };
    /** Small spreading autumn tree (the Japanese maple / dogwood by the pond). */
    const maple = (x, z, h, color) => {
      trunk(x, z, 0.17, 0.08, h * 0.6, BARK, 5);
      for (let i = 0; i < 14; i++) { const a = i * 2.4, d = 0.3 + Math.sqrt(i / 14) * h * 0.5; blob(x + Math.cos(a) * d, h * (0.92 - i * 0.02) + rnd() * 0.3, z + Math.sin(a) * d, 0.62 + rnd() * 0.3, color, 0.75); }
    };
    /** Plant label on a stake: the white tickets of the 1860s garden. */
    const label = (x, z, a) => {
      const g = ground(x, z);
      kit.box(x, g, z, 0.05, 0.42, 0.05, TIMBER, { rot: a });
      kit.box(x, g + 0.4, z, 0.34, 0.14, 0.04, P.white, { rot: a });
    };

    /** Ground-hugging cushion (5 triangles). */
    const mat = (x, z, r, color, y = 0) => {
      const top = P3(x, y + r * 0.55, z), a0 = rnd() * 7;
      for (let i = 0; i < 5; i++) {
        const a = a0 + (i / 5) * Math.PI * 2, b = a0 + ((i + 1) / 5) * Math.PI * 2;
        const p = P3(x + Math.cos(a) * r, y + 0.03, z + Math.sin(a) * r), q = P3(x + Math.cos(b) * r, y + 0.03, z + Math.sin(b) * r);
        kit.tri(top, p, q, color, 0, V(Math.cos((a + b) / 2), 1.4, Math.sin((a + b) / 2)));
      }
    };

    for (const r of paths) if (r.s === 'gravel') r.p.forEach((a, i) => {
      if (i) gravel(...r.p[i - 1], ...a, r.w + 0.1);
      patch(a[0], a[1], (r.w + 0.1) / 2, 0xb39a74, 0.045);
    });

    // ---------- the beds: each mapped bed gets one plant family ----------
    const kinds = [
      (x, z) => cycad(x, z),
      (x, z) => tuft(x, z, 14, 0.55, 0.75, 0.09, rnd() < 0.5 ? G2 : 0xb59a58),                       // grasses
      (x, z) => { blob(x, 0.32, z, 0.5, G1); blob(x + 0.35, 0.25, z + 0.2, 0.35, G3); },             // shrubs
      (x, z) => { tuft(x, z, 9, 0.45, 0.55, 0.16, SILVER); if (rnd() < 0.4) blob(x, 0.55, z, 0.12, 0xe08a2e, 1.3); },  // succulents
      (x, z) => { tuft(x, z, 8, 0.4, 0.4, 0.14, G1); const col = [RUSSET, GOLD, PLUM, RED][(rnd() * 4) | 0]; for (let i = 0; i < 4; i++) mat(x + rnd() * 0.8 - 0.4, z + rnd() * 0.8 - 0.4, 0.13, col, 0.25); },  // daisies
      (x, z) => { tuft(x, z, 10, 0.4, 1.05, 0.22, G3); if (rnd() < 0.5) blob(x, 1.1, z, 0.17, 0xc8522a, 1.2); },     // cannas
      (x, z) => { tuft(x, z, 16, 0.45, 0.6, 0.07, SILVER); for (let i = 0; i < 3; i++) mat(x + rnd() * 0.6 - 0.3, z + rnd() * 0.6 - 0.3, 0.11, 0x76619a, 0.45); },   // lavender
    ];
    const shrunk = (r, d) => {   // ring pulled d metres toward its centroid (for edging and planting)
      const cx = r.reduce((s, p) => s + p[0], 0) / r.length, cz = r.reduce((s, p) => s + p[1], 0) / r.length;
      return r.map(([x, z]) => { const L = Math.hypot(x - cx, z - cz) || 1; return [x - ((x - cx) / L) * d, z - ((z - cz) / L) * d]; });
    };
    /** Low edging along a polyline, following the ground; gaps where a mapped path crosses. */
    const edging = (pts, w, h, color, closed = false) => {
      for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 2.2));
        for (let k = 0; k < n; k++) {
          const p = [a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)], q = [a[0] + (b[0] - a[0]) * ((k + 1) / n), a[1] + (b[1] - a[1]) * ((k + 1) / n)];
          const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
          if (onPath(mx, mz, -0.1)) continue;
          kit.beam([p[0], ground(...p) + h - w / 2, p[1]], [q[0], ground(...q) + h - w / 2, q[1]], w, color, { surf: SURF.stone });
        }
      }
    };
    /** Dark mulch over a bed: the outline triangulated, long sides split so it follows the ground. */
    const soil = (r) => {
      const fill = (a, b, c, depth) => {
        const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (depth < 4 && Math.max(d(a, b), d(b, c), d(c, a)) > 4.5) {
          if (d(a, b) < d(b, c)) [a, b, c] = [b, c, a];
          if (d(a, b) < d(c, a)) [a, b, c] = [c, a, b];
          if (d(a, b) < d(b, c)) [a, b, c] = [b, c, a];
          const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          fill(a, m, c, depth + 1); fill(m, b, c, depth + 1);
          return;
        }
        kit.tri(P3(a[0], 0.035, a[1]), P3(b[0], 0.035, b[1]), P3(c[0], 0.035, c[1]), 0x6d5236, 0, UP);
      };
      for (const t of THREE.ShapeUtils.triangulateShape(r.map(([x, z]) => new THREE.Vector2(x, z)), [])) fill(r[t[0]], r[t[1]], r[t[2]], 0);
    };
    const centroid = (r) => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
    gardens.filter((a) => a.name !== 'Student plots' && a.name !== 'The System Garden')
      .sort((a, b) => centroid(a.r)[0] - centroid(b.r)[0])
      .forEach((a, bi) => {
        const r = a.r, c = centroid(r);
        soil(r);
        edging(shrunk(r, 0.12), 0.14, 0.11, STONE, true);
        const xs = r.map((p) => p[0]), zs = r.map((p) => p[1]);
        const A = Math.abs(area(r)), step = A > 80 ? 2.2 : A > 20 ? 1.6 : 1.15;
        const kind = kinds[(bi * 3 + 2) % kinds.length], second = kinds[(bi * 5 + 1) % kinds.length];
        let n = 0;
        for (let z = Math.min(...zs) + 0.6; z < Math.max(...zs); z += step) for (let x = Math.min(...xs) + 0.6; x < Math.max(...xs); x += step) {
          const px = x + (rnd() - 0.5) * 0.7, pz = z + (rnd() - 0.5) * 0.7;
          if (!insideRing(px, pz, shrunk(r, A < 15 ? 0.3 : 0.6)) || onPath(px, pz, A < 15 ? -0.45 : 0.45) || n > 26) continue;
          if (Math.hypot(px - TOWER[0], pz - TOWER[1]) < 3.4) continue;
          (rnd() < 0.72 ? kind : second)(px, pz); n++;
        }
        const cover = [G2, 0x8c6a3c, SILVER, G1, PLUM][bi % 5], inner = shrunk(r, 0.35);
        for (let k = 0, m = Math.min(34, Math.round(A * 0.9)); k < 120 && m > 0; k++) {   // low mats between the clumps
          const px = Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), pz = Math.min(...zs) + rnd() * (Math.max(...zs) - Math.min(...zs));
          if (!insideRing(px, pz, inner) || onPath(px, pz, A < 15 ? -0.55 : 0.3) || Math.hypot(px - TOWER[0], pz - TOWER[1]) < 3.2) continue;
          mat(px, pz, 0.22 + rnd() * 0.3, rnd() < 0.8 ? cover : [GOLD, RUSSET, RED][(rnd() * 3) | 0]); m--;
        }
        const e = shrunk(r, 0.45);
        for (let i = 0; i < e.length; i += Math.max(2, Math.floor(e.length / 3))) if (!onPath(...e[i], 0.3)) label(...e[i], Math.atan2(e[i][0] - c[0], e[i][1] - c[1]));
      });

    // gravel apron round the tower, and the concentric kerbs as mapped
    const C = [-91.6, -213.7];
    const circle = (rad, a0 = 0, a1 = Math.PI * 2, n = 36) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n; return [C[0] + Math.cos(t) * rad, C[1] + Math.sin(t) * rad]; });
    edging(circle(4.35, 0, Math.PI * 2, 24), 0.2, 0.09, 0xa79c8c);
    edging(circle(9.1, 0, Math.PI * 2, 32), 0.28, 0.1, 0xa79c8c);
    edging(circle(11.1, 0, Math.PI * 2, 40), 0.28, 0.1, 0xa79c8c);
    patch(C[0], C[1], 3.4, 0xb39a74, 0.035, 20);

    // ---------- the tower ----------
    tower(kit, ground, colliders);

    // ---------- curved west wall, gate and sign ----------
    const wallPiece = (a, b) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), rot = Math.atan2(-dz, dx);
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, g = Math.min(ground(...a), ground(...b));
      kit.box(mx, g - 0.4, mz, L + 0.12, 1.2, 0.42, 0x8f5a43, { rot, surf: SURF.brick });
      kit.box(mx, g + 0.8, mz, L + 0.14, 0.12, 0.56, ROCK, { rot, surf: SURF.stone });
      const nx = (-dz / L) * 0.25, nz = (dx / L) * 0.25;
      colliders.push({ r: [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], top: g + 0.95 });
    };
    const GATE = -217.7, HALF = 1.7;
    for (let i = 0; i + 1 < WALL.length; i++) {
      let a = WALL[i], b = WALL[i + 1];
      const at = (z) => [a[0] + (b[0] - a[0]) * ((z - a[1]) / (b[1] - a[1])), z];
      if (a[1] > GATE + HALF && b[1] < GATE + HALF) wallPiece(a, at(GATE + HALF));
      if (a[1] > GATE - HALF && b[1] < GATE - HALF) wallPiece(at(GATE - HALF), b);
      if (b[1] >= GATE + HALF || a[1] <= GATE - HALF) wallPiece(a, b);
    }
    const pier = (x, z, h = 1.75) => {
      const g = ground(x, z);
      kit.box(x, g - 0.3, z, 0.62, h + 0.3, 0.62, 0x8f5a43, { surf: SURF.brick });
      kit.box(x, g + h, z, 0.78, 0.14, 0.78, ROCK, { surf: SURF.stone });
      kit.cone(x, g + h + 0.14, z, 0.4, 0.3, ROCK, { seg: 4, rot: Math.PI / 4 });
      colliders.push({ r: [[x - 0.32, z - 0.32], [x + 0.32, z - 0.32], [x + 0.32, z + 0.32], [x - 0.32, z + 0.32]], top: g + h });
    };
    for (const s of [-1, 1]) {
      const px = -126.3, pz = GATE + s * HALF;
      pier(px, pz);
      for (let i = 0; i <= 9; i++) {   // the leaf, swung open into the garden
        const x = px + 0.4 + i * 0.16, g = ground(x, pz);
        kit.box(x, g + 0.08, pz, 0.035, 1.25 + 0.12 * Math.sin((i / 9) * Math.PI), 0.035, P.iron);
      }
      for (const h of [0.2, 1.15]) kit.beam([px + 0.3, ground(px, pz) + h, pz], [px + 1.85, ground(px + 1.85, pz) + h, pz], 0.05, P.iron);
    }
    pier(...WALL[0], 1.15); pier(...WALL[WALL.length - 1], 1.15);
    /** A sign board: dark green with cream bars standing in for lettering; faces angle a. */
    const sign = (x, z, a, w, h, y) => {
      const g = ground(x, z), c = Math.cos(a), s = Math.sin(a);
      for (const k of [-1, 1]) kit.box(x + c * k * (w / 2 - 0.08), g, z - s * k * (w / 2 - 0.08), 0.09, y + h, 0.09, P.iron, { rot: a });
      kit.box(x, g + y, z, w, h, 0.08, 0x2f4436, { rot: a });
      for (let i = 0; i < 4; i++) for (const f of [-1, 1]) {
        const lw = w * (i ? 0.7 - (i % 2) * 0.12 : 0.55);
        kit.box(x + s * f * 0.05, g + y + h - 0.16 - i * (h - 0.24) / 3.4, z + c * f * 0.05, lw, i ? 0.035 : 0.09, 0.012, P.white, { rot: a });
      }
    };
    sign(-124.4, -220.4, -Math.PI / 2, 1.5, 0.9, 0.75);
    sign(-100.4, -217.8, 0.15, 1.0, 0.65, 0.5);

    // ---------- palms (mapped): Jubaea chilensis, planted 1887, and a Canary Island date palm ----------
    const jubaea = [-106.9, -231.3], phoenix = [-109.0, -226.0];
    {
      const [x, z] = jubaea, g = ground(x, z);
      kit.cylinder(x, g - 0.3, z, 0.6, 3, 0x8d8073, { seg: 10, rTop: 0.52, open: true });
      kit.cylinder(x, g + 2.7, z, 0.52, 6.3, 0x968a7c, { seg: 10, rTop: 0.4, open: true });
      for (let i = 0; i < 8; i++) kit.cylinder(x, g + 1 + i, z, 0.62 - i * 0.026, 0.09, 0x6f6358, { seg: 10, rTop: 0.61 - i * 0.026, open: true });
      crown(x, g + 9.2, z, 34, 4.4, 3.4, 3.6, 0.95, [0x66744e, 0x58683f, 0x748058]);
      blob(x, 9.2, z, 0.8, 0x7a6a40, 1);
      colliders.push({ r: ring(jubaea, 0.6, 8), top: g + 9 });
    }
    {
      const [x, z] = phoenix, g = ground(x, z);
      kit.cylinder(x, g - 0.3, z, 0.42, 10.3, 0x6e5438, { seg: 8, rTop: 0.34, open: true });
      for (let i = 0; i < 12; i++) kit.cylinder(x, g + 0.7 + i * 0.75, z, 0.45, 0.22, 0x5c452e, { seg: 8, rTop: 0.38, open: true, rot: i * 0.4 });
      kit.cylinder(x, g + 9.6, z, 0.4, 1.2, 0xa26c32, { seg: 8, rTop: 0.75, open: true });
      crown(x, g + 10.8, z, 38, 4.2, 3.0, 3.4, 0.7, [0x4f6a34, 0x5d7a3c, 0x44602f]);
      colliders.push({ r: ring(phoenix, 0.45, 8), top: g + 10 });
    }

    // ---------- rockery: pale stones with succulents, agaves and aloes ----------
    for (let z = -215.4; z < -204.4; z += 0.8) {                       // pale grit, in strips across the bed
      const xs = [];
      ROCKERY.forEach((a, i) => { const b = ROCKERY[(i + 1) % ROCKERY.length]; if ((a[1] > z) !== (b[1] > z)) xs.push(a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])); });
      xs.sort((a, b) => a - b);
      if (xs.length > 1) gravel(xs[0], z, xs[1], z, 0.82, 0xbdb29c, 0.035);
    }
    for (let z = -215.2, row = 0; z < -205; z += 1.25, row++) for (let x = -119 + (row % 2) * 0.7; x < -112; x += 1.45) {
      const px = x + rnd() * 0.6, pz = z + rnd() * 0.5;
      if (!insideRing(px, pz, ROCKERY) || onPath(px, pz, 0.3)) continue;
      const q = rnd();
      if (q < 0.5) blob(px, 0.1, pz, 0.28 + rnd() * 0.4, [ROCK, 0xa89c8a, 0xd8cfbd][(rnd() * 3) | 0], 0.55);
      else if (q < 0.7) tuft(px, pz, 14, 0.75, 0.75, 0.2, SILVER);                        // agave
      else if (q < 0.82) { tuft(px, pz, 9, 0.4, 0.45, 0.13, G2); for (let i = 0; i < 2; i++) { const g = ground(px, pz); kit.box(px + i * 0.2 - 0.1, g, pz, 0.03, 0.85, 0.03, G3); kit.cone(px + i * 0.2 - 0.1, g + 0.8, pz, 0.08, 0.32, 0xd8632a, { seg: 5 }); } }  // aloe in flower
      else blob(px, 0.14, pz, 0.3, [0x7f9a7a, PLUM, 0x9aa85a][(rnd() * 3) | 0], 0.6);
    }
    for (const [x, z] of [[-118.9, -215.4], [-112.4, -214.6], [-117, -206.4]]) label(x, z, 0);

    // ---------- student plots: raised timber boxes ----------
    for (const [x, z] of [[-109.6, -213.3], [-106.9, -213.2], [-109.7, -209], [-107, -208.9]]) {
      const g = ground(x, z);
      kit.box(x, g - 0.2, z, 1.9, 0.62, 2.9, TIMBER);
      kit.box(x, g + 0.43, z, 1.7, 0.03, 2.7, SOIL);
      for (let i = 0; i < 4; i++) for (const k of [-0.45, 0.45]) {
        const px = x + k, pz = z - 1 + i * 0.66;
        if (rnd() < 0.5) tuft(px, pz, 7, 0.25, 0.35, 0.09, G2, 0.45); else blob(px, 0.55, pz, 0.22, [G1, G3, PLUM, 0x8aa05a][(rnd() * 4) | 0]);
      }
      colliders.push({ r: [[x - 0.95, z - 1.45], [x + 0.95, z - 1.45], [x + 0.95, z + 1.45], [x - 0.95, z + 1.45]], top: g + 0.45 });
    }

    // ---------- beds along the wall, the palms and the buildings ----------
    const border = (pts, step, mix, spread = 0.6) => {
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let t = step / 2; t < L; t += step) {
          const x = a[0] + ((b[0] - a[0]) * t) / L + (rnd() - 0.5) * spread, z = a[1] + ((b[1] - a[1]) * t) / L + (rnd() - 0.5) * spread;
          if (onPath(x, z, 0.4)) continue;
          kinds[mix[(rnd() * mix.length) | 0]](x, z);
          for (let k = 0; k < 2; k++) { const mx = x + rnd() * 1.6 - 0.8, mz = z + rnd() * 1.6 - 0.8; if (!onPath(mx, mz, 0.4)) mat(mx, mz, 0.25 + rnd() * 0.25, [G1, G2, G3, SILVER, 0x8c6a3c][(rnd() * 5) | 0]); }
        }
      }
    };
    border([[-124.9, -207], [-125.3, -213], [-124.7, -221], [-121.5, -231], [-115.5, -238.8], [-111.5, -243]], 1.7, [1, 1, 2, 3, 6]);
    border([[-103, -251], [-102.4, -266.8], [-92, -267.3], [-78, -265.6], [-66, -265]], 2.3, [2, 2, 5, 6]);
    border([[-116, -204.3], [-95, -202.4]], 2.1, [2, 5, 4]);
    for (const [x, z] of [[-101, -229], [-103.5, -223.5], [-112.5, -234]]) cordyline(x, z, 1.8 + rnd() * 1.4);
    for (const [x, z] of [[-113, -228], [-112.2, -222.5], [-104, -234.5], [-99.5, -235.5]]) cycad(x, z);

    // ---------- the pond, with stone coping, reeds, lilies and the birch and maple behind it ----------
    const pond = world.areas.find((a) => a.k === 'water' && a.r.every(inBox));
    if (pond) {
      const r = pond.r, c = centroid(r);
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.2) continue;
        kit.beam([a[0], ground(...a) + 0.04, a[1]], [b[0], ground(...b) + 0.04, b[1]], 0.3, STONE, { surf: SURF.stone });
      }
      kit.flat(r, ground(...c) + 0.07, 0x3f544e, { surf: SURF.glass });
      for (let i = 0; i < 9; i++) {
        const x = c[0] + (rnd() - 0.5) * 1.8, z = c[1] + (rnd() - 0.5) * 1.8, y = ground(...c) + 0.1;
        if (insideRing(x, z, shrunk(r, 0.3))) kit.flat(ring([x, z], 0.16 + rnd() * 0.12, 7), y, i % 3 ? 0x5f7a3a : 0x8a8a3c);
      }
      for (const [x, z] of [[-79.6, -202.9], [-82.6, -201.9], [-79.3, -201]]) tuft(x, z, 16, 0.45, 1.0, 0.07, 0x8a8c48);
      for (const [x, z] of [[-78.6, -203.6], [-79.4, -204.7], [-83.9, -200.9]]) kinds[5](x, z);
    }
    birch(-78.4, -205.6, 8);
    maple(-77.4, -199.6, 4.6, 0xd98a3a);

    // ---------- the rainforest boardwalk (position inferred) under the eastern trees ----------
    const deck = [[-77.5, -206.8], [-76.2, -212], [-77.6, -217.5], [-75.6, -223], [-72.6, -226.4], [-68.8, -227]];
    for (let i = 0; i + 1 < deck.length; i++) {
      const a = deck[i], b = deck[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), rot = Math.atan2(-dz, dx);
      const n = Math.ceil(L / 0.62), nx = -dz / L, nz = dx / L;
      for (let k = 0; k < n; k++) {
        const x = a[0] + (dx * (k + 0.5)) / n, z = a[1] + (dz * (k + 0.5)) / n;
        kit.box(x, ground(x, z) - 0.04, z, L / n - 0.05, 0.11, 1.6, k % 2 ? 0x8a6a4a : 0x7d5f43, { rot });
      }
      for (const s of [-0.85, 0.85]) {
        const p = [a[0] + nx * s, a[1] + nz * s], q = [b[0] + nx * s, b[1] + nz * s];
        for (const [x, z] of [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]) kit.box(x, ground(x, z), z, 0.09, 0.5, 0.09, TIMBER);
        kit.beam([p[0], ground(...p) + 0.5, p[1]], [q[0], ground(...q) + 0.5, q[1]], 0.08, TIMBER);
      }
    }
    for (const [x, z, h] of [[-74.6, -209.5, 2.6], [-79.2, -213.5, 1.9], [-74.2, -217, 3.1], [-78.6, -221.5, 2.3], [-72, -221, 1.7], [-74, -229.5, 2.8]]) treeFern(x, z, h);
    for (const [x, z] of [[-75, -212.8], [-78.8, -209], [-75.8, -219.8], [-74.5, -225.8], [-71, -224], [-79.3, -224.5], [-73, -214]]) {
      tuft(x, z, 12, 0.8, 0.55, 0.22, G3); blob(x + 0.7, 0.25, z + 0.3, 0.4, G1);
    }

    // ---------- specimen conifers: the gymnosperm end of the system, and the young Wollemi pine ----------
    conifer(-95.5, -258.5, 13, 2.6);
    conifer(-80.5, -259.5, 9, 2.1, 0x51663c);
    conifer(-86, -198, 12, 2.0, 0x35492f);                        // the dark pine behind the tower
    conifer(-78, -245.5, 3.2, 0.8, 0x4d6b35);                     // Wollemi pine
    sign(-78, -243.9, 0, 0.55, 0.3, 0.45);

    // brush fence screening the service yard beside Biosciences (seen in 2006 photos)
    for (let i = 0; i < 26; i++) {
      const x = -64.9 - (i % 2) * 0.04, z = -262 + i * 0.42, g = ground(x, z);
      kit.box(x, g - 0.2, z, 0.14, 1.85 + rnd() * 0.18, 0.4, i % 3 ? 0x6d5a45 : 0x5e4c3a, { surf: SURF.plain });
    }

    // ---------- seats ----------
    const seat = (x, z, a) => {   // back is on the -local-z side; a = facing (0 faces +z)
      const g = ground(x, z), c = Math.cos(a), s = Math.sin(a);
      const at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
      const box = (u, y, v, w, h, d, col) => { const [px, pz] = at(u, v); kit.box(px, g + y, pz, w, h, d, col, { rot: a }); };
      for (const u of [-0.75, 0.75]) { box(u, 0, 0, 0.07, 0.44, 0.45, P.iron); box(u, 0.44, -0.22, 0.07, 0.5, 0.07, P.iron); }
      for (const v of [-0.14, 0.02, 0.18]) box(0, 0.44, v, 1.75, 0.045, 0.13, P.timber);
      for (const y of [0.62, 0.8]) box(0, y, -0.24, 1.75, 0.13, 0.045, P.timber);
      colliders.push({ r: [at(-0.9, -0.28), at(0.9, -0.28), at(0.9, 0.26), at(-0.9, 0.26)], top: g + 0.5 });
    };
    seat(-108, -217.6, Math.PI); seat(-117.7, -219, Math.PI);
    seat(-92, -239.3, 0.0); seat(-76, -238, Math.PI);
    seat(-90, -264.6, 0); seat(-97.7, -203.2, 2.62);

    // ---------- canopy seen from the air: drawn with the campus trees ----------
    for (const t of [[-85.8, -245.5], [-84.5, -231], [-73.5, -220.5], [-99, -251.5], [-69.5, -258], [-86, -256], [-72.5, -200.5],
      [-81, -237], [-101.5, -235], [-95.5, -227], [-76, -262], [-108, -263], [-71.5, -213]]) world.trees.push(t);

    // only the two mapped palm positions lose their generic trees
    return { colliders, clear: [ring(jubaea, 1.2, 8), ring(phoenix, 1.2, 8)] };
  },
};

function ring([x, z], r, n, rot = 0) {
  return Array.from({ length: n }, (_, i) => { const a = rot + (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
}

/** The octagonal potting-shed tower: whitewashed brick, round vents under a bell-cast slate spire. */
function tower(kit, ground, colliders) {
  const [cx, cz] = TOWER, R = 2.15, g = ground(cx, cz), WHITE = 0xe6e0d2, FRIEZE = 0x6b463c;
  const oct = ring(TOWER, R, 8, Math.PI / 8);                        // faces look N, NE, E ...
  const H = 6.1;
  for (let i = 0; i < 8; i++) {
    const p0 = oct[i], p1 = oct[(i + 1) % 8], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const openings = [];
    // face i looks toward angle 45(i+1) deg from +x: 3 = W (the path), 1 = S
    const door = i === 3;
    if (door) openings.push({ u: L / 2 - 0.5, w: 1.0, sill: 0.62, h: 2.2, arch: 'flat' });
    else if (i % 2 === 0) openings.push({ u: L / 2 - 0.36, w: 0.72, sill: 2.2, h: 0.95 });
    if (i % 2 === 1) openings.push({ u: L / 2 - 0.42, w: 0.84, sill: 4.45, h: 1.05 });
    kit.wall(p0, p1, g - 0.6, g + H, WHITE, { openings, depth: 0.16, glass: door ? null : 0x39414a, trim: 0xcfc6b4, surf: SURF.brick, mullion: door ? null : 0x5a4a3c });
  }
  const band = (y, h, r, color, surf = 0) => kit.prism(ring(TOWER, r, 8, Math.PI / 8), g + y, g + y + h, color, { surf });
  band(H, 0.18, R + 0.16, 0xd8d1c1);
  band(H + 0.18, 0.66, R + 0.04, FRIEZE);
  for (let i = 0; i < 8; i++) {   // round vents
    const a = (i / 8) * Math.PI * 2 + Math.PI / 4, ap = (R + 0.04) * Math.cos(Math.PI / 8) + 0.015;
    const nx = Math.cos(a), nz = Math.sin(a), tx = -nz, tz = nx;
    for (const u of [-0.48, 0, 0.48]) {
      const x = cx + nx * ap + tx * u, z = cz + nz * ap + tz * u, y = g + H + 0.51;
      for (let k = 0; k < 8; k++) {
        const p = (j, r, o) => V(x + tx * Math.cos((j / 8) * 6.283) * r + nx * o, y + Math.sin((j / 8) * 6.283) * r, z + tz * Math.cos((j / 8) * 6.283) * r + nz * o);
        const n = V(nx, 0, nz);
        kit.tri(V(x + nx * 0.02, y, z + nz * 0.02), p(k, 0.13, 0.02), p(k + 1, 0.13, 0.02), 0x221c1c, 0, n);
        kit.quad(p(k, 0.13, 0.035), p(k + 1, 0.13, 0.035), p(k + 1, 0.19, 0.035), p(k, 0.19, 0.035), 0xd8d1c1, 0, n);
      }
    }
  }
  band(H + 0.84, 0.16, R + 0.22, 0xd8d1c1);
  // spire: concave, flaring out at the eaves
  const prof = [[R + 0.42, H + 1.0], [R - 0.25, H + 1.45], [R * 0.55, H + 2.35], [R * 0.3, H + 3.35], [0.07, H + 4.65]];
  for (let k = 0; k + 1 < prof.length; k++) {
    const a = ring(TOWER, prof[k][0], 8, Math.PI / 8), b = ring(TOWER, prof[k + 1][0], 8, Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, m = (i / 8) * Math.PI * 2 + Math.PI / 4;
      const q = [V(a[i][0], g + prof[k][1], a[i][1]), V(a[j][0], g + prof[k][1], a[j][1]), V(b[j][0], g + prof[k + 1][1], b[j][1]), V(b[i][0], g + prof[k + 1][1], b[i][1])];
      kit.quad(...q, i % 2 ? 0x77747c : 0x6a6772, SURF.slate, V(Math.cos(m), 0.6, Math.sin(m)));
      kit.beam([q[0].x, q[0].y, q[0].z], [q[3].x, q[3].y, q[3].z], 0.09, 0x9a969c);
    }
  }
  kit.flat(ring(TOWER, R + 0.42, 8, Math.PI / 8), g + H + 1.0, 0xbfb6a5, { down: true });
  // ledged timber door on the west face, toward the path
  kit.box(cx - R * Math.cos(Math.PI / 8) + 0.1, g + 0.02, cz, 0.08, 2.2, 0.98, 0x4d3a2c);
  for (const y of [0.35, 1.1, 1.85]) kit.box(cx - R * Math.cos(Math.PI / 8) + 0.05, g + y, cz, 0.03, 0.09, 0.9, 0x6b503a);
  kit.cylinder(cx, g + H + 4.55, cz, 0.05, 0.85, P.iron, { seg: 6 });
  kit.dome(cx, g + H + 4.75, cz, 0.14, P.iron, { seg: 8 });
  // door step and a climber up the south-east side (as in the 1966 photograph)
  kit.box(cx - R - 0.2, g - 0.2, cz, 0.9, 0.3, 1.4, P.bluestone, { surf: SURF.stone });
  for (let i = 0; i < 22; i++) {
    const a = 0.55 + Math.sin(i * 2.3) * 0.34, y = 0.3 + i * 0.15, r = R - 0.22;
    const geo = new THREE.IcosahedronGeometry(0.46 - i * 0.012, 0);
    kit.add(geo, i % 4 ? 0x55683a : 0x8f4a2a, 0, new THREE.Matrix4().makeScale(1, 1.2, 1).setPosition(cx + Math.cos(a) * r, g + y, cz + Math.sin(a) * r));
    geo.dispose();
  }
  colliders.push({ r: oct, top: g + H + 4 });
}
