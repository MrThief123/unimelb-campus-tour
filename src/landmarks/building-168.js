// Building 168 (1970s tower, NMBW glass atrium 2021), the Eastern Resource Centre (Building 171, brutalist library,
// Lyons refurbishment) and the ground between them and the 1888 Building.
// The ERC has two OSM outlines and both are right: w23766613 is the upper floors, w1154158296 the ground floor,
// recessed about 5.5 m on the south so the path from the Welcome Garden runs underneath.
import { insideRing, SURF } from '../kit.js';
import { flight } from '../levels.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

const TOWER = [[210.49, 40.07], [213.07, 20.71], [227.4, 22.59], [227.13, 24.51], [251.01, 27.65], [251.24, 25.97], [260.86, 27.23], [258.3, 46.44]];
const towerSouth = (x) => 40.07 + (x - 210.49) * 0.1332;          // south face of the tower proper
const atriumSouth = (x) => 46.66 + (x - 218.38) * 0.132;          // OSM outline: outer glass of the atrium
const ATRIUM = [[212.4, towerSouth(212.4)], [244, towerSouth(244)], [244, atriumSouth(244)], [218.4, 46.66], [218.82, 43.4], [212.4, 42.55]];
const UPPER = [[209.42, 55.35], [255.31, 61.49], [251.54, 89.22], [205.65, 83.09]];   // ERC levels 2-4
// ERC ground floor (w1154158296), its north wall set 1.2 m back behind the white columns
const GROUND = [[209.25, 56.55], [225.45, 58.7], [233.65, 59.8], [239.05, 60.5], [255.15, 62.7], [254.8, 65.4], [254.4, 68.3], [252.83, 79.75], [251.52, 79.57], [250.95, 83.74], [207.84, 77.98], [208.41, 73.77], [206.95, 73.58]];
const ercNorth = (x) => 55.35 + (x - 209.42) * 0.1338;

// levels (world y)
const B = -3.3;          // lowest floor of 168 (the sunken lane east of it, see building-189)
const F = -1.3;          // ERC ground floor
const WAY = 0.1;         // raised footway along the ERC's north wall
const DECK = -0.82;      // timber deck in the 1888 Courtyard

// footway along the ERC: level from the six steps at its west end, ramping down east of the second bridge
const FOOTWAY = [[210.6, ercNorth(210.6) - 2.6], [222, ercNorth(222) - 2.6], [233, ercNorth(233) - 2.6], [239, ercNorth(239) - 2.4], [239, ercNorth(239) + 0.6], [210.6, ercNorth(210.6) + 0.6]];
const TERRACE168 = [[214.2, 42.1], [218.75, 42.75], [218.6, 44.7], [214.3, 44.9]];
// 189's sunken patch ends on this line; a retaining wall covers the drop
const EDGE = [[231, 50.23], [252, 55]];
const DECK_RING = [[247.25, 88.4], [249.9, 88.8], [249.1, 96.4], [247.6, 108], [247.3, 111.6], [256, 112.2], [260.4, 112.1], [262.2, 112.3], [261.9, 116.65], [243.9, 114.3]];
const COURT = [[243.8, 114.4], [247.2, 89.8], [263.6, 93.1], [262.6, 100.2], [264.2, 100.4], [262, 116.8]];

const clamp = (t) => Math.max(0, Math.min(1, t));
const lerp = (a, b, t) => a + (b - a) * clamp(t);

