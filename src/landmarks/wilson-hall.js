// Wilson Hall (Bates Smart & McCutcheon, 1956): a cream-tan brick box in a pale concrete frame under a thin dark
// flat roof. East: a 36 m x 14.5 m steel-framed glass wall. North: textured brick over a glazed entry, with Tom Bass's
// bronze "Trial of Socrates". West: brick bays between concrete piers, four stone figures, a tall glazed bay at the
// south end and a low covered walk. South: textured brick with old-hall stone rosettes and the copper organ pod.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const BRICK = 0xc89b69, HEADER = 0xa9704a, SHADOW = 0x73503a, FRAME = 0xd3c5a8, STEEL = 0xd9d8d0;
const ROOF = 0x4c484a, BRONZE = 0x54666b, STONE = 0xd9d1bf, COPPER = 0x66493a, SEAM = 0x4c372e, DARK = 0x35383a;

export default {
  id: 'wilson-hall', name: 'Wilson Hall',
  replaces: ['w22979217'],
  build({ kit, ground, b }) {
    const bd = b('w22979217');
    const ne = bd.r[11], se = bd.r[0];
    const len = Math.hypot(se[0] - ne[0], se[1] - ne[1]);
    const ax = (se[0] - ne[0]) / len, az = (se[1] - ne[1]) / len;   // "south" down the hall
    const ex = az, ez = -ax;                                        // "east" across it
    const S = 52.2, W = 20.1, rot = Math.atan2(ax, az);
    const at = (e, s) => [ne[0] + ex * e + ax * s, ne[1] + ez * e + az * s];
    const rect = (e0, e1, s0, s1) => [at(e0, s0), at(e1, s0), at(e1, s1), at(e0, s1)];
    // The site falls about 1.8 m from the north entry to the south end: heights are measured from the entry floor,
    // and the basement and bluestone foundations show below it towards the south.
    const y = ground(...at(-W / 2, 0)), base = bd.y0 - 0.6, top = y + 16.5;
    const gl = (e, s) => ground(...at(e, s));
    const box = (e, s, y0, w, h, d, c, surf = 0) => { const [x, z] = at(e, s); kit.box(x, y0, z, w, h, d, c, { rot, surf }); };

    // A face frame for the line p0->p1 (outward normal on the right hand of travel, as kit.wall).
    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux, r = Math.atan2(-uz, ux);
      const n = new THREE.Vector3(nx, 0, nz);
      const pt = (u, v, off) => new THREE.Vector3(p0[0] + ux * u + nx * off, y + v, p0[1] + uz * u + nz * off);
      return {
        p0, p1, L, pt, n, r,
        /** flat panel, `off` metres proud of the face */
        panel: (u0, u1, v0, v1, off, c, surf = 0) => kit.quad(pt(u0, v0, off), pt(u1, v0, off), pt(u1, v1, off), pt(u0, v1, off), c, surf, n),
        /** box centred at u, from height v, its centre `off` outward */
        box: (u, v, off, w, h, d, c, surf = 0) => { const q = pt(u, v, off); kit.box(q.x, q.y, q.z, w, h, d, c, { rot: r, surf }); },
        wall: (openings, extra = {}) => kit.wall(p0, p1, base, top, BRICK, {
          surf: SURF.brick, ...extra,
          openings: openings.map(([u0, u1, v0, v1]) => ({ u: u0, w: u1 - u0, sill: y + v0 - base, h: v1 - v0 })),
        }),
      };
    };
    const north = face(at(-W, 0), at(0, 0)), east = face(at(0, 0), at(0, S));
    const south = face(at(0, S), at(-W, S)), west = face(at(-W, S), at(-W, 0));

    /** Projecting brick headers: the hall's woven texture (a pale face over a shadow line). */
    const weave = (f, u0, u1, v0, v1, skip = () => false) => {
      let row = 0;
      for (let v = v0; v < v1 - 0.2; v += 0.62, row++) {
        for (let u = u0 + (row % 2) * 0.46; u < u1 - 0.26; u += 0.92) {
          if (skip(u, v)) continue;
          f.panel(u, u + 0.24, v + 0.07, v + 0.17, 0.045, HEADER);
          f.panel(u, u + 0.24, v, v + 0.07, 0.04, SHADOW);
        }
      }
    };

    // ---- North: brick box over the recessed glass entry ----
    north.wall([[0.6, W - 0.6, 0.05, 4.3]], { depth: 0.9, glass: 0x3c4446, trim: FRAME });
    for (const u of [0.3, W - 0.3]) north.box(u, base - y, 0.02, 0.6, top - base, 0.34, FRAME);
    north.box(W / 2, 4.3, 0.04, W - 1.2, 0.34, 0.3, FRAME);
    north.box(W / 2, 16.05, 0.04, W - 1.2, 0.45, 0.24, FRAME);
    weave(north, 1.0, W - 1.0, 5.1, 15.7, (u, v) => u > 1.45 && u < 6.0 && v > 4.7 && v < 9.0);
    for (let u = 1.85; u < W - 1; u += 1.25) north.box(u, 0.05, -0.82, 0.07, 4.25, 0.08, DARK);
    north.box(W / 2, 2.65, -0.82, W - 1.2, 0.09, 0.08, DARK);
    for (const u of [7.1, 13.1]) {                                    // round columns
      const q = north.pt(u, base - y, -0.2);
      kit.cylinder(q.x, q.y, q.z, 0.27, y + 4.3 - base, FRAME, { seg: 10, open: true });
    }
    for (const u of [4.4, 16.4]) {                                    // the two door sets
      for (const d of [-1.35, -0.45, 0.45, 1.35]) north.box(u + d, 0.05, -0.76, 0.1, 2.55, 0.1, STEEL);
      north.box(u, 2.55, -0.76, 2.8, 0.12, 0.12, STEEL);
      north.box(u, 2.85, -0.72, 1.3, 0.45, 0.06, 0x2f6f9c);
    }

    // "The Trial of Socrates": bronze figures under two long pointed forms (west end of the north wall)
    const figure = (f, u, v, h, w, c, lean = 0) => {
      const a = f.pt(u, v, 0.22), top_ = f.pt(u + lean, v + h * 0.82, 0.24);
      kit.beam([a.x, a.y, a.z], [top_.x, top_.y, top_.z], w, c);
      const foot = f.pt(u, v, 0.14), sh = f.pt(u + lean * 0.7, v + h * 0.62, 0.14);
      for (const s of [-1, 1]) {
        const q = f.pt(u + s * w * 0.9, v, 0.14);
        kit.tri(foot, q, sh, c, 0, f.n);
      }
      f.box(u + lean * 1.15, v + h * 0.84, 0.26, w * 0.62, h * 0.16, 0.24, c);
    };
    const wedge = (f, u0, v0, u1, v1, u2, v2, c, off = 0.3) => kit.tri(f.pt(u0, v0, off), f.pt(u1, v1, off), f.pt(u2, v2, off), c, 0, f.n);
    [[2.0, 5.5, 2.4, 0.05], [2.7, 5.9, 2.3, 0.12], [3.3, 5.8, 2.1, -0.08], [4.1, 5.0, 2.6, 0.1], [4.8, 5.3, 2.7, -0.1], [5.4, 5.2, 2.5, -0.2]]
      .forEach(([u, v, h, l]) => {
        figure(north, u, v, h, 0.46, BRONZE, l);
        const a = north.pt(u + l, v + h * 0.62, 0.26), c = north.pt(u + l + (l < 0 ? -0.45 : 0.45), v + h * 1.12, 0.3);
        kit.beam([a.x, a.y, a.z], [c.x, c.y, c.z], 0.13, BRONZE);
      });
    wedge(north, 1.6, 8.5, 3.9, 8.15, 3.9, 8.95, BRONZE);
    wedge(north, 3.9, 8.15, 5.9, 8.6, 3.9, 8.95, BRONZE);
    wedge(north, 3.5, 7.2, 5.7, 8.1, 3.6, 5.6, 0x465458, 0.2);
    { const q = north.pt(3.9, 8.55, 0.34); kit.box(q.x, q.y - 0.25, q.z, 0.5, 0.5, 0.16, 0x6a7d80, { rot: north.r }); }

    // ---- East: brick strip with the name, then the great glass wall ----
    const g0 = 14.3, g1 = 50.3, gb = 0.08, gt = 15.4;                 // 36 m long, from the terrace floor
    east.wall([[g0, g1, gb, gt]], { depth: 0.28, glass: P.glass, trim: STEEL });
    const panes = 27, pw = (g1 - g0) / panes;
    for (let i = 0; i <= panes; i++) {
      const bay = i % 3 === 0;
      east.box(g0 + i * pw, gb, bay ? -0.13 : -0.2, bay ? 0.17 : 0.07, gt - gb, bay ? 0.24 : 0.1, STEEL);
    }
    for (const v of [2.5, 3.3, 5.7, 8.1, 10.5, 12.9, 14.5]) east.box((g0 + g1) / 2, v, -0.2, g1 - g0, 0.08, 0.09, STEEL);
    for (let i = 2; i < panes; i += 5) {                              // glazed door pairs opening onto the terrace
      for (const d of [0, 0.5, 1]) east.box(g0 + (i + d) * pw, gb, -0.16, 0.1, 2.45, 0.12, STEEL);
      for (const d of [0.4, 0.6]) east.box(g0 + (i + d) * pw, 1.0, -0.14, 0.04, 0.45, 0.08, DARK);
    }
    east.box((g0 + g1) / 2, gb - 0.16, 0.05, g1 - g0 + 0.3, 0.18, 0.2, FRAME);
    east.box((g0 + g1) / 2, gt, 0.02, g1 - g0 + 0.3, 0.14, 0.12, FRAME);
    for (const u of [0.3, S - 0.3]) east.box(u, base - y, 0.02, 0.6, top - base, 0.16, FRAME);
    east.box(S / 2, 16.15, 0.02, S - 1.2, 0.35, 0.12, FRAME);
    east.panel(10.4, 11.1, 14.9, 15.6, 0.04, STEEL);                   // small high window
    // "THE WILSON HALL" in small bronze letters
    let lu = 9.2;
    for (const c of 'THE WILSON HALL') {
      const w = c === ' ' ? 0.14 : c === 'I' ? 0.07 : 0.17;
      if (c !== ' ') east.panel(lu, lu + w, 1.7, 1.98, 0.04, DARK);
      lu += w + 0.07;
    }

    // bluestone foundations of the 1882 hall, showing as the ground drops
    const footing = (f, u0, u1, v1) => {
      f.panel(u0, u1, base - y, v1, 0.05, P.bluestone, SURF.stone);
      f.panel(u0, u1, v1, v1 + 0.14, 0.09, FRAME);
    };
    footing(east, 12.0, S, -0.45);

    // ---- South: textured brick, rosettes, copper organ pod ----
    south.wall([12.2, 13.9, 15.6, 17.3].map((u) => [u, u + 1.3, -1.15, -0.1]), { depth: 0.2, glass: P.glass, trim: FRAME });
    for (const u of [0.3, W - 0.3]) south.box(u, base - y, 0.02, 0.6, top - base, 0.16, FRAME);
    south.box(W / 2, 16.05, 0.02, W - 1.2, 0.45, 0.12, FRAME);
    weave(south, 1.0, W - 1.0, 0.8, 15.7, (u) => u > 0.8 && u < 7.2);
    for (const [u, v] of [[9.2, 4.2], [12.6, 7.4], [16.8, 5.3], [10.4, 10.6], [15.2, 12.2], [18.1, 9.4], [9.0, 13.8], [17.4, 14.4]]) {
      const q = south.pt(u, v, 0.06);
      kit.add(new THREE.CylinderGeometry(0.3, 0.36, 0.14, 8), STONE, SURF.stone,
        new THREE.Matrix4().makeRotationY(south.r).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(q.x, q.y, q.z));
    }
    // pod: D-shaped in plan, standing seams
    const pod = [at(-1.2, S - 0.1)];
    for (let i = 0; i <= 10; i++) {
      const t = (i / 10) * Math.PI, c = Math.cos(t), s = Math.sin(t);
      pod.push(at(-4.1 + 2.9 * Math.sign(c) * Math.abs(c) ** 0.7, S + 0.5 + 2.7 * s ** 0.7));
    }
    pod.push(at(-7.0, S - 0.1));
    const podTop = y + 15.0, podFoot = gl(-4.1, S + 2) + 0.4;
    kit.prism(pod, base, podTop, COPPER, { capColor: ROOF });
    for (let i = 1; i < pod.length - 1; i++) {
      const p = pod[i], q = pod[i + 1];
      for (const k of [0, 0.5]) {
        const x = p[0] + (q[0] - p[0]) * k, z = p[1] + (q[1] - p[1]) * k;
        kit.beam([x, podFoot, z], [x, podTop, z], 0.09, SEAM);
      }
      kit.beam([p[0], podTop - 0.05, p[1]], [q[0], podTop - 0.05, q[1]], 0.2, SEAM);
      kit.beam([p[0], podFoot, p[1]], [q[0], podFoot, q[1]], 0.2, SEAM);
    }

    // ---- West: tall glazed bay (south end), nine brick bays between concrete piers ----
    const gw = 5.6, bays = 9, bw = (S - gw) / bays;                    // u runs south -> north
    west.wall([[0.6, gw - 0.2, 2.8, 15.8]], { depth: 0.25, glass: P.glass, trim: STEEL });
    for (let i = 1; i < 5; i++) west.box(0.6 + i * (gw - 0.8) / 5, 2.8, -0.18, 0.07, 13.0, 0.09, STEEL);
    for (let i = 0; i < 5; i++) {                                     // staggered transoms
      for (let v = 3.9 + (i % 2) * 0.9; v < 15.6; v += 1.8) west.box(0.6 + (i + 0.5) * (gw - 0.8) / 5, v, -0.18, (gw - 0.8) / 5, 0.07, 0.09, STEEL);
    }
    for (let i = 0; i <= bays; i++) west.box(Math.min(gw + i * bw, S - 0.2), 2.6, 0.06, 0.32, top - y - 2.6, 0.24, FRAME);
    west.box(0.2, base - y, 0.02, 0.4, top - base, 0.16, FRAME);
    west.box(S / 2, 2.5, 0.03, S - 0.2, 0.3, 0.16, FRAME);
    west.box(S / 2, 16.15, 0.02, S - 0.2, 0.35, 0.12, FRAME);
    for (const i of [0, 2, 4, 6]) {                                    // four stone figures
      const u = gw + (i + 0.5) * bw;
      // blocky seated and standing figures, pale cast stone, on a shallow ledge
      west.box(u, 3.1, 0.18, 2.2, 0.16, 0.36, STONE);
      figure(west, u - 0.6, 3.25, 2.3, 0.6, STONE, 0.25);
      figure(west, u + 0.35, 3.25, 3.1, 0.66, STONE, -0.12);
      west.box(u + 0.65, 3.7, 0.3, 0.9, 0.55, 0.3, STONE);
      const p0 = west.pt(u + 0.25, 5.2, 0.3), p1 = west.pt(u - 0.85, 5.9, 0.3);
      kit.beam([p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], 0.2, STONE);
      west.box(u - 0.9, 5.75, 0.3, 0.55, 0.5, 0.18, STONE);
    }
    // ground-floor windows behind the walk
    for (let u = gw + 1.4; u < S - 10.5; u += 2.35) {
      const sill = gl(-W, S - u - 0.95) - y + 0.9;
      if (sill > 1.3) continue;
      west.panel(u, u + 1.9, sill, 2.0, 0.04, P.glass, SURF.glass);
      west.box(u + 0.95, sill, 0.07, 0.07, 2.0 - sill, 0.05, STEEL);
    }
    // covered walk: thin flat canopy on slender posts, then a low annex at the south-west corner
    const wS0 = 9.7, wS1 = 45.5;
    box(-W - 1.2, (wS0 + wS1) / 2, y + 2.3, 2.5, 0.22, wS1 - wS0, ROOF);
    box(-W - 2.43, (wS0 + wS1) / 2, y + 2.27, 0.08, 0.3, wS1 - wS0, FRAME);
    const posts = [];
    for (let s = wS0 + 0.2; s <= wS1; s += (wS1 - wS0 - 0.4) / 8) {
      box(-W - 2.25, s, base, 0.14, y + 2.3 - base, 0.14, DARK);
      posts.push({ r: rect(-W - 2.4, -W - 2.1, s - 0.15, s + 0.15), top: y + 2.55 });
    }
    const annex = rect(-W - 2.4, -W, wS1, S);
    kit.prism(annex, base, y + 2.45, BRICK, { surf: SURF.brick, cap: false });
    box(-W - 1.25, (wS1 + S) / 2, y + 2.45, 2.6, 0.25, S - wS1 + 0.2, FRAME);

    // ---- Roof: thin dark slab oversailing the frame ----
    box(-W / 2, S / 2, top, W + 0.9, 0.35, S + 0.9, ROOF);
    box(-W / 2, S / 2, top + 0.35, W - 1.4, 0.12, S - 1.4, 0x6a6668);

    // Low planting in front of the entry, clear of both doors
    for (const u of [9.0, 10.3, 11.4]) {
      north.box(u, base - y, 1.0, 1.15, 0.45 - (base - y), 0.9, 0x8f7f6c, SURF.stone);
      const q = north.pt(u, 0.9, 1.0);
      kit.add(new THREE.IcosahedronGeometry(0.62, 0), u > 10 && u < 11 ? 0x8a6a2c : 0x6e6c30, 0, new THREE.Matrix4().setPosition(q.x, q.y, q.z));
    }

    // South: the raised bed of glossy shrubs and silver birches between the walk and the hall (photosphere, 2017)
    const bed = rect(-W + 0.3, -7.6, S + 0.1, S + 3.5);
    for (let i = 0; i < 4; i++) {
      const p = bed[i], q = bed[(i + 1) % 4], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3);
      for (let k = 0; k < n; k++) {
        const a = [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n], c = [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n];
        const x = (a[0] + c[0]) / 2, z = (a[1] + c[1]) / 2;
        kit.box(x, ground(x, z) - 0.2, z, Math.hypot(c[0] - a[0], c[1] - a[1]) + 0.04, 0.52, 0.24, BRICK, { rot: Math.atan2(-(c[1] - a[1]), c[0] - a[0]), surf: SURF.brick });
      }
    }
    const leaf = (x, yy, z, r, c, sy) => kit.add(new THREE.IcosahedronGeometry(r, 0), c, 0,
      new THREE.Matrix4().makeRotationY(x * 5 + z).scale(new THREE.Vector3(1, sy, 1)).setPosition(x, yy, z));
    for (let i = 0; i < 24; i++) {
      const e = -W + 0.9 + (i % 12) * 1.03 + (i > 11 ? 0.45 : 0), s = S + (i > 11 ? 2.6 : 1.1) + ((i * 7) % 5) * 0.08;
      const [x, z] = at(e, s), r = 0.66 + ((i * 3) % 4) * 0.09;
      leaf(x, gl(e, s) + 0.55 + ((i * 5) % 3) * 0.12, z, r, [0x46602c, 0x55682e, 0x687032][(i * 2) % 3], 0.95);
    }
    for (const [e, s, h] of [[-18.2, 1.7, 8.5], [-15.1, 2.4, 7.2], [-12.4, 1.4, 9], [-9.2, 2.2, 7.6], [-5.6, 4.0, 8], [-2.6, 4.4, 6.8]]) {
      const [x, z] = at(e, S + s), g = gl(e, S + s);
      kit.beam([x, g - 0.2, z], [x + 0.25, g + h * 0.8, z - 0.15], 0.15, 0xd9d5c8);
      for (const k of [0.2, 0.36, 0.52]) kit.box(x + 0.31 * k, g + h * k, z - 0.19 * k, 0.17, 0.06, 0.17, 0x58524c);
      for (const [dx, dy, dz, r] of [[0.25, 0, 0, 0.75], [0.8, -0.9, 0.3, 0.55], [-0.4, -0.6, -0.3, 0.6], [0.2, -1.7, 0.5, 0.45], [0.2, 1.0, -0.2, 0.45]]) {
        leaf(x + dx, g + h * 0.8 + dy, z + dz, r, dy > 0 ? 0xd9b23c : 0xc09a34, 1.2);
      }
    }

    return {
      colliders: [bed, rect(-W, 0, 0, S), pod, annex, rect(-W + 8.5, -W + 12.2, -1.5, 0), ...posts],
      clear: [rect(-W - 3, 1.5, -2, S + 4)],
    };
  },
};
