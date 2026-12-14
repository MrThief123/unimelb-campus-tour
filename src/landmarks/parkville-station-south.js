// Parkville station, the four structures on the south side of Grattan Street (University Square's
// north edge): two mirrored groups flanking the steps into the square, each a tall grey tiled
// tower (outer end), a stone-mesh (gabion) box, and a stair / car park pavilion with a flat
// canopy and glazed lobby facing the steps. From Street View (Nov 2025); heights judged by eye.
import * as THREE from 'three';
import { SURF } from '../kit.js';

// Footprints merged from the OSM ways, corners: north outer, north inner, south inner, south outer.
const GROUPS = [
  [[-12.44, 158.89], [5.84, 159.93], [4.9, 167.13], [-13.42, 164.84]],     // west
  [[55.15, 168.27], [37.27, 164.12], [36.15, 172.03], [54.47, 173.07]],    // east
];
const TILE = [0x8b8f93, 0x84888c, 0x919599], CORE = 0x55585d, EDGE = 0x2e3034;
const GABION = 0x8b846f, STONES = [0xa49b83, 0x746d5c, 0xb6ae98, 0x605a4d, 0x948a70];
const GREY = 0xb2b5b5, UPPER = 0xaaaeb1, WHITE = 0xe4e6e4, DARK = 0x3b3e43, GLASS = 0x5d7784, STEEL = 0x9aa0a4;

