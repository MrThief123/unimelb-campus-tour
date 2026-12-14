// The raised lawn on Tin Alley between the Beaurepaire pool and the Nona Lee Sports Centre: tan brick retaining wall
// with a brick coping, the ramp up beside the pool, brick footpath and kerb, the coffee van and its crates, and the
// trees. Reference: Google Street View at 103 Tin Alley (Oct 2017) looking north-north-east from the footpath.
// No building is replaced; the neighbours belong to beaurepaire.js and nona-lee.js.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const WALL = 0xbd9560, COPING = 0xa87f52, KERB = 0x6f6a6c, GUTTER = 0x57535a, MULCH = 0x664633;
const PAVER = [0xa8917c, 0x9d8774, 0xb29a82, 0x978273, 0xab9078], GRASS = [0x8b8a3e, 0x87873c, 0x908d40];
const DECK = [0x88827c, 0x7a7570], IRON = 0x2e2a2b, BARK = 0x4f3a2c, WHITE = 0xece4d4, TIMBER = 0x6b442b;

const LIFT = 0.75;                      // lawn above the footpath
const ZF = -275.5;                      // centre line of the front wall
const ZT = -287;                        // head of the ramp
const Z0 = -289, Z1 = -297;             // the lawn runs back down to natural ground toward the oval
const XL = 122.75, XM = 124.9;          // centre lines of the ramp's outer kerb wall and of the planter's west wall
const eastWall = (z) => 139.38 + 2.36 * (-270.81 - z) / 24.14;            // Nona Lee's west face
const clamp = (t) => Math.max(0, Math.min(1, t));
// The lawn keeps nearly the level of the wall that holds it, although the natural ground falls away northward.
// `g` is the unpatched ground.
const raised = (g, x, z) => g(x, ZF) + LIFT - 0.018 * Math.max(0, ZF - z);
const lawnY = (g, x, z) => g(x, z) + Math.max(0, raised(g, x, z) - g(x, z)) * clamp((z - Z1) / (Z0 - Z1));
const rampY = (g, x, z) => {
  const t = clamp((ZF - z) / (ZF - ZT));
  return g(x, ZF) * (1 - t) + raised(g, x, ZT) * t;
};
const roadEdge = (x) => (x < 129.13 ? -266.95 - (129.13 - x) * 0.0892 : -266.95 + (x - 129.13) * 0.1412) - 2.3;
const rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export default {
  id: 'tin-alley', name: 'Tin Alley lawn',
  replaces: [],

  terrain({ ground }) {
    return [
      { ring: [[XL + 0.15, ZF - 0.15], [XM, ZF - 0.15], [XM, ZT], [XL + 0.15, ZT]], y: (x, z) => rampY(ground, x, z) },
      { ring: [[XM + 0.15, ZF - 0.15], [eastWall(ZF), ZF - 0.15], [eastWall(Z1), Z1], [XL + 0.15, Z1], [XL + 0.15, ZT], [XM + 0.15, ZT]],
        y: (x, z) => lawnY(ground, x, z) },
    ];
  },

  build({ kit, world, ground }) {
    const base = world.baseGround || ground, colliders = [];
    const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
    const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

    /** A sheet draped on the ground between two x-limits (each a number or a function of z), in pieces ~`dx` x `dz`. */
    const drape = (xa, xb, za, zb, lift, colours, dx = 1.6, dz = 1, stagger = 0) => {
      const nz = Math.max(1, Math.ceil((zb - za) / dz));
      for (let j = 0; j < nz; j++) {
        const z0 = za + ((zb - za) * j) / nz, z1 = za + ((zb - za) * (j + 1)) / nz;
        const l = typeof xa === 'function' ? xa((z0 + z1) / 2) : xa, r = typeof xb === 'function' ? xb((z0 + z1) / 2) : xb;
        const cuts = [l];
        for (let x = l + dx * (stagger ? 0.3 + 0.7 * rnd(j, 3) : 1); x < r - 0.15; x += dx) cuts.push(x);
        cuts.push(r);
        for (let i = 0; i + 1 < cuts.length; i++) {
          const p = (x, z) => V(x, ground(x, z) + lift, z), a = cuts[i], c = cuts[i + 1];
          kit.quad(p(a, z0), p(c, z0), p(c, z1), p(a, z1), colours[(rnd(i + 1, j + 7) * colours.length) | 0], SURF.plain, UP);
        }
      }
    };

    /** Low brick wall from a to b, `w` thick; `top(x,z)` gives its height, and it has a brick-on-edge coping. */
    const wall = (a, b, w, top, cope = true) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 1.5));
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      const at = (s, o) => [a[0] + ux * s - uz * o, a[1] + uz * s + ux * o];
      const slab = (s0, s1, half, lo, hi, colour, surf) => {
        const c = [at(s0, -half), at(s1, -half), at(s1, half), at(s0, half)];
        const B = c.map(([x, z]) => V(x, lo(x, z), z)), T = c.map(([x, z]) => V(x, hi(x, z), z));
        const normals = [V(uz, 0, -ux), V(ux, 0, uz), V(-uz, 0, ux), V(-ux, 0, -uz)];
        for (let i = 0; i < 4; i++) kit.quad(B[i], B[(i + 1) % 4], T[(i + 1) % 4], T[i], colour, surf, normals[i]);
        kit.quad(T[0], T[1], T[2], T[3], colour, surf, UP);
      };
      for (let i = 0; i < n; i++) {
        const s0 = (L * i) / n, s1 = (L * (i + 1)) / n;
        slab(s0, s1, w / 2, (x, z) => base(x, z) - 0.4, (x, z) => top(x, z) - (cope ? 0.11 : 0), WALL, SURF.brick);
        // coping laid in separate headers so the joints read
        if (cope) for (let s = s0; s < s1 - 0.01; s += (s1 - s0) / 4) {
          slab(s + 0.012, s + (s1 - s0) / 4 - 0.012, w / 2 + 0.035, (x, z) => top(x, z) - 0.11, top, COPING, SURF.plain);
        }
      }
      return [at(0, -w / 2), at(L, -w / 2), at(L, w / 2), at(0, w / 2)];
    };
    const solid = (ring, top) => colliders.push({ r: ring, top });

    // ---------- walls ----------
    const xe = eastWall(ZF);
    const front = (x) => base(x, ZF) + LIFT + 0.14;
    solid(wall([XM - 0.25, ZF], [xe - 0.02, ZF], 0.54, front), front(xe));
    // planter's west wall, beside the ramp
    solid(wall([XM, ZF - 0.27], [XM, ZT], 0.48, (x, z) => raised(base, x, z) + 0.14), raised(base, XM, ZF) + 0.14);
    // outer kerb of the ramp, which carries on as the lawn's west retaining wall
    const westTop = (x, z) => (z > ZT ? rampY(base, x, z) : lawnY(base, x, z)) + 0.24;
    solid(wall([XL, ZF + 0.25], [XL, ZT], 0.46, westTop), westTop(XL, ZF));
    wall([XL, ZT], [XL, Z1], 0.46, westTop);
    solid(rect(XL - 0.23, Z1 + 2, XL + 0.23, ZT), westTop(XL, ZT));

    // handrail on posts along the outer kerb
    const rail = (z) => V(XL, westTop(XL, z) + 0.72, z);
    for (let z = ZF - 0.3; z > ZT + 0.3; z -= 2.2) kit.beam([XL, westTop(XL, z) - 0.05, z], rail(z).toArray(), 0.055, IRON);
    const rz = [ZF + 0.55, ZF - 3, ZF - 6, ZF - 9, ZT + 0.2];
    for (let i = 0; i + 1 < rz.length; i++) kit.beam(rail(rz[i]).toArray(), rail(rz[i + 1]).toArray(), 0.09, IRON);

    // ---------- ground surfaces ----------
    drape(XL + 0.22, XM - 0.23, ZT, ZF + 0.05, 0.045, DECK, 4, 0.3);                       // ramp
    drape(XM + 0.23, (z) => eastWall(z) - 0.03, ZT, ZF - 0.27, 0.045, GRASS);              // lawn behind the wall
    drape(XL + 0.23, (z) => eastWall(z) - 0.03, Z1, ZT, 0.05, GRASS);
    drape(XL + 0.23, 141.6, -299.5, Z1, 0.045, GRASS);
    drape(118.9, XL - 0.2, -281.6, ZF - 0.1, 0.045, GRASS);                                // lawn left of the ramp
    drape(118.2, XL - 0.2, -288, -281.6, 0.05, [MULCH]);
    for (let i = 0; i < 80; i++) {                                                         // fallen leaves on the lawn
      const x = XM + 0.5 + rnd(i, 1) * 13.6, z = -293 + rnd(i, 2) * 17;
      if (x < eastWall(z) - 0.4) kit.box(x, ground(x, z) + 0.055, z, 0.13, 0.008, 0.09, [0xc9822f, 0xb4521f, 0xd9a63a, 0x8f3a22][i % 4], { rot: rnd(i, 4) * 3 });
    }

    // brick footpath in stretcher courses, from the kerb back to the wall
    for (let x0 = 118.6; x0 < 139.3; x0 += 1.3) {
      const x1 = Math.min(x0 + 1.3, 139.45), mid = (x0 + x1) / 2, z0 = ZF + (mid < XL - 0.2 || (mid > XL && mid < XM) ? 0.05 : 0.26);
      drape(x0, x1, z0, roadEdge(mid) - 0.3, 0.05, PAVER, 0.46, 0.23, 1);
    }
    // bluestone kerb and gutter along Tin Alley
    for (let x = 118.6; x < 139.4; x += 1.3) {
      const x1 = Math.min(x + 1.3, 139.45), p = (px, o, y) => V(px, ground(px, roadEdge(px) + o) + y, roadEdge(px) + o);
      const g = [KERB, 0x797476][Math.round(x / 1.3) % 2];
      kit.quad(p(x + 0.015, -0.3, 0.09), p(x1, -0.3, 0.09), p(x1, 0.05, 0.09), p(x + 0.015, 0.05, 0.09), g, SURF.plain, UP);
      kit.quad(p(x + 0.015, 0.05, -0.05), p(x1, 0.05, -0.05), p(x1, 0.05, 0.09), p(x + 0.015, 0.05, 0.09), g, SURF.plain, V(0, 0, 1));
      kit.quad(p(x, 0.05, 0.05), p(x1, 0.05, 0.05), p(x1, 0.45, 0.05), p(x, 0.45, 0.05), GUTTER, SURF.plain, UP);
    }

    // ---------- trees ----------
    const blob = (x, y, z, r, colour, squash = 0.8, detail = 1) => {
      const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = V(0, 0, 0), n = [];
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).normalize(); n.push(v.x, v.y * 0.8 + 0.25, v.z);
        const j = 0.72 + 0.55 * Math.abs(Math.sin(v.x * 7.1 + v.y * 11.3 + v.z * 5.7 + x));
        p.setXYZ(i, x + p.getX(i) * j, y + p.getY(i) * j * squash, z + p.getZ(i) * j);
      }
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      kit.add(g, colour, SURF.plain); g.dispose();
    };
    /** Trunk, limbs and a crown of small clumps filling an ellipsoid of radius `rx`, half-height `ry`, centre `cy`. */
    const tree = (x, z, cy, rx, ry, colours, { n = 34, trunk = 0.2, lean = 0, seed = x } = {}) => {
      const y = ground(x, z);
      kit.cylinder(x, y - 0.2, z, trunk, cy * 0.75 + 0.2, BARK, { seg: 7, rTop: trunk * 0.55 });
      for (let i = 0; i < n; i++) {
        const t = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, s = Math.sqrt(1 - t * t), k = 0.45 + 0.5 * rnd(i, seed);
        const p = [x + lean + Math.cos(a) * s * rx * k, y + cy + t * ry * 0.85, z + Math.sin(a) * s * rx * k];
        blob(p[0], p[1], p[2], rx * (0.29 + 0.14 * rnd(seed, i)), colours[(rnd(i, seed + 2) * colours.length) | 0]);
        if (i % 6 === 2) kit.beam([x, y + cy * 0.55, z], p, 0.09, BARK);
      }
      solid(rect(x - trunk, z - trunk, x + trunk, z + trunk), y + 3);
    };
    const EVERGREEN = [0x55602f, 0x626b33, 0x49552c, 0x6e7036], GOLD = [0xc9a23c, 0xd8a12f, 0xb3a042, 0xc78a28];
    tree(126.4, -277.9, 4.9, 3.1, 3.2, EVERGREEN, { n: 30, trunk: 0.22, lean: -0.3 });      // the big dark tree by the ramp
    tree(138.3, -277.6, 5.6, 3.0, 2.6, GOLD, { n: 22, trunk: 0.24, lean: -0.6 });          // overhanging from the right
    tree(138.6, -284.5, 4.9, 2.2, 3.1, EVERGREEN, { n: 16, lean: -0.4 });
    tree(139.6, -292, 5.1, 2.3, 3.2, EVERGREEN, { n: 16, lean: -0.5 });
    // young tree in a cut-out of the paving
    {
      const x = 133.5, z = -274.3, y = ground(x, z);
      drape(x - 1, x + 1, z - 0.6, z + 0.65, 0.065, [MULCH], 1, 0.65);
      kit.cylinder(x, y - 0.1, z, 0.055, 3.5, BARK, { seg: 5, rTop: 0.02 });
      kit.cylinder(x - 0.3, y - 0.1, z + 0.05, 0.035, 1.3, TIMBER, { seg: 5 });
      for (let i = 0; i < 40; i++) {
        const t = i / 40, a = i * 2.39996, r = (1 - t * 0.6) * (0.3 + 0.85 * rnd(i, 5));
        const p = [x + Math.cos(a) * r, y + 1.3 + t * 2.5, z + Math.sin(a) * r * 0.7];
        blob(p[0], p[1], p[2], 0.13 + 0.08 * rnd(i, 9), [0xc9b13c, 0xa9a845, 0xe0b344][i % 3], 0.6, 0);
        if (i % 3 === 0) kit.beam([x, y + 1.0 + t * 2.2, z], p, 0.025, BARK);
      }
      solid(rect(x - 0.12, z - 0.12, x + 0.12, z + 0.12), y + 3);
    }

    // ---------- coffee van ----------
    // stroke capitals on a unit box; P(u,v) maps lettering coordinates to a point
    const GLYPH = {
      C: [[1, .85, .7, 1, .25, 1, 0, .75, 0, .25, .25, 0, .7, 0, 1, .15]],
      O: [[.25, 0, 0, .25, 0, .75, .25, 1, .75, 1, 1, .75, 1, .25, .75, 0, .25, 0]],
      F: [[0, 0, 0, 1, 1, 1], [0, .52, .75, .52]],
      E: [[1, 1, 0, 1, 0, 0, 1, 0], [0, .52, .75, .52]],
    };
    const coffee = (cx, y, z, h, colour, t) => {
      const w = h * 0.62, gap = h * 0.22;
      let u = cx - (6 * w + 5 * gap) / 2;
      for (const ch of 'COFFEE') {
        for (const s of GLYPH[ch]) for (let i = 0; i + 3 < s.length; i += 2) kit.beam([u + s[i] * w, y + s[i + 1] * h, z], [u + s[i + 2] * w, y + s[i + 3] * h, z], t, colour);
        u += w + gap;
      }
    };
    {
      const x = 133.4, z = -289.3, y = ground(x, z), PINK = 0xd99a96, CREAM = 0xe9dcc4;
      kit.box(x, y + 0.42, z, 3.4, 1.85, 1.9, PINK);
      kit.box(x, y + 2.27, z, 3.55, 0.42, 2.02, CREAM);
      kit.box(x, y + 2.69, z, 3.2, 0.12, 1.75, PINK);
      kit.box(x, y + 1.3, z + 0.96, 2.5, 0.85, 0.04, 0x332b2e, { surf: SURF.glass });        // serving hatch
      kit.box(x, y + 1.24, z + 1.08, 2.7, 0.07, 0.3, TIMBER);
      for (const [dx, c] of [[-0.7, 0xc9a23c], [-0.25, WHITE], [0.35, 0x6f9c86], [0.8, WHITE]]) kit.box(x + dx, y + 1.31, z + 1.08, 0.14, 0.24, 0.14, c);
      kit.beam([x - 1.3, y + 2.2, z + 1.35], [x + 1.3, y + 2.2, z + 1.35], 0.05, IRON);
      kit.box(x, y + 2.2, z + 1.18, 2.7, 0.05, 0.42, CREAM);                                 // hatch flap
      coffee(x, y + 2.36, z + 1.03, 0.26, 0x6b2f35, 0.045);
      kit.box(x + 0.85, y + 0.72, z + 0.96, 0.95, 0.1, 0.02, 0x6b2f35);
      for (const s of [-1, 1]) for (const [dz, r] of [[0.97, 0.33], [1.0, 0.13]]) {
        kit.add(new THREE.CylinderGeometry(r, r, 0.14, 10), r > 0.2 ? 0x231f20 : 0xb8b4ae, 0,
          new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x + s * 1.05, y + 0.36, z + dz * s * (s > 0 ? 1 : 1)));
      }
      kit.beam([x - 1.7, y + 0.55, z], [x - 2.45, y + 0.35, z], 0.09, IRON);
      kit.box(x - 2.45, y, z, 0.1, 0.38, 0.1, IRON);
      solid(rect(x - 2.5, z - 1.05, x + 1.8, z + 1.2), y + 2.8);
    }

    // ---------- chalkboard sign ----------
    {
      const x = 128.5, z = -276.55, y = ground(x, z);
      kit.box(x, y + 0.1, z, 0.95, 1.32, 0.06, TIMBER);
      kit.box(x, y + 0.14, z + 0.035, 0.87, 1.24, 0.02, 0x262325);
      for (const s of [-0.43, 0.43]) kit.beam([x + s, y, z - 0.35], [x + s, y + 1.3, z - 0.05], 0.05, TIMBER);
      coffee(x, y + 1.14, z + 0.055, 0.15, WHITE, 0.022);
      [WHITE, 0xe07a9a, WHITE, 0xe07a9a, 0xe07a9a, WHITE, 0x8fb4c9].forEach((c, i) => {
        for (let u = -0.36, k = 0; u < 0.3; k++) {
          const w = 0.07 + 0.16 * rnd(i, k);
          kit.box(x + u + Math.min(w, 0.36 - u) / 2, y + 1.0 - i * 0.12, z + 0.05, Math.min(w, 0.36 - u), i % 3 ? 0.028 : 0.045, 0.006, c);
          u += w + 0.05;
        }
      });
      solid(rect(x - 0.48, z - 0.3, x + 0.48, z + 0.08), y + 1.4);
    }

    // ---------- milk-crate seats and tables ----------
    const crate = (x, z, rot, colour) => {
      const y = ground(x, z) + 0.04, c = Math.cos(rot), s = Math.sin(rot);
      const at = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c];
      for (const u of [-0.17, 0.17]) for (const w of [-0.17, 0.17]) kit.beam(at(u, 0, w), at(u, 0.33, w), 0.045, colour);
      for (const v of [0.025, 0.17, 0.31]) {
        for (const w of [-0.17, 0.17]) kit.beam(at(-0.17, v, w), at(0.17, v, w), 0.035, colour);
        for (const u of [-0.17, 0.17]) kit.beam(at(u, v, -0.17), at(u, v, 0.17), 0.035, colour);
      }
      kit.box(x, y + 0.31, z, 0.34, 0.03, 0.34, colour, { rot });
    };
    [[129.9, -278.4], [130.6, -278.1], [130.3, -279.3], [131.1, -279], [132.4, -281.6], [133.2, -281.2], [133.8, -282], [134.6, -281.4],
      [135.9, -280.2], [136.5, -279.7], [136.8, -280.7], [137.4, -280]].forEach(([x, z], i) => crate(x, z, rnd(i, 8) * 1.6, [0x2f4a3a, 0x2b2b2f, 0x2f4a3a, 0x34445e][i % 4]));
    {                                                                                       // flowers on a crate table
      const x = 133.2, z = -281.2, y = ground(x, z) + 0.37;
      kit.cylinder(x, y, z, 0.06, 0.16, 0x7aa0a8, { seg: 6 });
      for (let i = 0; i < 5; i++) kit.box(x + Math.cos(i * 1.3) * 0.08, y + 0.2 + 0.03 * (i % 3), z + Math.sin(i * 1.3) * 0.08, 0.09, 0.09, 0.09, i % 2 ? 0xb23a22 : 0x6c7348);
    }

    // ---------- blue information sign ----------
    {
      const x = 120.6, z = -275.9, y = ground(x, z);
      kit.box(x, y - 0.2, z - 0.06, 0.1, 2.1, 0.08, 0x8f9296);
      kit.box(x, y + 1.3, z, 0.72, 0.68, 0.05, 0x24386b);
      kit.box(x, y + 0.74, z, 0.72, 0.54, 0.05, WHITE);
      kit.box(x - 0.16, y + 1.74, z + 0.03, 0.26, 0.17, 0.008, WHITE);
      for (const [dy, w, c] of [[1.6, 0.5, WHITE], [1.51, 0.4, WHITE], [1.17, 0.54, IRON], [1.07, 0.56, IRON], [0.97, 0.5, IRON], [0.87, 0.55, IRON]]) {
        kit.box(x - 0.29 + w / 2, y + dy, z + 0.03, w, 0.028, 0.008, c);
      }
      solid(rect(x - 0.36, z - 0.12, x + 0.36, z + 0.06), y + 2);
    }

    // ---------- bins, the box by the wall and the air-conditioner ----------
    for (const [x, lid] of [[138.3, 0x9c2f20], [139.15, 0x2b2b2f]]) {
      const z = ZF + 0.68, y = ground(x, z);
      kit.box(x, y + 0.08, z, 0.62, 0.95, 0.66, 0x34463a);
      kit.box(x, y + 1.03, z + 0.02, 0.68, 0.1, 0.74, lid);
      for (const s of [-0.24, 0.24]) kit.box(x + s, y, z - 0.26, 0.08, 0.2, 0.2, IRON);
      solid(rect(x - 0.34, z - 0.37, x + 0.34, z + 0.39), y + 1.2);
    }
    {
      const x = 138.7, z = -276.5, y = ground(x, z);
      kit.box(x, y, z, 1.1, 0.55, 0.6, 0x2b2b2f);
      kit.box(x, y + 0.55, z, 1.16, 0.07, 0.66, 0x3a3a40);
      solid(rect(x - 0.58, z - 0.33, x + 0.58, z + 0.33), y + 0.7);
      const az = -281, ax = eastWall(az) - 0.82, ay = ground(ax, az) + 1.15;
      const rot = Math.atan2(2.36, 24.14);                                                  // parallel to the wall
      kit.box(ax, ay, az, 0.42, 1.0, 1.15, 0xd9d6cc, { rot });
      for (const dy of [0.28, 0.72]) kit.add(new THREE.CircleGeometry(0.19, 10), 0x55555a, 0,
        new THREE.Matrix4().makeRotationY(rot - Math.PI / 2).setPosition(ax - 0.225, ay + dy, az + 0.03));
      kit.box(ax + 0.45, ay + 0.1, az, 0.6, 0.06, 0.06, IRON, { rot });
    }

    // keep mapped and aerial-derived trees off the whole strip, so the view runs through to the oval
    return { colliders, clear: [[[118, -302], [142.5, -302], [141.5, -268.3], [118, -269]]] };
  },
};
