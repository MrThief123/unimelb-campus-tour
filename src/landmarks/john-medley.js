// John Medley Building (191), 1969-71, Roy Grounds with John Scarborough. Two square tan-brick towers with precast
// corner bays and tapered window hoods, a recessed top floor under a broad ribbed metal hip roof, and a concrete
// bridge over the walk from Grattan Street to South Lawn. Setting out follows the 1969 elevation and level 5 plan.
// Local frame: u runs east along the north face, v runs south, (0,0) at the north-west corner of the OSM footprint.
// Heights are metres above the median ground.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const ORIGIN = [8.85, 46.11], ANG = Math.atan2(3.58, 25.31), C = Math.cos(ANG), S = Math.sin(ANG), ROT = -ANG;
const W = (u, v) => [ORIGIN[0] + u * C - v * S, ORIGIN[1] + u * S + v * C];

const BRICK = 0xb29673, PRECAST = 0xc6af90, FRAME = 0xe6dfd0, PANE = 0x39424a, ROOF = 0x9c8566, SOFFIT = 0x8a7152,
  RIB = 0x6e5a42, CLAD = 0xa68d6c, ROUGH = 0x928c81, PIPE = 0x6f6a63, NAVY = 0x1d356a, DARK = 0x3a3430;

const TW = 25.56, D = 23.9, U2 = 43.97;                                     // tower width, depth, east tower's u
const U1 = 1.27, U7 = 7.19, U18 = 18.37, U24 = 24.29;                        // bay edges within a tower
const VM = 1.54, VS = 4.66;                                                  // recessed mid face, side step
const WALL = 20.7, BAY0 = 3.36, BAY1 = 19.4, EAVE = 22.3;
const ROWS = [[17.1, 19.1], [14.05, 16.0], [11.0, 12.9], [7.9, 9.85], [4.45, 6.4]], GROUND = [0.9, 3.0];
const PITCH = 1.67;

