// The hard courts beside the athletics track: four tennis courts east of it (blue acrylic in current aerial imagery,
// inside one high chain fence with light poles), and the tennis and netball courts to the north. Court rings and the
// fence line are OpenStreetMap ways; markings are to the standard court sizes.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const FENCE = [[197.8, -349.1], [227.9, -345.3], [232.6, -380.4], [237.1, -414.6], [207.3, -418.6], [202.8, -384.4]];
const MID_FENCE = [[202.8, -384.4], [232.6, -380.4]];
const TENNIS = [                                                        // four corners each, long sides 1-2 and 3-0
  [[209.0, -412.8], [219.9, -411.4], [216.7, -387.7], [205.9, -389.1]],
  [[222.7, -410.9], [233.6, -409.5], [230.5, -385.7], [219.6, -387.2]],
  [[204.3, -378.4], [215.2, -377.0], [212.1, -353.3], [201.2, -354.7]],
  [[218.2, -376.5], [229.1, -375.1], [225.9, -351.4], [215.1, -352.8]],
  [[-55.8, -542.6], [-45.9, -538.5], [-55.1, -516.2], [-65.0, -520.3]],
  [[-38.7, -508.8], [-48.7, -513.0], [-39.6, -535.0], [-29.6, -530.9]],
];
const NETBALL = [
  { c: [39.8, -374.4], u: [0.137, 0.991], tennis: false },              // beside the track
  { c: [-39.2, -522.0], u: [-0.382, 0.924], tennis: true },             // shared slab, netball over tennis
  { c: [-55.4, -529.4], u: [-0.382, 0.924], tennis: true },
];
const BLUE = 0x3d6f9e, SURROUND = 0x2f5478, LINE = 0xe9e6dc, YELLOW = 0xd9b53a, POST = 0x3a3f42, MESH = 0x23282a;

const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

