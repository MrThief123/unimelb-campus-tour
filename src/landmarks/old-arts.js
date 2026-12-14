// Old Arts (Building 149, 1919-24, PWD): golden freestone Tudor Gothic ranges round a flat centre, with the clock tower
// near the south-east corner. Built in a local frame squared to the building: u = east, v = south, origin at the
// south-east corner of the OSM footprint, heights in metres above the median ground (b.y).
import { SURF } from '../kit.js';
import * as THREE from 'three';

const STONE = 0xb58a4c, STONE2 = 0xa67c44, DRESS = 0xc9a567, BAND = 0x8c683c;
const SLATE = 0x55535f, LEAD = 0x827d7c, GLASS = 0x453f42, DOOR = 0x4a3022, IRON = 0x2e2a2b, FACE = 0xe9e2cc, COPPER = 0x6f9c86;

const O = [8.53, -61.52], TH = Math.atan2(5.18, 36.65), C = Math.cos(TH), S = Math.sin(TH), ROT = -TH;
const W = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];
const rect = (u0, u1, v0, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];

const EAVE = 10.5;                      // main eaves / parapet
const TU = -3, TV = -10.2, TH2 = 3.8;   // tower centre and half width
const TOP = 25.6;                       // tower parapet base

export default {
  id: 'old-arts', name: 'Old Arts Building',
  replaces: ['w22952361'],
  build({ kit, ground, b }) {
    const bd = b('w22952361'), G = bd.y, BOT = bd.y0 - 0.6;
    const Y = (h) => G + h;

    const V3 = (u, h, v) => { const [x, z] = W(u, v); return new THREE.Vector3(x, Y(h), z); };
    const box = (u, h0, v, du, dh, dv, col, surf = SURF.stone) => { const [x, z] = W(u, v); kit.box(x, Y(h0), z, du, dh, dv, col, { rot: ROT, surf }); };
    const beam = (a, c, t, col, surf = SURF.plain) => { const p = V3(...a), q = V3(...c); kit.beam([p.x, p.y, p.z], [q.x, q.y, q.z], t, col, { surf }); };
    const cyl = (u, h0, v, r, h, col, o = {}) => { const [x, z] = W(u, v); kit.cylinder(x, Y(h0), z, r, h, col, { seg: 8, rot: ROT + Math.PI / 8, surf: SURF.stone, ...o }); };

    // A facade: a straight run a->b (local [u,v], walked so that it faces outward). Returns helpers in (t, h, out).
    const face = (a, c) => {
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), du = (c[0] - a[0]) / L, dv = (c[1] - a[1]) / L;
      const at = (t, out = 0) => [a[0] + du * t + dv * out, a[1] + dv * t - du * out];
      const alongU = Math.abs(du) > Math.abs(dv);
      return {
        a, c, L, at,
        // box sitting on the facade: centre t, bottom h, width w, height hh, standing `d` proud
        slab(t, h, w, hh, d, col, surf = SURF.stone) {
          const [u, v] = at(t, d / 2 - 0.02);
          box(u, h, v, alongU ? w : d + 0.04, hh, alongU ? d + 0.04 : w, col, surf);
        },
        wall(h0, h1, openings, col = STONE, o = {}) {
          kit.wall(W(...a), W(...c), h0 === null ? BOT : Y(h0), Y(h1), col, {
            openings: openings.map((p) => ({ ...p, sill: Y(p.sill) - (h0 === null ? BOT : Y(h0)) })),
            depth: 0.32, glass: GLASS, trim: DRESS, mullion: DRESS, ...o,
          });
        },
      };
    };

    // Mullioned window with its hood mould; t = centre.
    const win = (f, t, sill, w, h, list, sillStone = true) => {
      list.push({ u: t - w / 2, w, sill, h });
      f.slab(t, sill + h + 0.08, w + 0.45, 0.2, 0.17, DRESS);
      if (sillStone) f.slab(t, sill - 0.18, w + 0.2, 0.18, 0.12, DRESS);
    };
    // Two storeys of windows spread along a facade.
    const bays = (f, { pitch = 3.6, w = 1.5, top = EAVE, buttress = false, parapet = true, skip = () => false } = {}) => {
      const list = [], n = Math.floor((f.L - 0.6) / pitch);
      if (n < 1) {
        if (f.L > 1.9) { const ww = Math.min(1, f.L - 1); win(f, f.L / 2, 1.3, ww, 2.4, list, false); win(f, f.L / 2, 6, ww, 2.6, list, false); }
      } else {
        const p = f.L / n;
        for (let i = 0; i < n; i++) {
          const t = p * (i + 0.5);
          if (skip(t)) continue;
          win(f, t, 1.3, w, 2.4, list, false); win(f, t, 6, w, 2.7, list, false);
        }
        if (buttress) for (let i = 1; i < n; i++) { f.slab(p * i, -1.2, 0.6, 6, 0.45, STONE2); f.slab(p * i, 4.8, 0.45, 4.4, 0.25, STONE2); }
      }
      f.wall(null, top, list);
      f.slab(f.L / 2, -0.6, f.L, 1.25, 0.12, STONE2);
      f.slab(f.L / 2, 4.75, f.L, 0.22, 0.14, DRESS);
      if (parapet) { f.slab(f.L / 2, top - 0.75, f.L, 0.2, 0.2, DRESS); f.slab(f.L / 2, top, f.L, 0.22, 0.24, DRESS); }
    };

    // Octagonal pinnacle with a moulded cap.
    const pinnacle = (u, h0, v, r, h) => {
      cyl(u, h0, v, r, h, STONE, {});
      cyl(u, h0 + h - 0.45, v, r * 1.3, 0.18, DRESS); cyl(u, h0 + h, v, r * 1.25, 0.2, DRESS);
      cyl(u, h0 + h + 0.2, v, r * 0.8, 0.45, DRESS, { rTop: 0.05 });
    };

    // Gabled front on a facade run, with its slate roof running `back` metres behind it.
    const gable = (f, eave, peak, back, { pins = true, slit = true, attic = false } = {}) => {
      const h = f.L / 2, P = (t, y, out = 0) => { const [u, v] = f.at(t, out); return V3(u, y, v); };
      const n = P(h, 0, 1).sub(P(h, 0, 0));
      kit.tri(P(0, eave), P(f.L, eave), P(h, peak), STONE, SURF.stone, n);
      kit.tri(P(0, eave, -0.35), P(f.L, eave, -0.35), P(h, peak, -0.35), STONE, SURF.stone, n.clone().negate());
      for (const t of [0, f.L]) {
        const [u0, v0] = f.at(t, -0.1), [u1, v1] = f.at(h, -0.1);
        beam([u0, eave + 0.1, v0], [u1, peak + 0.15, v1], 0.42, DRESS, SURF.stone);
        if (pins) { const [u, v] = f.at(t === 0 ? 0.25 : f.L - 0.25, -0.05); pinnacle(u, eave - 0.6, v, 0.3, 2.1); }
      }
      { const [u, v] = f.at(h, -0.1); pinnacle(u, peak - 0.2, v, 0.22, 0.9); }
      if (slit) { f.slab(h, eave + (peak - eave) * 0.22, 0.28, 1.2, 0.05, GLASS, SURF.plain); f.slab(h, eave + (peak - eave) * 0.22 + 1.25, 0.7, 0.15, 0.14, DRESS); }
      if (attic) for (const s of [-0.3, 0.3]) f.slab(h + s, eave + 0.3, 0.38, 1.1, 0.05, GLASS, SURF.plain);
      f.slab(h, eave - 0.1, f.L - 1, 0.18, 0.12, DRESS);
      // roof behind, ridge perpendicular to the facade
      const [u, v] = f.at(h, -(back + 0.3) / 2), alongU = Math.abs(f.c[0] - f.a[0]) > Math.abs(f.c[1] - f.a[1]);
      const [x, z] = W(u, v);
      kit.roof(x, Y(eave), z, back - 0.3, f.L, peak - eave - 0.25, SLATE, { rot: ROT + (alongU ? Math.PI / 2 : 0), overhang: 0, gableColor: STONE });
    };

    // Long slate range: ridge along u or v.
    const range = (u0, u1, v0, v1, peak, eave = EAVE, hip = 0) => {
      const alongU = u1 - u0 > v1 - v0, [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2);
      kit.roof(x, Y(eave), z, alongU ? u1 - u0 : v1 - v0, alongU ? v1 - v0 : u1 - u0, peak - eave, SLATE,
        { rot: ROT + (alongU ? 0 : Math.PI / 2), overhang: 0, hip, gableColor: STONE });
      const m = alongU ? (v0 + v1) / 2 : (u0 + u1) / 2;
      if (alongU) beam([u0 + hip, peak, m], [u1 - hip, peak, m], 0.22, LEAD);
      else beam([m, peak, v0 + hip], [m, peak, v1 - hip], 0.22, LEAD);
    };

    // ---------- south front, east to west ----------
    // low parapeted corner in front of the tower
    const se = face([0, 0], [-2.5, 0]);
    { const l = []; win(se, 1.25, 1.3, 1.1, 2.4, l); se.wall(null, 5.4, l); }
    const se2 = face([0, -6.4], [0, 0]);
    { const l = []; win(se2, 3.2, 1.3, 1.5, 2.4, l); se2.wall(null, 5.4, l); }
    for (const f of [se, se2]) {
      f.slab(f.L / 2, 4.75, f.L, 0.22, 0.14, DRESS);
      for (let t = 0.35; t < f.L; t += 1.1) f.slab(t, 5.4, 0.6, 0.55, 0.08, DRESS);
    }
    kit.flat(rect(-2.6, 0, -6.4, 0), Y(5.2), LEAD);
    // south-east gabled bay (south and east gables)
    const bayS = face([-2.5, 0.45], [-11.2, 0.45]);
    {
      const l = [];
      for (const t of [2.3, 6.3]) { win(bayS, t, 1.3, 1.45, 2.5, l); win(bayS, t, 6.1, 1.45, 2.8, l); }
      bayS.wall(null, EAVE, l);
      for (const t of [0.3, 4.35, 8.4]) { bayS.slab(t, -1.2, 0.6, 5.9, 0.5, STONE2); bayS.slab(t, 4.7, 0.45, 4.9, 0.25, STONE2); }
      bayS.slab(4.35, 4.75, 8.7, 0.22, 0.16, DRESS);
    }
    gable(bayS, EAVE, 15, 11, { attic: true, slit: false });
    const bayE = face([-2.5, -6.4], [-2.5, 0.45]);
    { const l = []; win(bayE, 3.4, 1.3, 1.6, 2.5, l); win(bayE, 3.4, 6.1, 1.6, 2.8, l); bayE.wall(null, EAVE, l); }
    bayE.slab(6.55, -1.2, 0.6, 9.5, 0.3, STONE2); bayE.slab(3.4, 4.75, 6.8, 0.22, 0.16, DRESS);
    gable(bayE, EAVE, 14.4, 5, { pins: false });
    face([-11.2, 0.45], [-11.2, 0]).wall(null, EAVE, []);

    // middle gable with the two-storey porch in front
    const mid = face([-11.2, 0], [-20.8, 0]);
    { const l = []; for (const t of [2.4, 4.8, 7.2]) win(mid, t, 6.4, 1.15, 2.5, l); mid.wall(null, EAVE, l); }
    gable(mid, EAVE, 15.4, 10);
    const porch = face([-12, 1.9], [-20, 1.9]);
    {
      const l = []; for (const t of [1.6, 4, 6.4]) win(porch, t, 1.3, 1.1, 2.3, l);
      porch.wall(null, 5.5, l);
      face([-12, 0], [-12, 1.9]).wall(null, 5.5, []); face([-20, 1.9], [-20, 0]).wall(null, 5.5, []);
      porch.slab(4, 4.6, 8, 0.25, 0.18, DRESS); porch.slab(4, 5.4, 8.1, 0.18, 0.2, DRESS);
      for (let t = 0.45; t < 8; t += 1.18) porch.slab(t, 5.55, 0.65, 0.6, 0.06, DRESS);
      for (const t of [0.2, 2.8, 5.2, 7.8]) porch.slab(t, -1.2, 0.5, 6.2, 0.4, STONE2);
      kit.flat(rect(-20, -12, 0, 1.9), Y(5.3), LEAD);
    }

    // entrance bay: arched door under a tall traceried window
    const ent = face([-20.8, 0.6], [-25.8, 0.6]);
    {
      const dg = ground(...W(-23.3, 1.3)) - G;
      const door = [{ u: 1.35, w: 2.3, sill: dg + 0.05, h: 3.7, arch: 'tudor' }];
      ent.wall(null, 5, door, STONE, { glass: null, depth: 0.6 });
      { const [u, v] = ent.at(2.5, -0.62); box(u, dg - 0.3, v, 2.5, 4.3, 0.1, DOOR, SURF.plain); }
      ent.slab(2.5, dg, 0.08, 2.6, -0.5, IRON, SURF.plain);
      const up = []; win(ent, 2.5, 5.8, 1.9, 4.2, up);
      ent.wall(5, 11.4, up);
      ent.slab(2.5, 7.9, 1.9, 0.14, 0.02, DRESS);
      ent.slab(2.5, dg + 3.85, 3.1, 0.24, 0.22, DRESS); ent.slab(2.5, 4.9, 5, 0.22, 0.16, DRESS);
      for (const t of [0.3, 4.7]) { ent.slab(t, -1.2, 0.6, 6, 0.55, STONE2); ent.slab(t, 4.8, 0.45, 5, 0.25, STONE2); }
      ent.slab(2.5, dg - 0.1, 3.2, 0.22, 0.7, LEAD);
      face([-20.8, 0], [-20.8, 0.6]).wall(null, 11.4, []); face([-25.8, 0.6], [-25.8, 0]).wall(null, 11.4, []);
    }
    gable(ent, 11.4, 14.2, 8);

    // western gable and end bay
    const west = face([-25.8, 0.25], [-33.8, 0.25]);
    {
      const l = [];
      for (const t of [2.4, 5.6]) { win(west, t, 1.3, 1.5, 2.5, l); win(west, t, 6.1, 1.5, 2.8, l); }
      west.wall(null, EAVE, l);
      for (const t of [0.3, 4, 7.7]) { west.slab(t, -1.2, 0.55, 5.9, 0.45, STONE2); west.slab(t, 4.7, 0.4, 4.6, 0.22, STONE2); }
      west.slab(4, 4.75, 8, 0.22, 0.16, DRESS);
    }
    gable(west, EAVE, 14.6, 10);
    bays(face([-33.8, 0], [-37, 0]));

    // south range roof and its fleche
    range(-37, -7, -11.5, -0.1, 15);
    cyl(-23, 13.8, -5.8, 0.95, 2.4, STONE2);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      box(-23 + Math.sin(a) * 0.9, 14.9, -5.8 + Math.cos(a) * 0.9, i % 2 ? 0.08 : 0.5, 1, i % 2 ? 0.5 : 0.08, GLASS, SURF.plain);
    }
    cyl(-23, 16.2, -5.8, 1.15, 0.22, DRESS);
    { const [x, z] = W(-23, -5.8); kit.dome(x, Y(16.42), z, 0.95, COPPER, { seg: 8, squash: 1.25 }); }
    cyl(-23, 17.5, -5.8, 0.06, 1.5, IRON, { seg: 4, surf: 0 });

    // ---------- the rest of the footprint: west, north and east fronts ----------
    const ring = [
      // [from, to] in local coords, walked in footprint order (outward facing)
      [-37, 0], [-37, -11.1], [-44.7, -11.1], [-44.7, -22], [-42.2, -22], [-42.2, -27.6], [-44.7, -27.6], [-44.6, -36], [-46.5, -36],
      [-46.5, -48.9], [-44.6, -48.9], [-44.6, -57.3], [-46.2, -57.3], [-46.2, -60.7], [-44.5, -60.7], [-44.5, -67.9], [-46.2, -67.9],
      [-46.2, -77.6], [-7.8, -77.7], [-7.8, -71.1], [0.3, -71.1], [0.3, -62.1], [1.8, -62.1], [1.8, -57.8], [0.3, -57.8],
      [0.3, -50.8], [3.6, -50.8], [3.6, -35.6], [0.1, -35.6], [0.05, -13.6],
    ];
    const gabled = new Map([ // edge start -> [peak, roof depth]
      ['-44.7,-11.1', [14.2, 8]], ['-46.5,-36', [14.8, 9]], ['-46.2,-67.9', [14.4, 9]], ['3.6,-50.8', [14.6, 9]], ['0.3,-71.1', [14, 8]],
    ]);
    for (let i = 0; i + 1 < ring.length; i++) {
      const f = face(ring[i], ring[i + 1]), g = gabled.get(String(ring[i]));
      bays(f, { buttress: f.L > 8 && !g, parapet: !g });
      if (g) {
        for (const t of [0.3, f.L - 0.3]) f.slab(t, -1.2, 0.6, 10.5, 0.35, STONE2);
        gable(f, EAVE, g[0], g[1]);
      }
    }
    // the short return between the tower and the east range
    face([0.05, -13.6], [-2.5, -13.6]).wall(null, EAVE, []);

    range(-44.6, -35, -77.4, -4, 14.2);       // west
    range(-46, -7.9, -77.6, -67.6, 13.8);     // north
    range(-9.5, 0.1, -71, -13.5, 14.2);       // east
    // crenellated parapet along the long straight runs of the east and west fronts
    for (const [a, c] of [[[0.3, -71.1], [0.3, -62.1]], [[0.1, -35.6], [0.05, -14]], [[-42.2, -22], [-42.2, -27.6]], [[-7.8, -77.7], [-44, -77.7]]]) {
      const f = face(a, c);
      for (let t = 0.7; t < f.L - 0.4; t += 1.5) f.slab(t, EAVE + 0.2, 0.8, 0.55, 0.04, DRESS);
    }
    // chimneys
    for (const [u, v] of [[-39.8, -30], [-39.8, -54], [-4.7, -27], [-4.7, -58], [-30, -72.5]]) {
      box(u, 12.5, v, 1.3, 3.2, 0.8, STONE2); box(u, 15.7, v, 1.5, 0.25, 1, DRESS);
      for (const s of [-0.35, 0.35]) box(u + s, 15.9, v, 0.32, 0.55, 0.32, DRESS);
    }

    // flat centre with its pyramid skylights
    kit.flat([...ring, [-2.5, -13.6], [-2.5, 0]].map((p) => W(...p)), Y(EAVE - 0.35), LEAD);   // stops short of the low south-east corner
    for (const [u, v, a, c] of [[-22, -25, 14, 13], [-31, -16, 7, 7], [-18, -15, 7, 7], [-13, -62, 7, 8], [-31, -64, 8, 8], [-22, -71, 9, 7]]) {
      const [x, z] = W(u, v);
      kit.roof(x, Y(EAVE - 0.35), z, a, c, 2.2, 0x77767c, { rot: ROT, hip: Math.min(a, c) / 2, overhang: 0 });
    }

    // ---------- clock tower ----------
    const u0 = TU - TH2, u1 = TU + TH2, v0 = TV - TH2, v1 = TV + TH2, D = TH2 * 2;
    const faces = [face([u1, v1], [u0, v1]), face([u1, v0], [u1, v1]), face([u0, v0], [u1, v0]), face([u0, v1], [u0, v0])]; // S E N W
    faces.forEach((f, k) => {
      const m = D / 2, low = k < 2;           // south and east faces are seen down to the ground
      const l = [];
      if (low) { win(f, m, 1.3, 1.7, 2.5, l); win(f, m, 6, 1.7, 2.8, l); }
      for (const s of [-0.75, 0.75]) win(f, m + s, 11.3, 0.95, 1.35, l);
      l.push({ u: m - 0.2, w: 0.4, sill: 15.7, h: 1.4 });
      f.slab(m, 17.2, 0.75, 0.16, 0.14, DRESS);
      // carved panels below and above the dial
      for (let i = -2; i <= 2; i++) for (const h of [18.95, 23.95]) f.slab(m + i * 0.95, h, 0.55, 0.95, 0.03, BAND);
      f.wall(null, TOP, l, STONE, { depth: 0.28 });
      for (const [h, t, d] of [[4.75, 0.22, 0.14], [9.5, 0.28, 0.22], [10.55, 0.2, 0.14], [13.4, 0.2, 0.14], [18.5, 0.3, 0.24], [20.05, 0.2, 0.18], [23.55, 0.2, 0.18], [25.15, 0.35, 0.34]])
        f.slab(m, h, D, t, d, h < 18 && h > 9 ? BAND : DRESS);
      // shafts framing the dial and panels
      for (const s of [-2.45, -1.42, 1.42, 2.45]) f.slab(m + s, 18.6, 0.22, 6.8, 0.26, STONE2);
      f.slab(m, -0.6, D, 1.25, 0.14, STONE2);
      for (const s of [-2.3, 2.3]) f.slab(m + s, 1.0, 0.4, 0.4, 0.03, IRON, SURF.plain);
      // dial
      const [cu, cv] = f.at(m, 0), n = [f.at(m, 1)[0] - cu, f.at(m, 1)[1] - cv];
      const disc = (r, out, col, surf) => {
        const p = V3(cu + n[0] * out, 21.85, cv + n[1] * out);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V3(cu + n[0], 0, cv + n[1]).sub(V3(cu, 0, cv)).normalize());
        const g = new THREE.CylinderGeometry(r, r, 0.1, 16);
        kit.add(g, col, surf, new THREE.Matrix4().makeRotationFromQuaternion(q).setPosition(p));
        g.dispose();
      };
      disc(1.45, 0.1, DRESS, SURF.stone); disc(1.27, 0.14, IRON, SURF.plain); disc(1.17, 0.18, FACE, SURF.lamp);
      const dial = (ang, r, out) => { const [u, v] = f.at(m + Math.sin(ang) * r, out); return [u, 21.85 + Math.cos(ang) * r, v]; };
      for (let h = 0; h < 12; h++) { const a = h * Math.PI / 6; beam(dial(a, 0.82, 0.25), dial(a, 1.08, 0.25), h % 3 ? 0.07 : 0.12, IRON); }
      beam(dial(0, 0, 0.28), dial(-Math.PI / 3, 0.62, 0.28), 0.13, IRON);   // ten past ten
      beam(dial(0, 0, 0.3), dial(Math.PI / 3, 0.95, 0.3), 0.08, IRON);
      // battlements
      for (let t = 1.55; t < D - 1.2; t += 1.12) {
        const [u, v] = f.at(t + 0.1, -0.2), alongU = k % 2 === 0;
        box(u, TOP, v, alongU ? 0.66 : 0.4, 1, alongU ? 0.4 : 0.66, STONE);
        box(u, TOP + 1, v, alongU ? 0.8 : 0.5, 0.16, alongU ? 0.5 : 0.8, DRESS);
      }
      f.slab(D / 2, TOP - 0.02, D, 0.4, 0.06, STONE);
    });
    kit.flat(rect(u0, u1, v0, v1), Y(TOP - 0.1), LEAD);
    // corners: clasping buttresses stepping back, then octagonal turrets
    for (const [su, sv] of [[-1, -1], [1, -1], [-1, 1]]) {
      const u = TU + su * TH2, v = TV + sv * TH2;
      for (const [h0, h1, w, p] of [[-1.5, 9.5, 1.15, 0.45], [9.5, 18.5, 1.05, 0.32]]) {
        box(u - su * (w / 2 - 0.1), h0, v + sv * p / 2, w, h1 - h0, p, STONE2);
        box(u + su * p / 2, h0, v - sv * (w / 2 - 0.1), p, h1 - h0, w, STONE2);
        box(u - su * (w / 2 - 0.1), h1, v + sv * p / 2, w + 0.1, 0.22, p + 0.1, DRESS);
        box(u + su * p / 2, h1, v - sv * (w / 2 - 0.1), p + 0.1, 0.22, w + 0.1, DRESS);
      }
      cyl(u - su * 0.1, 18, v - sv * 0.1, 0.72, 9.7, STONE);
      for (const h of [20, 23.55, 25.15]) cyl(u - su * 0.1, h, v - sv * 0.1, 0.84, 0.22, DRESS);
      cyl(u - su * 0.1, 27.5, v - sv * 0.1, 0.9, 0.28, DRESS);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; box(u - su * 0.1 + Math.sin(a) * 0.62, 27.75, v - sv * 0.1 + Math.cos(a) * 0.62, 0.34, 0.4, 0.34, DRESS); }
    }
    // the stair turret on the south-east corner, rising above the rest
    {
      const u = u1 - 0.15, v = v1 - 0.15;
      cyl(u, -1.5, v, 1.42, 11, STONE); cyl(u, 9.5, v, 1.32, 9, STONE); cyl(u, 18.5, v, 1.2, 12, STONE);
      for (const [h, r] of [[0.4, 1.55], [4.75, 1.52], [9.5, 1.55], [13.4, 1.42], [18.5, 1.45], [20.05, 1.3], [23.55, 1.3], [25.2, 1.42], [28.2, 1.3], [30.3, 1.45]])
        cyl(u, h, v, r, 0.24, h < 14 && h > 1 ? BAND : DRESS);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; box(u + Math.sin(a) * 1.08, 30.5, v + Math.cos(a) * 1.08, 0.42, 0.6, 0.42, STONE); }
      cyl(u, 30.5, v, 0.95, 0.15, LEAD, { surf: 0 });
      // stair slits, on the outer facets
      for (const h of [2.5, 7, 11.6, 15.6, 26.4]) {
        const r = h < 9.5 ? 1.42 : h < 18.5 ? 1.32 : 1.2, k = r * 0.924;
        box(u + k * 0.707, h, v + k * 0.707, 0.2, 0.9, 0.2, GLASS, SURF.plain);
      }
    }
    // flagpole
    cyl(TU, TOP - 0.1, TV, 0.09, 11, 0xd9d4c8, { seg: 6, surf: 0, rTop: 0.05 });

    return {
      colliders: [
        { r: bd.r, top: Y(EAVE + 3) },
        { r: rect(u0 - 0.4, u1 + 0.45, v0 - 0.4, v1 + 0.4), top: Y(31) },
        { r: rect(-20, -12, 0, 2.3), top: Y(6) },
        { r: rect(-25.8, -20.8, 0, 0.6), top: Y(12) },
        { r: rect(-33.8, -2.5, 0, 0.7), top: Y(12) },
      ],
      clear: [rect(-38, 2.5, -15, 3.2), rect(-16, 9, -5, 32)],   // the forecourt is open in front of the tower
    };
  },
};