export default {
  id: 'parkville-station-south',
  name: 'Parkville Station, Grattan Street south',
  replaces: ['w177295973', 'w177295975', 'w940205729', 'w940205730'],

  build({ kit, ground }) {
    const colliders = [], clear = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const V = (p, y) => new THREE.Vector3(p[0], y, p[1]);

    GROUPS.forEach(([NO, NI, SI, SO], g) => {
      const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const P = (s, t) => mix(mix(NO, NI, s), mix(SO, SI, s), t);
      const corners = [NO, NI, SI, SO].map((p) => ground(...p));
      const G = (ground(...P(0.5, 0)) + ground(...P(1, 0))) / 2, base = Math.min(...corners) - 0.6;
      const ring = (s0, s1, t0, t1) => [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)];

      /** A face of a block: at(u metres, y, out) plus its length and outward normal. */
      const faces = (r) => {
        const cx = (r[0][0] + r[2][0]) / 2, cz = (r[0][1] + r[2][1]) / 2;
        return r.map((p, i) => {
          const q = r[(i + 1) % 4], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
          const d = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
          let n = [d[1], -d[0]];
          if (n[0] * ((p[0] + q[0]) / 2 - cx) + n[1] * ((p[1] + q[1]) / 2 - cz) < 0) n = [-n[0], -n[1]];
          const N = new THREE.Vector3(n[0], 0, n[1]);
          const at = (u, y, out = 0) => new THREE.Vector3(p[0] + d[0] * u + n[0] * out, y, p[1] + d[1] * u + n[1] * out);
          const rect = (u0, u1, y0, y1, col, out = 0, surf = SURF.plain) =>
            kit.quad(at(u0, y0, out), at(u1, y0, out), at(u1, y1, out), at(u0, y1, out), col, surf, N);
          // whether u runs right-to-left for someone facing this side (lettering must be mirrored back)
          return { at, rect, len, n, flip: d[0] * n[1] - d[1] * n[0] < 0 };
        });
      };
      const block = (r, y0, y1, col, surf = SURF.plain, cap = col) => {
        const f = faces(r);
        for (const s of f) s.rect(0, s.len, y0, y1, col, 0, surf);
        kit.quad(V(r[0], y1), V(r[1], y1), V(r[2], y1), V(r[3], y1), cap, SURF.plain, new THREE.Vector3(0, 1, 0));
        return f;
      };

      // Tiled tower: dark core, separate stone-look tiles, black corner angles.
      const tr = ring(0, 0.31, 0, 0.88), th = G + 11;
      for (const f of block(tr, base, th, CORE, SURF.plain, 0x6c7075)) {
        const cols = Math.max(1, Math.round(f.len / 0.95)), w = f.len / cols;
        for (let y = G - 0.4; y < th - 0.1; y += 0.56) for (let i = 0; i < cols; i++)
          f.rect(i * w + 0.015, (i + 1) * w - 0.015, y + 0.015, Math.min(th - 0.03, y + 0.545), TILE[(rnd() * 3) | 0], 0.02, SURF.stone);
        f.rect(-0.03, 0.09, base, th + 0.05, EDGE, 0.05);
        f.rect(f.len - 0.09, f.len + 0.03, base, th + 0.05, EDGE, 0.05);
      }

      // Stone-mesh box: loose rock colours behind a square wire grid.
      const gr = ring(0.36, 0.66, 0.04, 0.9), gh = G + 7.2;
      for (const f of block(gr, base, gh, GABION, SURF.stone, 0x77756c)) {
        for (let i = 0, n = Math.round(f.len * 26); i < n; i++) {
          const u = rnd() * (f.len - 0.3), y = G - 0.3 + rnd() * (gh - G + 0.05);
          const w = 0.1 + rnd() * 0.2, h = 0.07 + rnd() * 0.14, c = STONES[(rnd() * STONES.length) | 0];
          kit.tri(f.at(u, y, 0.015), f.at(u + w, y + h * 0.2, 0.015), f.at(u + w * 0.4, y + h, 0.015), c, SURF.plain,
            new THREE.Vector3(f.n[0], 0, f.n[1]));
        }
        const cells = Math.max(1, Math.round(f.len / 1.5));
        for (let i = 0; i <= cells; i++) { const u = (f.len - 0.04) * i / cells; f.rect(u, u + 0.04, G - 0.4, gh, 0x57554d, 0.03); }
        for (let y = G + 0.8; y < gh; y += 1.0) f.rect(0, f.len, y, y + 0.035, 0x57554d, 0.03);
        f.rect(0, f.len, gh - 0.08, gh, 0x66655f, 0.04);
      }

      // Pavilion: plain grey ground storey, glazed lobby at the step end, grey box above.
      const br = ring(0.66, 0.89, 0.06, 0.9), lr = ring(0.89, 1.0, 0.1, 0.86), ur = ring(0.66, 0.98, 0.02, 0.9);
      const [bn] = block(br, base, G + 3.5, GREY);
      bn.rect(bn.len - 1.3, bn.len - 0.95, G + 1.5, G + 2.2, 0x2356a8, 0.02);            // blue wayfinding plaque
      for (const f of block(lr, base, G + 3.5, GLASS, SURF.glass, DARK)) {
        const bays = Math.max(1, Math.round(f.len / 1.1));
        for (let i = 0; i <= bays; i++) { const u = (f.len - 0.07) * i / bays; f.rect(u, u + 0.07, G - 0.4, G + 3.5, STEEL, 0.03); }
        f.rect(0, f.len, G + 2.45, G + 2.55, STEEL, 0.035);
        f.rect(0, f.len, base, ground(...lr[1]) + 0.15, DARK, 0.04);
      }
      // double doors in the face that looks at the steps
      const lf = faces(lr)[1], mid = lf.len / 2, dy = ground(...P(1, 0.48));
      for (const k of [-1, 1]) {
        lf.rect(mid + k * 0.05 - 0.03, mid + k * 0.05 + 0.03, dy, dy + 2.4, DARK, 0.06);
        lf.rect(mid + k * 1.0 - 0.04, mid + k * 1.0 + 0.04, dy, dy + 2.4, DARK, 0.06);
        lf.rect(mid + k * 0.16 - 0.02, mid + k * 0.16 + 0.02, dy + 0.9, dy + 1.4, WHITE, 0.08);
      }
      lf.rect(mid - 1.05, mid + 1.05, dy + 2.4, dy + 2.5, DARK, 0.06);

      for (const f of block(ur, G + 3.7, G + 8, UPPER, SURF.plain, 0x8f9396)) {
        f.rect(-0.02, 0.07, G + 3.7, G + 8.02, WHITE, 0.03);
        f.rect(f.len - 0.07, f.len + 0.02, G + 3.7, G + 8.02, WHITE, 0.03);
        f.rect(0, f.len, G + 7.9, G + 8.02, WHITE, 0.035);
        f.rect(f.len * 0.5, f.len * 0.5 + 0.03, G + 3.7, G + 7.9, 0x8a8e92, 0.02);
      }
      const un = faces(ur)[0];                                   // louvre panel on the street face
      un.rect(0.5, 2.0, G + 4.6, G + 6.8, 0x6d7276, 0.04);
      for (let y = G + 4.7; y < G + 6.75; y += 0.2) un.rect(0.56, 1.94, y, y + 0.09, STEEL, 0.06);

      // Flat canopy: thin white slab, dark fascia, projecting over the doors and the footpath.
      const cr = ring(0.64, 1.11, -0.14, 0.93);
      for (const f of block(cr, G + 3.5, G + 3.72, WHITE, SURF.plain, 0xd5d8d6)) f.rect(0, f.len, G + 3.5, G + 3.58, DARK, 0.01);
      kit.quad(V(cr[0], G + 3.5), V(cr[1], G + 3.5), V(cr[2], G + 3.5), V(cr[3], G + 3.5), 0xc9ccca, SURF.plain, new THREE.Vector3(0, -1, 0));
      for (const t of [-0.08, 0.86]) {
        const p = P(1.09, t), y = ground(...p);
        kit.cylinder(p[0], y - 0.1, p[1], 0.07, G + 3.6 - y, STEEL, { seg: 6 });
        colliders.push({ r: ring(1.085, 1.095, t - 0.01, t + 0.01), top: G + 3.5 });
      }
      // blue car park "P" hanging under the canopy, read from the steps and from the street
      for (const f of [lf, faces(ring(0.93, 1.03, -0.08, -0.07))[0]]) {
        const u0 = f.len / 2 - 0.28, y0 = G + 2.88, out = f === lf ? 0.35 : 0;
        for (const o of [out, out - 0.04]) f.rect(u0, u0 + 0.56, y0, y0 + 0.62, 0x1f55b0, o);
        const px = 0.09;
        ['111', '101', '111', '100', '100'].forEach((row, j) => [...row].forEach((bit, i) => {
          if (bit !== '1') return;
          const a = u0 + 0.14 + (f.flip ? 2 - i : i) * px;
          f.rect(a, a + px, y0 + 0.5 - (j + 1) * px, y0 + 0.5 - j * px, 0xffffff, out + 0.015);
        }));
      }
      // open metal screen around the plant deck behind the upper box
      for (let s = 0.74; s <= 1.0; s += 0.018) {
        const p = P(s, 0.96);
        kit.box(p[0], G + 3.72, p[1], 0.06, 3.1, 0.06, STEEL);
      }
      for (const y of [G + 4.9, G + 6.75]) kit.beam([P(0.74, 0.96)[0], y, P(0.74, 0.96)[1]], [P(1, 0.96)[0], y, P(1, 0.96)[1]], 0.08, STEEL);

      // solar-powered pole on the footpath in front of the western stone box
      if (g === 0) {
        const p = P(0.45, -0.22), y = ground(...p);
        kit.cylinder(p[0], y - 0.1, p[1], 0.06, 4.6, STEEL, { seg: 8 });
        kit.box(p[0], y + 4.5, p[1], 1.2, 0.08, 0.7, 0x26344e);
        colliders.push({ r: ring(0.445, 0.455, -0.235, -0.205), top: y + 4.5 });
      }

      colliders.push({ r: tr, top: th }, { r: gr, top: gh }, { r: ring(0.66, 1.0, 0.06, 0.9), top: G + 8 });
      clear.push(ring(-0.06, 1.12, -0.2, 1.08));
    });

    return { colliders, clear };
  },
};
