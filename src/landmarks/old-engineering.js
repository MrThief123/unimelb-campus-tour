// Old Engineering (Building 173): red brick with cream-brick banding. The three-storey west front (PWD, 1911-14) with its
// pointed stone doorway and crested centre parapet, the gabled older wings behind it, and the 1899 arched-belfry tower.
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

const BRICK = 0x9c4130, BRICK_D = 0x7e3226, CREAM = 0xd8b77a, STONE = 0xc9b189, STONE_D = 0xa28c6b;
const GREEN = 0x3c5a46, PANE = 0x3b3a40, BLIND = 0xddd6c4, PIPE = 0x8a3a2e, SLATE = 0x666570, ROOF = 0x84827f, DOOR = 0x7a302a;

const FONT = { E: '111100110100111', N: '101111111111101', G: '111100101101111', I: '111010010010111', R: '110101110101101' };

export default {
  id: 'old-engineering', name: 'Old Engineering',
  replaces: ['w23766470'],
  terrain({ world }) {
    for (const s of world.steps || []) if (s.id === 439088663) s.mode = 'omit';     // drawn below
    return [];
  },
  build({ kit, b, ground }) {
    const bd = b('w23766470'), r = bd.r;
    const G = -1.75, base = bd.y0 - 0.6;            // G = pavement level at the west door (median y would sink it)
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const at = (u, y, o = 0) => V(p0[0] + ux * u + nx * o, y, p0[1] + uz * u + nz * o);
      const n = V(nx, 0, nz), rot = Math.atan2(-uz, ux);
      return {
        L, at, n, rot, p: (u, o = 0) => [p0[0] + ux * u + nx * o, p0[1] + uz * u + nz * o],
        box(u0, u1, y0, y1, o0, o1, c, surf = 0) {
          const q = at((u0 + u1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, u1 - u0, y1 - y0, o1 - o0, c, { rot, surf });
        },
        panel(u0, u1, y0, y1, o, c, surf = 0) { kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), c, surf, n); },
        // proud strip as front + weathered top only (4 triangles, not a 12-triangle box)
        ledge(u0, u1, y0, y1, o, c) {
          kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), c, 0, n);
          kit.quad(at(u0, y1, o), at(u1, y1, o), at(u1, y1, -0.02), at(u0, y1, -0.02), c, 0, V(0, 1, 0));
        },
        bar(u0, y0, u1, y1, o, t, c) { kit.beam(at(u0, y0, o).toArray(), at(u1, y1, o).toArray(), t, c); },
      };
    };

    // windows are {u (centre), w, y0, y1, hood?, blind?}; y relative to G
    const DEPTH = 0.26;
    const wall = (f, y0, y1, wins, o = {}) => {
      const ok = wins.filter((w) => w.u - w.w / 2 > 0.15 && w.u + w.w / 2 < f.L - 0.15);
      kit.wall(f.p(0), f.p(f.L), y0, y1, o.color ?? BRICK, { surf: SURF.brick, trim: BRICK_D, depth: DEPTH, glass: PANE,
        openings: ok.map((w) => ({ u: w.u - w.w / 2, w: w.w, sill: G + w.y0 - y0, h: w.y1 - w.y0, arch: w.arch || 'flat' })) });
      for (const w of ok) {
        const a = w.u - w.w / 2, c = w.u + w.w / 2, lo = G + w.y0, hi = G + w.y1, d = -DEPTH + 0.04;
        if (w.arch) continue;
        f.panel(a, a + 0.08, lo, hi, d, GREEN); f.panel(c - 0.08, c, lo, hi, d, GREEN);
        f.panel(a, c, lo, lo + 0.09, d, GREEN); f.panel(a, c, hi - 0.09, hi, d, GREEN);
        if (hi - lo > 1.2) f.panel(a, c, lo + (hi - lo) * 0.5, lo + (hi - lo) * 0.5 + 0.08, d, GREEN);
        if (w.blind) f.panel(a + 0.08, c - 0.08, lo + (hi - lo) * (w.blind === 2 ? 0.09 : 0.55), hi - 0.09, d - 0.015, BLIND);
        f.ledge(a - 0.08, c + 0.08, lo - 0.14, lo, 0.09, STONE);
        if (w.hood) {
          for (const [p0u, sg] of [[a - 0.08, 1], [c + 0.08, -1]]) kit.quad(f.at(p0u, hi + 0.02, 0.05), f.at(w.u, hi + 0.26, 0.05), f.at(w.u, hi + 0.37, 0.05), f.at(p0u, hi + 0.13, 0.05), STONE, 0, f.n);
          f.ledge(a, c, hi, hi + 0.13, 0.04, CREAM);
        }
      }
    };
    const band = (f, y, h, c = CREAM, o = 0.045, u0 = 0, u1 = f.L) => f.ledge(u0, u1, G + y, G + y + h, o, c);
    const dentils = (f, y, u0 = 0, u1 = f.L) => { for (let u = u0 + 0.2; u < u1 - 0.3; u += 0.6) f.panel(u, u + 0.3, G + y, G + y + 0.22, 0.11, BRICK_D); };
    const cornice = (f, u0 = 0, u1 = f.L) => {
      band(f, 13.1, 0.18, CREAM, 0.07, u0, u1); dentils(f, 13.34, u0, u1);
      f.box(u0, u1, G + 13.55, G + 13.85, -0.3, 0.16, BRICK, SURF.brick); f.box(u0, u1, G + 13.85, G + 13.95, -0.32, 0.2, STONE_D);
    };
    // the banding shared by every face of the three-storey block
    const bands = (f, u0 = 0, u1 = f.L) => {
      band(f, 0.0, 0.2, CREAM, 0.1, u0, u1); band(f, 0.66, 0.16, STONE, 0.11, u0, u1);
      band(f, 1.95, 0.16, CREAM, 0.008, u0, u1); band(f, 2.94, 0.2, STONE, 0.07, u0, u1); band(f, 3.95, 0.3, CREAM, 0.03, u0, u1);
      band(f, 5.3, 0.13, STONE, 0.09, u0, u1); band(f, 8.42, 0.34, CREAM, 0.03, u0, u1); band(f, 8.85, 0.12, STONE, 0.1, u0, u1);
      band(f, 10.2, 0.14, STONE_D, 0.1, u0, u1);
    };
    // bands drawn across windows would cut the glass: split them at the openings instead
    const bandsAround = (f, wins, u0 = 0, u1 = f.L) => {
      const list = [[0.0, 0.2, CREAM, 0.1], [0.66, 0.16, STONE, 0.11], [1.95, 0.16, CREAM, 0.008], [2.94, 0.2, STONE, 0.07], [3.95, 0.3, CREAM, 0.03],
        [5.3, 0.13, STONE, 0.09], [8.42, 0.34, CREAM, 0.03], [8.85, 0.12, STONE, 0.1], [10.2, 0.14, STONE_D, 0.1]];
      for (const [y, h, c, o] of list) {
        let a = u0;
        for (const w of wins.filter((q) => q.y0 < y + h && q.y1 > y).sort((p, q) => p.u - q.u)) {
          const l = w.u - w.w / 2, rr = w.u + w.w / 2;
          if (l > a && l < u1) band(f, y, h, c, o, a, l);
          a = Math.max(a, rr);
        }
        if (a < u1) band(f, y, h, c, o, a, u1);
      }
    };
    const bays = (us, { top = true, blind = 0 } = {}) => us.flatMap((u, i) => [
      { u, w: 1.1, y0: 0.9, y1: 2.9, blind: i % 3 === blind ? 1 : 0 }, { u, w: 1.1, y0: 3.18, y1: 3.75 },
      { u, w: 1.1, y0: 5.55, y1: 8.15, hood: true, blind: i % 4 === 1 ? 1 : 0 },
      ...(top ? [{ u, w: 1.05, y0: 11.1, y1: 12.9, blind: 2 }] : []),
    ]);
    const pipe = (f, u, top = 13.0) => {
      f.bar(u, G, u, G + top, 0.14, 0.13, PIPE); f.box(u - 0.2, u + 0.2, G + top, G + top + 0.35, 0.02, 0.3, PIPE);
      for (let y = 2.2; y < top; y += 2.6) f.box(u - 0.13, u + 0.13, G + y, G + y + 0.1, 0, 0.22, PIPE);
    };

    // ------------------------------------------------------------ west front. u = 0 at the south (viewer's right) end
    const SW = r[19], NW = r[20], West = face(SW, NW), L = West.L, C0 = 10.2, C1 = 14.9, PR = 0.35, mid = 12.4;
    const wing = (u0, u1, us) => {
      const f = face(West.p(u0), West.p(u1)), wins = bays(us.map((u) => u - u0));
      wall(f, base, G + 13.1, wins); bandsAround(f, wins); cornice(f);
      return f;
    };
    wing(0, C0, [1.7, 3.5, 6.5, 8.3]);
    wing(C1, L, [16.8, 18.7, 21.8, 23.8]);
    {
      const f = face(West.p(C0, PR), West.p(C1, PR)), m = mid - C0;
      const door = { u: m, w: 2.3, y0: 0.0, y1: 3.75, arch: 'pointed' };
      const triple = [-1.12, 0, 1.12].flatMap((d) => [
        { u: m + d, w: 0.86, y0: 5.75, y1: 7.4, blind: d > -0.5 ? 2 : 0 }, { u: m + d, w: 0.86, y0: 7.55, y1: 8.2 },
        { u: m + d, w: 0.86, y0: 11.1, y1: 12.9, blind: 2 }]);
      wall(f, base, G + 16.2, [door, ...triple]);
      bandsAround(f, [{ ...door, w: 3.7 }, ...triple]);
      band(f, 13.15, 0.2, CREAM, 0.06);
      for (const u of [0.06, f.L - 0.06]) for (let y = 13.4; y < 16.1; y += 0.42) f.box(u - 0.2, u + 0.2, G + y, G + y + 0.22, -0.3, 0.06, CREAM);
      dentils(f, 16.1); f.box(-0.1, f.L + 0.1, G + 16.32, G + 16.65, -0.45, 0.14, CREAM, SURF.brick);
      f.box(-0.12, f.L + 0.12, G + 16.65, G + 16.75, -0.47, 0.18, STONE_D);
      for (const u of [0, f.L]) f.box(u - 0.2, u + 0.2, base, G + 16.2, -0.5, -0.004, BRICK, SURF.brick);   // returns of the projecting bay
      // university crest
      const disc = (u, y, rad, o, c) => { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, a2 = (i + 1) / 12 * Math.PI * 2;
        kit.tri(f.at(u, y, o), f.at(u + Math.cos(a) * rad, y + Math.sin(a) * rad, o), f.at(u + Math.cos(a2) * rad, y + Math.sin(a2) * rad, o), c, 0, f.n); } };
      disc(m, G + 14.8, 0.78, 0.04, STONE); disc(m, G + 14.8, 0.55, 0.06, STONE_D);
      f.panel(m - 0.28, m + 0.28, G + 14.65, G + 15.1, 0.07, CREAM); kit.tri(f.at(m - 0.28, G + 14.65, 0.07), f.at(m + 0.28, G + 14.65, 0.07), f.at(m, G + 14.3, 0.07), CREAM, 0, f.n);
      // doorway: splayed stone orders, cream-brick outer arch, hood mould, timber doors and leaded fanlight
      const spring = G + 3.75 - 1.15 * 1.6;
      const arch = (hw, rise, o, t, c, foot = G) => {
        const N = 7, pt = (i) => { const q = i / N, e = 1 - q; return [hw * e, spring + rise * Math.sqrt(Math.max(0, 4 - (1 + e) * (1 + e))) / Math.sqrt(3)]; };
        for (const s of [-1, 1]) {
          f.bar(m + s * hw, foot, m + s * hw, spring, o, t, c);
          for (let i = 0; i < N; i++) { const a = pt(i), d = pt(i + 1); f.bar(m + s * a[0], a[1], m + s * d[0], d[1], o, t, c); }
        }
      };
      arch(1.27, 1.95, -0.02, 0.26, STONE); arch(1.5, 2.15, 0.02, 0.22, STONE); arch(1.68, 2.3, 0.0, 0.13, STONE_D, spring);
      arch(1.86, 2.47, -0.04, 0.2, CREAM, spring);
      f.panel(m - 1.12, m + 1.12, G, spring + 0.25, -DEPTH + 0.02, DOOR);
      for (const u of [m - 0.56, m, m + 0.56]) f.panel(u - 0.02, u + 0.02, G + 0.1, spring + 0.2, -DEPTH + 0.035, 0x4c1e1c);
      f.panel(m - 1.15, m + 1.15, spring + 0.22, spring + 0.36, -DEPTH + 0.045, DOOR);
      for (const u of [m - 0.4, m + 0.4]) f.panel(u - 0.035, u + 0.035, spring + 0.3, G + 3.3, -DEPTH + 0.04, DOOR);
      for (const s of [-0.95, 0.35]) for (const y of [0.45, 1.6]) f.panel(m + s, m + s + 0.6, G + y, G + y + 0.07, -DEPTH + 0.05, P.iron);
      // carved stone balcony over the door
      f.box(m - 2.7, m + 2.7, G + 4.3, G + 4.5, 0, 0.3, STONE);
      f.box(m - 2.6, m + 2.6, G + 4.5, G + 5.25, -0.02, 0.14, STONE, SURF.stone);
      for (let u = m - 2.3; u <= m + 2.31; u += 0.46) f.panel(u - 0.09, u + 0.09, G + 4.62, G + 5.1, 0.15, STONE_D);
      f.box(m - 2.7, m + 2.7, G + 5.25, G + 5.42, -0.02, 0.22, STONE);
    }
    pipe(West, 4.9); pipe(West, 20.2);
    // raised lettering on the right-hand (south) wing; u runs right-to-left for the viewer
    {
      let u = 4.55; const s = 0.1;
      for (const ch of 'ENGINEERING') {
        for (let k = 0; k < 15; k++) if (FONT[ch][k] === '1') {
          const col = k % 3, row = (k / 3) | 0;
          West.panel(u - (col + 1) * s * 0.9, u - col * s * 0.9, G + 4.82 - row * s, G + 4.92 - row * s, 0.06, 0xeadfc0);
        }
        u -= 0.4;
      }
    }

    // ------------------------------------------------------------ front block: sides, upper back walls and slate mansard
    const e = [0.9895, 0.1434], s = [-0.1434, 0.9895], DEEP = 32;
    const Q = (d, w) => [NW[0] + e[0] * d + s[0] * w, NW[1] + e[1] * d + s[1] * w];
    const NE = Q(DEEP, 0), SE = Q(DEEP, L);
    const side = (p0, p1, y0, low) => {
      const f = face(p0, p1), n = Math.max(1, Math.round(f.L / 3.6)), us = [];
      for (let k = 0; k < n; k++) for (const d of [-0.75, 0.75]) us.push((k + 0.5) * f.L / n + d);
      const wins = bays(us, { blind: 1 }).filter((q) => low || q.y0 > 9.5);
      wall(f, y0, G + 13.1, wins);
      if (low) bandsAround(f, wins); else band(f, 10.2, 0.14, STONE_D, 0.1);
      cornice(f);
    };
    side(NW, r[21], base, true);                    // north side
    side(r[18], SW, base, true);                    // south side
    side(r[21], NE, G + 8.4, false);                // above the north wing
    side(NE, SE, G + 8.4, false);
    side(SE, r[18], G + 8.4, false);                // above the south wing
    {
      const lo = [Q(0.15, 0.15), Q(0.15, L - 0.15), Q(DEEP - 0.15, L - 0.15), Q(DEEP - 0.15, 0.15)];
      const hi = [Q(1.5, 1.5), Q(1.5, L - 1.5), Q(DEEP - 1.5, L - 1.5), Q(DEEP - 1.5, 1.5)];
      const Y0 = G + 13.85, Y1 = G + 15.9, cx = Q(DEEP / 2, L / 2);
      for (let i = 0; i < 4; i++) {
        const a = lo[i], c = lo[(i + 1) % 4], d = hi[(i + 1) % 4], h = hi[i];
        const n = V((a[0] + c[0]) / 2 - cx[0], 0, (a[1] + c[1]) / 2 - cx[1]).normalize().multiplyScalar(2.05).add(V(0, 1.35, 0));
        kit.quad(V(a[0], Y0, a[1]), V(c[0], Y0, c[1]), V(d[0], Y1, d[1]), V(h[0], Y1, h[1]), SLATE, SURF.slate, n);
        kit.beam([h[0], Y1, h[1]], [d[0], Y1, d[1]], 0.18, P.lead);
        kit.beam([a[0], Y0, a[1]], [h[0], Y1, h[1]], 0.18, P.lead);
      }
      kit.flat(hi, Y1, ROOF);
      kit.flat([Q(0, 0), Q(0, L), SE, NE], G + 13.1, ROOF);
      // two long roof lanterns
      const rot = Math.atan2(-e[1], e[0]);
      for (const w of [7.2, 18.6]) {
        const c = Q(18, w);
        kit.box(c[0], Y1, c[1], 22, 0.7, 4.2, 0x6d6b6a, { rot });
        kit.roof(c[0], Y1 + 0.7, c[1], 22, 4.2, 1.0, ROOF, { rot, overhang: 0.15, gableColor: ROOF, gableSurf: 0, surf: 0 });
        for (let d = 8; d < 29; d += 1.9) for (const o of [-2.11, 2.11]) { const q = Q(d, w + o); kit.box(q[0], Y1 + 0.15, q[1], 1.3, 0.45, 0.02, PANE, { rot, surf: SURF.glass }); }
      }
      const f = Q(1.2, L - mid);
      kit.cylinder(f[0], G + 16, f[1], 0.07, 5.5, P.white, { seg: 6 });
    }

    // ------------------------------------------------------------ older wings behind: two storeys
    const EAVE = 8.6;
    const plain = (f, top, { us, lower = true } = {}) => {
      const n = Math.floor((f.L - 0.6) / 2.7);
      us ||= Array.from({ length: n }, (_, k) => (f.L - n * 2.7) / 2 + k * 2.7 + 1.35);
      const wins = us.flatMap((u) => [...(lower ? [{ u, w: 1.15, y0: 1.0, y1: 3.2 }] : []), { u, w: 1.15, y0: 4.9, y1: 7.0 }]);
      wall(f, base, G + top, wins);
      if (f.L < 0.8) return;
      band(f, 0.0, 0.2); for (const [y, h] of [[3.2, 0.26], [7.0, 0.3]]) band(f, y, h); band(f, 4.62, 0.13, STONE);
      band(f, top - 0.3, 0.3, STONE, 0.14);
    };
    for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) plain(face(r[i], r[(i + 1) % r.length]), EAVE);
    kit.flat(r, G + EAVE - 0.15, ROOF);
    // gabled slate roof on four corners: end A-D and end B-C
    const gable = (A, Bq, C, D, eave, rise, ends = [true, true]) => {
      const M = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], R0 = M(A, D), R1 = M(Bq, C), y0 = G + eave, y1 = y0 + rise;
      const v = (p, y) => V(p[0], y, p[1]);
      const slope = (p, q, m, n) => {
        const nn = v(q, y0).sub(v(p, y0)).cross(v(m, y1).sub(v(p, y0))); if (nn.y < 0) nn.negate();
        kit.quad(v(p, y0), v(q, y0), v(n, y1), v(m, y1), SLATE, SURF.slate, nn.normalize());
      };
      slope(A, Bq, R0, R1); slope(D, C, R0, R1);
      kit.beam([R0[0], y1, R0[1]], [R1[0], y1, R1[1]], 0.25, P.terracotta);
      [[D, A, R0], [Bq, C, R1]].forEach(([p, q, m], k) => {
        const f = face(p, q), mu = f.L / 2;
        kit.tri(v(p, y0), v(q, y0), v(m, y1), BRICK, SURF.brick, f.n);
        kit.tri(f.at(0, y0, -0.3), f.at(f.L, y0, -0.3), f.at(mu, y1, -0.3), BRICK, SURF.brick, f.n.clone().negate());
        f.bar(-0.1, y0 + 0.1, mu, y1 + 0.25, -0.1, 0.36, STONE); f.bar(f.L + 0.1, y0 + 0.1, mu, y1 + 0.25, -0.1, 0.36, STONE);
        f.box(mu - 0.16, mu + 0.16, y1 + 0.2, y1 + 0.9, -0.26, 0.06, STONE);
        for (const u of [0.2, f.L - 0.2]) f.box(u - 0.35, u + 0.35, y0 - 0.15, y0 + 0.5, -0.35, 0.18, STONE);
        if (!ends[k]) return;
        const cy = y0 + rise * 0.36, rad = 0.75;
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2, c = (i + 1) / 12 * Math.PI * 2;
          kit.tri(f.at(mu, cy, 0.03), f.at(mu + Math.cos(a) * rad, cy + Math.sin(a) * rad, 0.03), f.at(mu + Math.cos(c) * rad, cy + Math.sin(c) * rad, 0.03), PANE, SURF.glass, f.n);
          f.bar(mu + Math.cos(a) * rad, cy + Math.sin(a) * rad, mu + Math.cos(c) * rad, cy + Math.sin(c) * rad, 0.05, 0.18, CREAM);
        }
      });
    };

    // north wing with its gable ends (west one carries the stone frieze)
    const NA = r[22], NB = r[23], NC = r[0], ND = r[21], NE9 = 9.4;
    {
      const w = face(ND, NA), m = w.L / 2;
      plain(w, NE9, { us: [m - 3.6, m - 1.3, m, m + 1.3, m + 3.6] });
      w.box(m - 3.2, m + 3.2, G + 7.55, G + 8.55, -0.02, 0.1, STONE, SURF.stone);
      for (let u = -2.7; u <= 2.71; u += 0.6) w.panel(m + u - 0.13, m + u + 0.13, G + 7.75, G + 8.3, 0.11, STONE_D);
      plain(face(NA, NB), NE9); plain(face(NB, NC), NE9); plain(face(NC, r[1]), NE9);
      gable(NA, NB, NC, ND, NE9, 4.4);
      const n = face(NA, NB);
      for (const u of [6, 24, 37]) {             // small cross gables on the north side
        const hw = u === 6 ? 2.9 : 1.6, top = G + NE9 + (u === 6 ? 3.3 : 2.0);
        kit.tri(n.at(u - hw, G + NE9, 0.05), n.at(u + hw, G + NE9, 0.05), n.at(u, top, 0.05), BRICK, SURF.brick, n.n);
        for (const sg of [-1, 1]) {
          const nn = n.at(u + sg, 1, 0).sub(n.at(u, 0, 0));
          kit.quad(n.at(u + sg * (hw + 0.1), G + NE9, 0.2), n.at(u, top + 0.1, 0.2), n.at(u, top + 0.1, -4.4), n.at(u + sg * (hw + 0.1), G + NE9, -1.2), SLATE, SURF.slate, nn);
          n.bar(u + sg * (hw + 0.1), G + NE9 + 0.05, u, top + 0.15, 0.1, 0.24, STONE);
        }
        n.panel(u - 0.3, u + 0.3, G + NE9 + 0.4, G + NE9 + 1.2, 0.07, PANE, SURF.glass);
      }
      for (const [u, o] of [[1.5, -0.6], [15, -6.6], [30, -6.6], [42.5, -3]]) {
        const q = n.p(u, o), top = 16.6;
        kit.box(q[0], G + NE9, q[1], 0.9, top - NE9, 0.9, BRICK, { rot: n.rot, surf: SURF.brick });
        kit.box(q[0], G + top, q[1], 1.15, 0.28, 1.15, STONE, { rot: n.rot });
        kit.cylinder(q[0], G + top + 0.28, q[1], 0.16, 0.45, P.terracotta, { seg: 6 });
      }
    }
    // south wing (1899) with its west gable, then lower gables over the eastern ranges
    {
      const A = r[18], D = r[17], Bq = [131.6, 100.9], C = [130.0, 111.5];
      const w = face(D, A), m = w.L / 2;
      plain(w, EAVE, { us: [m - 2.6, m, m + 2.6] });
      w.box(m - 2.8, m + 2.8, G + 7.45, G + 8.15, -0.02, 0.1, STONE, SURF.stone);
      gable(A, Bq, C, D, EAVE, 4.2, [true, false]);
      gable([135, 82.6], [164.9, 86.8], [163.3, 98.4], [133.4, 94.2], EAVE, 2.8, [false, true]);
      gable([136.6, 104.2], [146.4, 105.6], [145.4, 112.6], [135.6, 111.2], EAVE, 2.0, [false, false]);
    }

    // ------------------------------------------------------------ the 1899 tower: blank shaft, slit windows, arched belfry
    const TC = [134.0, 102.2], H = 2.3;
    const TQ = (d, w) => [TC[0] + e[0] * d + s[0] * w, TC[1] + e[1] * d + s[1] * w];
    const tr = [TQ(-H, -H), TQ(H, -H), TQ(H, H), TQ(-H, H)];
    for (let i = 0; i < 4; i++) {
      // ring order with outward faces
      const f = face(tr[i], tr[(i + 1) % 4]);
      const belfry = [-1.3, 0, 1.3].map((d) => ({ u: f.L / 2 + d, w: 0.72, y0: 18.7, y1: 20.7, arch: 'round' }));
      wall(f, G + 7.5, G + 21.6, belfry);
      for (const w of belfry) {
        f.bar(w.u, G + 18.7, w.u, G + 20.6, -0.2, 0.07, P.white);
        const pt = (i2) => { const t = Math.PI * i2 / 6; return [w.u - Math.cos(t) * 0.46, G + 20.34 + Math.sin(t) * 0.46]; };
        for (let k = 0; k < 6; k++) { const a = pt(k), c = pt(k + 1); f.bar(a[0], a[1], c[0], c[1], 0.02, 0.16, CREAM); }
      }
      [[-0.9, 16.3], [0, 14.9], [0.9, 13.5]].forEach(([d, y]) => {
        const u = f.L / 2 + d;
        f.panel(u - 0.1, u + 0.1, G + y, G + y + 0.95, 0.02, 0x2c2226);
        f.box(u - 0.2, u + 0.2, G + y + 0.95, G + y + 1.1, -0.02, 0.05, CREAM); f.box(u - 0.2, u + 0.2, G + y - 0.14, G + y, -0.02, 0.05, CREAM);
      });
      for (const u of [0.28, f.L - 0.28]) f.box(u - 0.28, u + 0.28, G + 12.6, G + 17.9, -0.02, 0.12, BRICK, SURF.brick);
      dentils(f, 17.55);
      band(f, 12.3, 0.3, STONE, 0.18); band(f, 17.9, 0.34, STONE, 0.22); band(f, 18.5, 0.14, CREAM, 0.05); band(f, 20.25, 0.16, CREAM, 0.02, 0, 0.5);
      band(f, 20.25, 0.16, CREAM, 0.02, f.L - 0.5, f.L); band(f, 21.3, 0.3, STONE, 0.24);
      f.box(-0.02, f.L + 0.02, G + 21.6, G + 22.7, -0.28, 0.06, BRICK, SURF.brick);
      for (let u = 0.7; u < f.L - 0.5; u += 1.15) for (const y of [21.9, 22.12, 22.34]) f.panel(u - 0.35, u + 0.35, G + y, G + y + 0.08, 0.07, 0x4a211c);
      f.box(-0.08, f.L + 0.08, G + 22.7, G + 22.88, -0.34, 0.14, STONE_D);
    }
    kit.flat(tr, G + 22.2, P.lead);

    // ------------------------------------------------------------ the stair up to the laboratory door off the lane
    // Street View 2017: dark stone treads between solid cheek walls with thin steel rails, climbing east to a
    // first-floor door in the brick wing; a low capped plinth at its foot and a kerbed garden bed on its north side.
    const stair = (() => {
      const A = [122.3, 115.0], Z = [129.55, 113.75], W2 = 0.9;
      const L = Math.hypot(Z[0] - A[0], Z[1] - A[1]), ux = (Z[0] - A[0]) / L, uz = (Z[1] - A[1]) / L, rot = Math.atan2(-uz, ux);
      const at = (s, o = 0) => [A[0] + ux * s - uz * o, A[1] + uz * s + ux * o];     // o > 0 is south
      const n = 20, run = L - 1.3, y0 = ground(...A), rise = 3.5, top = y0 + rise, foot = y0 - 0.3;
      const P3 = (s, o, y) => { const [x, z] = at(s, o); return V(x, y, z); };
      const block = (s0, s1, o, w, ya, yb, c, surf = 0) => { const [x, z] = at((s0 + s1) / 2, o); kit.box(x, ya, z, s1 - s0, yb - ya, w, c, { rot, surf }); };
      for (let i = 0; i < n; i++) {
        const s0 = run * i / n, h = y0 + rise * (i + 1) / n;
        block(s0, s0 + run / n + 0.01, 0, 2 * W2, foot, h, i % 2 ? 0x55555b : 0x5d5d63);
        block(s0, s0 + 0.08, 0, 2 * W2, h - 0.03, h + 0.006, 0xa7a49c);
      }
      block(run, L, 0, 2 * W2, foot, top, 0x5d5d63);
      for (const side of [-1, 1]) {
        const o = side * (W2 + 0.11), ny = V(-uz * side, 0, ux * side), h0 = y0 + 0.55, h1 = top + 0.3;
        for (const k of [-0.11, 0.11]) {                                           // cheek wall faces
          const out = k * side > 0 ? ny : ny.clone().negate();
          kit.quad(P3(0, o + k, foot), P3(run, o + k, foot), P3(run, o + k, h1), P3(0, o + k, h0), 0xa89c8c, 0, out);
          kit.quad(P3(run, o + k, foot), P3(L, o + k, foot), P3(L, o + k, h1), P3(run, o + k, h1), 0xa89c8c, 0, out);
        }
        kit.quad(P3(0, o - 0.14, h0), P3(run, o - 0.14, h1), P3(run, o + 0.14, h1), P3(0, o + 0.14, h0), 0x7c746a, 0, V(0, 1, 0));
        kit.quad(P3(run, o - 0.14, h1), P3(L, o - 0.14, h1), P3(L, o + 0.14, h1), P3(run, o + 0.14, h1), 0x7c746a, 0, V(0, 1, 0));
        kit.quad(P3(0, o - 0.11, foot), P3(0, o + 0.11, foot), P3(0, o + 0.11, h0), P3(0, o - 0.11, h0), 0xa89c8c, 0, V(-ux, 0, -uz));
        const rail = [[0, h0], [run, h1], [L - 0.1, h1]];
        for (let i = 0; i < 2; i++) kit.beam(P3(rail[i][0], o, rail[i][1] + 0.55).toArray(), P3(rail[i + 1][0], o, rail[i + 1][1] + 0.55).toArray(), 0.055, 0x8b9096);
        for (let k = 0; k <= 5; k++) { const s = run * k / 5, h = h0 + (h1 - h0) * k / 5; kit.beam(P3(s, o, h).toArray(), P3(s, o, h + 0.55).toArray(), 0.035, 0x8b9096); }
      }
      // door in the wing wall at the head
      const dx = 129.58, dz = 113.8, dr = Math.atan2(5.7, 0.82);
      kit.box(dx - 0.04, top, dz, 1.3, 2.4, 0.14, 0xe2d8c2, { rot: dr });
      kit.box(dx - 0.1, top, dz, 1.02, 2.22, 0.1, GREEN, { rot: dr });
      kit.box(dx - 0.16, top + 1.15, dz, 0.7, 0.8, 0.03, PANE, { rot: dr, surf: SURF.glass });
      // plinth at the foot
      block(-1.0, 0.3, -(W2 + 0.11), 0.55, foot, y0 + 0.34, 0x6d6560);
      block(-1.02, 0.3, -(W2 + 0.11), 0.6, y0 + 0.34, y0 + 0.4, 0x45434a);
      return { r: [at(0, -W2 - 0.25), at(L, -W2 - 0.25), at(L, W2 + 0.25), at(0, W2 + 0.25)], top: top + 1.2 };
    })();
    const BED = [[118.6, 110.2], [120.8, 111.7], [122.7, 113.6], [126.6, 112.9], [126.6, 111.15], [122.5, 110.55]];
    BED.forEach((p, i) => {
      const q = BED[(i + 1) % BED.length], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2;
      kit.box(x, ground(x, z) - 0.2, z, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.05, 0.36, 0.16, 0xa8714f, { rot: Math.atan2(-(q[1] - p[1]), q[0] - p[0]), surf: SURF.brick });
    });
    kit.flat(BED, ground(122.5, 112) + 0.1, 0x5a4232);
    const leaf = (x, y, z, rad, c, sy = 0.75) => kit.add(new THREE.IcosahedronGeometry(rad, 0), c, 0,
      new THREE.Matrix4().makeRotationY(x * 7 + z).scale(V(1, sy, 1)).setPosition(x, y, z));
    for (const [x, z, rad] of [[120.3, 110.9, 0.42], [121.6, 111.7, 0.5], [123.1, 112.4, 0.46], [124.4, 112.0, 0.55], [125.7, 112.0, 0.5], [123.8, 111.2, 0.4]]) {
      leaf(x, ground(x, z) + 0.35, z, rad, x > 123 ? 0x4f6130 : 0x67702e);
    }
    {
      const x = 122.0, z = 111.6, g = ground(x, z);
      for (const [a, c] of [[-0.5, -0.25], [0.45, 0.1], [0.05, -0.45]]) kit.beam([x, g, z], [x + a, g + 2.9, z + c], 0.11, 0x57453a);
      for (const [a, y, c, rad] of [[-0.6, 3.1, -0.2, 0.75], [0.6, 3.0, 0.1, 0.7], [0, 3.7, -0.3, 0.8], [0.1, 3.0, 0.5, 0.55]]) leaf(x + a, g + y, z + c, rad, 0x6d7a32, 0.8);
      kit.cylinder(123.6, ground(123.6, 112.9), 112.9, 0.09, 0.9, 0x2e2c30, { seg: 7 });
    }

    return {
      colliders: [{ r, top: G + 15.5 }, stair, { r: BED, top: ground(122.5, 112) + 1 }],
      clear: [r, [[84, 72], [103, 72], [103, 95], [84, 95]]],   // keep the west door in view
    };
  },
};