export default {
  id: 'john-medley', name: 'John Medley Building',
  replaces: ['w448595287'],
  build({ kit, b, ground }) {
    const bd = b('w448595287'), Y = bd.y, base = bd.y0 - 0.6 - Y;
    const V3 = (u, v, y) => { const [x, z] = W(u, v); return new THREE.Vector3(x, Y + y, z); };
    const N = (u, y, v) => new THREE.Vector3(u * C - v * S, y, u * S + v * C);
    const box = (u0, u1, v0, v1, y0, y1, col, surf = 0) => {
      const [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2);
      kit.box(x, Y + y0, z, u1 - u0, y1 - y0, v1 - v0, col, { rot: ROT, surf });
    };
    const quad = (pts, col, n, surf = 0) => kit.quad(...pts.map((p) => V3(...p)), col, surf, n);
    const cap = (ring, y, col) => kit.flat(ring.map((p) => W(...p)), Y + y, col);

    // A wall from a to c (outward to the right of travel) with sash windows: wins = [{s, w, y0, y1}], s = centre.
    const face = (a, c, y0, y1, col, wins = [], opt = {}) => {
      const du = c[0] - a[0], dv = c[1] - a[1], L = Math.hypot(du, dv), tu = du / L, tv = dv / L, nu = tv, nv = -tu;
      const at = (s, y, off) => [a[0] + tu * s + nu * off, a[1] + tv * s + nv * off, y];
      kit.wall(W(...a), W(...c), Y + y0, Y + y1, col, {
        surf: SURF.brick, depth: 0.2, glass: PANE, trim: FRAME,
        openings: wins.map((q) => ({ u: q.s - q.w / 2, w: q.w, sill: q.y0 - y0, h: q.y1 - q.y0 })), ...opt,
      });
      const rect = (s0, s1, h0, h1, off, color) => quad([at(s0, h0, off), at(s1, h0, off), at(s1, h1, off), at(s0, h1, off)], color, N(nu, 0, nv));
      for (const q of wins) {
        if (q.bare) continue;
        const l = q.s - q.w / 2, r = q.s + q.w / 2, mid = q.y0 + (q.y1 - q.y0) * 0.55;
        rect(l, l + 0.07, q.y0, q.y1, -0.17, FRAME); rect(r - 0.07, r, q.y0, q.y1, -0.17, FRAME);
        rect(l, r, mid, mid + 0.07, -0.16, FRAME);
        rect(l - 0.04, r + 0.04, q.y1, q.y1 + 0.13, 0.035, FRAME);             // white head
      }
      return { L, at, rect };
    };
    // Window positions: n of them at `pitch`, centred on s.
    const run = (s, n, rows, { w = 0.85, pitch = PITCH } = {}) =>
      rows.flatMap(([y0, y1]) => Array.from({ length: n }, (_, i) => ({ s: s + (i - (n - 1) / 2) * pitch, w, y0, y1 })));

    // One group of 3 or 5 narrow lights between tapered precast fins under a hood.
    const hooded = (f, s, n, y0, y1) => {
      const p = 0.98, x0 = s - n * p / 2;
      const poly = (pts, color, nrm) => quad(pts.map((q) => f.at(...q)), color, nrm);
      const a = f.at(0, 0, 0), c = f.at(1, 0, 0), o = f.at(0, 0, 1);
      const T = N(c[0] - a[0], 0, c[1] - a[1]), Out = N(o[0] - a[0], 0, o[1] - a[1]);
      for (let i = 0; i <= n; i++) {
        const x = x0 + i * p, lo = y0 - 0.3, hi = y1 + 0.2;
        poly([[x - 0.07, lo + 0.14, 0.45], [x + 0.07, lo + 0.14, 0.45], [x + 0.07, hi, 0.45], [x - 0.07, hi, 0.45]], PRECAST, Out);
        for (const k of [-1, 1]) poly([[x + k * 0.1, lo, 0], [x + k * 0.07, lo + 0.14, 0.45], [x + k * 0.07, hi, 0.45], [x + k * 0.1, hi, 0]], PRECAST, T.clone().multiplyScalar(k));
      }
      const l = x0 - 0.1, r = x0 + n * p + 0.1;
      poly([[l, y1 + 0.02, 0.47], [r, y1 + 0.02, 0.47], [r, y1 + 0.22, 0.47], [l, y1 + 0.22, 0.47]], PRECAST, Out);
      poly([[l, y1 + 0.22, 0], [r, y1 + 0.22, 0], [r, y1 + 0.22, 0.47], [l, y1 + 0.22, 0.47]], PRECAST, N(0, 1, 0));
      poly([[l, y1 + 0.02, 0], [r, y1 + 0.02, 0], [r, y1 + 0.02, 0.47], [l, y1 + 0.02, 0.47]], SOFFIT, N(0, -1, 0));
    };

    // bays: light counts top to bottom as drawn [west bay, east bay]
    const tower = (u0, west, east, inner) => {
      const P = (u, v) => [u0 + u, v];
      for (const north of [true, false]) {
        const V = (v) => (north ? v : D - v);
        // walls listed running east on the north side; reversed for the south so they still face out
        const run2 = (ua, va, uc, vc, ...rest) => (north ? face(P(ua, V(va)), P(uc, V(vc)), ...rest) : face(P(uc, V(vc)), P(ua, V(va)), ...rest));
        // recessed brick middle
        const mid = (U7 + U18) / 2 - U7;
        const wins = [6, 7, 6, 7, 6].flatMap((n, k) => run(mid, n, [ROWS[k]]));
        run2(U7, VM, U18, VM, base, WALL, BRICK, [...wins, ...run(mid, 6, [GROUND])]);
        // step faces at the outer corners
        run2(0, VS, U1, VS, base, WALL, BRICK);
        run2(U24, VS, TW, VS, base, WALL, BRICK);
        for (const [a, c, counts] of [[U1, U7, west], [U18, U24, east]]) {
          const w = c - a, s = w / 2;
          // ground floor set back under the bay, parapet brick above it
          run2(a, 1.0, c, 1.0, base, BAY0, BRICK, run(s, 3, [GROUND]));
          run2(a, 0.45, c, 0.45, BAY1, WALL, BRICK);
          quad([[u0 + a, V(0), BAY0], [u0 + c, V(0), BAY0], [u0 + c, V(1.0), BAY0], [u0 + a, V(1.0), BAY0]], SOFFIT, N(0, -1, 0));
          quad([[u0 + a, V(0), BAY1], [u0 + c, V(0), BAY1], [u0 + c, V(0.45), BAY1], [u0 + a, V(0.45), BAY1]], PRECAST, N(0, 1, 0));
          // the precast bay itself
          const lights = counts.flatMap((n, k) => run(s, n, [ROWS[k]], { w: 0.74, pitch: 0.98 })).map((q) => ({ ...q, bare: true }));
          const f = run2(a, 0, c, 0, BAY0, BAY1, PRECAST, lights, { surf: 0, depth: 0.18, trim: PRECAST });
          counts.forEach((n, k) => hooded(f, north ? s : f.L - s, n, ...ROWS[k]));
          for (const q of lights) f.rect((north ? q.s : f.L - q.s) - q.w / 2, (north ? q.s : f.L - q.s) + q.w / 2, q.y0 + 1.1, q.y0 + 1.17, -0.15, FRAME);
        }
        // returns: the corner-bay sides (precast in front, brick behind)
        for (const [u, k] of [[U1, -1], [U7, 1], [U18, -1], [U24, 1]]) {
          const side = (va, vc, y0, y1, col, surf) => quad([[u0 + u, V(va), y0], [u0 + u, V(vc), y0], [u0 + u, V(vc), y1], [u0 + u, V(va), y1]], col, N(k, 0, 0), surf);
          side(0, VM, BAY0, BAY1, PRECAST, 0);
          side(0.45, VM, BAY1, WALL, BRICK, SURF.brick);
          side(1.0, VM, base, BAY0, BRICK, SURF.brick);
          if (u === U1 || u === U24) side(VM, VS, base, WALL, BRICK, SURF.brick);
        }
      }
      // side faces: eight windows a floor. The inner face is hidden where the bridge lands.
      const mid = (D - 2 * VS) / 2;
      for (const [u, isInner, east2] of [[TW, inner === 'east', true], [0, inner === 'west', false]]) {
        const a = P(u, east2 ? VS : D - VS), c = P(u, east2 ? D - VS : VS);
        const wins = run(mid, 8, [...ROWS, GROUND]).filter((q) => {
          if (!isInner) return true;
          if (q.y0 === GROUND[0]) return Math.abs(q.s - mid) > 2.2;           // entry doors under the bridge
          return Math.abs(q.s - mid) > 4.9 || q.y1 < 6.2;
        });
        if (isInner) wins.push({ s: mid, w: 3.2, y0: base + 0.1, y1: 2.9, bare: true });
        const f = face(a, c, base, WALL, BRICK, wins);
        if (isInner) {
          f.rect(mid - 0.04, mid + 0.04, 0, 2.9, -0.16, FRAME);
          f.rect(mid - 1.9, mid + 1.9, 2.95, 3.2, 0.1, DARK);
        } else {
          hooded(f, f.L - 0.9, 1, ...ROWS[0]);
          f.rect(0.35, 0.48, base, WALL - 0.4, 0.09, PIPE);
        }
      }
      // flat brick roof of the shaft, below the top floor
      cap([P(U1, 0.45), P(U7, 0.45), P(U7, VM), P(U18, VM), P(U18, 0.45), P(U24, 0.45), P(U24, VS), P(TW, VS), P(TW, D - VS),
        P(U24, D - VS), P(U24, D - 0.45), P(U18, D - 0.45), P(U18, D - VM), P(U7, D - VM), P(U7, D - 0.45), P(U1, D - 0.45),
        P(U1, D - VS), P(0, D - VS), P(0, VS), P(U1, VS)], WALL, SOFFIT);

      // recessed top floor in standing-seam cladding, with square windows alternating with equal solids
      const a0 = 1.45, a1 = TW - 1.45, b0 = 1.6, b1 = D - 1.6, TOP = 21.95;
      const top = [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)];
      for (let i = 0; i < 4; i++) {
        const p = top[i], q = top[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(L / 1.9);
        const f = face(p, q, WALL, TOP, CLAD, run(L / 2, n, [[WALL + 0.12, WALL + 1.12]], { w: 0.95, pitch: 1.9 }).map((w) => ({ ...w, bare: true })), { surf: 0, depth: 0.14 });
        for (let s = L / 2 - (n / 2) * 1.9; s <= L - 0.1; s += 1.9) for (const d of [-0.24, 0.24]) f.rect(s + d, s + d + 0.06, WALL, TOP, 0.035, RIB);
      }

      // broad hip roof: ribbed soffit, fascia and sheeting are one material
      const ring = (x0, x1, z0, z1, y) => [[u0 + x0, z0, y], [u0 + x1, z0, y], [u0 + x1, z1, y], [u0 + x0, z1, y]];
      const inr = ring(a0, a1, b0, b1, TOP), e0 = ring(-0.3, TW + 0.3, -0.3, D + 0.3, EAVE), e1 = ring(-0.3, TW + 0.3, -0.3, D + 0.3, EAVE + 0.22);
      const flat = ring(TW / 2 - 5.1, TW / 2 + 5.1, D / 2 - 4.8, D / 2 + 4.8, 24.35);
      const outN = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, [nu, nv] = outN[i];
        quad([inr[i], inr[j], e0[j], e0[i]], SOFFIT, N(0, -1, 0));
        quad([e0[i], e0[j], e1[j], e1[i]], ROOF, N(nu, 0, nv));
        quad([e1[i], e1[j], flat[j], flat[i]], ROOF, N(nu * 0.25, 1, nv * 0.25));
        const L = Math.hypot(e0[j][0] - e0[i][0], e0[j][1] - e0[i][1]), n = Math.round(L / 0.85);
        for (let k = 1; k < n; k++) {
          const t = k / n, dt = 0.09 / L, drop = (p) => [p[0], p[1], p[2] - 0.035];
          quad([lerp(inr[i], inr[j], t - dt), lerp(inr[i], inr[j], t + dt), lerp(e0[i], e0[j], t + dt), lerp(e0[i], e0[j], t - dt)].map(drop), RIB, N(0, -1, 0));
          quad([lerp(e0[i], e0[j], t - dt / 2), lerp(e0[i], e0[j], t + dt / 2), lerp(e1[i], e1[j], t + dt / 2), lerp(e1[i], e1[j], t - dt / 2)].map((p) => [p[0] + nu * 0.035, p[1] + nv * 0.035, p[2]]), RIB, N(nu, 0, nv));
        }
      }
      cap(flat.map(([u, v]) => [u, v]), 24.35, 0xb7a082);
      // solar panels on the flat
      for (let i = 0; i < 4; i++) for (const v of [D / 2 - 4.2, D / 2 + 2.6]) box(u0 + TW / 2 - 4.3 + i * 2.3, u0 + TW / 2 - 2.4 + i * 2.3, v, v + 1.5, 24.35, 24.55, 0x2f3642);
    };

    tower(0, [3, 3, 3, 5, 5], [5, 3, 3, 3, 5], 'east');
    tower(U2, [3, 3, 3, 3, 5], [3, 5, 5, 3, 3], 'west');

    // ---------------- the bridge ----------------
    const B0 = TW, B1 = U2, L = B1 - B0, v0 = 7.45, v1 = 16.55, ADD = 17.45, MID = 9.9, BOT = 6.45;
    for (const [a, c] of [[[B0, v0], [B1, v0]], [[B1, v1], [B0, v1]]]) {
      face(a, c, MID, ADD, PRECAST, run(L / 2, 11, [ROWS[1], ROWS[2]]), { surf: 0, trim: PRECAST });
      face(a, c, ADD, WALL, ROUGH, run(L / 2, 6, [[18.3, 19.7]], { w: 1.4, pitch: 2.9 }), { surf: 0 });
    }
    box(B0, B1, v0 - 0.08, v0 + 0.1, ADD - 0.08, ADD + 0.12, FRAME);
    box(B0, B1, v1 - 0.1, v1 + 0.08, ADD - 0.08, ADD + 0.12, FRAME);
    cap([[B0, v0], [B1, v0], [B1, v1], [B0, v1]], WALL, 0xc9c6bd);
    // lower level: rough concrete, set back, narrow slits, haunched where it meets the towers
    const l0 = v0 + 0.55, l1 = v1 - 0.55;
    for (const [v, a, c] of [[l0, [B0, l0], [B1, l0]], [l1, [B1, l1], [B0, l1]]]) {
      const slits = [1.2, 3.15, 5.1, 7.05, 11.65, 13.6, 15.55, 17.5].map((s) => ({ s: s * L / 18.7, w: 0.32, y0: 7.9, y1: 9.3, bare: true }));
      face(a, c, BOT, MID, ROUGH, slits, { surf: SURF.stone, depth: 0.3, trim: ROUGH });
      const out = N(0, 0, v === l0 ? -1 : 1);
      for (const [u, k] of [[B0, 1], [B1, -1]]) kit.tri(V3(u, v, BOT), V3(u + k * 4.4, v, BOT), V3(u, v, BOT - 0.55), ROUGH, SURF.stone, out);
    }
    quad([[B0, v0, MID], [B1, v0, MID], [B1, l0, MID], [B0, l0, MID]], SOFFIT, N(0, -1, 0));
    quad([[B0, l1, MID], [B1, l1, MID], [B1, v1, MID], [B0, v1, MID]], SOFFIT, N(0, -1, 0));
    const belly = [[B0, BOT - 0.55], [B0 + 4.4, BOT], [B1 - 4.4, BOT], [B1, BOT - 0.55]];
    for (let i = 0; i < 3; i++) {
      const [a, ya] = belly[i], [c, yc] = belly[i + 1];
      quad([[a, l0, ya], [c, l0, yc], [c, l1, yc], [a, l1, ya]], SOFFIT, N(0, -1, 0));
    }
    // the blue welcome sign on the Grattan Street (south) side: a framed band spanning the bridge, two centred lines
    const vs = l1 + 0.07, mu = (B0 + B1) / 2, FACE = N(0, 0, 1);
    const panel = (a, c, lo, hi, off, col) => quad([[a, vs + off, lo], [c, vs + off, lo], [c, vs + off, hi], [a, vs + off, hi]], col, FACE);
    panel(B0 + 0.7, B1 - 0.7, 7.25, 9.75, 0, FRAME);
    panel(B0 + 0.8, B1 - 0.8, 7.35, 9.65, 0.015, NAVY);
    const IVORY = 0xf1e9d6, GOLD = 0xc9a24a;
    // strokes on a grid 6 units tall; first number is the glyph width
    const GLYPH = {
      A: [4, [0, 0, 2, 6], [2, 6, 4, 0], [.8, 2, 3.2, 2]], B: [3.4, [0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 3, 3.2], [0, 3.1, 3.4, 3.1], [3.4, 3.1, 3.4, 0], [3.4, 0, 0, 0]],
      C: [3.6, [3.6, 6, 0, 6], [0, 6, 0, 0], [0, 0, 3.6, 0]], E: [3.2, [0, 0, 0, 6], [0, 6, 3.2, 6], [0, 3.1, 2.6, 3.1], [0, 0, 3.2, 0]],
      F: [3.2, [0, 0, 0, 6], [0, 6, 3.2, 6], [0, 3.1, 2.6, 3.1]], H: [3.6, [0, 0, 0, 6], [3.6, 0, 3.6, 6], [0, 3.1, 3.6, 3.1]],
      I: [0, [0, 0, 0, 6]], L: [3, [0, 6, 0, 0], [0, 0, 3, 0]], M: [4.6, [0, 0, 0, 6], [0, 6, 2.3, 2.4], [2.3, 2.4, 4.6, 6], [4.6, 6, 4.6, 0]],
      N: [3.8, [0, 0, 0, 6], [0, 6, 3.8, 0], [3.8, 0, 3.8, 6]], O: [3.8, [0, 0, 0, 6], [0, 6, 3.8, 6], [3.8, 6, 3.8, 0], [3.8, 0, 0, 0]],
      R: [3.4, [0, 0, 0, 6], [0, 6, 3.4, 6], [3.4, 6, 3.4, 3.1], [3.4, 3.1, 0, 3.1], [1.4, 3.1, 3.4, 0]],
      S: [3.4, [3.4, 6, 0, 6], [0, 6, 0, 3.1], [0, 3.1, 3.4, 3.1], [3.4, 3.1, 3.4, 0], [3.4, 0, 0, 0]],
      T: [3.6, [0, 6, 3.6, 6], [1.8, 6, 1.8, 0]], U: [3.6, [0, 6, 0, 0], [0, 0, 3.6, 0], [3.6, 0, 3.6, 6]],
      V: [4, [0, 6, 2, 0], [2, 0, 4, 6]], W: [6, [0, 6, 1.4, 0], [1.4, 0, 3, 4.6], [3, 4.6, 4.6, 0], [4.6, 0, 6, 6]],
      Y: [3.8, [0, 6, 1.9, 3], [1.9, 3, 3.8, 6], [1.9, 3, 1.9, 0]], ' ': [2.2],
    };
    // read from the south: letters advance eastward
    const line = (text, base, height, weight, gap, col) => {
      const s = height / 6, half = weight / 2, wide = [...text].reduce((a, ch) => a + GLYPH[ch][0] * s + gap, -gap);
      let u = mu - wide / 2;
      for (const ch of text) {
        const [w, ...strokes] = GLYPH[ch];
        for (const [a, b, c, d] of strokes) {
          const x0 = u + a * s, y0 = base + b * s, x1 = u + c * s, y1 = base + d * s, len = Math.hypot(x1 - x0, y1 - y0);
          const tx = (x1 - x0) / len * half, ty = (y1 - y0) / len * half;
          quad([[x0 - tx - ty, vs + 0.035, y0 - ty + tx], [x1 + tx - ty, vs + 0.035, y1 + ty + tx], [x1 + tx + ty, vs + 0.035, y1 + ty - tx], [x0 - tx + ty, vs + 0.035, y0 - ty - tx]], col, FACE);
        }
        u += w * s + gap;
      }
    };
    line('WELCOME', 8.42, 0.96, 0.17, 0.42, IVORY);
    panel(mu - 4.2, mu + 4.2, 8.17, 8.22, 0.035, GOLD);
    line('THE UNIVERSITY OF MELBOURNE', 7.62, 0.36, 0.065, 0.14, IVORY);

    // paving through the gateway, in pieces that follow the ground
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) {
      const pts = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => {
        const [x, z] = W(B0 + 3.2 + (L - 6.4) * p / 4, -1 + (D + 2) * q / 7);
        return new THREE.Vector3(x, ground(x, z) + 0.06, z);
      });
      kit.quad(...pts, 0xa98f75, SURF.stone, new THREE.Vector3(0, 1, 0));
    }

    const outline = (u0) => [[U1, 0.3], [U7, 0.3], [U7, VM], [U18, VM], [U18, 0.3], [U24, 0.3], [U24, VS], [TW, VS], [TW, D - VS],
      [U24, D - VS], [U24, D - 0.3], [U18, D - 0.3], [U18, D - VM], [U7, D - VM], [U7, D - 0.3], [U1, D - 0.3], [U1, D - VS],
      [0, D - VS], [0, VS], [U1, VS]].map(([u, v]) => W(u0 + u, v));
    const gate = [W(B0, -1), W(B1, -1), W(B1, D + 1), W(B0, D + 1)];
    return { colliders: [outline(0), outline(U2)], clear: [outline(0), outline(U2), gate, bd.r] };
  },
};
