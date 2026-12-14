// Melbourne Business School (200 Leicester Street and its Pelham Street wings), along the
// east side of University Square. From Street View (Leicester Street 2017 and 2025, Pelham Street 2019 and 2025):
// cream render; a two-storey arcade of broad segmental arches with grey lattice screens; screened balconies and small
// square windows above; a low cream parapet wing on Pelham Street.
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import { face } from './us-kit.js';

const CREAM = 0xd8c798, CREAM2 = 0xcfbd8c, TRIM = 0xe6dab4, GRILLE = 0x77787a, DARK = 0x3c3a3e, GLASS = 0x39404a, WARM = 0xd2bd8e;

/** Square-holed metal screen: a frame and bars standing `o` in front of the wall. */
function lattice(f, u0, u1, y0, y1, o, step = 0.55) {
  for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / Math.max(1, Math.round((u1 - u0) / step))) f.panel(u - 0.05, u + 0.05, y0, y1, GRILLE, o);
  for (let y = y0; y <= y1 + 0.01; y += (y1 - y0) / Math.max(1, Math.round((y1 - y0) / step))) f.panel(u0, u1, y - 0.05, y + 0.05, GRILLE, o + 0.01);
}

export default {
  id: 'business-school', name: 'Melbourne Business School',
  replaces: ['w463359503', 'w48487891', 'w50108232'],
  build({ kit, b }) {
    const colliders = [], clear = [];
    const done = (bd, top) => { colliders.push({ r: bd.r, top }); clear.push(bd.r); };

    // ---------- the main building ----------
    {
      const bd = b('w463359503'), r = bd.r, y = bd.y, base = bd.y0 - 0.6, ARC = y + 8, top = y + 16.2;
      for (let e = 0; e < r.length; e++) {
        const p0 = r[e], p1 = r[(e + 1) % r.length], f = face(kit, p0, p1), L = f.L;
        const front = e === 6, grand = front || e === 7;                 // Leicester Street, and the north end
        const n = Math.floor(L / (grand ? 6.6 : 4)), w = n ? L / n : L;
        // upper storeys
        const upper = [];
        for (let k = 0; k < n; k++) for (let c = 0; c < (grand ? 2 : 1); c++) for (let row = 0; row < 2; row++)
          upper.push({ u: k * w + (grand ? 1.1 + c * (w - 3.5) : (w - 1.3) / 2), w: 1.3, sill: 0.9 + row * 3.6, h: 1.7 });
        f.wall(0, L, ARC, top, CREAM, 0, { openings: upper, depth: 0.25, glass: GLASS, trim: TRIM, surf: SURF.plain, mullion: TRIM });
        // lower two storeys
        if (grand && n) {
          f.wall(0, L, base, ARC, CREAM, 0, { openings: Array.from({ length: n }, (_, k) => ({ u: k * w + 0.6, w: w - 1.2, sill: y - base + 0.05, h: 7.2, arch: 'tudor' })), depth: 1.1, glass: null, trim: CREAM2, surf: SURF.plain });
          for (let k = 0; k < n; k++) {
            const a = k * w + 0.5, c = (k + 1) * w - 0.5;
            f.panel(a, c, base, y + 7.4, CREAM2, -1.1);
            for (let u = a + 0.55; u + 1.1 < c; u += 1.75) { f.panel(u, u + 1.05, y + 1.1, y + 3.1, GLASS, -1.06, SURF.glass); f.panel(u, u + 1.05, y + 5.4, y + 6.4, GLASS, -1.06, SURF.glass); }
            lattice(f, a + 0.1, c - 0.1, y + 3.6, y + 5.2, -0.3, 0.45);
            f.block(a, c, y + 3.4, y + 3.6, -1.1, -0.15, TRIM);
            f.block(a + 0.3, c - 0.3, y - 0.2, y + 0.65, -0.9, -0.1, CREAM);                     // planter
            f.block(a + 0.4, c - 0.4, y + 0.65, y + 0.95, -0.8, -0.2, 0x5f7038);
          }
        } else {
          const lower = [];
          for (let k = 0; k < n; k++) for (let row = 0; row < 2; row++) lower.push({ u: k * w + (w - 1.6) / 2, w: 1.6, sill: y - base + 1 + row * 3.7, h: 1.9 });
          f.wall(0, L, base, ARC, CREAM2, 0, { openings: lower, depth: 0.2, glass: GLASS, trim: TRIM, surf: SURF.plain });
        }
        f.block(0, L, ARC - 0.15, ARC + 0.3, -0.1, 0.35, TRIM);
        f.block(0, L, top - 0.1, top + 0.5, -0.3, 0.3, TRIM);
        if (!grand) continue;
        for (let k = 0; k < n; k++) {
          const a = k * w, mid = a + w / 2;
          f.block(a - 0.3, a + 0.3, ARC, top + 0.5, 0, 0.35, CREAM);                              // pilaster
          if (k % 2 === 0) {                                                                      // screened balcony
            f.block(a + 0.8, a + w - 0.8, ARC + 0.3, ARC + 0.55, 0, 1.0, TRIM);
            f.block(a + 0.8, a + w - 0.8, ARC + 6.6, ARC + 6.85, 0, 1.0, DARK);
            lattice(f, a + 0.8, a + 2, ARC + 0.55, ARC + 6.6, 0.95);
            lattice(f, a + w - 2, a + w - 0.8, ARC + 0.55, ARC + 6.6, 0.95);
            lattice(f, a + 2, a + w - 2, ARC + 5.2, ARC + 6.6, 0.95);
            lattice(f, a + 2, a + w - 2, ARC + 0.55, ARC + 1.5, 0.95, 0.3);
          } else {                                                                                // little gable over the parapet
            kit.tri(f.at(mid - 2, top + 0.5, 0.1), f.at(mid + 2, top + 0.5, 0.1), f.at(mid, top + 2.3, 0.1), CREAM, SURF.plain, f.n);
            for (const s of [-1, 1]) f.beam([mid + s * 2.15, top + 0.5, 0.15], [mid, top + 2.45, 0.15], 0.22, GRILLE);
            f.panel(mid - 0.4, mid + 0.4, top + 0.8, top + 1.4, GLASS, 0.14, SURF.glass);
          }
        }
        if (!front) continue;
        // the Leicester Street entrance: dark portal, glass doors, lettering, steps and black rails
        const u = L * ((329.41 - 306) / 79.98);
        f.block(u - 3.4, u + 3.4, y - 0.4, y + 6.2, -1.1, 0.3, DARK, SURF.stone);
        f.panel(u - 2.6, u + 0.9, y + 1, y + 4.2, 0x2c333d, 0.34, SURF.glass);
        for (let k = -2.6; k <= 0.95; k += 1.17) f.block(u + k - 0.04, u + k + 0.04, y + 1, y + 4.2, 0.34, 0.42, 0x8b8d8f);
        for (let row = 0; row < 3; row++) for (let s = 0; s < 8; s++) f.panel(u + 1.25 + s * 0.22, u + 1.4 + s * 0.22, y + 3.5 - row * 0.45, y + 3.75 - row * 0.45, TRIM, 0.34);
        f.block(u - 3.8, u + 3.8, y + 6.2, y + 6.6, -0.2, 1.6, TRIM);
        for (let k = 0; k < 6; k++) f.block(u - 2.6, u + 0.9, y - 0.4, y + 0.98 - k * 0.165, 0.3, 0.62 + k * 0.3, 0x9a958c);
        for (const uu of [u - 2.6, u - 0.85, u + 0.9]) { f.beam([uu, y + 2, 0.45], [uu, y + 1.05, 2.1], 0.07, DARK); f.beam([uu, y + 0.98, 0.45], [uu, y + 2, 0.45], 0.06, DARK); f.beam([uu, y, 2.1], [uu, y + 1.05, 2.1], 0.06, DARK); }
      }
      kit.flat(r, top, P.lead);
      for (const [x, z, w, d] of [[95, 265, 16, 9], [96, 310, 20, 14], [84, 298, 8, 22]]) {      // hipped roof sections
        kit.box(x, top, z, w, 1.2, d, CREAM2, { rot: -0.14 });
        kit.roof(x, top + 1.2, z, Math.max(w, d), Math.min(w, d), 2.2, 0x8f8a80, { rot: -0.14 + (d > w ? Math.PI / 2 : 0), hip: Math.min(w, d) / 2 });
      }
      done(bd, top);
    }

    // ---------- the low wings on Pelham Street ----------
    for (const [id, h] of [['w48487891', 6.4], ['w50108232', 5.8]]) {
      const bd = b(id), r = bd.r, y = bd.y, base = bd.y0 - 0.6, top = y + h;
      for (let e = 0; e < r.length; e++) {
        const p0 = r[e], p1 = r[(e + 1) % r.length], f = face(kit, p0, p1), L = f.L, n = Math.floor(L / 5.6), w = n ? L / n : L;
        const door = id === 'w48487891' && e === 0;
        const openings = Array.from({ length: n }, (_, k) => door && k === 2 ? { u: k * w + 1.6, w: 2.2, sill: y - base, h: 3.2 } : { u: k * w + 1.1, w: w - 2.2, sill: y - base + 1.3, h: 2.4 });
        f.wall(0, L, base, top, WARM, 0, { openings, depth: 0.22, glass: GLASS, trim: TRIM, surf: SURF.plain, mullion: 0x55575a });
        if (L < 3) continue;
        for (let k = 0; k <= n; k++) { const u = Math.min(L - 0.3, Math.max(0.3, k * w)); f.block(u - 0.3, u + 0.3, base, top + 0.2, 0, 0.2, WARM); }
        f.block(0, L, top - 1.15, top - 0.9, 0, 0.3, TRIM);
        f.block(0, L, y - 0.4, y + 0.7, 0, 0.14, 0xb9a276);
        for (let k = 1; k < n; k += 3) f.block(k * w + 0.3, (k + 1) * w - 0.3, top, top + 0.8, -0.25, 0.05, WARM);
        if (door) {
          const u = 2 * w + 2.7;
          f.panel(u - 1.1, u + 1.1, y, y + 3.2, 0x2c2e32, -0.18);
          f.panel(u - 2.4, u - 1.4, y + 1.6, y + 2.7, 0x1f4ea8, 0.07);
          for (const s of [-1, 1]) f.beam([u + s * 1, y, 0.3], [u + s * 1, y + 1, 0.3], 0.06, DARK);
        }
      }
      kit.flat(r, top - 0.3, P.lead);
      done(bd, top);
    }

    return { colliders, clear };
  },
};
