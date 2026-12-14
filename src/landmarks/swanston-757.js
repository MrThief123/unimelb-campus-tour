// 757 Swanston Street (Building 199, Stop 1): the c.1970 tan-brick Brutalist tower on the Swanston/Grattan corner,
// as refurbished by Six Degrees (2018). South (Grattan) "T" facade, concrete lintels over strip windows, the glazed
// strip and stair slot on Swanston Street, and the Stop 1 entry on the west (garden) side near the south end.
import { SURF } from '../kit.js';
import * as THREE from 'three';

const BRICK = 0xb39a72, CONCRETE = 0x918b80, FRAME = 0x2a292c, GLASS = 0x3d464f, SHADOW = 0x3a342e, ROOF = 0x57534f,
  TIMBER = 0x8a5a34, PAVE = 0xa59c8e, BANNER = 0xdfe3e8, BLUE = 0x2763c4, NAVY = 0x243a6b, LED = 0x3b82d6;

export default {
  id: 'swanston-757', name: '757 Swanston Street',
  replaces: ['w23766691'],

  build({ kit, ground, b }) {
    const bd = b('w23766691'), ring = bd.r;
    const G = bd.y + 0.7;                 // datum: the Swanston / Grattan footpath at the corner
    const BASE = bd.y0 - 2;               // the west side falls about 3 m below the east
    const MAIN = G + 26.6, TOP = G + 29.7, H = (h) => G + h;
    const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), DOWN = V(0, -1, 0);

    const edge = (a, c) => {
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
      return { a, c, L, ux: dx / L, uz: dz / L, nx: dz / L, nz: -dx / L, rot: Math.atan2(-dz, dx) };
    };
    const at = (e, u, o = 0) => [e.a[0] + e.ux * u + e.nx * o, e.a[1] + e.uz * u + e.nz * o];
    /** Box on a face: centred u along the edge, o metres out, from y0 to y1, w wide, d deep. */
    const blk = (e, u, o, y0, y1, w, d, color, surf = 0) => { const [x, z] = at(e, u, o); kit.box(x, y0, z, w, y1 - y0, d, color, { rot: e.rot, surf }); };
    const gnd = (e, u, o = 0.6) => ground(...at(e, u, o));
    /** A framed glass volume standing `out` proud of the face, u0..u1, y0..y1. */
    const glazed = (e, u0, u1, y0, y1, out, { bay = 1.5, rows = [] } = {}) => {
      const w = u1 - u0, um = (u0 + u1) / 2;
      blk(e, um, out / 2 - 0.05, y0, y1, w, out + 0.1, GLASS, SURF.glass);
      const n = Math.max(1, Math.round(w / bay));
      for (let k = 0; k <= n; k++) blk(e, u0 + 0.04 + (w - 0.08) * k / n, out + 0.02, y0, y1, 0.08, 0.08, FRAME);
      for (const y of [y0, ...rows, y1 - 0.14]) blk(e, um, out + 0.02, y, y + 0.14, w + 0.04, 0.1, FRAME);
      blk(e, um, out / 2, y1, y1 + 0.08, w + 0.1, out + 0.1, FRAME);
    };
    /** A window opening for kit.wall (heights in world y), with its mullions. */
    const win = (list, e, u0, u1, y0, y1, panes, o = 0) => {
      list.push({ u: u0, w: u1 - u0, sill: y0 - BASE, h: y1 - y0 });
      for (let k = 1; k < panes; k++) blk(e, u0 + (u1 - u0) * k / panes, o - 0.3, y0, y1, 0.09, 0.08, FRAME);
    };
    const wall = (e, openings, y1 = MAIN, color = BRICK) =>
      kit.wall(e.a, e.c, BASE, y1, color, { openings, depth: 0.38, glass: GLASS, trim: 0x6f6558, surf: SURF.brick });
    /** Strip windows with their precast lintels in bays [u0,u1]; five floors. */
    const floors = (e, open, bays, panes, skip = () => false) => {
      for (const [i, [u0, u1]] of bays.entries()) for (let k = 0; k < 5; k++) {
        if (skip(i, k)) continue;
        const y = H(4.7 + 3.4 * k);
        win(open, e, u0, u1, y, y + 1.6, panes);
        blk(e, (u0 + u1) / 2, 0.11, y + 1.6, y + 2.3, u1 - u0 + 0.3, 0.22, CONCRETE, SURF.stone);
      }
    };
    /** Raised lettering, as little blocks. */
    const lettering = (e, u0, u1, y, o, color) => {
      const text = 'THE UNIVERSITY OF MELBOURNE', step = (u1 - u0) / text.length;
      [...text].forEach((ch, i) => { if (ch !== ' ') blk(e, u0 + step * (i + 0.5), o, y, y + 0.34, step * 0.68, 0.05, color); });
    };
    const rail = (p, q, y) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 2.2));
      for (let i = 0; i <= n; i++) kit.box(p[0] + (q[0] - p[0]) * i / n, y, p[1] + (q[1] - p[1]) * i / n, 0.06, 0.55, 0.06, FRAME);
      kit.beam([p[0], y + 0.55, p[1]], [q[0], y + 0.55, q[1]], 0.07, 0xb9bcc0);
    };

    const [NW, NE, SE, s3, s4, SW] = ring;
    const north = edge(NW, NE), east = edge(NE, SE), south = edge(SE, s3), step = edge(s3, s4), southW = edge(s4, SW), west = edge(SW, NW);

    // ---------- Swanston Street (east); s = metres north of the Grattan corner ----------
    {
      const e = east, U = (s) => e.L - s, open = [];
      // six bays south of the stair slot, three in the north block
      const bays = [];
      for (let k = 0; k < 6; k++) bays.push([U(0.9 + 7 * k + 6.1), U(0.9 + 7 * k + 0.7)]);
      for (let k = 0; k < 3; k++) bays.push([U(51.6 + 7 * k + 5.9), U(51.6 + 7 * k + 0.6)]);
      floors(e, open, bays, 4, (i, k) => i === 0 && (k === 3));
      // ground floor: black-framed glazing under a thin canopy, broken by brick piers
      for (let s = 1.2; s < e.L - 4; s += 7) {
        const u1 = U(s), u0 = U(Math.min(s + 5.6, e.L - 1)), g = gnd(e, (u0 + u1) / 2);
        win(open, e, u0, u1, g + 0.35, H(3.1), 4);
      }
      wall(e, open);
      blk(e, e.L / 2 + 6, 0.7, H(3.2), H(3.55), e.L - 12, 1.4, FRAME);
      lettering(e, U(10), U(1.6), H(3.75), 0.04, 0x4a4238);
      // projecting glass bay near the corner
      glazed(e, U(6.4), U(0.9), H(13.9), H(18.4), 1.05, { bay: 1.35 });
      blk(e, U(3.65), 0.55, H(13.5), H(13.9), 5.7, 1.1, FRAME);
      // long glazed strip, turning down into the stair slot
      glazed(e, U(43.2), U(7.6), H(21.7), MAIN + 0.1, 0.55);
      glazed(e, U(51), U(43.2), H(3.6), MAIN + 0.1, 0.65, { bay: 1.6, rows: [6.6, 10, 13.4, 16.8, 20.2, 23.6].map(H) });
      // north block: glazed top floor
      glazed(e, 0.4, U(52.4), H(22.3), MAIN - 0.3, 0.4);
      for (const s of [13, 27]) blk(e, U(s), 0.3, H(3.9), H(7.2), 0.8, 0.06, s === 13 ? BANNER : NAVY);
      // lift core standing above the roof beside the slot
      blk(e, U(48), -3, MAIN - 1, H(28.6), 4.6, 5, BRICK, SURF.brick);
    }

    // ---------- campus side (west); u = metres north of the south end ----------
    {
      const e = west, open = [];
      const bays = [];
      for (let k = 0; k < 8; k++) bays.push([10.4 + 7.6 * k, 10.4 + 7.6 * k + 6]);
      floors(e, open, bays, 4);
      for (let k = 0; k < 8; k++) {
        const u0 = 14.6 + 7.1 * k, g = gnd(e, u0 + 2.3);
        win(open, e, u0, Math.min(u0 + 4.6, e.L - 0.8), g + 0.9, g + 3.1, 3);
      }
      // the small windows of the south end, above the balconies
      for (const h of [14.8, 18.2, 22]) win(open, e, 4.4, 7.4, H(h), H(h) + 1.6, 2);
      wall(e, open);
      glazed(e, 30, e.L - 0.5, H(21.7), MAIN + 0.1, 0.55);
      // south end: two glazed levels, each under a dark balcony slab with a glass balustrade
      const g = gnd(e, 6, 2);
      for (const [y0, y1, o] of [[g + 3.5, g + 6.8, 0.35], [g + 7.5, g + 10.6, 0.3]]) glazed(e, 0.3, 9.4, y0, y1, o, { bay: 1.5 });
      for (const [y, d, len] of [[g + 6.8, 1.7, 10.4], [g + 10.6, 1.5, 9]]) {
        blk(e, len / 2, d / 2, y, y + 0.6, len, d, FRAME);
        blk(e, len / 2, d - 0.06, y + 0.6, y + 1.6, len - 0.1, 0.05, 0x6d7a84, SURF.glass);
        blk(e, len / 2, d - 0.06, y + 1.6, y + 1.68, len, 0.09, 0xb9bcc0);
      }
      // Stop 1 entry: brick dado, tall glazing, timber-lined canopy and the curved blue sign
      glazed(e, 0.6, 6, g + 0.8, g + 3.0, 0.12, { bay: 1.35 });
      blk(e, 3.3, 0.12, g - 0.4, g + 0.8, 5.4, 0.25, BRICK, SURF.brick);
      blk(e, 3.3, 0.3, g + 0.8, g + 0.9, 5.5, 0.6, 0xd8d5ce);
      glazed(e, 6.4, 12.8, g - 0.1, g + 3.0, 0.15, { bay: 1.6 });
      blk(e, 7, 1.1, g + 3.12, g + 3.2, 13.4, 2.2, TIMBER);
      blk(e, 7, 1.15, g + 3.2, g + 3.55, 13.6, 2.3, FRAME);
      const sign = [[6.6, 0.2], [6.7, 1.5], [7.1, 2.2], [7.8, 2.55], [11, 2.55], [11.8, 2.2], [12.3, 1.5], [12.4, 0.2]];
      for (let i = 0; i + 1 < sign.length; i++) {
        const p = at(e, sign[i][0], sign[i][1]), q = at(e, sign[i + 1][0], sign[i + 1][1]), s = edge(q, p);
        const n = V(s.nx, 0, s.nz), [cx, cz] = at(e, 9.5, 0.8);
        if (n.x * (p[0] - cx) + n.z * (p[1] - cz) < 0) n.negate();
        kit.quad(V(p[0], g + 2.55, p[1]), V(q[0], g + 2.55, q[1]), V(q[0], g + 3.12, q[1]), V(p[0], g + 3.12, p[1]), LED, SURF.lamp, n);
      }
      for (let u = 7.9; u < 10.9; u += 0.3) if (Math.abs(u - 9.1) > 0.16) blk(e, u, 2.57, g + 2.72, g + 2.97, 0.2, 0.03, 0xf2f4f6, SURF.lamp);
    }

    // ---------- north end (not photographed: same language as the long sides) ----------
    {
      const e = north, open = [];
      floors(e, open, [[1.5, 8.5], [11.5, 18.5]], 4);
      for (const u of [1.5, 11.5]) win(open, e, u, u + 7, gnd(e, u + 3.5) + 0.8, H(3.1), 4);
      wall(e, open);
      glazed(e, 0.5, e.L - 0.5, H(22.3), MAIN - 0.3, 0.4);
    }

    // ---------- Grattan Street (south); q = metres east of the west corner, o = metres south of the main wall ----------
    const W = south.L + southW.L, SB = -1.3, F = 0.7;       // SB: the set-back western wall; F: front of pier and top
    const S = (q, o) => at(south, W - q, o);
    const box = (q0, q1, o0, o1, y0, y1, color, surf = 0) => blk(south, W - (q0 + q1) / 2, (o0 + o1) / 2, y0, y1, q1 - q0, o1 - o0, color, surf);
    wall(step, [], H(23));
    {
      // western bay: big curtain window, a lower glass box and the glazed ground floor
      const e = southW, U = (q) => e.L - q, open = [];
      const g = gnd(e, U(3.6), 1);
      win(open, e, U(6.6), U(0.75), H(10.4), H(19.55), 5);
      win(open, e, U(6.7), U(0.75), g + 0.2, g + 2.8, 5);
      wall(e, open, H(23));
      for (let h = 11.9; h < 19.4; h += 1.53) box(0.75, 6.6, SB - 0.33, SB - 0.24, H(h), H(h) + 0.09, FRAME);
      glazed(e, U(6.8), U(0.75), H(3.15), H(6.1), 0.7, { bay: 1.2, rows: [H(3.9)] });
      box(0, 7, SB, SB + 1.2, g + 2.8, g + 3.2, FRAME);
      box(0, 0.75, SB, F, BASE, H(20.65), BRICK, SURF.brick);

      // central pier
      box(7, 11.9, -0.4, F, BASE, H(20.65), BRICK, SURF.brick);
      const gp = ground(...S(10.4, 1.5));
      box(8.9, 11.5, F, F + 0.05, gp - 0.3, gp + 2.5, FRAME);

      // eastern bay: the recessed wall, the hanging banner and the glass entry box
      const es = south, q = (x) => W - x;
      wall(es, [], H(23));
      box(19.75, W, 0, F, BASE, H(20.65), BRICK, SURF.brick);
      box(12.1, 19.6, 0.06, 0.16, H(7.4), H(19.3), BANNER);
      const disc = (qq, h, r, color, o) => {
        const [x, z] = S(qq, o);
        kit.add(new THREE.CircleGeometry(r, 9), color, 0, new THREE.Matrix4().makeRotationY(es.rot).setPosition(x, H(h), z));
      };
      disc(15.6, 13.2, 1.75, BLUE, 0.18); disc(16.8, 13.9, 1.25, 0x3f86d8, 0.19); disc(14.6, 14.1, 1.0, 0x3b74c4, 0.2);
      disc(16.6, 12.2, 1.1, 0x2d6fce, 0.21); disc(13.9, 12.8, 0.45, 0xd0a040, 0.22); disc(17.9, 14.9, 0.25, 0xb8505a, 0.22);
      for (const [h, x1, t] of [[18.35, 18.2, 0.42], [17.75, 18.6, 0.42], [17.15, 17.4, 0.42], [16.3, 17.9, 0.22], [9.3, 16, 0.22], [8.75, 15.6, 0.22]]) box(12.9, x1, 0.16, 0.19, H(h), H(h) + t, NAVY);
      box(18, 19.1, 0.16, 0.19, H(8), H(9.3), NAVY);
      const gb = Math.min(gnd(es, q(13), 1.3), gnd(es, q(19), 1.3));
      glazed(es, q(19.7), q(12.6), gb, H(5.6), 0.95, { bay: 0.9, rows: [H(3)] });

      // the top of the "T": precast ledges, the brick mass and the deep-set top floor
      for (const [x0, x1] of [[0, 7], [11.9, W]]) {
        const o0 = x0 < 7 ? SB : 0;
        kit.quad(...[[x0, o0], [x1, o0], [x1, F], [x0, F]].map(([a, o]) => { const [x, z] = S(a, o); return V(x, H(20.66), z); }), SHADOW, 0, DOWN);
      }
      for (const [x0, x1] of [[0, 8.7], [11.9, W]]) box(x0, x1, F - 0.3, F + 0.22, H(20.65), H(21.35), CONCRETE, SURF.stone);
      const top = edge(S(W, F), S(0, F));
      kit.wall(top.a, top.c, H(20.65), TOP, BRICK, { openings: [{ u: W - 19.8, w: 18.95, sill: 4.15, h: 3.7 }], depth: 1.25, glass: GLASS, trim: SHADOW, surf: SURF.brick });
      box(0.85, 19.8, F - 1.25, F - 1.15, H(27.1), H(28.5), SHADOW);
      for (let x = 1.75; x < 19.6; x += 0.9) box(x, x + 0.09, F - 1.24, F - 1.14, H(24.85), H(27.1), FRAME);
      box(0.85, 19.8, F - 0.12, F - 0.05, H(25.9), H(25.98), FRAME);
      for (let x = 1.2; x < 19.6; x += 1.2) box(x, x + 0.06, F - 0.12, F - 0.06, H(24.8), H(25.9), FRAME);
      box(0.5, W - 0.1, F - 0.2, F + 0.08, H(28.5), TOP, CONCRETE, SURF.stone);
      lettering(top, W - 19.8, W - 12.9, H(21.75), 0.04, 0x5d554a);
      // returns of the overhanging top, back to the long walls
      for (const [x, o0, s] of [[0, SB, -1], [W, 0, 1]]) {
        const [ax, az] = S(x, o0), [cx, cz] = S(x, F);
        kit.quad(V(ax, H(20.65), az), V(cx, H(20.65), cz), V(cx, TOP, cz), V(ax, TOP, az), BRICK, SURF.brick, V(-south.ux * s, 0, -south.uz * s));
      }
    }

    // ---------- roofs: the taller south block and its sloping shoulder ----------
    kit.flat(ring, H(26.0), ROOF);
    const Wp = (s) => at(west, s), Ep = (s) => at(east, east.L - s);
    const p3 = (p, y) => V(p[0], y, p[1]);
    const S1 = 9, S2 = 14.5;
    for (const [P, o, n] of [[Wp, SW, V(west.nx, 0, west.nz)], [Ep, SE, V(east.nx, 0, east.nz)]]) {
      kit.quad(p3(o, MAIN), p3(P(S1), MAIN), p3(P(S1), TOP), p3(o, TOP), BRICK, SURF.brick, n);
      kit.tri(p3(P(S1), MAIN), p3(P(S2), MAIN), p3(P(S1), TOP), BRICK, SURF.brick, n);
    }
    const cap = [S(0, F), S(W, F), Ep(S1), Wp(S1)].map((p) => p3(p, TOP - 0.02));
    kit.quad(...cap, ROOF, 0, UP);
    kit.quad(p3(Wp(S1), TOP), p3(Ep(S1), TOP), p3(Ep(S2), MAIN), p3(Wp(S2), MAIN), BRICK, SURF.brick, V(-east.ux, 1.5, -east.uz));
    rail(S(0.1, F - 0.1), S(W - 0.1, F - 0.1), TOP);
    rail(S(0.1, F - 0.1), Wp(S1), TOP);
    rail(S(W - 0.1, F - 0.1), Ep(S1), TOP);
    // copings and roof plant
    for (const [e, u0, u1] of [[east, 0, east.L - S2], [west, S2, west.L], [north, 0, north.L]]) blk(e, (u0 + u1) / 2, -0.1, MAIN, MAIN + 0.14, u1 - u0, 0.45, CONCRETE);
    blk(west, 40, -8, H(26), H(27.8), 12, 6, 0x6e6a66);
    blk(west, 61, -9, H(26), H(27.4), 7, 7, 0x77736e);

    // paved apron at the Grattan entry, following the ground
    for (let x = 0; x < W - 0.1; x += 2.9) {
      const h = [S(x, 0), S(Math.min(x + 2.9, W), 0), S(Math.min(x + 2.9, W), 2.4), S(x, 2.4)].map(([px, pz]) => V(px, ground(px, pz) + 0.05, pz));
      kit.quad(...h, PAVE, 0, UP);
    }

    return {
      colliders: [
        { r: ring, top: TOP },
        { r: [S(0, SB), S(0.75, SB), S(0.75, F), S(0, F)], top: TOP },
        { r: [S(7, -0.4), S(11.9, -0.4), S(11.9, F), S(7, F)], top: TOP },
        { r: [S(12.6, 0), S(19.7, 0), S(19.7, 0.95), S(12.6, 0.95)], top: H(5.6) },
        { r: [S(19.75, 0), S(W, 0), S(W, F), S(19.75, F)], top: TOP },
      ],
    };
  },
};
