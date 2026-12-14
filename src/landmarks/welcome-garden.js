// The Welcome Garden / Welcome Ground (GLAS Landscape Architects, 2024): the entry garden from Gate 8 on Grattan Street
// up to the ERC library, between Mechanical Engineering and the 1888 Building. From the designer's published photos
// and text: a bluestone-and-granite cobbled walk carrying a mudstone "creek" band with crazy paving, a granitic gravel
// court ringed by sawn mudstone boulders under an old peppercorn tree, wire tables and chairs, ferns and strappy
// Kulin-nation planting, slim multi-stemmed trees, a timber paling screen and ponds. Street View inside the garden
// predates the works, so positions are read off the OSM paths and photos; pond places and sizes are guesses.
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const WALK = [[208.6, 88], [211.4, 92], [210.9, 97], [210.3, 102.5], [206.5, 132.2], [207.6, 139], [208.4, 146], [207.2, 156.4]];
const COBBLE = [0x9d968b, 0x948d84, 0xa8a092, 0x8d8a86], MUD = [0x96614e, 0x8a5545, 0xa06c56], CRAZY = [0xab8a73, 0x9d7b68, 0xb4957c, 0x92786a];
const ROCK = [0x8c5f4e, 0x9a6b55, 0x7e564a, 0xa27a5e], LEAF = [0x4f6a34, 0x5f7a38, 0x6f8a3e, 0x44602f, 0x7d8a44];
const GRAVEL = [0xcaa979, 0xc2a172, 0xd0b183], TIMBER = [0x8a6440, 0x7d5a39], WIRE = 0x1d1d20;

