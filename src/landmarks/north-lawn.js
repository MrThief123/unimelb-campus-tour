// North Lawn, from Street View (the walk past Baldwin Spencer, Union Road and the plaza): the lawn behind a clipped
// hedge, a hoop pine and pale gums among the big deciduous trees, a low concrete kerb holding the lawn up toward the
// south, bluestone flags with darker bands, twin-globe lamps, and the paperbark garden in front of Baldwin Spencer.
// The plaza's south side, its sculpture and south lawns belong to priestley-forecourt.js, which begins at z = -180:
// the raised lawn here runs up to that line at the same height (0.45 m) so the two meet.
import * as THREE from 'three';
import { SURF, insideRing } from '../kit.js';
import { OSM } from '../furniture-data.js';

const RAISE = 0.45;
const RING = [[118.02, -193.04], [120.86, -210.74], [122.94, -213.49], [126.67, -215.39], [178.82, -208.26], [184.63, -204.53],
  [185.14, -198.29], [183.05, -184.01], [177.5, -184.8], [177.5, -180], [147.2, -180], [148.14, -188.75]];
const KERB = [[[140, -189.95], [148.14, -188.75], [147.2, -180], [150, -180]], [[177.5, -180], [177.5, -184.8], [183.05, -184.01], [185.14, -198.29], [184.63, -204.53]]];
const clamp = (t) => Math.max(0, Math.min(1, t));
// level with the walk along the north and at the Union Road end, 0.45 m proud toward the south-east
const lift = (x, z) => RAISE * clamp((x - 140) / 7) * clamp((z + 209) / 8);
const O = [136.79, -259.04], C = 0.98932, S = 0.14575;               // Baldwin Spencer's local frame (u east, v south)
const W = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];
const hedgeZ = (x) => -214.94 + (x - 126.67) * 0.1367;               // hedge along the lawn's north edge
const walkZ = (x) => -220.52 + (x - 115.76) * 0.1398;                // centre of the mapped walk

const FLAG = [0x8b8985, 0x96928c, 0x7f7d7b, 0x8f8a83, 0x86858a], BAND = 0x66646a, GRIT = 0xaaa49a,
  CONC = 0x8d877d, COPE = 0xa8a296, POLE = 0x313236, LEAF = [0x55663a, 0x4a5a34, 0x66713e], PINE = [0x2f4a33, 0x3a5638, 0x27402e],
  BARK = [0x8c7862, 0x7a6754, 0x9a8871], BLACK_GREEN = 0x2e4028, NAVY = 0x1d3f7a;

