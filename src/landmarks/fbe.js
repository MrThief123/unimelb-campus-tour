// FBE Building (105), 111 Barry Street, with the old terraces (Building 326) and the corner shop (spot mart) in front.
// From Street View on Barry and Pelham Streets (2016-2025): teal curtain wall over pale piers; dark concrete fins and
// sunshades on the northern half; a cream stone block beside the glass-canopied entrance; a cream stone tower with the
// University crest at the Pelham Street end.
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import { V, face, terraces } from './us-kit.js';

const GLAZE = 0x52748f, TEAL = 0x3f7f92, FRAME = 0x86a2ae, PIER = 0xcfc8ba, DARK = 0x4c4a4d, FIN = 0x5b585a, CREAM = 0xd8cfbb, UNI = 0x173e73;

export default {
  id: 'fbe', name: 'FBE Building',
  replaces: ['w22870994', 'w310303304', 'w293947300'],
  build({ kit, b }) {
    const bd = b('w22870994'), r = bd.r, y = bd.y, base = bd.y0 - 0.6, H = 35, top = y + H, POD = y + 16.5;

    /** Curtain wall with floor bands and stone piers from y0 to the roof. */
    const glazed = (p0, p1, y0, { piers = 9, y1 = top } = {}) => {
      const f = face(kit, p0, p1);
      if (f.L < 2.5) { f.panel(0, f.L, y0, y1, PIER, 0, SURF.stone); return f; }
      f.panel(0, f.L, y0, y1, GLAZE, 0);
      for (let u = 1.5; u < f.L - 0.5; u += 1.5) f.panel(u - 0.04, u + 0.04, y0, y1, FRAME, 0.05);
      for (let yy = y + 3.6 * Math.ceil((y0 - y) / 3.6); yy < y1 - 1; yy += 3.6) f.block(0, f.L, yy - 0.45, yy + 0.3, 0, 0.09, TEAL);
      const n = Math.max(1, Math.round(f.L / piers));
      for (let i = 0; i <= n; i++) {
        const u = Math.min(f.L - 0.4, Math.max(0.4, (f.L * i) / n));
        f.block(u - 0.4, u + 0.4, y0, y1, 0, 0.3, PIER, SURF.stone);
      }
      f.block(0, f.L, y1, y1 + 1.1, -0.25, 0.3, PIER);
      return f;
    };

    // tower: the northern half steps back 2.5 m above its podium
    const in8 = [r[8][0] - 2.5, r[8][1] + 0.4], in9 = [r[9][0] - 2.5, r[9][1]];
    const roof = [r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], in8, in9];
    glazed(r[1], r[2], base);                       // entrance notch
    glazed(r[2], r[3], base);                       // square front, south half
    glazed(r[6], r[7], base, { piers: 12 });        // west, facing The Spot
    glazed(r[7], in8, base);                        // north
    glazed(in8, in9, POD);                          // set-back tower, north half
    for (const [a, c] of [[in9, r[0]], [r[0], r[1]], [r[9], r[0]]]) face(kit, a, c).panel(0, Math.hypot(c[0] - a[0], c[1] - a[1]), a === r[0] ? base : POD, top, PIER, 0, SURF.stone);
    kit.flat(roof, top, P.lead);
    kit.flat([in8, r[8], r[9], in9], POD, P.concrete);
    kit.box(-82, top, 275, 14, 3.2, 24, 0x8f9498, { rot: 0.14, surf: SURF.plain });
    kit.box(-90, top, 320, 9, 2.4, 14, 0x9a958c, { rot: 0.14 });

    // Pelham Street end: dark stone base, glass above, and the crest tower at the south-east corner
    for (const i of [3, 4, 5]) {
      const f = face(kit, r[i], r[i + 1]);
      f.panel(0, f.L, base, y + 9, 0x77706a, 0, SURF.stone);
      if (f.L > 3) glazed(r[i], r[i + 1], y + 9, { piers: 8 }); else f.panel(0, f.L, y + 9, top, PIER, 0, SURF.stone);
    }
    {
      const f = face(kit, r[3], r[4]);
      f.block(0.2, 5.8, y + 9, top + 4.5, -4, 0.55, CREAM, SURF.stone);
      for (let yy = y + 12; yy < top; yy += 3.6) f.panel(1.4, 4.6, yy, yy + 1.7, 0x4f6c86, 0.6, SURF.glass);
      f.block(0, 6, top + 4.5, top + 5, -4.2, 0.75, PIER);
      // crest: a blue shield with a white cross-and-stars mark
      const c = 3, yc = top + 2.4;
      f.panel(c - 0.9, c + 0.9, yc - 0.3, yc + 1.3, UNI, 0.62);
      kit.tri(f.at(c - 0.9, yc - 0.3, 0.62), f.at(c + 0.9, yc - 0.3, 0.62), f.at(c, yc - 1.3, 0.62), UNI, SURF.plain, f.n);
      f.panel(c - 0.1, c + 0.1, yc - 0.6, yc + 1.05, P.white, 0.66); f.panel(c - 0.65, c + 0.65, yc + 0.35, yc + 0.55, P.white, 0.66);
      for (const [du, dv] of [[-0.45, 0.85], [0.45, 0.85], [-0.4, -0.05], [0.4, -0.05]]) f.panel(c + du - 0.1, c + du + 0.1, yc + dv - 0.1, yc + dv + 0.1, P.white, 0.66);
    }

    // northern podium (edge 8): dark concrete fins, sunshade louvres, glazing behind; then the cream block and entrance
    {
      const f = face(kit, r[8], r[9]), blockAt = 39.5, doorAt = 48.5;
      f.panel(0, doorAt, base, POD, 0x8a8f91, 0, SURF.curtain);
      f.panel(doorAt, f.L, y + 4.6, POD, 0x8a8f91, 0, SURF.curtain);
      f.block(0, f.L, POD, POD + 0.9, -0.3, 0.35, DARK);
      f.block(0, blockAt, y + 3.6, y + 4.3, 0, 0.45, FIN);
      const bays = 7, w = blockAt / bays;
      for (let i = 0; i <= bays; i++) f.block(Math.max(0, i * w - 0.45), Math.min(blockAt, i * w + 0.45), base, POD + 1.6, 0, 1.1, i % 3 === 2 ? DARK : FIN);
      for (let i = 0; i < bays; i++) for (let yy = y + 5.2; yy < POD - 2.5; yy += 0.75)
        f.block(i * w + 0.5, i * w + w * 0.68, yy, yy + 0.14, 0.45, 0.85, 0xa9a7a3);
      // cream stone block with the faculty banner
      f.block(blockAt, doorAt, base, y + 9.2, -0.2, 1.3, CREAM, SURF.stone);
      f.panel(blockAt + 2, doorAt - 2, y + 3.4, y + 8.2, 0x6f8a3f, 1.34);
      f.panel(blockAt + 2.3, blockAt + 4, y + 6.6, y + 8, UNI, 1.37);
      for (let k = 0; k < 4; k++) f.panel(blockAt + 2.6 + k, blockAt + 3.2 + k, y + 4.4, y + 5.8, [0xd9d4c8, 0x44506a, 0xa8563c, 0x3f4448][k], 1.37);
      f.block(blockAt - 0.1, doorAt + 0.1, y + 9.2, y + 9.45, -0.3, 1.4, PIER);
      f.beam([blockAt, y + 10.2, 1.2], [doorAt, y + 10.2, 1.2], 0.07, 0x55595c);
      // entrance: doors, blue sign, raked green glass canopy
      const u0 = doorAt + 0.2, u1 = f.L - 0.2;
      f.panel(u0, u1, y - 0.2, y + 3.3, 0x31363c, 0.06, SURF.glass);
      for (let u = u0; u <= u1; u += (u1 - u0) / 4) f.block(u - 0.04, u + 0.04, y - 0.2, y + 3.3, 0.06, 0.14, FRAME);
      f.panel(u0, u1, y + 3.3, y + 4.0, UNI, 0.1);
      for (let u = u0 + 0.5; u < u1 - 0.8; u += 0.55) f.panel(u, u + 0.3, y + 3.52, y + 3.78, P.white, 0.13);
      kit.quad(f.at(doorAt, y + 5.6, 0.1), f.at(f.L + 1.4, y + 5.6, 0.1), f.at(f.L + 1.4, y + 4.7, 4.6), f.at(doorAt, y + 4.7, 4.6), 0x9fc4bc, SURF.glass, V(f.n.x * 0.2, 1, f.n.z * 0.2));
      for (let u = doorAt; u <= f.L + 1.5; u += (f.L + 1.4 - doorAt) / 3) f.beam([u, y + 5.7, 0.1], [u, y + 4.8, 4.6], 0.1, FRAME);
      // the black name plinth and low seats by the door
      f.block(doorAt - 0.6, doorAt + 0.5, y - 0.3, y + 2.6, 1.3, 2.2, 0x2a282b, SURF.stone);
      f.block(doorAt - 4.5, doorAt - 1.5, y - 0.3, y + 0.55, 2.0, 2.7, 0xa7a39a);
    }

    // Building 326: the Victorian terraces kept in front of the southern half
    const t = b('w310303304'), tf = face(kit, t.r[0], t.r[1]);
    terraces(kit, tf.xz(2.5), tf.xz(tf.L), y, base, { houses: 6, colors: [0x9c4b32, 0xd9c79d] });
    face(kit, t.r[1], t.r[2]).panel(0, 5.6, base, y + 8.4, 0xcdb98f, 0, SURF.brick);

    // the cream two-storey corner building on Pelham Street
    const s = b('w293947300'), sr = s.r, sTop = s.y + 7.2;
    for (let i = 0; i < sr.length; i++) {
      const p0 = sr[i], p1 = sr[(i + 1) % sr.length], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), openings = [];
      const n = Math.floor(L / 3);
      for (let k = 0; k < n; k++) {
        const u = (L - n * 3) / 2 + k * 3 + 0.9;
        openings.push({ u, w: 1.2, sill: s.y - base + 4.2, h: 1.9 }, { u, w: 1.3, sill: s.y - base + 0.5, h: 2.4, arch: k % 3 ? 'flat' : 'round' });
      }
      kit.wall(p0, p1, base, sTop, 0xd6c295, { openings, depth: 0.2, trim: P.white, surf: SURF.plain, mullion: P.white });
      const f = face(kit, p0, p1);
      f.block(0, L, sTop - 0.5, sTop - 0.2, 0, 0.25, P.sandstoneLight);
      f.block(0, L, s.y + 3.5, s.y + 3.7, 0, 0.12, P.sandstoneLight);
    }
    kit.flat(sr, sTop - 0.1, P.lead);

    return { colliders: [r, t.r, sr].map((ring) => ({ r: ring, top })), clear: [r, t.r, sr] };
  },
};
