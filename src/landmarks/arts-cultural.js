// Arts & Cultural Building (159), New Student Precinct (Lyons with Koning Eizenberg, NMBW, Greenaway and others, 2022).
// Gold aluminium-mesh veil on a steel frame, rippling ribbed balcony ribbons, curtain glazing, and the dark
// faceted-precast fly tower of the Union/Guild theatres set back in the south-west.
import { SURF } from '../kit.js';
import * as THREE from 'three';

const GOLD = 0xc2a35f, GOLD2 = 0xb49454, STEEL = 0xa9aaa6, RIB = 0xd8d6cf, RIB2 = 0xc4c3be, SOFFIT = 0x8f8d87;
const PANEL = 0xdcd9d0, CONC = 0xaaa498, CONC_D = 0x8d887e, DARK = 0x3e3d41, DARK2 = 0x525056, DARK3 = 0x343337;
const GLASS = 0x46525c, FRAME = 0x2b2a2d, BRICK = 0xae7450, SOLAR = 0x2c3442;

export default {
  id: 'arts-cultural', name: 'Arts & Cultural Building',
  replaces: ['w1112823873'],
  build({ kit, ground, b }) {
    const bd = b('w1112823873');
    // LOW: the amphitheatre (building-189's terrain) drops the ground a storey below G beside the south-east.
    const G = bd.y, base = bd.y0 - 6, ROOF = G + 16, LOW = 3.6;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // Frame on a wall line: u along p0->p1, o metres outward, y above G.
    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L;
      const n = V(uz, 0, -ux), rot = Math.atan2(-uz, ux);
      const at = (u, y, o = 0) => V(p0[0] + ux * u + n.x * o, G + y, p0[1] + uz * u + n.z * o);
      const f = {
        L, n, rot, at,
        p: (u, o = 0) => { const q = at(u, 0, o); return [q.x, q.z]; },
        box(u0, u1, y0, y1, o0, o1, c, surf = 0) {
          const q = at((u0 + u1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, G + y0, q.z, u1 - u0, y1 - y0, o1 - o0, c, { rot, surf });
        },
        quad(u0, u1, y0, y1, o, c, surf = 0) { kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), c, surf, n); },
      };
      return f;
    };

    // ---------------------------------------------------------------- core (set back behind veil and balconies)
    const core = [[217.3, -26.4], [265, -21.6], [265.2, 14.7], [267.2, 16.6], [266.6, 21.2], [261.1, 21.2],
      [246.2, 19.4], [246, 20.9], [212.8, 16.4], [214, 7.35], [214.8, 7.45], [217.7, -14.5], [215.4, -14.85]];
    for (let i = 0; i < core.length; i++) {
      const f = face(core[i], core[(i + 1) % core.length]);
      kit.wall(f.p(0), f.p(f.L), base, G - LOW, CONC_D, { surf: SURF.plain });
    }
    kit.flat(core, ROOF, 0x8b8a86);
    // parapet coping
    for (let i = 0; i < core.length; i++) {
      const f = face(core[i], core[(i + 1) % core.length]);
      f.box(0, f.L, 16, 16.45, -0.3, 0.06, 0xc6c4bd);
    }

    // Curtain wall: dark glazing with floor slabs and mullions.
    const glazing = (f, u0, u1, y0, y1, step = 1.5, floors = [4.5, 8.6, 12.7]) => {
      f.quad(u0, u1, y0, y1, 0, GLASS, SURF.curtain);
      const n = Math.max(1, Math.round((u1 - u0) / step));
      for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; f.box(u - 0.05, u + 0.05, y0, y1, 0, 0.1, FRAME); }
      for (const y of floors) if (y > y0 && y < y1) f.box(u0, u1, y - 0.2, y + 0.2, 0, 0.16, CONC);
    };
    const panels = (f, u0, u1, y0, y1, c = PANEL, w = 2.4, h = 3.1) => {
      f.quad(u0, u1, y0, y1, 0, c);
      for (let u = u0 + w; u < u1 - 0.2; u += w) f.box(u - 0.02, u + 0.02, y0, y1, 0, 0.012, 0x9d9a92);
      for (let y = y0 + h; y < y1 - 0.2; y += h) f.box(u0, u1, y - 0.02, y + 0.02, 0, 0.014, 0x9d9a92);
    };
    // Faceted precast: a field of shallow pyramids.
    const prisms = (f, u0, u1, y0, y1, o = 0, cw = 2.2, ch = 2.2) => {
      const nu = Math.max(1, Math.round((u1 - u0) / cw)), nv = Math.max(1, Math.round((y1 - y0) / ch));
      const w = (u1 - u0) / nu, h = (y1 - y0) / nv;
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = u0 + i * w, c = y0 + j * h;
        const P = [f.at(a, c, o), f.at(a + w, c, o), f.at(a + w, c + h, o), f.at(a, c + h, o)];
        const tip = f.at(a + w * ((i + j) % 2 ? 0.34 : 0.66), c + h * 0.5, o + 0.4);
        const col = [DARK, DARK2, DARK3, DARK];
        for (let k = 0; k < 4; k++) kit.tri(P[k], P[(k + 1) % 4], tip, col[k], 0, f.n);
      }
    };

    // ---- north (Monash Road): u runs west -> east
    const N = face(core[0], core[1]);
    glazing(N, 0, N.L, -LOW, 4.5, 2.2);
    prisms(N, 0, 17, 4.5, 16);
    panels(N, 17, 36, 4.5, 16);
    glazing(N, 36, 44, 4.5, 16, 1.6);
    panels(N, 44, N.L, 4.5, 16);
    for (const u of [20, 23.4, 26.8, 30.2]) for (const y of [5.4, 9.5, 13.4]) { N.quad(u, u + 1.6, y, y + 2.1, 0.03, GLASS, SURF.glass); }

    // ---- east (amphitheatre): u runs north -> south
    const E = face(core[1], core[2]);
    glazing(E, 0, E.L, -LOW, 16, 1.5, [-0.3, 4.5, 8.6, 12.7]);
    E.quad(0, E.L, 15.2, 16, 0.18, PANEL);
    // glazed entrance bay with doors, at whatever level the ground is there
    {
      const [x, z] = E.p(27, 1), y = Math.max(-LOW, ground(x, z) - G);
      E.box(24, 30, y, y + 3.1, 0.05, 0.3, FRAME);
      for (let u = 24.2; u < 29.5; u += 1.45) E.quad(u, u + 1.25, y + 0.05, y + 2.7, 0.32, 0x66747c, SURF.glass);
      E.box(22.8, 31.2, y + 3.2, y + 3.45, 0, 1.6, STEEL);
    }

    // ---- south-east corner and south (laneway), west (Porters Lane): concrete, panel and punched windows
    const plain = (i, color, surf, windows) => {
      const f = face(core[i], core[(i + 1) % core.length]);
      const openings = [];
      if (windows && f.L > 4) {
        const n = Math.floor((f.L - 1) / 3.6), pad = (f.L - n * 3.6) / 2;
        for (let k = 0; k < n; k++) for (const y of [-3.2, 0.4, 5.2, 9.3]) {
          openings.push({ u: pad + k * 3.6 + 0.6, w: y < 1 ? 2.4 : 1.5 + 0.9 * ((k + (y > 9 ? 1 : 0)) % 2), sill: y + LOW, h: y < 1 ? 3 : 2.3 });
        }
      }
      kit.wall(f.p(0), f.p(f.L), G - LOW, ROOF, color, { surf, openings, glass: GLASS, depth: 0.25, trim: FRAME });
      // precast panel joints at the floor lines
      for (const y of [-0.2, 3.9, 8.2, 12.3]) f.box(0, f.L, y - 0.03, y + 0.03, 0, 0.012, CONC_D);
    };
    plain(2, PANEL, 0, false);
    plain(3, CONC, SURF.plain, false);
    plain(4, CONC, SURF.plain, true);
    plain(5, CONC, SURF.plain, true);
    plain(6, CONC, SURF.plain, false);
    plain(7, PANEL, 0, true);
    plain(8, CONC, SURF.plain, true);
    plain(9, CONC, SURF.plain, false);
    plain(10, PANEL, 0, true);
    plain(11, PANEL, 0, false);
    plain(12, CONC, SURF.plain, true);

    // ---------------------------------------------------------------- gold mesh veil
    // Real slats with gaps, so the glazing and balconies show through. holes: [u0,u1,y0,y1].
    const slat = (f, u0, u1, y0, y1, o, c) => {
      const P = [f.at(u0, y0, o), f.at(u1, y0, o), f.at(u1, y1, o), f.at(u0, y1, o)];
      kit.quad(...P, c, 0, f.n);
      kit.quad(...P, c, 0, f.n.clone().negate());
    };
    const veil = (f, u0, u1, y0, y1, o = 0, holes = []) => {
      const n = Math.max(1, Math.round((u1 - u0) / 0.36)), w = (u1 - u0) / n;
      for (let i = 0; i < n; i++) {
        const a = u0 + i * w, m = a + w / 2;
        let spans = [[y0, y1]];
        for (const [h0, h1, v0, v1] of holes) {
          if (m < h0 || m > h1) continue;
          spans = spans.flatMap(([s, t]) => (v1 <= s || v0 >= t ? [[s, t]] : [[s, v0], [v1, t]].filter(([p, q]) => q - p > 0.1)));
        }
        const col = Math.floor((m - u0) / 2.6) % 2 ? GOLD : GOLD2;
        for (const [s, t] of spans) slat(f, a, a + w * 0.64, s, t, o, col);
      }
      // frame: posts and rails, broken at the openings
      const open = (u, y) => holes.some(([h0, h1, v0, v1]) => u > h0 + 0.05 && u < h1 - 0.05 && y > v0 + 0.05 && y < v1 - 0.05);
      const np = Math.max(1, Math.round((u1 - u0) / 2.6));
      const ys = [y0];
      for (let y = y0 + 3.4; y < y1 - 1.2; y += 3.4) ys.push(y);
      ys.push(y1);
      for (let i = 0; i <= np; i++) {
        const u = u0 + (u1 - u0) * i / np;
        for (let j = 0; j + 1 < ys.length; j++) if (!open(u, (ys[j] + ys[j + 1]) / 2)) f.box(u - 0.045, u + 0.045, ys[j], ys[j + 1], o - 0.1, o + 0.04, 0xd3c08c);
      }
      for (const y of ys) for (let i = 0; i < np; i++) {
        const a = u0 + (u1 - u0) * i / np, c = u0 + (u1 - u0) * (i + 1) / np;
        if (!open((a + c) / 2, y)) f.box(a, c, y - 0.06, y + 0.06, o - 0.1, o + 0.06, 0xd3c08c);
      }
      for (const [h0, h1, v0, v1] of holes) {
        f.box(h0, h1, v0 - 0.12, v0 + 0.05, o - 0.3, o + 0.1, STEEL); f.box(h0, h1, v1 - 0.05, v1 + 0.12, o - 0.3, o + 0.1, STEEL);
        for (const h of [h0, h1]) f.box(h - 0.1, h + 0.1, v0, v1, o - 0.3, o + 0.1, STEEL);
      }
    };
    // struts from the core back to the veil, with diagonals
    const struts = (f, u0, u1, y, o, back) => {
      const n = Math.max(1, Math.round((u1 - u0) / 2.6));
      for (let i = 0; i <= n; i++) {
        const u = u0 + (u1 - u0) * i / n;
        const a = f.at(u, y, back), c = f.at(u, y, o);
        kit.beam([a.x, a.y, a.z], [c.x, c.y, c.z], 0.14, STEEL);
        const d = f.at(u, y - 2.4, back);
        kit.beam([d.x, d.y, d.z], [c.x, c.y, c.z], 0.08, STEEL);
      }
    };

    const NV = face([217.2, -29.6], [267.6, -24.6]);
    veil(NV, 0, 16.5, 4.6, 18.8, 0, [[11, 16.5, 4.6, 8.4]]);      // western prow
    veil(NV, 19.5, 35, 9.2, 18);
    veil(NV, 44.5, NV.L, 0.8, 18, 0.05);                           // full-height panel at the north-east corner
    struts(NV, 0, 35, 17.8, -0.1, -3.2);
    struts(NV, 44.5, NV.L, 17.8, -0.1, -3.2);
    { // rounded crest on the western prow
      const k = 10;
      for (let i = 0; i < k; i++) {
        const u0 = 16.5 * i / k, u1 = 16.5 * (i + 1) / k;
        const h = (u) => 18.8 + 1.5 * Math.sin(Math.min(1, u / 9) * Math.PI);
        const a = NV.at(u0, h(u0)), c = NV.at(u1, h(u1));
        kit.beam([a.x, a.y, a.z], [c.x, c.y, c.z], 0.16, STEEL);
        for (let u = u0; u < u1 - 0.1; u += 0.36) slat(NV, u, u + 0.23, 18.85, h(u), 0, GOLD);
      }
    }
    // west return of the prow
    const PW = face([217.2, -24.8], [217.2, -29.6]);
    veil(PW, 0, PW.L, 4.6, 18.8);

    const EV = face([268.4, -24.6], [268.8, 17.4]);
    veil(EV, 0, 8.4, 4.2, 18);                                     // north-east corner box
    veil(EV, 28, EV.L, 4.6, 19.2, 0, [[30.5, 39.5, 5.6, 14.2]]);   // southern box with the balcony opening
    struts(EV, 0, 8.4, 17.8, -0.1, -3.2);
    struts(EV, 28, EV.L, 19, -0.1, -3.4);
    // returns closing the two boxes
    const r1 = face([268.8, 17.4], [265.4, 17.4]);
    veil(r1, 0, r1.L, 4.6, 19.2);
    const r2 = face([265.1, 3.45], [268.75, 3.4]);
    veil(r2, 0, r2.L, 4.6, 19.2);

    // ---------------------------------------------------------------- rippling balcony ribbons
    // Belly-shaped ribbed band following a wavy line off a wall frame; o(u) = outward reach, y(u) = floor height.
    const ribbon = (f, u0, u1, yf, of, { h = 1.35, rail = true } = {}) => {
      const n = Math.max(2, Math.round((u1 - u0) / 0.55));
      const prof = [[-0.55, -0.15], [0.05, 0.25], [0.12, 0.8], [-0.2, h]];   // [out, up]
      const pts = (i) => {
        const u = u0 + (u1 - u0) * i / n, edge = Math.min(1, Math.min(i, n - i) / 4);
        const o = 0.6 + (of(u) - 0.6) * Math.sqrt(edge), y = yf(u);
        return { u, o, y, p: prof.map(([a, c]) => f.at(u, y + c, o + a)) };
      };
      let A = pts(0);
      for (let i = 1; i <= n; i++) {
        const B = pts(i), col = i % 2 ? RIB : RIB2;
        for (let k = 0; k + 1 < prof.length; k++) {
          const out = f.n.clone(); out.y = k === 0 ? -0.7 : k === 2 ? 0.5 : 0;
          kit.quad(A.p[k], B.p[k], B.p[k + 1], A.p[k + 1], col, 0, out);
        }
        kit.quad(f.at(A.u, A.y - 0.15, 0), f.at(B.u, B.y - 0.15, 0), B.p[0], A.p[0], SOFFIT, 0, V(0, -1, 0));
        kit.quad(f.at(A.u, A.y + 0.25, 0), f.at(B.u, B.y + 0.25, 0), f.at(B.u, B.y + 0.25, B.o - 0.2), f.at(A.u, A.y + 0.25, A.o - 0.2), CONC, 0, V(0, 1, 0));
        if (rail) {
          const a = f.at(A.u, A.y + h + 0.75, A.o - 0.28), c = f.at(B.u, B.y + h + 0.75, B.o - 0.28);
          kit.beam([a.x, a.y, a.z], [c.x, c.y, c.z], 0.07, STEEL);
          if (i % 3 === 0) { const d = f.at(B.u, B.y + h, B.o - 0.28); kit.beam([d.x, d.y, d.z], [c.x, c.y, c.z], 0.05, STEEL); }
        }
        A = B;
      }
    };
    const wave = (mean, amp, len, phase) => (u) => mean + amp * Math.sin((u / len) * Math.PI * 2 + phase);
    // east face: three tiers
    ribbon(E, 4, 27, wave(3.9, 0.45, 17, 0.5), wave(4.6, 1.2, 14, 0));
    ribbon(E, 2.5, 26, wave(8.5, 0.55, 19, 2.6), wave(4.3, 1.4, 12, 2.2));
    ribbon(E, 4.5, 27.5, wave(12.6, 0.5, 15, 4.2), wave(3.9, 1.3, 15, 4));
    // two stacked bulges in the southern box
    ribbon(E, 28.8, 36.3, () => 6.3, wave(4.4, 0.7, 15, 0.3), { h: 1.6 });
    ribbon(E, 28.8, 36.3, () => 10.6, wave(4.4, 0.7, 15, 0.3), { h: 1.6 });
    // north face, between and under the veil panels
    ribbon(N, 17.5, 47, wave(4.6, 0.5, 18, 1), wave(3.0, 0.8, 13, 0.5));
    ribbon(N, 33, 46, wave(9, 0.4, 13, 3), wave(2.4, 0.7, 11, 1.5));

    // ---------------------------------------------------------------- ground floor: columns, canopy, coffee kiosk
    const col = (x, z, top, r = 0.32) => kit.cylinder(x, base, z, r, G + top - base, CONC, { seg: 8 });
    for (const u of [2, 9, 16, 23, 30, 47]) { const [x, z] = NV.p(u, -0.6); col(x, z, 4.6); }
    for (const u of [8, 15, 22, 31, 40]) { const [x, z] = EV.p(u, -0.5); col(x, z, u > 28 || u < 9 ? 4.6 : 3.8); }
    NV.box(0, 16.5, 4.15, 4.6, -3.3, 0.1, PANEL);
    EV.box(28, EV.L, 4.15, 4.6, -3.4, 0.1, PANEL);

    const KX = 255.6, KZ = -25.2, gk = ground(KX, KZ - 2.6);
    kit.cylinder(KX, base, KZ, 2.5, gk + 1.1 - base, BRICK, { seg: 16, surf: SURF.brick });
    kit.cylinder(KX, gk + 1.1, KZ, 2.35, 1.5, DARK3, { seg: 16, surf: SURF.glass });
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2;
      kit.box(KX + Math.sin(a) * 2.38, gk + 1.1, KZ + Math.cos(a) * 2.38, 0.1, 1.5, 0.1, RIB, { rot: a });
    }
    kit.cylinder(KX, gk + 1.05, KZ, 2.72, 0.1, 0xc9c5ba, { seg: 16 });
    kit.cylinder(KX, gk + 2.6, KZ, 2.9, 0.16, RIB, { seg: 16 });
    kit.cylinder(KX, gk + 2.76, KZ, 2.55, 0.75, BRICK, { seg: 16, surf: SURF.brick });

    // ---------------------------------------------------------------- fly tower and roof plant
    const tower = [[218.6, -6], [240.5, -4], [240.5, 15.5], [216.4, 13.6]];
    for (let i = 0; i < 4; i++) {
      const f = face(tower[i], tower[(i + 1) % 4]);
      prisms(f, 0, f.L, 16, 25.2);
      f.box(0, f.L, 25.2, 25.55, -0.25, 0.45, 0x6c6a6e);
    }
    kit.flat(tower, G + 25.2, 0x55545a);

    // white plant enclosure with tilted solar panels
    const plant = [[245, -17], [261.5, -15.5], [261.5, 2], [245, 1]];
    kit.prism(plant, ROOF, G + 19.4, 0xe2e0d9, { capColor: 0x9a9994 });
    for (let i = 0; i < 4; i++) {
      const f = face(plant[i], plant[(i + 1) % 4]);
      for (let u = 2; u < f.L - 0.5; u += 2) f.box(u - 0.025, u + 0.025, 16, 19.4, 0, 0.03, 0xaaa89f);
    }
    for (let z = -13.6; z < 0; z += 2.6) {
      kit.quad(V(246.5, G + 19.55, z), V(260, G + 19.55, z + 0.6), V(260, G + 20.15, z + 2), V(246.5, G + 20.15, z + 1.4), SOLAR, SURF.glass, V(0, 1, -0.4));
    }
    // flues and a lift overrun
    kit.box(252, ROOF, 11, 5, 3, 4.5, CONC);
    for (const [x, z] of [[232, -12], [236, -11.6], [240, -11.2]]) kit.cylinder(x, ROOF, z, 0.7, 1.4, STEEL, { seg: 8 });
    // roof-terrace glass balustrade behind the northern veil
    N.box(0, N.L, 16.45, 17.3, -0.55, -0.5, 0x9fb0b4, SURF.glass);

    return { colliders: [bd.r, core, [[253, -27.6], [258.2, -27.6], [258.2, -22.8], [253, -22.8]]] };
  },
};