export default {
  id: 'north-lawn', name: 'North Lawn', replaces: [],
  terrain({ world, ground }) {
    OSM.art = OSM.art.filter(([x, z]) => Math.hypot(x - 152.8, z + 182.1) > 2);   // the real sculpture is modelled by the forecourt
    const y = (x, z) => ground(x, z) + lift(x, z);
    const patches = [{ ring: RING, y, fine: false }];
    const crisp = [...KERB, [[150, -180], [177.5, -180]]];                       // and where the forecourt's lawn takes over
    for (const line of crisp) for (let i = 1; i < line.length; i++) {            // short fine strips keep the step crisp
      const a = line[i - 1], b = line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 4);
      const nx = -(b[1] - a[1]) / L * 0.2, nz = (b[0] - a[0]) / L * 0.2;
      for (let k = 0; k < n; k++) {
        const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], q = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n];
        const ring = [[p[0] + nx, p[1] + nz], [q[0] + nx, q[1] + nz], [q[0] - nx, q[1] - nz], [p[0] - nx, p[1] - nz]];
        patches.push({ ring, y: (x, z) => (insideRing(x, z, RING) ? y(x, z) : ground(x, z)) });
      }
    }
    return patches;
  },

  build({ kit, world, ground }) {
    const colliders = [];
    const UP = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z);
    let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = (l) => l[(rnd() * l.length) | 0];
    const G = (p, h) => V(p[0], ground(p[0], p[1]) + h, p[1]);
    const flat = (pts, h, col) => kit.quad(...pts.map((p) => G(p, h)), col, 0, UP);
    const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];

    // ---------------- the walk past Baldwin Spencer: long flags, granite bands ----------------
    {
      const at = (x, t) => { const a = walkZ(x) - 2.55, b = hedgeZ(x) - 0.4; return [x, a + (b - a) * t]; };
      const cell = (x0, x1, t0, t1, h, col) => flat([at(x0, t0), at(x1, t0), at(x1, t1), at(x0, t1)], h, col);
      for (let r = 0; r < 5; r++) {
        for (let x = 121 - rnd(); x < 180;) {
          const x1 = Math.min(180, x + 0.9 + rnd() * 1.3);
          cell(Math.max(121, x), x1, r / 5 + 0.006, (r + 1) / 5 - 0.006, 0.05, pick(FLAG));
          x = x1 + 0.03;
        }
      }
      for (let x = 123; x < 180; x += 3) {                              // two bands along the walk
        cell(x, x + 3, 0.27, 0.34, 0.085, BAND); cell(x, x + 3, 0.73, 0.78, 0.085, GRIT);
      }
      for (let x = 128; x < 178; x += 8.5) cell(x, x + 0.45, 0, 1, 0.1, BAND);
    }

    // ---------------- the plaza at the Union Road end, up to the forecourt ----------------
    {
      const north = (x) => (x < 140 ? -193.04 + (x - 118.02) * 0.135 : x < 148.14 ? -190.07 + (x - 140) * 0.162 : -188) + 0.25;
      for (let x = 119; x < 147.4;) {
        const x1 = Math.min(147.4, x + 1.5);
        const south = x1 <= 130.01 ? -171 : -179.95;                    // the forecourt's flags start at x = 130
        for (let z = north((x + x1) / 2); z < south - 0.1;) {
          const z1 = Math.min(south, z + 0.8 + rnd() * 1.1);
          flat([[x + 0.015, z], [x1 - 0.015, z], [x1 - 0.015, z1 - 0.03], [x + 0.015, z1 - 0.03]], 0.05, pick(FLAG));
          z = z1;
        }
        x = x1;
      }
      for (let x = 119; x < 147; x += 3) flat([[x, -183.6 + (x - 119) * -0.02], [x + 3, -183.66 + (x - 119) * -0.02], [x + 3, -182.9 + (x - 119) * -0.02], [x, -182.84 + (x - 119) * -0.02]], 0.085, GRIT);
      for (const x of [124, 134.5]) for (let z = -190; z < -180.5; z += 2.4) flat([[x, z], [x + 0.7, z], [x + 0.7, Math.min(-180, z + 2.4)], [x, Math.min(-180, z + 2.4)]], 0.09, BAND);
      flat(square(142.5, -183.5, 0.55), 0.1, 0x55565c);                 // service grate
      for (let z = -179.75; z < -177; z += 0.95) flat([[147.45, z], [149.8, z], [149.8, z + 0.91], [147.45, z + 0.91]], 0.05, pick(FLAG));
    }

    // ---------------- kerb round the raised lawn ----------------
    const kerb = (a, b) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 1.5)), rot = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        let x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        const h = lift(x, z), ox = -(b[1] - a[1]) / L, oz = (b[0] - a[0]) / L, out = insideRing(x + ox * 0.5, z + oz * 0.5, RING) ? -0.14 : 0.14;
        if (h < 0.07) continue;
        x += ox * out; z += oz * out;
        const base = ground(x - ox * Math.sign(out) * 0.6, z - oz * Math.sign(out) * 0.6) - h;   // from the lawn side
        kit.box(x, base - 0.35, z, L / n + 0.08, h + 0.39, 0.62, CONC, { rot, surf: SURF.stone });
        kit.box(x, base + h + 0.02, z, L / n + 0.1, 0.08, 0.7, COPE, { rot });
        if (h > 0.2) {
          const nx = -(b[1] - a[1]) / L * 0.27, nz = (b[0] - a[0]) / L * 0.27, hx = (b[0] - a[0]) / n / 2, hz = (b[1] - a[1]) / n / 2;
          colliders.push({ r: [[x - hx + nx, z - hz + nz], [x + hx + nx, z + hz + nz], [x + hx - nx, z + hz - nz], [x - hx - nx, z - hz - nz]], top: base + h + 0.5 });
        }
      }
    };
    for (const line of KERB) for (let i = 1; i < line.length; i++) kerb(line[i - 1], line[i]);

    // ---------------- leaves: a loose cloud of small triangles, seen from both sides ----------------
    const foliage = (x, y, z, rx, ry, n, colours, size = 0.34) => {
      for (let i = 0; i < n; i++) {
        const a = rnd() * 6.283, h = rnd() * 2 - 1, r = Math.sqrt(1 - h * h) * (0.55 + rnd() * 0.5);
        const c = V(x + Math.cos(a) * r * rx, y + h * ry, z + Math.sin(a) * r * rx);
        const t = V(-Math.sin(a) * size, (rnd() - 0.5) * size, Math.cos(a) * size), u = V(Math.cos(a) * size * 0.5, size * (0.5 + rnd()), Math.sin(a) * size * 0.5);
        const col = pick(colours), p0 = c.clone().add(t), p1 = c.clone().sub(t), p2 = c.clone().add(u);
        const nrm = V(Math.cos(a), 0.9, Math.sin(a)).normalize();
        kit.tri(p0, p1, p2, col, 0, nrm);
        kit.tri(p0, p1, p2, col, 0, nrm.clone().negate());
      }
    };
    const limb = (pts, r0, r1, col, seg = 6) => {                      // a tapering, bent trunk
      for (let i = 1; i < pts.length; i++) {
        const a = V(...pts[i - 1]), b = V(...pts[i]), d = b.clone().sub(a), L = d.length();
        const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), t = (k) => r0 + (r1 - r0) * k / (pts.length - 1);
        const g = new THREE.CylinderGeometry(t(i), t(i - 1), L + 0.08, seg, 1, true);
        kit.add(g, col, 0, new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), q, V(1, 1, 1))); g.dispose();
      }
    };
    const trunkCollider = (x, z, r) => colliders.push({ r: square(x, z, r), top: ground(x, z) + 3 });

    // hoop pine: a straight mast with whorls of up-turned boughs
    {
      const [x, z] = [139.5, -204.5], y = ground(x, z), H = 16;
      limb([[x, y - 0.2, z], [x, y + H * 0.55, z], [x, y + H, z]], 0.34, 0.06, 0x5d4a3c, 7);
      for (let k = 0; k < 11; k++) {
        const h = 2.6 + k * 1.2, len = 4.2 * (1 - k / 13.5);
        for (let j = 0; j < 6; j++) {
          const a = j * 1.047 + k * 0.53 + rnd() * 0.3, c = Math.cos(a), s = Math.sin(a), l = len * (0.8 + rnd() * 0.35);
          const tip = [x + c * l, y + h + 0.25 + rnd() * 0.3, z + s * l], mid = [x + c * l * 0.55, y + h - 0.3, z + s * l * 0.55];
          kit.beam([x, y + h, z], mid, 0.09, 0x4a3b30);
          foliage(mid[0], mid[1] + 0.1, mid[2], l * 0.24, 0.28, 5, PINE, 0.34);
          foliage(tip[0], tip[1], tip[2], 0.55, 0.36, 9, PINE, 0.32);
        }
      }
      foliage(x, y + H, z, 0.5, 0.8, 14, PINE, 0.3);
      trunkCollider(x, z, 0.4);
    }
    // spotted gums: pale smooth trunks, thin grey-green crowns
    const gum = (x, z, H, leanX, leanZ) => {
      const y = ground(x, z), top = [x + leanX, y + H * 0.62, z + leanZ];
      limb([[x, y - 0.2, z], [x + leanX * 0.25, y + H * 0.3, z + leanZ * 0.3], top], 0.3, 0.16, 0xc7bca6, 7);
      for (const [dx, dy, dz] of [[2.4, 0.3, 0.4], [-1.7, 0.36, 1.3], [0.2, 0.42, -2], [-0.6, 0.45, -0.3]]) {
        const tip = [top[0] + dx, y + H * (0.62 + dy * 0.6), top[2] + dz];
        limb([top, tip], 0.13, 0.04, 0xbdb29c, 5);
        foliage(...tip, 2.0, 1.5, 55, [0x6d7750, 0x5f6b46, 0x7c8258], 0.3);
      }
      trunkCollider(x, z, 0.35);
    };
    gum(154.5, -209.3, 13, 1.2, -0.6);
    gum(121.8, -218.3 - 3.4, 14, 0.8, 0.9);                             // by the Union Road entrance, in front of the brick wing
    // paperbarks leaning over the walk in front of Baldwin Spencer, on a mulch bed
    const paperbark = (u, v, H, lx, lz) => {
      const [x, z] = W(u, v), y = ground(x, z);
      for (const [ox, oz, k] of [[0, 0, 1], [0.35, 0.2, 0.82]]) {
        const top = [x + ox + lx * k, y + H * k, z + oz + lz * k];
        limb([[x + ox * 0.3, y - 0.2, z + oz * 0.3], [x + ox + lx * k * 0.2, y + H * k * 0.34, z + oz + lz * k * 0.35],
          [x + ox + lx * k * 0.55, y + H * k * 0.67, z + oz + lz * k * 0.55], top], 0.21 * k, 0.07, pick(BARK));
        foliage(top[0], top[1] + 0.3, top[2], 1.8, 1.2, 46, LEAF, 0.27);
        foliage(top[0] - lx * 0.3, top[1] - 0.8, top[2] - lz * 0.3 + 0.6, 1.2, 0.8, 20, LEAF, 0.27);
      }
      trunkCollider(x, z, 0.3);
    };
    for (const p of [[13, 36.5, 7, -1.2, 1.6], [15.8, 37.6, 6.6, 0.9, 1.9], [17.6, 34.6, 7.6, -0.6, 1.2], [13.4, 32, 8, -1.5, 0.4],
      [19, 37.8, 6.4, 1.1, 1.5]]) paperbark(...p);

    // ---------------- the Baldwin Spencer garden: grass, mulch, the flagged path to the door, junipers ----------------
    const walkNorth = (p) => p[1] <= walkZ(p[0]) - 2.5;
    const patchUV = (u0, u1, v0, v1, step, h, colours) => {
      const nu = Math.ceil((u1 - u0) / step), nv = Math.ceil((v1 - v0) / step);
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const at = (a, b) => W(u0 + (u1 - u0) * a / nu, v0 + (v1 - v0) * b / nv);
        const pts = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)].map((p) => (walkNorth(p) ? p : [p[0], walkZ(p[0]) - 2.5]));
        flat(pts, h, pick(colours));
      }
    };
    patchUV(11.2, 21.8, 23, 41, 1.6, 0.045, [0x6f7a38, 0x727c3a, 0x6b7636]);          // lawn
    patchUV(11.5, 20, 31, 41, 1.7, 0.07, [0x6d4a36, 0x76523c, 0x634331]);             // mulch under the paperbarks
    for (let u = 21.9; u < 26.6; u += 1.18) for (let v = 24; v < 41;) {                // path
      const v1 = Math.min(41, v + 0.7 + rnd() * 0.8), a = W(u, v), b = W(u + 1.14, v1);
      if (walkNorth(b)) patchUV(u, u + 1.14, v, v1 - 0.03, 2, 0.06, FLAG);
      else if (walkNorth(a)) patchUV(u, u + 1.14, v, v1 - 0.03, 2, 0.06, FLAG);
      v = v1;
    }
    patchUV(32, 47.5, 35.5, 38.6, 1.6, 0.045, [0x6f7a38, 0x727c3a]);                  // grass strip under the east wing
    const shrub = (x, z, r, h, colours = [0x55704f, 0x4a6246, 0x627a58]) => {
      const y = ground(x, z), g = new THREE.IcosahedronGeometry(1, 0);
      kit.add(g, colours[1], 0, new THREE.Matrix4().makeScale(r * 0.55, h * 0.55, r * 0.55).setPosition(x, y + h * 0.3, z)); g.dispose();
      foliage(x, y + h * 0.45, z, r, h * 0.55, Math.round(55 * r + 15), colours, 0.17);
    };
    for (const [u, v, r] of [[21, 27, 0.9], [20.6, 29, 1.2], [21.2, 31.2, 1], [20.4, 33.4, 1.3], [21, 35.6, 0.8], [27.4, 29.5, 0.7], [27.8, 36.8, 1.1], [33.5, 36.8, 0.9]])
      shrub(...W(u, v), r, 0.55);
    shrub(...W(19.5, 24.2), 0.9, 1.3);
    for (const [u, c] of [[11.4, 0x9c2f26], [12.4, 0x2f5a36]]) {                      // wheelie bins by the fire stair
      const [x, z] = W(u, 34.8), y = ground(x, z);
      kit.box(x, y, z, 0.66, 1.0, 0.72, 0x34383a); kit.box(x, y + 1.0, z, 0.72, 0.09, 0.78, c);
    }

    // ---------------- hedge: clipped, along the walk and round the corner down Union Road ----------------
    const hedge = (a, b) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.4)), rot = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = ground(x, z);
        kit.box(x, y - 0.1, z, L / n + 0.03, 1.12 + rnd() * 0.05, 0.72, [0x45592f, 0x4b6033, 0x41542c][k % 3], { rot });
        for (let i = 0; i < 26; i++) {                                 // leaf flecks on top and sides
          const s = (rnd() - 0.5) * L / n, side = (i % 3) - 1, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
          const off = side ? side * 0.39 : (rnd() - 0.5) * 0.7, h = side ? 0.15 + rnd() * 0.85 : 1.06;
          const p = V(x + dx * s - dz * off, y + h, z + dz * s + dx * off), nrm = side ? V(-dz * side, 0.2, dx * side).normalize() : UP;
          kit.tri(p.clone().add(V(dx * 0.13, 0, dz * 0.13)), p.clone().sub(V(dx * 0.13, 0, dz * 0.13)), p.clone().add(V(0, side ? 0.16 : 0.08, side ? 0 : 0.1)), pick([0x627a3c, 0x55692f, 0x36492a]), 0, nrm);
        }
      }
      const nx = -(b[1] - a[1]) / L * 0.4, nz = (b[0] - a[0]) / L * 0.4;
      colliders.push({ r: [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], top: ground(...a) + 1.4 });
    };
    const HEDGE = [[119.6, -199], [121.5, -210.3], [123.4, -212.9], [126.7, hedgeZ(126.7)], [171, hedgeZ(171)]];
    for (let i = 1; i < HEDGE.length; i++) hedge(HEDGE[i - 1], HEDGE[i]);
    // planting along the raised east edge
    for (let z = -186; z > -204; z -= 1.7) shrub(183.6 + (z + 186) * -0.04, z, 0.9 + rnd() * 0.3, 0.7, [BLACK_GREEN, 0x39512f, 0x445c36]);
    for (let x = 179; x < 182.5; x += 1.4) shrub(x, -184.9, 0.8, 0.65, [BLACK_GREEN, 0x39512f, 0x445c36]);

    // ---------------- twin-globe lamps, signs, bins ----------------
    const lamp = (x, z, banner, rot = 0) => {
      const y = ground(x, z);
      kit.cylinder(x, y - 0.1, z, 0.09, 4.2, POLE, { seg: 6 });
      const cx = Math.cos(rot), cz = -Math.sin(rot);
      kit.box(x, y + 3.82, z, 1.15, 0.08, 0.08, POLE, { rot });
      for (const s of [-0.55, 0.55]) {
        kit.cylinder(x + cx * s, y + 3.85, z + cz * s, 0.04, 0.3, POLE, { seg: 5 });
        kit.add(new THREE.IcosahedronGeometry(0.25, 1), 0xf4eedc, SURF.lamp, new THREE.Matrix4().makeScale(1, 0.85, 1).setPosition(x + cx * s, y + 4.3, z + cz * s));
      }
      if (banner) for (const s of [-0.29, 0.29]) kit.box(x + cx * s, y + 2.55, z + cz * s, 0.44, 0.95, 0.03, NAVY, { rot });
      colliders.push({ r: square(x, z, 0.14), top: y + 4 });
    };
    lamp(141, hedgeZ(141) - 0.75, false, Math.PI / 2 - 0.14); lamp(166.5, hedgeZ(166.5) - 0.75, false, Math.PI / 2 - 0.14);
    lamp(115.9, -196.5); lamp(123.5, -183.5, true); lamp(140, -191.3, true);
    const sign = (x, z, rot) => {
      const y = ground(x, z), c = Math.cos(rot), s = Math.sin(rot);
      for (const o of [-0.3, 0.3]) kit.box(x + c * o, y - 0.05, z - s * o, 0.07, 0.9, 0.07, 0x55565a);
      kit.box(x, y + 0.75, z, 0.8, 0.7, 0.09, 0xe8e6de, { rot });
      kit.box(x, y + 1.45, z, 0.8, 0.55, 0.09, NAVY, { rot });
      colliders.push({ r: square(x, z, 0.3), top: y + 2 });
    };
    sign(...W(20.6, 39.4), 1.25); sign(119.6, -197.4, 1.45);
    for (const [x, z] of [[120.6, -191.9], [121.5, -191.8]]) {
      const y = ground(x, z);
      kit.box(x, y - 0.05, z, 0.66, 1.15, 0.66, 0x97999c); kit.box(x, y + 1.1, z, 0.72, 0.1, 0.72, 0x4a4c50);
      kit.box(x, y + 0.55, z + 0.34, 0.42, 0.34, 0.02, x < 121 ? 0xd9b21f : 0xb03a2e);
    }

    // ---------------- the lawn's deciduous trees (instanced by nature.js) ----------------
    for (const t of [[132.8, -197], [147.5, -205], [158.5, -199.5], [170.5, -201], [176.5, -207], [164.5, -190.5], [177, -191.5]])
      if (!world.trees.some((q) => Math.hypot(q[0] - t[0], q[1] - t[1]) < 3)) world.trees.push([...t]);

    // keep mapped and generated trees off the walk, the plaza and the garden
    return {
      colliders,
      clear: [
        [[119, walkZ(119) - 2.6], [181, walkZ(181) - 2.6], [181, hedgeZ(181)], [119, hedgeZ(119)]],
        [[118.5, -192.5], [140, -189.5], [147.4, -188], [147.4, -180.1], [130, -180.1], [130, -171.5], [119, -171.5]],
        [W(11, 23), W(27, 23), W(27, 40), W(11, 40)],
        square(139.5, -204.5, 4),
      ],
    };
  },
};
