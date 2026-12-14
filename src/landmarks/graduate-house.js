// Graduate House (354), 220 Leicester Street, on the north-east side of University Square. From Street View (Leicester
// Street, July 2024): cream verandahed terraces at the south end, brown brick with a cream upper part to the north.
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import { face, terraces } from './us-kit.js';

const CREAM = 0xd8c798, CREAM2 = 0xcfbd8c, TRIM = 0xe6dab4, DARK = 0x3c3a3e, GLASS = 0x39404a;

export default {
  id: 'graduate-house', name: 'Graduate House',
  replaces: ['w48487678'],
  build({ kit, b }) {
    const bd = b('w48487678'), r = bd.r, y = bd.y, base = bd.y0 - 0.6, top = y + 12.8;
    {
      const fw = face(kit, r[5], r[6]), split = 30;            // metres of terraces at the south end of the west front
      for (let e = 0; e < r.length; e++) {
        const p0 = r[e], p1 = r[(e + 1) % r.length], f = face(kit, p0, p1), from = e === 5 ? split : 0, L = f.L - from;
        const n = Math.floor(L / 3.6), openings = [];
        for (let k = 0; k < n; k++) for (let row = 0; row < 4; row++) openings.push({ u: (L - n * 3.6) / 2 + k * 3.6 + 0.9, w: 1.8, sill: y - base + 0.8 + row * 3.1, h: 1.8 });
        f.wall(from, f.L, base, y + 6.6, 0x6b4336, 0, { openings: openings.filter((o) => o.sill + o.h < y + 6.6 - base), depth: 0.2, glass: GLASS, trim: TRIM, surf: SURF.brick, mullion: DARK });
        f.wall(from, f.L, y + 6.6, top, CREAM, 0, { openings: openings.filter((o) => o.sill > y + 6.6 - base).map((o) => ({ ...o, sill: o.sill - (y + 6.6 - base) })), depth: 0.2, glass: GLASS, trim: DARK, surf: SURF.plain, mullion: DARK });
        f.block(from, f.L, top, top + 0.3, -0.2, 0.6, 0x8d8a84);
      }
      // the terraces stand 1.5 m inside the mapped edge, under a set-back wall of the block behind
      terraces(kit, fw.xz(0.2), fw.xz(split), y, base, { houses: 5, colors: [0xdac88f, 0xd8c58c], h: 8 });
      fw.panel(0, split, y + 7.5, top, CREAM2, -4.5);
      for (let u = 2; u < split - 2; u += 4) fw.panel(u, u + 1.8, y + 9.4, y + 11.4, GLASS, -4.45, SURF.glass);
      kit.flat(r, top, P.lead);
    }
    return { colliders: [{ r, top }], clear: [r] };
  },
};
