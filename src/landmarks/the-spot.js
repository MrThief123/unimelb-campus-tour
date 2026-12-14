// The Spot (Building 110), 198 Berkeley Street. From Street View (Berkeley and Pelham Streets, Nov 2025, and from
// Leicester Street across the square): a white stone base with ribbon windows, blue glazing dappled with white frit,
// tall canted dark piers, and a crown of pale patterned fins.
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import { face } from './us-kit.js';

const STONE = 0xd5d3cd, BLUE = 0x466f9e, BLUE2 = 0x567fae, FRIT = 0xdfe6e8, DARK = 0x3b3d45, FIN = 0xc6c9cb, FIN2 = 0x8e949c;

const rand = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (x, y) => {   // value noise, for the cloud-like clumps in the frit
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, m = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t);
  return m(m(rand(i, j), rand(i + 1, j), u), m(rand(i, j + 1), rand(i + 1, j + 1), u), v);
};

export default {
  id: 'the-spot', name: 'The Spot',
  replaces: ['w30613903'],
  build({ kit, b }) {
    const bd = b('w30613903'), r = bd.r, y = bd.y, base = bd.y0 - 0.6;
    const G0 = y + 12, G1 = y + 41, C0 = y + 43.5, top = y + 53;

    for (let e = 0; e < r.length; e++) {
      const p0 = r[e], p1 = r[(e + 1) % r.length], f = face(kit, p0, p1), L = f.L;
      f.panel(0, L, base, G0, STONE, 0, SURF.stone);
      f.panel(0, L, G0, G1, BLUE, 0);
      f.panel(0, L, G1, C0, STONE, 0, SURF.stone);
      f.panel(0, L, C0, top, 0x5c6a7c, 0);
      if (L < 3) continue;
      f.panel(0.4, L - 0.4, y + 6.6, y + 9.6, 0x333a44, 0.05, SURF.glass);                      // ribbon window
      for (let u = 0.4; u < L; u += 2.4) f.block(u - 0.05, u + 0.05, y + 6.6, y + 9.6, 0.05, 0.12, DARK);
      for (let yy = G0 + 3.6; yy < G1 - 1; yy += 3.6) f.panel(0, L, yy - 0.12, yy + 0.12, 0x2f4666, 0.05);
      for (let u = 1.8; u < L; u += 1.8) f.panel(u - 0.035, u + 0.035, G0, G1, 0x33507a, 0.06);
      if (L > 10) {
        // white frit in drifting clusters
        const nu = Math.floor(L / 1.25), nv = Math.floor((G1 - G0) / 1.3);
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
          const q = smooth(i * 0.27 + e * 7, j * 0.3);
          if (q < 0.5 || rand(i + e * 31, j) < 0.3) continue;
          const u = (i + 0.3 + 0.4 * rand(i, j + e)) * (L / nu), v = G0 + (j + 0.3 + 0.4 * rand(j, i)) * ((G1 - G0) / nv);
          const s = 0.22 + (q - 0.5) * 1.3 * (0.5 + rand(j + e, i));
          kit.quad(f.at(u - s, v, 0.08), f.at(u, v - s * 0.7, 0.08), f.at(u + s, v + s * 0.15, 0.08), f.at(u, v + s * 0.75, 0.08), rand(i, j) < 0.25 ? BLUE2 : FRIT, SURF.plain, f.n);
        }
        f.panel(0, L, G0, G0 + 0.3, STONE, 0.1);
        // crown: pale fins, broken into patterned panels
        const nf = Math.round(L / 1.35);
        for (let i = 0; i <= nf; i++) {
          const u = Math.min(L - 0.2, Math.max(0.2, (L * i) / nf));
          f.block(u - 0.16, u + 0.16, C0, top + 0.4 + rand(i, e) * 0.5, 0, 0.55, FIN);
          if (i === nf) continue;
          for (let k = 0; k < 6; k++) {
            if (rand(i * 3 + e, k) < 0.45) continue;
            const v = C0 + 0.5 + k * 1.45;
            kit.tri(f.at(u + 0.2, v, 0.1), f.at(u + 1.15, v + 0.3 + rand(k, i), 0.1), f.at(u + 0.3, v + 1.25, 0.1), rand(k, i + e) < 0.5 ? FIN : FIN2, SURF.plain, f.n);
          }
        }
      }
    }
    // canted dark piers on the Berkeley Street (west) and south fronts, and at the north
    const piers = (i, list) => {
      const f = face(kit, r[i], r[(i + 1) % r.length]);
      for (const [u, lean, h] of list) {
        const at = (t) => u + lean * t, v = (t) => base + (y + h - base) * t;
        kit.quad(f.at(at(0) - 0.55, v(0), 0.7), f.at(at(0) + 0.55, v(0), 0.7), f.at(at(1) + 0.9, v(1), 0.55), f.at(at(1) - 0.9, v(1), 0.55), DARK, SURF.plain, f.n);
        for (const s of [-1, 1]) kit.quad(f.at(at(0) + s * 0.55, v(0), 0), f.at(at(0) + s * 0.55, v(0), 0.7), f.at(at(1) + s * 0.9, v(1), 0.55), f.at(at(1) + s * 0.9, v(1), 0), DARK, SURF.plain, f.n);
      }
    };
    piers(8, [[5, 2.2, 43], [9.5, 0.6, 36], [27, -1.8, 43], [31, 1.4, 30], [48, 1.6, 43]]);
    piers(7, [[6, -1.5, 40], [20, 1.8, 43]]);
    piers(9, [[24, -1.2, 36]]);
    // Berkeley Street entrance: dark glass and a slatted canopy
    const w = face(kit, r[8], r[9]);
    w.panel(14, 24, y - 0.2, y + 4.6, 0x2e3540, 0.08, SURF.glass);
    w.block(13, 25, y + 4.7, y + 5.1, 0, 2.2, DARK);
    for (let u = 13.2; u < 25; u += 0.6) w.block(u, u + 0.12, y + 4.55, y + 4.7, 0.2, 2.2, 0x6e4a34);

    kit.flat(r, top - 1.5, P.lead);
    kit.box(-122, top - 1.5, 314, 12, 3, 20, 0x8a9096, { rot: 0.14 });
    return { colliders: [{ r, top }], clear: [r] };
  },
};
