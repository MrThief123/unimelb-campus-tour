// Building 125, Western Edge Biosciences (Hassell, 2019): green-glass curtain wall with thin teal fins, tall perforated
// silver blades, and a curved front to the System Garden with a free-standing colonnade of blades. From Hassell's photos
// of the Royal Parade, Tin Alley and garden sides; the south face (behind Old Agriculture) is inferred.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const ID = 'w618118799';
const TOWER = [-91.7, -213.6];                       // the curved front is concentric with the System Garden tower
const TEAL = 0x3f7a6c, TEAL_PALE = 0x72a796, SPANDREL = 0x26473f, FRAME = 0x2b3533;
const SILVER = 0xadb3b5, PERF = 0x8d9598, PERF_PALE = 0xc6cbca, SOFFIT = 0xc9a574, BATTEN = 0xa87442;
const WARM = 0xa9784a, WARM_PALE = 0xc79a66;
const G = 5.4, FL = 5.0, TOP = G + FL * 3, CROWN = TOP + 3.8;   // ground floor, upper floors, plant screen
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default {
  id: 'building-125', name: 'Building 125 (Western Edge Biosciences)',
  replaces: [ID],
  build({ kit, b }) {
    const bd = b(ID), y = bd.y, base = bd.y0 - 0.6;
    const [, , SE, SW, NW, NE] = bd.r;
    let seed = 125;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const colliders = [];

    /** A straight face p0->p1; u runs along it, o metres outward. */
    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L;
      const n = V(uz, 0, -ux), rot = Math.atan2(-uz, ux);
      const xz = (u, o = 0) => [p0[0] + ux * u + uz * o, p0[1] + uz * u - ux * o];
      const at = (u, v, o = 0) => { const [x, z] = xz(u, o); return V(x, y + v, z); };
      const panel = (u0, u1, v0, v1, color, surf = 0, o = 0) => kit.quad(at(u0, v0, o), at(u1, v0, o), at(u1, v1, o), at(u0, v1, o), color, surf, n);
      const box = (u, v, o, w, h, d, color, surf = 0) => { const [x, z] = xz(u, o); kit.box(x, y + v, z, w, h, d, color, { rot, surf }); };
      return { L, n, rot, xz, at, panel, box };
    };

    /** Curtain wall from v0 to v1: glass bays, green-tinted panes, spandrel bands. */
    const curtain = (f, v0, levels, lh, { mod = 1.2, warm = 0 } = {}) => {
      const n = Math.max(1, Math.round(f.L / mod)), w = f.L / n;
      for (let k = 0; k < levels; k++) {
        const a = v0 + k * lh;
        for (let i = 0; i < n; i++) {
          const r = rnd(), u0 = i * w, u1 = u0 + w;
          if (r < warm) f.panel(u0, u1, a, a + lh - 0.7, r < warm / 2 ? WARM : WARM_PALE, SURF.lamp);
          else if (r > 0.6) f.panel(u0, u1, a, a + lh - 0.7, r > 0.9 ? TEAL_PALE : TEAL);
          else f.panel(u0, u1, a, a + lh - 0.7, P.glass, SURF.glass);
        }
        f.panel(0, f.L, a + lh - 0.7, a + lh, SPANDREL);
        f.box(f.L / 2, a + lh - 0.76, 0.06, f.L, 0.12, 0.12, FRAME);
        f.box(f.L / 2, a + 1.05, 0.02, f.L, 0.05, 0.05, FRAME);
      }
    };
    /** Thin vertical glass fins, their tips standing a little proud of the parapet. */
    const fins = (f, v0, v1, { mod = 1.2, skip = () => false, from = null } = {}) => {
      const n = Math.max(1, Math.round(f.L / mod));
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * f.L;
        if (skip(u)) continue;
        const a = from ? from(u) : v0, top = v1 + (i % 2 ? 0.75 : 0.35);
        f.box(u, a, 0.24, 0.07, top - a, 0.48, i % 3 ? TEAL : TEAL_PALE);
        f.box(u, a, 0.02, 0.1, top - a, 0.06, FRAME);
      }
    };
    /** Flecks standing in for the perforations: a micrograph-like scatter on one face of a blade. */
    const flecks = (quadAt, w, v0, v1, n) => {
      for (let v = v0 + 0.25; v < v1 - 0.35; v += 0.75) {
        const s = 0.07 + rnd() * 0.09, h = 0.12 + rnd() * 0.3, c = (rnd() - 0.5) * Math.max(0, w - s * 2.4);
        const q = (du, dv) => quadAt(c + du, v + 0.15 + dv);
        kit.quad(q(-s, 0), q(0, -h / 2), q(s, 0), q(0, h / 2), rnd() < 0.7 ? PERF : PERF_PALE, 0, n);
      }
    };
    /** Broad perforated blade on a face. */
    const blade = (f, u, v0, v1, w = 0.9, d = 0.75) => {
      f.box(u, v0, d / 2, w, v1 - v0, d, SILVER);
      flecks((du, v) => f.at(u + du, v, d + 0.012), w, v0, v1, f.n);
      for (const s of [-1, 1]) {
        const side = V(Math.cos(f.rot) * s, 0, -Math.sin(f.rot) * s);
        flecks((du, v) => f.at(u + s * (w / 2 + 0.012), v, d / 2 + du), d, v0, v1, side);
      }
      for (let v = v0 + 4.2; v < v1 - 1; v += 4.2) f.box(u, v, d / 2, w + 0.03, 0.04, d + 0.03, PERF);
    };
    const column = (f, u, o, w, d) => {
      colliders.push({ r: [f.xz(u - w / 2, o - d / 2), f.xz(u - w / 2, o + d / 2), f.xz(u + w / 2, o + d / 2), f.xz(u + w / 2, o - d / 2)] });
    };
    /** Ledge sunshades at the floor lines, three slats deep. */
    const ledges = (f, u0 = 0, u1 = f.L, vs = [G + FL, G + 2 * FL]) => {
      for (const v of vs) for (let i = 0; i < 3; i++) f.box((u0 + u1) / 2, v - 0.55 + i * 0.22, 0.42 - i * 0.04, u1 - u0, 0.07, 0.78 - i * 0.1, i === 1 ? 0x56605f : 0x39423f);
    };
    /** Plant screen: close white louvres over a dark backing. */
    const screen = (f, v0 = TOP, v1 = CROWN) => {
      f.panel(0, f.L, v0, v1 - 0.3, 0x5d6362, 0, -0.25);
      f.box(f.L / 2, v0 - 0.12, 0.02, f.L, 0.24, 0.3, FRAME);
      const n = Math.round(f.L / 0.62);
      for (let i = 0; i <= n; i++) f.box((i / n) * f.L, v0 + 0.1, 0, 0.11, v1 - v0 - 0.1, 0.3, 0xd3d5d0);
      f.box(f.L / 2, v1 - 0.45, -0.08, f.L, 0.09, 0.09, SILVER);
    };

    // ---------- ground floor: glazing set back behind colonnades and entries ----------
    /** One stretch of the ground floor, `set` metres behind the face, from u0 to u1. */
    const storey = (f, u0, u1, set, kind) => {
      const n = Math.max(1, Math.round((u1 - u0) / 1.5)), w = (u1 - u0) / n;
      const plinth = 0.35;
      f.panel(u0, u1, base - y, plinth, P.bluestone, SURF.stone, -set);
      for (let i = 0; i < n; i++) {
        const a = u0 + i * w, c = a + w;
        if (kind === 'timber') {
          f.panel(a, c, plinth, G, 0x5a3e28, 0, -set);
          for (let k = 0; k < 4; k++) f.box(a + (k + 0.5) * (w / 4), plinth, -set + 0.05, 0.11, G - plinth, 0.1, k % 3 ? BATTEN : 0xc08a52);
          continue;
        }
        const warm = kind === 'cafe' || (kind === 'lit' && i % 3 !== 0);
        f.panel(a, c, plinth, 3.5, warm ? (i % 2 ? WARM : 0x8d6440) : P.glass, warm ? SURF.lamp : SURF.glass, -set);
        f.panel(a, c, 3.5, G, warm ? WARM_PALE : P.glass, warm ? SURF.lamp : SURF.glass, -set);
        f.box(a, plinth, -set + 0.05, 0.08, G - plinth, 0.1, FRAME);
      }
      f.box((u0 + u1) / 2, 3.45, -set + 0.05, u1 - u0, 0.1, 0.1, FRAME);
    };
    /** Lays a face's ground floor out as stretches [u1, set, kind] and returns its collision line. */
    const groundFloor = (f, parts) => {
      let u = 0, prev = null;
      const line = [];
      for (const [u1, set, kind] of parts) {
        if (prev !== null && prev !== set) {                              // the return wall of a recess
          const lo = Math.min(prev, set), hi = Math.max(prev, set), s = set > prev ? 1 : -1;
          const side = V(Math.cos(f.rot) * s, 0, -Math.sin(f.rot) * s);
          kit.quad(f.at(u, base - y, -lo), f.at(u, base - y, -hi), f.at(u, G, -hi), f.at(u, G, -lo), BATTEN, 0, side);
        }
        storey(f, u, u1, set, kind);
        line.push(f.xz(u, -set), f.xz(u1, -set));
        u = u1; prev = set;
      }
      return line;
    };

    const west = face(SW, NW), north = face(NW, NE), south = face(SE, SW);

    // Royal Parade: lit labs behind fins, the cafe colonnade at the Tin Alley corner
    curtain(west, G, 3, FL, { warm: 0.06 });
    screen(west);
    const wBlades = [0.45, 7.4, 14.4, 21.3, 28.3, 35.3, west.L - 0.45];
    fins(west, G, TOP, { mod: 1.18, skip: (u) => wBlades.some((w) => Math.abs(w - u) < 0.5) });
    for (const u of wBlades) { blade(west, u, base - y, TOP + 1.1, 0.72, 0.55); column(west, u, 0.27, 0.72, 0.56); }
    const wLine = groundFloor(west, [[28.3, 0.15, 'lit'], [west.L, 2.6, 'cafe']]);

    // Tin Alley: paired blades, sunshade ledges, timber entries under the overhang
    curtain(north, G, 3, FL);
    screen(north);
    const nBlades = [0.55, 8, 15.5, 22.5, 29, 31, 38, 44, north.L - 0.55];
    fins(north, G, TOP, { mod: 1.15, skip: (u) => nBlades.some((w) => Math.abs(w - u) < 0.6) });
    for (let i = 0; i + 1 < nBlades.length; i++) if (nBlades[i + 1] - nBlades[i] > 3) ledges(north, nBlades[i] + 0.45, nBlades[i + 1] - 0.45);
    nBlades.forEach((u, i) => {
      const down = i !== 1 && i !== 3;                                  // two blades stop at the soffit over an entry
      blade(north, u, down ? base - y : G - 0.6, CROWN + (i % 2 ? 0.7 : 0.35), 0.95, 0.72);
      if (down) column(north, u, 0.36, 0.95, 0.72);
    });
    const nLine = groundFloor(north, [[8, 2.6, 'cafe'], [15.5, 1.4, 'timber'], [22.5, 3.0, 'glass'], [31, 0.2, 'timber'], [north.L, 0.4, 'lit']]);

    // south: the same fin wall; its eastern half stands against Old Agriculture, so projections start above that roof
    curtain(south, G, 3, FL);
    screen(south);
    const party = (u) => u > 1.5 && u < 16.5;
    const sBlades = [8, 17, 25, south.L - 0.5];
    fins(south, G, TOP, { mod: 1.2, from: (u) => (party(u) ? G + FL : G), skip: (u) => sBlades.some((w) => Math.abs(w - u) < 0.55) });
    ledges(south, 17.5, south.L - 1, [G + FL, G + 2 * FL]);
    for (const u of sBlades) { const v0 = party(u) ? G + FL : base - y; blade(south, u, v0, CROWN + 0.4, 0.9, 0.6); if (!party(u)) column(south, u, 0.3, 0.9, 0.6); }
    const sLine = groundFloor(south, [[16.5, 0.05, 'timber'], [south.L, 0.2, 'lit']]);

    // ---------- the System Garden front ----------
    const onArc = (deg, r) => [TOWER[0] + Math.cos((deg * Math.PI) / 180) * r, TOWER[1] + Math.sin((deg * Math.PI) / 180) * r];
    const A0 = -112.8, A1 = -137.4, RG = 48.7;
    const arc = Array.from({ length: 9 }, (_, i) => onArc(A0 + ((A1 - A0) * i) / 8, RG));

    // east: fins and ledges, with a dark perforated strip where the curve begins
    const east = face(NE, arc[0]);
    curtain(east, G, 3, FL);
    screen(east);
    const stripU = east.L - 3.2;
    const eBlades = [8.5, 17];
    fins(east, G, TOP, { mod: 1.2, skip: (u) => Math.abs(u - stripU) < 1.4 || eBlades.some((w) => Math.abs(w - u) < 0.55) });
    for (const u of eBlades) { blade(east, u, base - y, CROWN + 0.4, 0.9, 0.6); column(east, u, 0.3, 0.9, 0.6); }
    ledges(east, 1.2, stripU - 1.3);
    east.box(stripU, G, 0.12, 2.2, TOP - G + 1.2, 0.24, 0x353c3d);
    flecks((du, v) => east.at(stripU + du - 0.5, v, 0.26), 0.8, G, TOP + 1.2, east.n);
    flecks((du, v) => east.at(stripU + du + 0.5, v + 0.35, 0.26), 0.8, G, TOP + 1.2, east.n);
    const eLine = groundFloor(east, [[east.L, 0.15, 'lit']]);

    // curved glass: floor after floor of warm-lit study space
    const pts = [...arc, south.xz(0)];
    const curveTop = TOP + 1.4;
    for (let i = 0; i + 1 < pts.length; i++) {
      const f = face(pts[i], pts[i + 1]), m = f.L / 2;
      const levels = [0.35, G, G + FL, G + 2 * FL, curveTop];
      for (let k = 0; k + 1 < levels.length; k++) {
        const v0 = levels[k], v1 = levels[k + 1], mid = v0 + (v1 - v0) * 0.55;
        for (const [a, c] of [[0, m], [m, f.L]]) {
          const lit = rnd() < [0.95, 0.7, 0.55, 0.3][k];
          f.panel(a, c, v0, mid, lit ? (rnd() < 0.5 ? WARM : 0x8d6440) : P.glass, lit ? SURF.lamp : SURF.glass);
          f.panel(a, c, mid, v1 - 0.35, lit && rnd() < 0.5 ? WARM_PALE : P.glass, lit ? SURF.lamp : SURF.glass);
        }
        f.panel(0, f.L, v1 - 0.35, v1, SPANDREL);
        f.box(m, v1 - 0.4, 0.05, f.L + 0.06, 0.12, 0.14, FRAME);
        f.box(m, mid, 0.03, f.L, 0.05, 0.08, FRAME);
      }
      f.panel(0, f.L, base - y, 0.35, P.bluestone, SURF.stone);
      for (const u of [0, m]) f.box(u, 0.35, 0.05, 0.1, curveTop - 0.35, 0.14, FRAME);
      f.box(m, curveTop, -0.05, f.L + 0.1, 0.35, 0.35, 0x39423f);
    }
    // the free-standing blades, each turned a little to the path and sliced at the top
    const count = 9;
    for (let i = 0; i < count; i++) {
      const deg = A0 - 2.6 - (i * (A0 - A1 - 2.8)) / (count - 1), c = onArc(deg, 46.9);
      const t = ((deg + 90) * Math.PI) / 180 + 0.32;                   // direction of the blade's broad side
      const tx = Math.cos(t), tz = Math.sin(t), W = 0.82, D = 0.26;
      const f = face([c[0] - (tx * W) / 2, c[1] - (tz * W) / 2], [c[0] + (tx * W) / 2, c[1] + (tz * W) / 2]);
      const lo = TOP + 3.3 + Math.sin(i * 1.3) * 0.5, hi = lo + 2.0;
      const corner = [[0, D / 2], [W, D / 2], [W, -D / 2], [0, -D / 2]];
      const tops = [lo, hi, hi, lo];
      const normals = [f.n, V(tx, 0, tz), f.n.clone().negate(), V(-tx, 0, -tz)];
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        kit.quad(f.at(corner[k][0], base - y, corner[k][1]), f.at(corner[j][0], base - y, corner[j][1]),
          f.at(corner[j][0], tops[j], corner[j][1]), f.at(corner[k][0], tops[k], corner[k][1]), SILVER, 0, normals[k]);
      }
      kit.quad(...corner.map(([u, o], k) => f.at(u, tops[k], o)), PERF_PALE, 0, V(0, 1, 0));
      for (const s of [1, -1]) flecks((du, v) => f.at(W / 2 + du, v, s * (D / 2 + 0.012)), W, 0.4, lo, f.n.clone().multiplyScalar(s));
      for (const v of [G + 0.1, G + FL, G + 2 * FL]) {                  // ties back to the floors
        const a = f.at(W / 2, v - 0.2, -0.1), g = onArc(deg, RG);
        kit.beam([a.x, a.y, a.z], [g[0], y + v - 0.2, g[1]], 0.1, FRAME);
      }
      colliders.push({ r: corner.map(([u, o]) => f.xz(u, o)) });
    }

    // ---------- soffit, roof and plant ----------
    const outline = [NE, ...pts, SW, NW];
    kit.flat(outline, y + G, SOFFIT, { down: true });
    kit.flat(outline, y + TOP + 0.9, 0x77736b);
    kit.flat(outline, y + TOP + 0.55, 0x77736b, { down: true });
    for (const [x, z, w, h, d] of [[-141, -270, 14, 2.6, 18], [-124, -272, 9, 2.0, 11], [-145, -255, 8, 1.6, 6]]) {
      kit.box(x, y + TOP + 0.9, z, w, h, d, 0x8b8f8e, { rot: -0.095 });
    }
    for (let i = 0; i < 6; i++) kit.cylinder(-132 + i * 2.4, y + TOP + 0.9, -281, 0.28, 3.4, SILVER, { seg: 6 });

    // the player is stopped by the glazing lines and by each column and blade
    colliders.unshift([...nLine, ...eLine, ...pts, ...sLine, ...wLine]);
    return { colliders };
  },
};
