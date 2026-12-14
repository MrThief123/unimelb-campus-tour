// The ground west of the Glyn Davis bank facade and north of the Raymond Priestley Building: a bluestone-flag forecourt
// with dark banding on the facade's axis, raised lawns held by low bluestone kerbs, the dense juniper hedge along the
// road, large trees, and Inge King's "Sun Ribbon" (1980-82; black painted steel, two 3.6 m rings and folded planes).
import { SURF } from '../kit.js';
import * as THREE from 'three';

const zAxis = (x) => -163.5 - (188.4 - x) * 0.135;         // centre line, running west from the middle of the facade
const zRoad = (x) => -151.9 + (x - 111) * 0.142 - 2.3;     // north edge of the road behind the juniper hedge
const HALF = 8, KERB = 0.5;                                 // half the paved width; kerb height
const X0 = 147, X1 = 177.5, WEST = 130, EAST = 181.6, HEDGE = 2.6;
const STONE = [0x88878a, 0x7d7d82, 0x93918f, 0x74757b, 0x8b8985], BAND = 0x55545a, LIGHT = 0xb9b7b0;
const KERBC = [0x8b8780, 0x7d7a75, 0x96928a], GRASS = 0x64793a, BLACK = 0x1b1b1e;
const JUNIPER = [0x3c5636, 0x466138, 0x35492f, 0x506b3c];
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export default {
  id: 'priestley-forecourt', name: 'Forecourt west of the Glyn Davis Building',
  replaces: [],
  build({ kit, world, ground }) {
    const up = new THREE.Vector3(0, 1, 0);
    const P = (x, z, h) => new THREE.Vector3(x, ground(x, z) + h, z);
    const quad = (pts, h, col, surf = 0) => kit.quad(...pts.map(([x, z]) => P(x, z, h)), col, surf, up);
    let n = 0;

    // ---------------- flags ----------------
    // columns run east; v is measured south from the centre line so the joints follow the facade's axis
    const vMin = (x) => Math.max(x < X0 ? -10 : -HALF, -179.9 - zAxis(x));
    const vMax = (x) => (x < X0 ? zRoad(x) - HEDGE - zAxis(x) : HALF);
    for (let x = WEST; x < EAST - 0.05; x += 1.3) {
      const x1 = Math.min(EAST, x + 1.3);
      let v = vMin(x);
      while (v < vMax(x) - 0.05) {
        const len = 0.8 + rnd(++n) * 1.0, v1 = Math.min(vMax(x), v + len);
        quad([[x, zAxis(x) + v], [x1, zAxis(x1) + v], [x1, zAxis(x1) + v1], [x, zAxis(x) + v1]], 0.05, STONE[Math.floor(rnd(n + 7) * STONE.length)]);
        v = v1;
      }
    }
    const band = (x0, x1, v0, v1, h, col) => quad([[x0, zAxis(x0) + v0], [x1, zAxis(x1) + v0], [x1, zAxis(x1) + v1], [x0, zAxis(x0) + v1]], h, col);
    for (let x = WEST; x < EAST - 0.1; x += 3) for (const v of [-0.75, 0.33]) band(x, Math.min(EAST, x + 3), v, v + 0.42, 0.095, BAND);
    for (let x = 139; x < EAST - 2; x += 7) {
      for (let v = -HALF + 0.3; v < HALF - 0.4; v += 3.85) band(x, x + 0.6, v, Math.min(HALF - 0.3, v + 3.85), 0.09, BAND);
      for (const v of [-4.4, 3.8]) band(x - 0.05, x + 0.65, v, v + 0.6, 0.125, LIGHT);
    }
    band(150.5, 151.3, -0.4, 0.4, 0.13, 0x4a4540);                                  // pit cover

    // ---------------- raised lawns and their kerbs ----------------
    const colliders = [];
    const kerb = (a, c, h = KERB, w = 0.42) => {
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), k = Math.max(1, Math.round(L / 1.6)), rot = -Math.atan2(dz, dx);
      for (let i = 0; i < k; i++) {
        const t = (i + 0.5) / k, x = a[0] + dx * t, z = a[1] + dz * t, col = KERBC[Math.floor(rnd(++n) * 3)];
        kit.box(x, ground(x, z) - 0.2, z, L / k - 0.025, h + 0.14, w - 0.06, col, { rot, surf: SURF.stone });
        kit.box(x, ground(x, z) + h - 0.07, z, L / k - 0.012, 0.09, w, 0xa29e95, { rot });
      }
    };
    const lawn = (x0, x1, zs, ze, h) => {                   // zs(x) = north edge, ze(x) = south edge
      const k = Math.ceil((x1 - x0) / 3), top = [], bot = [];
      for (let i = 0; i < k; i++) {
        const a = x0 + ((x1 - x0) * i) / k, c = x0 + ((x1 - x0) * (i + 1)) / k;
        const rows = Math.max(1, Math.ceil((ze(a) - zs(a)) / 3.5));
        for (let j = 0; j < rows; j++) {
          const f = j / rows, f1 = (j + 1) / rows, za = (t) => zs(a) + (ze(a) - zs(a)) * t, zc = (t) => zs(c) + (ze(c) - zs(c)) * t;
          quad([[a, za(f)], [c, zc(f)], [c, zc(f1)], [a, za(f1)]], h, GRASS);
        }
        top.push([a, zs(a)]); bot.push([a, ze(a)]);
      }
      top.push([x1, zs(x1)]); bot.push([x1, ze(x1)]);
      colliders.push({ r: [...top, ...bot.reverse()], top: ground(x0, zs(x0)) + h + 0.3 });
    };
    const southN = (x) => zAxis(x) + HALF, southS = (x) => zRoad(x) - HEDGE + 0.3;
    const northN = (x) => Math.max(-179.9, zAxis(x) - 12.8), northS = (x) => zAxis(x) - HALF;
    lawn(X0, X1, southN, southS, KERB - 0.06);
    lawn(150, X1, northN, northS, KERB - 0.06);
    for (const [x0, x1, f] of [[X0, X1, southN], [150, X1, northS]]) {
      kerb([x0, f(x0)], [x1, f(x1)]);
      for (let x = x0 + 4; x < x1; x += 9) {                                      // square lights set in the kerb face
        const side = f === southN ? -0.22 : 0.22;
        kit.box(x, ground(x, f(x)) + 0.14, f(x) + side, 0.22, 0.2, 0.04, 0xd8d2c0, { surf: SURF.lamp });
      }
    }
    kerb([X0, southN(X0)], [X0, southS(X0)]);
    kerb([150, northN(150)], [150, northS(150)]);
    kerb([X1, southN(X1)], [X1, southS(X1)]);
    kerb([X1, northN(X1)], [X1, northS(X1)]);

    // ---------------- juniper hedge along the road, on its low concrete edge ----------------
    const hedge = (x, z, r, h) => {
      const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position, k = ++n;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), j = 0.75 + 0.5 * rnd(Math.round(vx * 31 + vy * 57 + vz * 83) + k);
        p.setXYZ(i, vx * r * j, vy * h * j, vz * r * j);
      }
      geo.computeVertexNormals();
      kit.add(geo, JUNIPER[Math.floor(rnd(k + 2) * 4)], 0,
        new THREE.Matrix4().makeRotationY(rnd(k) * 6).setPosition(x, ground(x, z) + 0.45 + rnd(k + 4) * 0.15, z));
      geo.dispose();
    };
    for (let x = 122.5; x < 171.5; x += 1.15) {
      hedge(x, zRoad(x) - 0.95 + (rnd(n) - 0.5) * 0.3, 0.85, 0.62);
      if (Math.round(x * 3) % 2) hedge(x + 0.5, zRoad(x) - 1.9, 0.9, 0.55);
    }
    kerb([122, zRoad(122) - 0.1], [172, zRoad(172) - 0.1], 0.3, 0.3);
    colliders.push({ r: [[122, zRoad(122) - 2.4], [172, zRoad(172) - 2.4], [172, zRoad(172)], [122, zRoad(122)]], top: ground(146, zRoad(146)) + 1.2 });
    // the big juniper mounds that close the ends of the lawns
    for (const [x, z] of [[148.4, southN(148.4) + 1.5], [151.6, -177.6]]) {
      for (let i = 0; i < 6; i++) hedge(x + Math.cos(i * 1.9) * 0.9, z + Math.sin(i * 2.3) * 0.8, 1.15, 0.95);
    }
    // clipped shrubs at the back of the lawns, toward the facade
    for (let x = 166; x < X1 - 0.5; x += 1.4) hedge(x, -179.2 + (x - 166) * 0.1, 0.8, 0.6);
    for (let x = 168; x < X1 - 0.5; x += 1.4) hedge(x, southN(x) + 4.6, 0.8, 0.6);

    // ---------------- Sun Ribbon ----------------
    const c = [160, -177.6], gy = ground(...c) + KERB - 0.04;
    const nx = -0.75, nz = 0.66, tx = 0.66, tz = 0.75;      // ring planes face south-west; t runs along them, n toward the viewer
    const S = (t, d, y) => new THREE.Vector3(c[0] + tx * t + nx * d, gy + y, c[1] + tz * t + nz * d);
    const panel = (a, b2, c2, d2) => {                     // thin steel plate, both faces
      const pts = [a, b2, c2, d2].map((p) => S(...p));
      kit.quad(...pts, BLACK, 0);
      const nrm = pts[1].clone().sub(pts[0]).cross(pts[3].clone().sub(pts[0])).normalize().multiplyScalar(0.05);
      kit.quad(...[0, 3, 2, 1].map((i) => pts[i].clone().add(nrm)), BLACK, 0);
    };
    const ring = (t, d, y, R, w, deep) => {
      const N = 22, q = (i, r, k) => { const a = (i / N) * Math.PI * 2; return S(t + Math.cos(a) * r, d + k, y + Math.sin(a) * r); };
      for (let i = 0; i < N; i++) {
        kit.quad(q(i, R, deep), q(i + 1, R, deep), q(i + 1, R - w, deep), q(i, R - w, deep), BLACK, 0, new THREE.Vector3(nx, 0, nz));
        kit.quad(q(i, R, 0), q(i + 1, R, 0), q(i + 1, R - w, 0), q(i, R - w, 0), BLACK, 0, new THREE.Vector3(-nx, 0, -nz));
        const a = ((i + 0.5) / N) * Math.PI * 2, out = new THREE.Vector3(tx * Math.cos(a), Math.sin(a), tz * Math.cos(a));
        kit.quad(q(i, R, 0), q(i + 1, R, 0), q(i + 1, R, deep), q(i, R, deep), 0x2a2a2f, 0, out);
        kit.quad(q(i, R - w, 0), q(i + 1, R - w, 0), q(i + 1, R - w, deep), q(i, R - w, deep), 0x2a2a2f, 0, out.clone().negate());
      }
    };
    ring(-0.3, 0.45, 1.8, 1.8, 0.4, 0.34);
    ring(0.95, -0.95, 1.8, 1.8, 0.4, 0.34);
    panel([-3.2, 0.3, 3.3], [-2.0, 0.3, 3.0], [-1.0, 0.3, 0.1], [-2.3, 0.3, 0.1]);       // leaning folded plane
    panel([-3.2, 0.3, 3.3], [-2.3, 0.3, 0.1], [-2.3, -0.8, 0.1], [-3.2, -0.8, 3.3]);
    panel([-2.3, 0.6, 0.16], [1.6, 0.6, 0.16], [1.6, -0.3, 0.16], [-2.3, -0.3, 0.16]);    // ribbon along the ground
    panel([1.6, 0.6, 0.16], [2.6, 0.6, 1.15], [2.6, -0.3, 1.15], [1.6, -0.3, 0.16]);
    panel([2.6, 0.6, 1.15], [3.4, 0.6, 0.12], [3.4, -0.3, 0.12], [2.6, -0.3, 1.15]);
    kit.box(c[0], gy - 0.05, c[1], 6.2, 0.1, 2.6, 0x66645f, { rot: -Math.atan2(tz, tx) });
    // the university's sign: blue head, white panel
    const [sx, sz] = [156.2, zAxis(156.2) - HALF - 1];
    const sy = ground(sx, sz) + KERB - 0.06, srot = -Math.atan2(tz, tx);
    for (const s of [-0.3, 0.3]) kit.box(sx + tx * s, sy, sz + tz * s, 0.07, 0.7, 0.07, 0x55565a);
    kit.box(sx, sy + 0.6, sz, 0.82, 0.62, 0.09, 0xe8e6de, { rot: srot });
    kit.box(sx, sy + 1.22, sz, 0.82, 0.55, 0.09, 0x1d3f7a, { rot: srot });

    // ---------------- twin-globe lamps with banners ----------------
    for (const [x, z] of [[137, zRoad(137) - 0.45], [160, zRoad(160) - 0.45], [138, zAxis(138) - 9]]) {
      const y = ground(x, z);
      kit.cylinder(x, y - 0.2, z, 0.09, 4.7, 0x35373c, { seg: 6 });
      kit.beam([x - 0.55, y + 4.1, z], [x + 0.55, y + 4.1, z], 0.07, 0x35373c);
      for (const s of [-0.55, 0.55]) {
        kit.cylinder(x + s, y + 4.08, z, 0.04, 0.3, 0x35373c, { seg: 5 });
        kit.add(new THREE.IcosahedronGeometry(0.27, 1), 0xf4eedc, SURF.lamp, new THREE.Matrix4().setPosition(x + s, y + 4.55, z));
      }
      for (const s of [-0.3, 0.3]) kit.box(x + s, y + 2.9, z, 0.42, 0.9, 0.03, 0x1d3f7a);
    }
    for (const [x, v] of [[176, 6.9], [176.9, 6.9]]) kit.box(x, ground(x, zAxis(x) + v), zAxis(x) + v, 0.6, 1.15, 0.6, 0x8d9094);

    // ---------------- the big trees (instanced by nature.js) ----------------
    for (const t of [
      [134, -156.3], [141.5, -155], [151.5, -156], [157, -153], [163, -155.5], [169.5, -152], [174.5, -155],
      [153, -179.6], [166.5, -177.5], [172.5, -177], [176.5, -174.5],
    ]) if (!world.trees.some((q) => Math.hypot(q[0] - t[0], q[1] - t[1]) < 3)) world.trees.push([...t]);

    return { colliders };
  },
};