export default {
  id: 'welcome-garden', name: 'Welcome Garden',
  replaces: [],
  build({ kit, ground }) {
    const colliders = [], clear = [];
    let seed = 1867; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = (l) => l[(rnd() * l.length) | 0];
    const up = V(0, 1, 0);
    const at = (x, z, lift) => V(x, ground(x, z) + lift, z);
    const flat = (pts, lift, col) => { for (let i = 1; i < pts.length - 1; i++) kit.tri(at(...pts[0], lift), at(...pts[i], lift), at(...pts[i + 1], lift), col, 0, up); };
    const both = (a, b, c, col, n) => { kit.tri(a, b, c, col, 0, n); kit.tri(b, a, c.clone().setY(c.y - 0.01), col, 0, n); };

    // ---------- the walk ----------
    const lens = WALK.slice(1).map((q, i) => Math.hypot(q[0] - WALK[i][0], q[1] - WALK[i][1])), LEN = lens.reduce((a, c) => a + c, 0);
    const point = (s, off) => {                                   // s metres along the walk, off metres to its east
      let i = 0; while (i < lens.length - 1 && s > lens[i]) s -= lens[i++];
      const [ax, az] = WALK[i], [bx, bz] = WALK[i + 1], t = s / lens[i], dx = (bx - ax) / lens[i], dz = (bz - az) / lens[i];
      return [ax + (bx - ax) * t + dz * off, az + (bz - az) * t - dx * off];
    };
    const HW = 2.5, STEP = 1.2;
    for (let s = 0; s < LEN - 0.1; s += STEP) {
      const e = Math.min(s + STEP, LEN);
      for (let k = 0; k < 4; k++) {
        const a = -HW + k * HW / 2, b = a + HW / 2;
        flat([point(s, a), point(e, a), point(e, b), point(s, b)], 0.05, pick(COBBLE));
      }
    }
    // the creek: a winding mudstone band with broken flagstones either side
    const creek = (s) => Math.sin(s * 0.16) * 1.1 + Math.sin(s * 0.047 + 2) * 0.5;
    for (let s = 0; s < LEN - 0.1; s += 0.9) {
      const e = Math.min(s + 0.9, LEN);
      flat([point(s, creek(s) - 0.38), point(e, creek(e) - 0.38), point(e, creek(e) + 0.38), point(s, creek(s) + 0.38)], 0.085, pick(MUD));
      for (const k of [-1, 1]) {
        const w = () => 0.75 + rnd() * 0.75;
        flat([point(s + 0.06, creek(s) + k * 0.42), point(e - 0.06, creek(e) + k * 0.42), point(e - rnd() * 0.35, creek(e) + k * w()), point(s + rnd() * 0.35, creek(s) + k * w())], 0.07, pick(CRAZY));
      }
    }

    // ---------- gravel court west of the walk ----------
    const CX = 200.8, CZ = 123.2, RX = 4.3, RZ = 6.4;
    const oval = (t, k = 1) => [CX + Math.cos(t) * RX * k, CZ + Math.sin(t) * RZ * k];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2, b = ((i + 1) / 20) * Math.PI * 2;
      flat([[CX, CZ], oval(a, 0.55), oval(b, 0.55)], 0.075, pick(GRAVEL));
      flat([oval(a, 0.55), oval(a), oval(b), oval(b, 0.55)], 0.075, pick(GRAVEL));
    }
    flat([[204.3, 119.8], [207, 119.5], [206.6, 126.4], [204.3, 126.6]], 0.065, GRAVEL[0]);
    clear.push([[195.5, 115.5], [206, 115.5], [206, 131], [195.5, 131]]);

    /** A sawn mudstone block: a jittered box, broad on top. */
    const boulder = (x, z, w, h, d, rot, solid = true) => {
      const y = ground(x, z), c = Math.cos(rot), s = Math.sin(rot), col = pick(ROCK);
      const corner = (i, j, t) => {
        const jx = 0.86 + rnd() * 0.28, u = i * w / 2 * jx * (t ? 0.88 : 1), v = j * d / 2 * jx * (t ? 0.88 : 1);
        return V(x + u * c + v * s, y + (t ? h * (0.85 + rnd() * 0.3) : -0.2), z - u * s + v * c);
      };
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], lo = q.map(([i, j]) => corner(i, j, false)), hi = q.map(([i, j]) => corner(i, j, true));
      kit.quad(hi[0], hi[1], hi[2], hi[3], col, SURF.stone, up);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, n = V((q[i][0] + q[j][0]) / 2, 0, (q[i][1] + q[j][1]) / 2).applyAxisAngle(up, rot);
        kit.quad(lo[i], lo[j], hi[j], hi[i], col, SURF.stone, n);
      }
      if (solid && h > 0.35) { const r = Math.max(w, d) * 0.38; colliders.push({ r: [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], top: y + h }); }
    };
    // seat blocks round the court, open towards the walk
    for (const [deg, w, h] of [[38, 1.3, 0.55], [62, 1.9, 0.45], [96, 1.6, 0.5], [122, 1.1, 0.75], [146, 2.1, 0.45],
      [214, 1.8, 0.5], [240, 1.2, 0.8], [265, 2.0, 0.45], [292, 1.5, 0.55], [320, 1.2, 0.5]]) {
      const t = deg * Math.PI / 180, [x, z] = oval(t, 1.02);
      boulder(x, z, w, h, 0.75 + rnd() * 0.25, Math.atan2(-Math.cos(t) * RZ, -Math.sin(t) * RX));
    }
    // the row of leaning sawn slabs on the west side
    for (let i = 0; i < 7; i++) {
      const z = 121 + i * 0.68, x = CX - RX * Math.sqrt(Math.max(0, 1 - ((z - CZ) / RZ) ** 2)) - 0.15, y = ground(x, z);
      const a = V(x - 0.55, y - 0.1, z - 0.2), b = V(x + 0.6, y - 0.1, z - 0.2), h = V(0.05, 0.7 + rnd() * 0.15, 0.42), t = V(0, 0, 0.2), col = pick(ROCK);
      const p = [a, b, b.clone().add(h), a.clone().add(h)], r = p.map((v) => v.clone().add(t));
      kit.quad(p[0], p[1], p[2], p[3], col, 0, V(0, 0.5, -0.85)); kit.quad(r[0], r[1], r[2], r[3], col, 0, V(0, -0.5, 0.85));
      kit.quad(p[3], p[2], r[2], r[3], col, 0, V(0, 0.9, 0.4)); kit.quad(p[1], r[1], r[2], p[2], col, 0, V(1, 0, 0)); kit.quad(p[0], p[3], r[3], r[0], col, 0, V(-1, 0, 0));
    }
    colliders.push({ r: [[196.2, 120.6], [197.6, 120.6], [197.6, 125.6], [196.2, 125.6]], top: ground(197, 123) + 0.8 });
    // wire café tables and chairs
    const table = (x, z) => {
      const y = ground(x, z) + 0.07;
      kit.cylinder(x, y + 0.72, z, 0.42, 0.035, WIRE, { seg: 10 });
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        kit.beam([x + c * 0.3, y, z + s * 0.3], [x + c * 0.07, y + 0.45, z + s * 0.07], 0.018, WIRE);
        kit.beam([x + c * 0.07, y + 0.45, z + s * 0.07], [x + c * 0.26, y + 0.73, z + s * 0.26], 0.018, WIRE);
      }
      colliders.push({ r: [[x - 0.35, z - 0.35], [x + 0.35, z - 0.35], [x + 0.35, z + 0.35], [x - 0.35, z + 0.35]], top: y + 0.75 });
    };
    const chair = (x, z, t) => {
      const y = ground(x, z) + 0.07, c = Math.cos(t), s = Math.sin(t), p = (u, v, h) => [x + c * u - s * v, y + h, z + s * u + c * v];
      for (const v of [-0.22, -0.07, 0.07, 0.22]) { kit.beam(p(-0.22, v, 0.45), p(0.22, v, 0.45), 0.025, WIRE); }
      for (const h of [0.62, 0.72, 0.82]) kit.beam(p(-0.26, -0.22, h), p(-0.26, 0.22, h), 0.022, WIRE);
      for (const v of [-0.23, 0.23]) { kit.beam(p(-0.28, v, 0), p(-0.22, v, 0.84), 0.028, WIRE); kit.beam(p(0.24, v, 0), p(0.2, v, 0.46), 0.028, WIRE); kit.beam(p(-0.23, v, 0.45), p(0.22, v, 0.45), 0.028, WIRE); }
    };
    table(199.6, 120.6); chair(198.7, 120.4, 0.2); chair(200.4, 121.3, 3.8);
    table(202, 126.2); chair(201.2, 126.8, -0.6); chair(202.9, 125.9, 3.0);

    // ---------- two shallow ponds at the Grattan Street end of the creek ----------
    for (const [x, z, rx, rz] of [[200.2, 141.5, 2.6, 2.0], [201.6, 148.3, 1.8, 2.3]]) {
      const rim = Array.from({ length: 12 }, (_, i) => [x + Math.cos((i / 12) * Math.PI * 2) * rx, z + Math.sin((i / 12) * Math.PI * 2) * rz]);
      const y = Math.min(...rim.map((p) => ground(...p))) + 0.14;
      for (let i = 0; i < 12; i++) kit.tri(V(x, y, z), V(rim[i][0], y, rim[i][1]), V(rim[(i + 1) % 12][0], y, rim[(i + 1) % 12][1]), P.water, SURF.glass, up);
      rim.forEach(([px, pz], i) => boulder(px, pz, 1.0 + rnd() * 0.4, 0.22 + rnd() * 0.16, 0.55, -(i / 12) * Math.PI * 2 - Math.PI / 2, false));
      colliders.push({ r: rim, top: y + 0.6 });
    }

    // ---------- the old peppercorn: a broad gnarled trunk and curtains of weeping leaves ----------
    {
      const x = 198.6, z = 132.6, y = ground(x, z), BARK = 0x4d3a2e;
      kit.cylinder(x, y - 0.3, z, 0.8, 2.9, BARK, { seg: 9, rTop: 0.55 });
      kit.cylinder(x + 0.35, y - 0.3, z - 0.3, 0.45, 2.0, BARK, { seg: 6, rTop: 0.25 });
      const limbs = [[-2.2, 5.6, -2.6], [3.2, 6.4, -1.2], [1.0, 6.8, 2.8], [-0.6, 7.4, 0.2]];
      for (const [dx, h, dz] of limbs) {
        kit.beam([x, y + 2.3, z], [x + dx * 0.55, y + h * 0.75, z + dz * 0.55], 0.45, BARK);
        kit.beam([x + dx * 0.55, y + h * 0.75, z + dz * 0.55], [x + dx * 1.4, y + h, z + dz * 1.4], 0.24, BARK);
      }
      for (let i = 0; i < 26; i++) {                               // crown clumps
        const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 26) * 6.2;
        const g = new THREE.IcosahedronGeometry(0.85 + rnd() * 0.5, 0);
        g.scale(1.25, 0.55, 1.25); g.translate(x + 0.8 + Math.cos(a) * r, y + 8.4 - r * 0.33 + rnd() * 0.6, z + Math.sin(a) * r);
        kit.add(g, pick([0x7d8a42, 0x8f9a4c, 0x6f7f3c]));
      }
      for (let i = 0; i < 520; i++) {                              // hanging strands
        const a = rnd() * 6.283, r = 1.2 + Math.sqrt(rnd()) * 5.6, px = x + 0.8 + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        const top = y + 8.2 - r * 0.33 + rnd() * 0.5, len = 0.9 + rnd() * (1 + r * 0.3), w = 0.07 + rnd() * 0.05;
        const tx = -Math.sin(a) * w, tz = Math.cos(a) * w, n = V(Math.cos(a), 0.5, Math.sin(a)).normalize();
        both(V(px - tx, top, pz - tz), V(px + tx, top, pz + tz), V(px + (rnd() - 0.5) * 0.3, Math.max(y + 2.6, top - len), pz + (rnd() - 0.5) * 0.3), pick([0x8c9848, 0x9da554, 0x788a3e]), n);
      }
      colliders.push({ r: [[x - 0.7, z - 0.7], [x + 0.8, z - 0.7], [x + 0.8, z + 0.7], [x - 0.7, z + 0.7]], top: y + 4 });
      clear.push([[x - 3, z - 3], [x + 3, z - 3], [x + 3, z + 3], [x - 3, z + 3]]);
    }

    // ---------- planting ----------
    const blades = (x, z, h, w, col, count, spread) => {
      const y = ground(x, z) + 0.05;
      for (let i = 0; i < count; i++) {
        const t = (i / count) * 6.283 + rnd(), dx = Math.cos(t), dz = Math.sin(t), reach = spread * (0.5 + rnd() * 0.7), n = V(dx * 0.35, 0.9, dz * 0.35).normalize();
        both(V(x - dz * w, y, z + dx * w), V(x + dz * w, y, z - dx * w), V(x + dx * reach, y + h * (0.55 + rnd() * 0.55), z + dz * reach), col, n);
      }
    };
    const mound = (x, z, r, col) => { const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, 0.55, 1); g.translate(x, ground(x, z) + r * 0.2, z); kit.add(g, col); };
    const wallX = (z) => 194.6 - (z - 107) * 0.1333;              // the east face of Mechanical Engineering
    const inCourt = (x, z) => ((x - CX) / (RX + 0.7)) ** 2 + ((z - CZ) / (RZ + 0.7)) ** 2 < 1;
    const taken = (x, z) => inCourt(x, z) || ((x - 200.2) / 3.2) ** 2 + ((z - 141.5) / 2.6) ** 2 < 1 || ((x - 201.6) / 2.4) ** 2 + ((z - 148.3) / 2.9) ** 2 < 1
      || Math.hypot(x - 198.6, z - 132.6) < 1.4;
    const walkX = (z) => { let i = 0; while (i < WALK.length - 2 && z > WALK[i + 1][1]) i++; const [ax, az] = WALK[i], [bx, bz] = WALK[i + 1]; return ax + (bx - ax) * (z - az) / (bz - az); };
    const bed = (z0, z1, x0, x1, step) => {
      for (let z = z0; z < z1; z += step) for (let x = x0(z); x < x1(z); x += step) {
        const px = x + (rnd() - 0.5) * step * 0.7, pz = z + (rnd() - 0.5) * step * 0.7;
        if (taken(px, pz)) continue;
        const q = rnd();
        if (q < 0.34) blades(px, pz, 0.75, 0.09, pick(LEAF), 7, 0.45);            // lilies and lomandra
        else if (q < 0.5) blades(px, pz, 0.55, 0.22, pick([0x5f8436, 0x719540]), 6, 0.75);   // bird's nest ferns
        else if (q < 0.9) mound(px, pz, 0.45 + rnd() * 0.4, pick(LEAF));
        else blades(px, pz, 1.0, 0.04, 0xa8a45a, 8, 0.5);
      }
    };
    bed(108.5, 153.5, (z) => wallX(z) + 0.9, (z) => walkX(z) - 3.0, 1.35);
    bed(96, 108.5, () => 199.8, (z) => walkX(z) - 3.0, 1.35);
    bed(105, 112, () => 227.8, () => 229.6, 1.3);
    bed(119.5, 128, () => 227.6, () => 228.8, 1.3);
    // tree ferns
    for (const [x, z, h] of [[196.3, 116, 2.4], [195.4, 128.5, 2.9], [204, 134.2, 2.2], [196.8, 145.5, 2.6], [202.8, 112.5, 1.9]]) {
      const y = ground(x, z);
      kit.cylinder(x, y - 0.1, z, 0.16, h, 0x4a362a, { seg: 6 });
      for (let i = 0; i < 9; i++) {
        const t = i * 0.698, c = Math.cos(t), s = Math.sin(t), a = V(x, y + h - 0.1, z), m = V(x + c * 0.9, y + h + 0.35, z + s * 0.9), tip = V(x + c * 1.8, y + h - 0.35, z + s * 1.8);
        const l = V(-s * 0.3, 0, c * 0.3), n = V(c * 0.3, 0.9, s * 0.3).normalize(), col = pick([0x5c8434, 0x6d9440]);
        both(a, m.clone().add(l), m.clone().sub(l), col, n); both(m.clone().add(l), m.clone().sub(l), tip, col, n);
      }
    }
    // slim multi-stemmed trees
    for (const [x, z] of [[196.2, 111.5], [194.8, 119], [195.2, 135.8], [193.9, 141], [203.4, 137.5], [197.2, 150.2], [204, 152], [203.3, 108], [193.6, 148], [204.6, 143.6]]) {
      const y = ground(x, z);
      for (let k = 0; k < 2; k++) {
        const tx = x + (rnd() - 0.5) * 1.4, tz = z + (rnd() - 0.5) * 1.4, h = 4.2 + rnd() * 2;
        kit.beam([x + (k - 0.5) * 0.2, y - 0.1, z], [tx, y + h, tz], 0.11, 0x7a6250);
        for (let i = 0; i < 3; i++) {
          const g = new THREE.IcosahedronGeometry(0.55 + rnd() * 0.35, 0);
          g.translate(tx + (rnd() - 0.5) * 1.3, y + h + (rnd() - 0.3) * 0.9, tz + (rnd() - 0.5) * 1.3);
          kit.add(g, pick([0x6f7a38, 0x8d8a3c, 0xb0933a]));
        }
      }
    }
    // ---------- timber paling screens ----------
    const screen = (a, b, h) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.22), rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      for (let i = 0; i <= n; i++) {
        const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n;
        kit.box(x, ground(x, z) - 0.1, z, 0.12, h + 0.1 + rnd() * 0.06, 0.05, pick(TIMBER), { rot });
      }
      const nx = -(b[1] - a[1]) / L * 0.1, nz = (b[0] - a[0]) / L * 0.1;
      colliders.push({ r: [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], top: ground(...a) + h });
    };
    screen([wallX(113) + 0.55, 113], [wallX(131) + 0.55, 131], 1.7);
    screen([193, 151.6], [200.6, 152.8], 1.6);

    // ---------- Gate 8: red brick piers with stone bands, open iron leaves ----------
    const BRICK = P.redBrick, STONE = 0xc9bda3, IRON = 0x26262a;
    const pier = (x, z, h, w) => {
      const y = ground(x, z);
      kit.box(x, y - 0.3, z, w, h + 0.3, w, BRICK, { surf: SURF.brick });
      for (const t of [0.5, h * 0.55, h * 0.72, h - 0.25]) kit.box(x, y + t, z, w + 0.08, 0.18, w + 0.08, STONE, { surf: SURF.stone });
      kit.box(x, y + h, z, w + 0.24, 0.2, w + 0.24, STONE, { surf: SURF.stone });
      kit.cone(x, y + h + 0.2, z, w * 0.55, 0.7, STONE, { seg: 4, rot: Math.PI / 4 });
      colliders.push({ r: [[x - w / 2, z - w / 2], [x + w / 2, z - w / 2], [x + w / 2, z + w / 2], [x - w / 2, z + w / 2]], top: y + h + 1 });
    };
    pier(202.5, 156.6, 2.9, 0.75); pier(205.4, 156.8, 3.7, 0.95); pier(208.65, 156.85, 3.7, 0.95);
    for (const [hx, k] of [[205.95, 1], [208.1, -1]]) {          // leaves swung open towards the garden
      const end = [hx + k * 0.35, 155.0], y0 = ground(hx, 156.6), y1 = ground(...end);
      for (let i = 0; i <= 8; i++) {
        const t = i / 8, x = hx + (end[0] - hx) * t, z = 156.6 + (end[1] - 156.6) * t, y = y0 + (y1 - y0) * t, h = 2.3 + Math.sin(t * Math.PI / 2) * 0.5;
        kit.box(x, y + 0.1, z, 0.04, h, 0.04, IRON);
      }
      for (const h of [0.25, 1.2, 2.25]) kit.beam([hx, y0 + h, 156.6], [end[0], y1 + h, end[1]], 0.06, IRON);
    }
    return { colliders, clear };
  },
};