export default {
  id: 'building-168', name: 'Building 168 and the Eastern Resource Centre',
  replaces: ['w23766620', 'w1154158296', 'w23766613'],

  terrain({ ground }) {
    const low = (x, z) => lerp(B, ground(x, z), (262 - x) / 30);   // building-189's lane level
    return [
      { ring: FOOTWAY, y: (x, z) => lerp(WAY, ground(x, z), (x - 228) / 11) },
      flight([212.3, 48.6], [211.6, 53.4], 2.6, ground(212.3, 48.6), WAY),          // mapped 6 steps
      { ring: TERRACE168, y: 0 },
      flight([215.9, 49.0], [216.6, 44.3], 2.5, ground(215.9, 49), 0),              // mapped steps to the cafe door
      flight([209.4, 43.1], [214.4, 43.7], 2.4, ground(209.4, 43.1), 0),
      flight([240.5, 51.9], [240.1, 54.4], 2.4, low(240.5, 51.9), ground(240.1, 54.4)),
      { ring: DECK_RING, y: (x, z) => (x < 251 && z < 96.4 ? lerp(ground(x, z), DECK, (z - 88.4) / 8) : DECK) },
      flight([259.1, 110.8], [259.0, 112.15], 2.5, ground(259.1, 110.8), DECK),     // mapped 4 timber steps
    ];
  },

  build({ kit, world, ground, b }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
    const colliders = [];
    const roof168 = b('w23766620').y + 33;

    const CONC = 0x9d9482, LEDGE = 0x6e675b, WHITE = 0xe2ddd0, GLASS = 0x44525c, FRAME = 0x34302f,
      BRICK = 0xb6935f, FIN = 0x9b9a95, ALU = 0xb9bcbc, TIMBER = 0x9a6436, STONE = 0x6c686a, STEEL = 0x8f9396;

    const edge = (a, c) => {
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
      return { a, c, L, ux: dx / L, uz: dz / L, nx: dz / L, nz: -dx / L, rot: Math.atan2(-dz, dx) };
    };
    const on = (e, u, o = 0) => [e.a[0] + e.ux * u + e.nx * o, e.a[1] + e.uz * u + e.nz * o];
    /** Box on a face: centred u along and o out from the edge, standing on y. */
    const block = (e, u, o, y, h, w, d, color, surf = 0) => { const [x, z] = on(e, u, o); kit.box(x, y, z, w, h, d, color, { rot: e.rot, surf }); };
    /** Flat panel facing out of an edge (2 triangles). */
    const pane = (e, u0, u1, o, y0, y1, color, surf = SURF.glass) => {
      const [ax, az] = on(e, u0, o), [bx, bz] = on(e, u1, o);
      kit.quad(V(ax, y0, az), V(bx, y0, bz), V(bx, y1, bz), V(ax, y1, az), color, surf, V(e.nx, 0, e.nz));
    };
    const mullions = (e, u0, u1, step, o, y0, h, color, w = 0.08) => {
      const n = Math.max(1, Math.round((u1 - u0) / step));
      for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; pane(e, u - w / 2, u + w / 2, o + 0.045, y0, y0 + h, color, 0); }
    };
    const rect = (a, c, t) => {
      const e = edge(a, c);
      return [on(e, 0, t / 2), on(e, e.L, t / 2), on(e, e.L, -t / 2), on(e, 0, -t / 2)];
    };
    /** Steel balustrade along a line; y may be a number or (x,z) => number. */
    const rail = (line, y, color = STEEL, solid = false) => {
      for (let i = 0; i + 1 < line.length; i++) {
        const [a, c] = [line[i], line[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 2.1));
        const at = (t) => { const x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t; return [x, typeof y === 'function' ? y(x, z) : y, z]; };
        for (let j = 0; j <= n; j++) { const [x, h, z] = at(j / n); kit.box(x, h, z, 0.05, 1.05, 0.05, color); }
        for (let j = 0; j < n; j++) for (const [dy, t] of solid ? [[1.05, 0.07], [0.55, 0.03]] : [[1.05, 0.07]]) {
          const p = at(j / n), q = at((j + 1) / n);
          kit.beam([p[0], p[1] + dy, p[2]], [q[0], q[1] + dy, q[2]], t, color);
        }
      }
    };
    /** Paving or gravel draped on the ground inside a ring. */
    const drape = (ring, color, { step = 1, lift = 0.05, skip = null } = {}) => {
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
      for (let x = Math.min(...xs); x < Math.max(...xs); x += step) for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
        const cx = x + step / 2, cz = z + step / 2;
        if (!insideRing(cx, cz, ring) || (skip && skip(cx, cz))) continue;
        const h = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]].map(([u, v]) => V(u, ground(u, v) + lift, v));
        const ys = h.map((v) => v.y); if (Math.max(...ys) - Math.min(...ys) > 0.45 * step) continue;
        const tone = Array.isArray(color) ? color[Math.abs(Math.round(cx * 7.3 + cz * 13.7 + Math.round(cx * cz))) % color.length] : color;
        kit.quad(...h, tone, 0, UP);
      }
    };
    let seed = 168; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const blob = (x, y, z, r, color) => kit.add(new THREE.IcosahedronGeometry(r, 0), color, 0,
      new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, 0)).setPosition(x, y, z));
    /** A young tree: the precinct was replanted in 2021-23. */
    const sapling = (x, z, tones = [0xd9a12f, 0xc9822a], s = 1) => {
      const y = ground(x, z);
      kit.cylinder(x, y - 0.2, z, 0.07 * s, 3 * s, 0x8a7562, { seg: 5 });
      for (const [dx, dy, dz, r] of [[0.35, 2.7, 0.1, 0.6], [-0.3, 3.2, -0.2, 0.62], [0.05, 3.85, 0.15, 0.5], [-0.1, 2.5, 0.35, 0.42]]) blob(x + dx * s, y + dy * s, z + dz * s, r * s, tones[(rnd() * tones.length) | 0]);
    };
    const tuft = (x, z, r = 0.3) => {
      const y = ground(x, z);
      kit.cone(x, y - 0.05, z, r * 1.2, 0.45 + rnd() * 0.4, [0x77783a, 0x8d8a46, 0xa9772f, 0x6b7040][(rnd() * 4) | 0], { seg: 3, rot: rnd() * 3 });
    };
    const bench = (x, z, rot, back = true, L = 1.8) => {
      const y = ground(x, z), c = Math.cos(rot), s = Math.sin(rot);
      kit.box(x, y + 0.4, z, L, 0.09, 0.5, TIMBER, { rot });
      for (const k of [-1, 1]) kit.box(x + c * k * (L / 2 - 0.15), y - 0.05, z - s * k * (L / 2 - 0.15), 0.09, 0.47, 0.44, FRAME, { rot });
      if (back) kit.box(x - s * 0.27, y + 0.6, z - c * 0.27, L, 0.34, 0.06, TIMBER, { rot });
    };
    const table = (x, z) => {
      const y = ground(x, z);
      kit.cylinder(x, y, z, 0.04, 0.72, FRAME, { seg: 5 });
      kit.cylinder(x, y + 0.72, z, 0.42, 0.04, 0x7d4a32, { seg: 9 });
      const a = rnd() * 6;
      for (let k = 0; k < 2; k++) {
        const t = a + k * 2.6, cx = x + Math.cos(t) * 0.78, cz = z + Math.sin(t) * 0.78, rot = Math.PI / 2 - t;
        kit.box(cx, y + 0.42, cz, 0.42, 0.05, 0.42, FRAME, { rot });
        kit.box(cx + Math.cos(t) * 0.2, y + 0.47, cz + Math.sin(t) * 0.2, 0.42, 0.42, 0.04, FRAME, { rot });
        kit.box(cx, y, cz, 0.34, 0.42, 0.04, FRAME, { rot });
      }
    };
    const picnic = (x, z, rot) => {
      const y = ground(x, z), c = Math.cos(rot), s = Math.sin(rot);
      kit.box(x, y + 0.72, z, 1.9, 0.07, 0.8, TIMBER, { rot });
      for (const k of [-1, 1]) {
        kit.box(x + s * k * 0.68, y + 0.43, z + c * k * 0.68, 1.9, 0.06, 0.28, TIMBER, { rot });
        kit.box(x + c * k * 0.7, y - 0.05, z - s * k * 0.7, 0.09, 0.78, 1.45, FRAME, { rot });
      }
    };
    const guidepost = (x, z, rot = 0) => {
      const y = ground(x, z);
      kit.box(x, y - 0.1, z, 0.46, 2.6, 0.12, 0x1f2a44, { rot });
      kit.box(x, y + 1.35, z, 0.36, 0.75, 0.14, 0xe8e2d4, { rot });
      kit.box(x, y + 2.2, z, 0.36, 0.18, 0.14, 0x8fb0d8, { rot });
      colliders.push({ r: [[x - 0.25, z - 0.1], [x + 0.25, z - 0.1], [x + 0.25, z + 0.1], [x - 0.25, z + 0.1]], top: y + 2.5 });
    };
    const lamp = (x, z) => {
      const y = ground(x, z);
      kit.cylinder(x, y - 0.1, z, 0.06, 4.4, STEEL, { seg: 5 });
      kit.box(x, y + 4.25, z, 0.55, 0.1, 0.22, STEEL);
      kit.box(x, y + 4.2, z, 0.38, 0.05, 0.16, 0xffe0a8, { surf: SURF.lamp });
    };
    const bin = (x, z) => { const y = ground(x, z); kit.box(x, y - 0.05, z, 0.55, 1.05, 0.55, 0x3f4444); kit.box(x, y + 1.0, z, 0.62, 0.08, 0.62, 0xc3a13c); };

    // =============== Eastern Resource Centre ===============
    const TOP = F + 16.8;
    for (let i = 0; i < 4; i++) {
      const e = edge(UPPER[i], UPPER[(i + 1) % 4]), L = e.L;
      // level 2: full-height glazing set back under the concrete
      pane(e, 0.5, L - 0.5, -0.6, F + 4.1, F + 7.15, GLASS);
      mullions(e, 0.6, L - 0.6, 1.55, -0.55, F + 4.1, 3.05, FRAME);
      // three precast bands with strip windows between
      for (const y of [F + 9.7, F + 13.2]) {
        pane(e, 0.4, L - 0.4, -0.45, y, y + 1.2, GLASS);
        mullions(e, 0.6, L - 0.6, 1.55, -0.4, y, 1.2, ALU, 0.07);
      }
      for (const [y0, y1] of [[F + 7.1, F + 9.7], [F + 10.9, F + 13.2], [F + 14.4, TOP]]) {
        block(e, L / 2, -0.3, y0, y1 - y0, L, 0.6, CONC);
        block(e, L / 2, 0.3, y0, 0.34, L + 0.9, 0.7, LEDGE);
        block(e, L / 2, 0.08, y1 - 0.18, 0.18, L + 0.2, 0.2, LEDGE);
        const n = Math.round(L / 3.85);
        for (let j = 1; j < n; j++) pane(e, L * j / n - 0.045, L * j / n + 0.045, 0.015, y0 + 0.34, y1 - 0.18, LEDGE, 0);
        for (const u of [-0.55, L + 0.55]) block(e, u, 0.3, y0 - 0.1, 0.75, 0.45, 0.72, CONC);   // beam ends at the corners
      }
    }
    kit.flat(UPPER, F + 4.1, 0xcfc9bc, { down: true });
    kit.flat(UPPER, TOP - 0.3, 0x8d877e);
    const north = edge(UPPER[0], UPPER[1]), south = edge(UPPER[2], UPPER[3]);
    // the great square pier on the south front, and the stair core shaft on the east bay
    block(south, south.L * 0.72, -0.35, F - 4, TOP - F + 4, 1.55, 1.5, CONC);
    colliders.push({ r: rect(on(south, south.L * 0.72 - 0.78, -0.35), on(south, south.L * 0.72 + 0.78, -0.35), 1.5), top: TOP });
    // white ribbed soffit canopy over the walk-under
    for (let u = 0.9; u < south.L - 0.5; u += 1.55) block(south, u, -2.9, F + 3.5, 0.6, 0.34, 5.2, WHITE);
    block(south, south.L / 2, -0.35, F + 3.85, 0.25, south.L, 0.25, WHITE);
    block(south, south.L / 2, -5.2, F + 3.5, 0.6, south.L, 0.3, WHITE);
    // white columns in front of the north glazing
    for (let u = 2.9; u < north.L; u += 5.75) {
      const [x, z] = on(north, u, -0.3), y = ground(x, z);
      kit.box(x, y - 1.5, z, 0.42, F + 4.1 - y + 1.5, 0.42, WHITE, { rot: north.rot });
    }
    // ground floor: glass behind slim dark frames
    for (let i = 0; i < GROUND.length; i++) {
      const e = edge(GROUND[i], GROUND[(i + 1) % GROUND.length]);
      pane(e, 0, e.L, 0, F - 6, F + 0.2, STONE, SURF.stone);
      pane(e, 0, e.L, 0, F + 0.2, F + 3.55, GLASS);
      pane(e, 0, e.L, 0, F + 3.55, F + 4.1, FRAME, 0);
      if (e.L > 0.9) mullions(e, 0.05, e.L - 0.05, 1.5, 0.03, F + 0.2, 3.35, FRAME);
      pane(e, 0, e.L, 0.08, F + 2.75, F + 2.83, FRAME, 0);
    }
    // doors: main entry under the canopy, north entry off the footway
    const door = (e, u, y, w = 2.6) => {
      block(e, u, 0.08, y, 2.75, w, 0.08, 0x252b30);
      for (const s of [-1, 0, 1]) block(e, u + s * w / 2, 0.14, y, 2.75, 0.09, 0.08, ALU);
      block(e, u, 0.14, y + 2.7, 0.12, w + 0.1, 0.1, ALU);
    };
    const gs = edge(GROUND[9], GROUND[10]), gn = edge(GROUND[2], GROUND[3]);
    door(gs, 29.6, ground(221.6, 80.5)); door(gn, 5.1, ground(239.2, 60.6));
    // west end shopfronts: Alleyway Kitchen (north) and Zambrero (south)
    for (const [z, col] of [[61, 0xb8432f], [76.6, 0x7a2e3c]]) {
      const x = z < 70 ? 209.25 - (z - 56.55) * 0.135 : 207.9, y = ground(x - 1.5, z);
      kit.box(x - 0.9, y + 3.0, z, 1.8, 0.14, 4.6, FRAME);
      kit.box(x - 1.82, y + 3.0, z, 0.08, 0.5, 4.6, col);
      kit.box(x - 1.88, y + 3.14, z, 0.04, 0.2, 2.4, 0xf0e8d8);
    }
    table(204.9, 62.5); table(204.8, 74.8); table(204.6, 78.2);
    // plant room under a low metal hip roof
    kit.box(229.5, TOP - 0.3, 71.8, 27, 2.6, 10.5, 0x77736c, { rot: south.rot + Math.PI });
    kit.roof(229.5, TOP + 2.3, 71.8, 27, 10.5, 1.0, P.lead, { rot: south.rot + Math.PI, hip: 4, overhang: 0.3 });
    colliders.push({ r: GROUND, top: TOP });

    // =============== Building 168: the tower ===============
    const FH = 3.9, lvl = (k) => B + FH * k;
    for (let i = 0; i < TOWER.length; i++) {
      const e = edge(TOWER[i], TOWER[(i + 1) % TOWER.length]), L = e.L;
      const open = i === 6 || i === 7;                  // east face and the south face: glazed lower floors
      pane(e, 0, L, 0, B - 6.3, B, STONE, SURF.stone);
      if (!open) pane(e, 0, L, 0, B, roof168, BRICK, SURF.brick);
      if (L < 3) continue;
      const n = Math.max(1, Math.round(L / 4.8)), bw = L / n;
      const window2 = (u, k) => {
        for (const s of [-1, 1]) pane(e, u + s * 0.78 - 0.55, u + s * 0.78 + 0.55, 0.04, lvl(k) + 1.0, lvl(k) + 2.7, GLASS);
        pane(e, u - 1.45, u + 1.45, 0.06, lvl(k) + 0.86, lvl(k) + 1.0, FIN, 0);
      };
      for (let j = 0; j <= n; j++) block(e, clamp((j * bw) / L) * (L - 0.4) + 0.2, 0.22, lvl(1) - 0.2, roof168 - lvl(1) + 0.7, 0.34, 0.5, FIN);
      if (!open) for (let j = 0; j < n; j++) for (let k = 1; k < 9; k++) window2(bw * (j + 0.5), k);
      block(e, L / 2, 0.06, roof168 - 0.1, 0.55, L + 0.1, 0.3, 0xc9c5bb);
    }
    // east face: ground-floor glass and three storeys of balconies, brick and small windows above
    const east = edge(TOWER[6], TOWER[7]);
    const balconies = (e, u0, u1, depth) => {
      const u = (u0 + u1) / 2, w = u1 - u0;
      for (let k = 1; k <= 3; k++) {
        block(e, u, depth / 2, lvl(k) - 0.35, 0.45, w, depth, CONC);
        rail([on(e, u0 + 0.1, depth - 0.1), on(e, u1 - 0.1, depth - 0.1)], lvl(k) + 0.1, ALU, true);
      }
    };
    const WARM = 0x5e4c3e;
    const posts = (e, u0, u1) => { const n = Math.max(1, Math.round((u1 - u0) / 4.8)); for (let j = 0; j <= n; j++) block(e, lerp(u0 + 0.2, u1 - 0.2, j / n), 1.38, B - 0.2, lvl(4) - B + 0.4, 0.28, 0.3, FIN); };
    pane(east, 0, east.L, 0, B, lvl(4), WARM);
    posts(east, 0, east.L);
    mullions(east, 0.1, east.L - 0.1, 1.2, 0.03, B, lvl(4) - B, TIMBER, 0.07);
    for (let k = 1; k <= 4; k++) block(east, east.L / 2, 0.05, lvl(k) - 0.3, 0.3, east.L, 0.1, CONC);
    balconies(east, 0, east.L, 1.3);
    const bricks = (e) => {
      pane(e, 0, e.L, 0, lvl(4), roof168, BRICK, SURF.brick);
      const n = Math.max(1, Math.round(e.L / 4.8)), bw = e.L / n;
      for (let j = 0; j < n; j++) for (let k = 4; k < 9; k++) {
        for (const s of [-1, 1]) pane(e, bw * (j + 0.5) + s * 0.78 - 0.55, bw * (j + 0.5) + s * 0.78 + 0.55, 0.04, lvl(k) + 1.0, lvl(k) + 2.7, GLASS);
        pane(e, bw * (j + 0.5) - 1.45, bw * (j + 0.5) + 1.45, 0.06, lvl(k) + 0.86, lvl(k) + 1.0, FIN, 0);
      }
    };
    bricks(east);
    // south face: the eastern third shows its balconies, the rest is behind the atrium
    const sth = edge(TOWER[7], TOWER[0]);
    const eastLen = (258.3 - 244) / sth.ux * -1;          // u from the south-east corner to the atrium's end
    pane(sth, 0, sth.L, 0, B, lvl(4), WARM);
    posts(sth, 0.2, eastLen);
    mullions(sth, 0.1, eastLen - 0.1, 1.2, 0.03, B, lvl(4) - B, TIMBER, 0.07);
    for (let k = 1; k <= 4; k++) block(sth, eastLen / 2, 0.05, lvl(k) - 0.3, 0.3, eastLen, 0.1, CONC);
    balconies(sth, 0.2, eastLen, 1.3);
    bricks(sth);
    // steel zig-zag bracing up the west end of the south face
    for (let k = 4; k < 9; k++) {
      const a = on(sth, sth.L - 3.2, 0.35), c = on(sth, sth.L - 8.4, 0.35), m = on(sth, sth.L - 5.8, 0.35);
      for (const s of [a, c]) kit.beam([s[0], lvl(k), s[1]], [m[0], lvl(k + 1), m[1]], 0.3, STEEL);
      kit.beam([a[0], lvl(k), a[1]], [c[0], lvl(k), c[1]], 0.22, STEEL);
    }
    // roof, plant screens and the concrete lift core
    kit.flat(TOWER, roof168 - 0.15, 0x6c6862);
    for (const [x, z, w, d, h] of [[218, 30.5, 9, 9, 3.6], [231, 30.5, 7, 7, 3.0], [251, 35.5, 10, 11, 3.8]]) kit.box(x, roof168 - 0.2, z, w, h, d, 0x3f3d3e, { rot: sth.rot + Math.PI });
    const coreZ = towerSouth(237.2) + 0.2, coreTop = roof168 + 4.4;
    kit.box(237.2, B - 1, coreZ, 8.4, coreTop - B + 1, 4.6, 0xaaa69c, { rot: -0.133, surf: SURF.stone });
    kit.box(237.2, coreTop, coreZ, 3.4, 1.1, 2.6, 0x3f3d3e, { rot: -0.133 });
    const coreFace = edge([233, towerSouth(233) + 2.52], [241.4, towerSouth(241.4) + 2.52]);
    for (let k = 5; k < 9; k++) for (const u of [1.6, 5.4]) pane(coreFace, u, u + 0.6, 0.03, lvl(k) + 1.4, lvl(k) + 2.1, GLASS);
    colliders.push({ r: TOWER, top: roof168 });

    // =============== the glass atrium ===============
    const EAVE = 13.0, HIGH = 18.6;
    const gridWall = (e, y1, step) => {
      pane(e, 0, e.L, 0, B - 3, y1, 0x33454f);
      mullions(e, 0.05, e.L - 0.05, step, 0.04, B, y1 - B, ALU, 0.08);
      for (let y = B + 1.9; y < y1; y += 1.95) pane(e, 0, e.L, 0.09, y, y + 0.08, ALU, 0);
      block(e, e.L / 2, 0.06, y1 - 0.14, 0.22, e.L + 0.1, 0.18, ALU);
    };
    const front = edge(ATRIUM[2], ATRIUM[3]);
    gridWall(front, EAVE, 1.6);
    for (const [i, j] of [[1, 2], [3, 4], [4, 5], [5, 0]]) gridWall(edge(ATRIUM[i], ATRIUM[j]), EAVE, 1.4);
    // timber-framed opening lights along the middle storey
    for (let u = 1.2; u < front.L - 1.5; u += 3.2) {
      for (const [dy, h] of [[5.9, 0.12], [8.0, 0.12]]) block(front, u + 0.75, 0.07, B + dy, h, 1.55, 0.1, TIMBER);
      for (const s of [0, 0.75, 1.5]) block(front, u + s, 0.07, B + 5.9, 2.2, 0.11, 0.1, TIMBER);
    }
    // sloping glass roof up to the tower, and its two gable ends
    const slope = (x0, z0, x1, z1) => {
      const a = V(x0, EAVE, z0), c = V(x1, EAVE, z1), d = V(x1, HIGH, towerSouth(x1) + 0.05), h = V(x0, HIGH, towerSouth(x0) + 0.05);
      const n = c.clone().sub(a).cross(h.clone().sub(a)); if (n.y < 0) n.negate(); n.normalize();
      kit.quad(a, c, d, h, 0x55707c, SURF.glass, n);
      return [a, c, d, h];
    };
    const [ra, rc, rd, rh] = slope(212.4, 46.2, 244, atriumSouth(244));
    for (let t = 0; t <= 1.001; t += 1 / 18) {
      const p = ra.clone().lerp(rc, t), q = rh.clone().lerp(rd, t);
      kit.beam([p.x, p.y + 0.05, p.z], [q.x, q.y + 0.05, q.z], 0.1, ALU);
    }
    for (const t of [0, 0.5, 1]) {
      const p = ra.clone().lerp(rh, t), q = rc.clone().lerp(rd, t);
      kit.beam([p.x, p.y + 0.06, p.z], [q.x, q.y + 0.06, q.z], 0.14, ALU);
    }
    for (const [lo, hi, nx] of [[ra, rh, -1], [rc, rd, 1]]) kit.tri(lo, V(hi.x, EAVE, hi.z), hi, 0x33454f, SURF.glass, V(nx, 0, 0));
    colliders.push({ r: ATRIUM, top: HIGH });

    // timber louvre canopy on raking steel struts over the lane
    const cw = (x) => [x, atriumSouth(x)];
    const can = edge(cw(244), cw(222));
    const yIn = 6.2, yOut = 4.9, OUT = 3.0;
    for (let k = 0; k < 6; k++) {
      const o = 0.3 + k * OUT / 6, y = yIn + (yOut - yIn) * (o / OUT);
      block(can, can.L / 2, o + 0.18, y, 0.1, can.L, 0.36, k % 2 ? TIMBER : 0xa8733f);
    }
    block(can, can.L / 2, OUT + 0.3, yOut - 0.2, 0.2, can.L, 0.14, ALU);
    for (let u = 0.2; u <= can.L; u += 3.6) {
      const w = on(can, u, 0.08), o = on(can, u, OUT), m = on(can, u, 1.9);
      kit.beam([w[0], yIn - 0.1, w[1]], [o[0], yOut - 0.1, o[1]], 0.16, ALU);
      kit.beam([w[0], yIn - 2.6, w[1]], [m[0], yIn - 0.85, m[1]], 0.14, ALU);
    }

    // =============== the lane between 168 and the ERC ===============
    // two footbridges from level 2 of the ERC into the atrium (OSM: layer 1 footways)
    const DECKY = F + 4.1;
    for (const [a, c] of [[[227.0, 47.8], [225.6, 57.5]], [[235.2, 48.9], [233.8, 58.6]]]) {
      const e = edge(a, c);
      block(e, e.L / 2, 0, DECKY - 0.28, 0.28, e.L + 0.3, 2.2, CONC);
      for (const s of [-1, 1]) {
        block(e, e.L / 2, s * 1.0, DECKY - 0.62, 0.34, e.L, 0.14, WHITE);
        rail([on(e, 0.1, s * 1.02), on(e, e.L - 0.1, s * 1.02)], DECKY, STEEL, true);
      }
    }
    // the raised footway: bluestone face and balustrade on its lane side
    const lowEdge = (line, hiAt, { railing = true, color = STONE, gap = null } = {}) => {
      for (let i = 0; i + 1 < line.length; i++) {
        const e = edge(line[i], line[i + 1]), n = Math.ceil(e.L / 1.4);
        for (let j = 0; j < n; j++) {
          const p = on(e, e.L * j / n), q = on(e, e.L * (j + 1) / n), m = on(e, e.L * (j + 0.5) / n);
          if (gap && gap(m[0], m[1])) continue;
          const hs = [p, m, q].flatMap(([x, z]) => [-0.6, 0.6].map((o) => ground(x + e.nx * o, z + e.nz * o)));
          const lo = Math.min(...hs), hi = Math.max(...hs, hiAt ? hiAt(m[0], m[1]) : -99);
          if (hi - lo < 0.25) continue;
          block(e, e.L * (j + 0.5) / n, 0, lo - 0.4, hi - lo + 0.52, e.L / n + 0.1, 0.55, color, SURF.stone);
          if (railing && hi - lo > 0.7) rail([p, q], hi + 0.1);
          colliders.push({ r: rect(p, q, 0.55), top: hi + 1.1 });
        }
      }
    };
    lowEdge(FOOTWAY.slice(0, 4), null, { gap: (x) => x < 213.2 });
    lowEdge([[210.6, ercNorth(210.6)], [210.6, ercNorth(210.6) - 2.6]], null);
    lowEdge(EDGE, null, { gap: (x) => Math.abs(x - 240.3) < 1.5 });
    lowEdge([[214.2, 41.9], [214.3, 44.9], [215.2, 44.95]], null, { gap: (x, z) => Math.abs(z - 43.6) < 1.2 && x < 214.6 });
    lowEdge([[218.0, 44.75], [218.65, 44.7]], null, { railing: false });
    // cheek walls beside the mapped flights, hiding the edges of the level patches
    for (const [a, c, w, y1] of [[[212.3, 48.6], [211.6, 53.4], 2.6, WAY], [[215.9, 49.0], [216.6, 44.3], 2.5, 0]]) {
      const e = edge(a, c), y0 = ground(...on(e, 0)), n = 6;
      for (const s of [-1, 1]) for (let j = 0; j < n; j++) {
        const u = e.L * (j + 0.5) / n, y = lerp(y0, y1, (j + 0.5) / n), [x, z] = on(e, u, s * (w / 2 + 0.1));
        const beside = ground(...on(e, u, s * (w / 2 + 0.7))), hi = Math.max(y, beside) + 0.14, lo = Math.min(y, beside) - 0.4;
        block(e, u, s * (w / 2 + 0.08), lo, hi - lo, e.L / n + 0.04, 0.3, STONE, SURF.stone);
        colliders.push({ r: rect(on(e, u - e.L / n / 2, s * (w / 2 + 0.08)), on(e, u + e.L / n / 2, s * (w / 2 + 0.08)), 0.3), top: hi + 0.5 });
      }
    }
    // treads of the short flight to the ERC's north door
    for (let k = 0; k < 4; k++) {
      const z = 52.1 + k * 0.6, x = 240.45 - k * 0.1, y = ground(x, z + 0.25);
      kit.box(x, ground(x, 51.9) - 0.3, z + 0.25, 2.3, y + 0.06 - ground(x, 51.9) + 0.3, 0.62, k % 2 ? 0x9c8f82 : 0xa89a8b, { rot: -0.13, surf: SURF.stone });
    }
    // planter between lane and footway (OSM garden), young plants
    const bed = (ring, edgeColor, n, fill = 0x584636) => {
      for (let i = 0; i < ring.length; i++) {
        const e = edge(ring[i], ring[(i + 1) % ring.length]), m = Math.ceil(e.L / 1.8);
        for (let j = 0; j < m; j++) {
          const [x, z] = on(e, e.L * (j + 0.5) / m), y = ground(x, z);
          block(e, e.L * (j + 0.5) / m, 0, y - 0.3, 0.68, e.L / m + 0.05, 0.22, edgeColor, SURF.stone);
        }
      }
      drape(ring, fill, { step: 0.7, lift: 0.2 });
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
      for (let k = 0, made = 0; k < n * 6 && made < n; k++) {
        const x = lerp(Math.min(...xs), Math.max(...xs), rnd()), z = lerp(Math.min(...zs), Math.max(...zs), rnd());
        if (insideRing(x, z, ring)) { made++; tuft(x, z); }
      }
    };
    const planter = [[222.8, 52.45], [232.6, 53.75], [232.45, 55.6], [222.65, 54.3]];
    bed(planter, 0x9a958c, 18);
    sapling(225, 53.8, [0x6f8a44, 0x87984c], 0.8); sapling(230.2, 54.5, [0x6f8a44, 0x87984c], 0.75);
    colliders.push({ r: planter, top: ground(227, 53.5) + 0.7 });
    bench(219.1, 52.2, -0.13);
    bin(208.9, 56.4);
    // lane paving
    drape([[212.5, 46.2], [218.4, 47], [245, 50.5], [255.5, 52], [255, 55.4], [231, 50.4], [222.5, 52.2], [213.5, 50.8]], [0x8b7f75, 0x93877b, 0x857a72], { step: 1.3, lift: 0.045 });
    // PappaRich and House of Cards tables
    table(231, 49.6); table(247.5, 51.9);
    bench(245.8, 51.7, -0.13, false);

    // =============== walk-under, east side and the Welcome Garden edge ===============
    const PAVERS = [0x9d7358, 0xa67a5c, 0x936c55, 0xa98263];
    drape([[206.5, 78.2], [251, 84], [256, 88.6], [264, 89.5], [263.6, 92.8], [250, 90.4], [247.2, 89.6], [236.5, 88.2], [221, 85.8], [205.8, 83]], PAVERS, { step: 1.1, lift: 0.05 });
    // gravel planting strip and benches along the ERC's east wall (mapped garden, benches, lamp, trees)
    const eastEdge = [[252.7, 68], [254.95, 90.6]];
    lowEdge(eastEdge, null, { railing: false, gap: (x, z) => z > 87 });
    for (let k = 0; k < 22; k++) {
      const z = 63 + rnd() * 21, x = lerp(255.3, 253.3, (z - 61) / 23) + rnd() * 0.8;
      if (Math.abs(z - 80) > 1.2 && Math.abs(z - 74.3) > 1.2) tuft(x, z, 0.26);
    }
    bench(254.8, 74.3, -1.7); bench(254.3, 80, -1.7); bench(254.6, 60.4, -1.7);
    lamp(255.9, 72.4); lamp(256.3, 60.3); lamp(255.8, 90.4);
    for (const [x, z] of [[255.2, 70.3], [254.5, 77], [253.9, 82.6]]) sapling(x, z, [0xc9822a, 0xb4521f], 0.85);
    guidepost(257.4, 59.7, 0.13); guidepost(259.1, 91, 1.7); guidepost(253.9, 84.3, 0.13);
    bin(251.7, 85.2); bin(263, 100.9);
    // drinking fountain and bike hoops
    { const y = ground(233.9, 83.5); kit.cylinder(233.9, y, 83.5, 0.14, 0.95, STEEL, { seg: 6 }); kit.cylinder(233.9, y + 0.92, 83.5, 0.24, 0.1, ALU, { seg: 8 }); }
    for (const [x0, z] of [[264.6, 92.2], [272.4, 93.3]]) for (let k = 0; k < 3; k++) {
      const x = x0 + k * 0.9, y = ground(x, z);
      for (const s of [-0.35, 0.35]) kit.box(x, y - 0.05, z + s, 0.06, 0.85, 0.06, STEEL);
      kit.box(x, y + 0.75, z, 0.06, 0.06, 0.76, STEEL);
    }
    // Welcome Garden: mulched beds along the south-west corner and picnic tables on the lawn
    for (const ring of [[[207, 85.6], [213.5, 86.4], [212.2, 89.6], [207.5, 88.6]], [[222.5, 87.6], [229.5, 88.6], [228.6, 90.6], [223, 89.8]]]) {
      drape(ring, 0x4d3b2e, { step: 0.8, lift: 0.07 });
      for (let k = 0; k < 9; k++) {
        const x = lerp(ring[0][0], ring[1][0], rnd()), z = lerp(ring[0][1] + 0.5, ring[2][1] - 0.4, rnd());
        tuft(x, z, 0.24);
      }
    }
    sapling(211, 87.4, [0xb23a22, 0xc96a22]); sapling(226, 89.3, [0xd9a12f, 0xc9822a], 0.85);
    picnic(217.5, 94, 0.2); picnic(222.5, 97.5, -0.5); picnic(219, 102, 1.3);

    // =============== 1888 Courtyard ===============
    const GRAVEL = [0xbf9f74, 0xc5a67c, 0xb89a70];
    drape(COURT, GRAVEL, { step: 1.1, lift: 0.055, skip: (x, z) => insideRing(x, z, DECK_RING) });
    // timber deck: boards, fascia and handrail
    for (let z = 88.4; z < 116.6; z += 0.62) {
      let x0 = null;
      for (let x = 243.9; x <= 262.6; x += 0.25) {
        const inside = insideRing(x, z + 0.3, DECK_RING);
        if (inside && x0 === null) x0 = x;
        if (!inside && x0 !== null) {
          for (let u = x0; u < x - 0.05; u += 3) {
            const v = Math.min(x, u + 3), tone = [0x9b7250, 0x8f6848, 0xa57a55][(rnd() * 3) | 0];
            const q = [[u, z], [v, z], [v, z + 0.58], [u, z + 0.58]].map(([px, pz]) => V(px, ground((u + v) / 2, z + 0.3) + 0.06 + (ground(px, pz) - ground(px, z + 0.3)), pz));
            kit.quad(...q, tone, 0, UP);
          }
          x0 = null;
        }
      }
    }
    const deckEdge = [[249.9, 88.8], [249.1, 96.4], [247.6, 108], [247.3, 111.6], [256, 112.2], [257.7, 112.15]];
    for (const line of [deckEdge, [[260.4, 112.1], [262.2, 112.3]]]) {
      for (let i = 0; i + 1 < line.length; i++) {
        const e = edge(line[i], line[i + 1]), n = Math.ceil(e.L / 1.2);
        for (let j = 0; j < n; j++) {
          const p = on(e, e.L * j / n), q = on(e, e.L * (j + 1) / n), [x, z] = on(e, e.L * (j + 0.5) / n);
          const top = lerp(ground(x, z - 3), DECK, x < 251 && z < 96.4 ? (z - 88.4) / 8 : 1), lo = Math.min(ground(x - 0.5, z), ground(x + 0.5, z - 0.5), top) - 0.3;
          block(e, e.L * (j + 0.5) / n, 0, lo, top - lo + 0.07, e.L / n + 0.04, 0.12, 0x6f4f38);
          if (top - ground(x, z - 0.7) > 0.25 || top - ground(x + 0.7, z) > 0.25) {
            rail([p, q], top + 0.05, FRAME);
            colliders.push({ r: rect(p, q, 0.14), top: top + 1.1 });
          }
        }
      }
    }
    // bluestone planter wall with a long timber bench across the north end, gravel planting down the west side
    const nWall = [[251, 92.45], [258.6, 93.6]];
    {
      const e = edge(nWall[0], nWall[1]);
      for (let j = 0; j < 5; j++) {
        const u = e.L * (j + 0.5) / 5, [x, z] = on(e, u), y = ground(x, z);
        block(e, u, 0, y - 0.3, 0.92, e.L / 5 + 0.02, 0.4, STONE, SURF.stone);
        block(e, u, -0.5, y + 0.4, 0.08, e.L / 5 - 0.04, 0.55, TIMBER);       // seat on the courtyard side
        block(e, u, -0.5, y - 0.05, 0.45, 0.12, 0.45, FRAME);
        block(e, u, -0.95, y + 0.055, 0.012, e.L / 5 - 0.06, 0.55, 0x8b5034);   // etched rusted-steel strip
      }
      colliders.push({ r: rect(nWall[0], nWall[1], 0.5), top: ground(255, 93) + 0.65 });
    }
    for (let k = 0; k < 12; k++) tuft(251 + rnd() * 7.6, 91.6 + rnd() * 0.5 + 0.1, 0.24);
    for (let k = 0; k < 18; k++) { const z = 93.5 + rnd() * 15; tuft(249.9 - (z - 93) * 0.1 + rnd() * 0.9, z, 0.25); }
    // the six young trees in their square steel grates
    for (const [x, z] of [[250.5, 100.7], [251.6, 93.9], [256.3, 107.7], [257.3, 101.4], [258, 94.9], [249.5, 107.3]]) {
      kit.box(x, ground(x, z) + 0.04, z, 1.25, 0.045, 1.25, 0x7d4a32);
      sapling(x, z, [0xd9a12f, 0xc9a23c, 0xb9973c], 0.95);
      colliders.push({ r: [[x - 0.12, z - 0.12], [x + 0.12, z - 0.12], [x + 0.12, z + 0.12], [x - 0.12, z + 0.12]], top: ground(x, z) + 3 });
    }
    for (const [x, z] of [[253.6, 96.4], [255.4, 99], [252.8, 103.2], [255.7, 104.6], [253.4, 108.3]]) table(x, z);
    bench(260.6, 104, -1.72, false, 2.4); bench(260.2, 108, -1.72, false, 2.4);

    return {
      colliders,
      // mapped trees here are young replacements (modelled above) or would stand inside walls
      clear: [
        COURT, [[205, 49], [262, 56], [258, 92], [205, 85]],
        [[209, 86], [230, 88], [229, 92], [209, 90]],
      ],
    };
  },
};