export default {
  id: 'tennis-courts', name: 'Tennis and netball courts', replaces: [],
  build({ kit, world, ground }) {
    const colliders = [], UP = new THREE.Vector3(0, 1, 0);
    const G = (p, up) => new THREE.Vector3(p[0], ground(...p) + up, p[1]);
    /** A flat quad laid on the ground in pieces, so it follows any slope. */
    const sheet = (a, b, c, d, up, color, n = 6, m = 10) => {
      const at = (s, t) => [(a[0] * (1 - s) + b[0] * s) * (1 - t) + (d[0] * (1 - s) + c[0] * s) * t, (a[1] * (1 - s) + b[1] * s) * (1 - t) + (d[1] * (1 - s) + c[1] * s) * t];
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++)
        kit.quad(G(at(i / n, j / m), up), G(at((i + 1) / n, j / m), up), G(at((i + 1) / n, (j + 1) / m), up), G(at(i / n, (j + 1) / m), up), color, SURF.plain, UP);
    };
    /** A court frame: u across, v along, metres from its centre. */
    const frame = (c, along) => { const [ux, uz] = along; return (u, v) => [c[0] + along[0] * v - uz * u, c[1] + along[1] * v + ux * u]; };
    const line = (P, u0, v0, u1, v1, color = LINE, up = 0.09, w = 0.07) => {
      const a = P(u0, v0), b = P(u1, v1), d = unit(a, b), nx = -d[1] * w / 2, nz = d[0] * w / 2, k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let i = 0; i < k; i++) {
        const p = [a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k], q = [a[0] + (b[0] - a[0]) * (i + 1) / k, a[1] + (b[1] - a[1]) * (i + 1) / k];
        kit.quad(G([p[0] + nx, p[1] + nz], up), G([q[0] + nx, q[1] + nz], up), G([q[0] - nx, q[1] - nz], up), G([p[0] - nx, p[1] - nz], up), color, SURF.plain, UP);
      }
    };
    const post = (p, h, t = 0.09, color = POST) => kit.box(p[0], ground(...p) - 0.1, p[1], t, h + 0.1, t, color);

    // ---------- the fenced block of four ----------
    const E = FENCE;
    sheet(E[0], E[1], E[2], E[5], 0.045, SURROUND, 8, 10);
    sheet(E[5], E[2], E[3], E[4], 0.045, SURROUND, 8, 10);

    for (const q of TENNIS) {
      const c = [q.reduce((a, p) => a + p[0], 0) / 4, q.reduce((a, p) => a + p[1], 0) / 4];
      const along = unit(mid(q[0], q[1]), mid(q[2], q[3])), P = frame(c, along);
      if (c[0] < 0) sheet(P(-7, -15.5), P(7, -15.5), P(7, 15.5), P(-7, 15.5), 0.045, SURROUND, 5, 10);
      sheet(P(-5.49, -11.89), P(5.49, -11.89), P(5.49, 11.89), P(-5.49, 11.89), 0.065, BLUE, 4, 8);
      for (const v of [-11.89, 11.89]) line(P, -5.49, v, 5.49, v);
      for (const u of [-5.49, -4.12, 4.12, 5.49]) line(P, u, -11.89, u, 11.89);
      for (const v of [-6.4, 6.4]) line(P, -4.12, v, 4.12, v);
      line(P, 0, -6.4, 0, 6.4);
      // net: posts, white tape, a few dark cords
      for (const u of [-6.4, 6.4]) { post(P(u, 0), 1.07, 0.11); colliders.push({ r: [P(u - 0.1, -0.1), P(u + 0.1, -0.1), P(u + 0.1, 0.1), P(u - 0.1, 0.1)], top: ground(...P(u, 0)) + 1 }); }
      for (const [h, t, color] of [[0.94, 0.08, LINE], [0.7, 0.02, MESH], [0.46, 0.02, MESH], [0.22, 0.02, MESH]]) kit.beam(G(P(-6.4, 0), h).toArray(), G(P(6.4, 0), h).toArray(), t, color);
      for (let u = -6; u <= 6; u += 0.6) kit.beam(G(P(u, 0), 0.1).toArray(), G(P(u, 0), 0.92).toArray(), 0.015, MESH);
      colliders.push({ r: [P(-6.4, -0.12), P(6.4, -0.12), P(6.4, 0.12), P(-6.4, 0.12)], top: ground(...c) + 1 });
    }

    // ---------- netball ----------
    for (const { c, u, tennis } of NETBALL) {
      const P = frame(c, u);
      if (!tennis) sheet(P(-9, -17), P(9, -17), P(9, 17), P(-9, 17), 0.055, 0x4a7f6b, 4, 8);
      const col = tennis ? YELLOW : LINE, up = tennis ? 0.11 : 0.09;
      for (const v of [-15.25, -5.08, 5.08, 15.25]) line(P, -7.62, v, 7.62, v, col, up);
      for (const x of [-7.62, 7.62]) line(P, x, -15.25, x, 15.25, col, up);
      for (let i = 0; i < 12; i++) {                                                    // centre circle and goal circles
        const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2;
        line(P, Math.cos(a) * 0.45, Math.sin(a) * 0.45, Math.cos(b) * 0.45, Math.sin(b) * 0.45, col, up);
        if (i < 6) for (const s of [-1, 1]) line(P, Math.cos(a / 1) * 4.9, s * (15.25 - Math.sin(a) * 4.9), Math.cos(b / 1) * 4.9, s * (15.25 - Math.sin(b) * 4.9), col, up);
      }
      for (const v of [-15.4, 15.4]) {
        const p = P(0, v), y = ground(...p);
        post(p, 3.05, 0.1, 0xd8d5cc);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2, o = -Math.sign(v) * 0.22;
          const r = (t) => { const [x, z] = P(Math.cos(t) * 0.19, v + o + Math.sin(t) * 0.19); return [x, y + 3.05, z]; };
          kit.beam(r(a), r(b), 0.03, 0xd9662a);
        }
        colliders.push({ r: [P(-0.1, v - 0.1), P(0.1, v - 0.1), P(0.1, v + 0.1), P(-0.1, v + 0.1)], top: y + 3 });
      }
    }

    // ---------- chain fence, 3.6 m, with a gate on the west side and between the two pairs ----------
    const fence = (a, b, { gate = null, h = 3.6 } = {}) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = unit(a, b), at = (s) => [a[0] + d[0] * s, a[1] + d[1] * s];
      const spans = gate === null ? [[0, L]] : [[0, L * gate - 1], [L * gate + 1, L]];
      for (const [s0, s1] of spans) {
        const k = Math.max(1, Math.ceil((s1 - s0) / 2.8));
        for (let i = 0; i <= k; i++) post(at(s0 + (s1 - s0) * i / k), h);
        for (let i = 0; i < k; i++) {
          const p = at(s0 + (s1 - s0) * i / k), q = at(s0 + (s1 - s0) * (i + 1) / k);
          for (const y of [h - 0.05, 2.7, 1.95]) kit.beam(G(p, y).toArray(), G(q, y).toArray(), 0.03, MESH);
          for (const y of [0.25, 0.7, 1.15]) kit.beam(G(p, y).toArray(), G(q, y).toArray(), 0.09, MESH);     // shade cloth
          for (let j = 1; j < 6; j++) { const t = j / 6, m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; kit.beam(G(m, 0.1).toArray(), G(m, h - 0.05).toArray(), 0.012, MESH); }
        }
        const n = [-d[1] * 0.1, d[0] * 0.1], p = at(s0), q = at(s1);
        colliders.push({ r: [[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]], top: Math.max(ground(...p), ground(...q)) + h });
      }
    };
    E.forEach((p, i) => fence(p, E[(i + 1) % E.length], { gate: i === 5 ? 0.5 : null }));
    fence(...MID_FENCE, { gate: 0.5, h: 1.2 });

    for (const p of [E[0], E[1], E[2], E[3], E[4], E[5]]) {                              // light poles
      post(p, 9, 0.16, 0x8b9194);
      kit.box(p[0], ground(...p) + 8.9, p[1], 0.9, 0.22, 0.4, 0x5d6366);
      kit.box(p[0], ground(...p) + 8.84, p[1], 0.7, 0.06, 0.3, 0xfff1d8, { surf: SURF.lamp });
    }

    const pad = (ring, c) => ring.map(([x, z]) => [c[0] + (x - c[0]) * 1.06, c[1] + (z - c[1]) * 1.06]);
    const clear = [pad(FENCE, [217.5, -382]), ...TENNIS.map((q) => pad(q, mid(q[0], q[2])))];
    for (const { c, u } of NETBALL) { const P = frame(c, u); clear.push([P(-9, -17), P(9, -17), P(9, 17), P(-9, 17)]); }
    return { colliders, clear };
  },
};
