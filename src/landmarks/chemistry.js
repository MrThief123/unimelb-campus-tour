// Chemistry (Buildings 153 and 154), Percy Everett for the PWD, 1938: buff-orange brick on a darker brick base, tall
// stone-framed window bays with carved spandrels, a stepped entrance tower with three lancet strips over a sandstone
// porch on Masson Road, a lower west range with a set-back top floor, and the theatre wall with crest and blind arcade
// on the west. North front follows the elevation drawing on Wikimedia Commons; the East Wing (154) is inferred.
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

const BRICK = 0xb98159, BRICK_D = 0x8a4c38, BRICK_B = 0x9d6244, STONE = 0xcbb692, STONE_D = 0xa8926f;
const SAND = 0xb48a63, SAND_D = 0x8f6a4b, FRAME = 0xe9e3d4, PANE = 0x3c3e46, COPPER = 0x4f6e60, ROOF = 0x827d78;
const DEPTH = 0.32;
// 3x5 capitals and small letters for the carved name over the door
const FONT = {
  D: '110101101101110', C: '011100100100011', a: '000111011101111', e: '000111111100111', f: '011010111010010',
  h: '100100111101101', i: '010000010010010', m: '000000111111101', n: '000000110101101', o: '000000111101111',
  p: '000111101111100', r: '000000101110100', s: '000011100001110', t: '010111010010011', y: '000101111001110',
};

export default {
  id: 'chemistry', name: 'Chemistry',
  replaces: ['w23717106', 'w1151933132'],
  build({ kit, ground, b }) {
    const west = b('w23717106'), east = b('w1151933132');
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const base = Math.min(west.y0, east.y0) - 0.6;

    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const p = (u, o = 0) => [p0[0] + ux * u + nx * o, p0[1] + uz * u + nz * o];
      const at = (u, y, o = 0) => { const q = p(u, o); return V(q[0], y, q[1]); };
      const n = V(nx, 0, nz), rot = Math.atan2(-uz, ux);
      return {
        L, p, at, n, rot,
        box(u0, u1, y0, y1, o0, o1, c, surf = 0) {
          const q = p((u0 + u1) / 2, (o0 + o1) / 2);
          kit.box(q[0], y0, q[1], u1 - u0, y1 - y0, o1 - o0, c, { rot, surf });
        },
        panel(u0, u1, y0, y1, o, c, surf = 0) { kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), c, surf, n); },
        ledge(u0, u1, y0, y1, o, c, surf = 0) {          // proud strip with a top and a soffit
          this.panel(u0, u1, y0, y1, o, c, surf);
          kit.quad(at(u0, y1, o), at(u1, y1, o), at(u1, y1, -0.02), at(u0, y1, -0.02), c, 0, V(0, 1, 0));
          kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y0, -0.02), at(u0, y0, -0.02), c, 0, V(0, -1, 0));
        },
        bar(u0, y0, u1, y1, o, t, c) { kit.beam(at(u0, y0, o).toArray(), at(u1, y1, o).toArray(), t, c); },
      };
    };

    // ---- ground floor datum: the entrance on Masson Road
    const front = face(west.r[15], west.r[16]);            // u = 0 at the west (viewer's right)
    const G = ground(...front.p(3.5, 2.6));
    const H = (h) => G + h;

    // one stone-framed bay: tiers of sashes [y0, y1] joined by carved spandrels, `lights` wide
    const bay = (f, uc, w, tiers, lights) => {
      const a = uc - w / 2, c = uc + w / 2, y0 = tiers[0][0], y1 = tiers[tiers.length - 1][1], lw = w / lights;
      f.panel(a - 0.22, a, y0 - 0.22, y1 + 0.24, 0.07, STONE); f.panel(c, c + 0.22, y0 - 0.22, y1 + 0.24, 0.07, STONE);
      for (let y = y0 + 0.5; y < y1 - 0.5; y += 1.45) { f.panel(a - 0.36, a - 0.22, y, y + 0.55, 0.07, STONE); f.panel(c + 0.22, c + 0.36, y, y + 0.55, 0.07, STONE); }
      f.ledge(a - 0.22, c + 0.22, y1, y1 + 0.24, 0.09, STONE);
      f.ledge(a - 0.28, c + 0.28, y0 - 0.24, y0, 0.13, STONE);
      const d = -DEPTH + 0.04;
      for (let i = 1; i < lights; i++) f.box(a + lw * i - 0.09, a + lw * i + 0.09, y0, y1, -DEPTH, 0.03, STONE);
      tiers.forEach(([s0, s1], t) => {
        for (let i = 0; i < lights; i++) {
          const l = a + lw * i + (i ? 0.09 : 0.02), r = a + lw * (i + 1) - (i < lights - 1 ? 0.09 : 0.02), m = (l + r) / 2;
          f.panel(l, l + 0.08, s0, s1, d, FRAME); f.panel(r - 0.08, r, s0, s1, d, FRAME);
          f.panel(l, r, s0, s0 + 0.09, d, FRAME); f.panel(l, r, s1 - 0.08, s1, d, FRAME);
          f.panel(m - 0.022, m + 0.022, s0, s1, d, FRAME);
          const tr = s0 + (s1 - s0) * 0.68;
          f.panel(l, r, tr, tr + 0.08, d + 0.005, FRAME);
          f.panel(l, r, s0 + (s1 - s0) * 0.34, s0 + (s1 - s0) * 0.34 + 0.035, d + 0.005, FRAME);
        }
        if (t === tiers.length - 1) return;
        const n0 = s1, n1 = tiers[t + 1][0];                // carved stone spandrel
        f.box(a, c, n0, n1, -DEPTH, -0.1, STONE);
        f.ledge(a, c, n0, n0 + 0.14, -0.02, STONE); f.ledge(a, c, n1 - 0.14, n1, 0.02, STONE);
        for (let i = 0; i < lights; i++) {
          const l = a + lw * i + 0.18, r = a + lw * (i + 1) - 0.18;
          f.panel(l, r, n0 + 0.24, n0 + 0.42, -0.085, STONE_D); f.panel(l, r, n1 - 0.42, n1 - 0.24, -0.085, STONE_D);
          for (let k = 1; k < 4; k++) { const u = l + (r - l) * k / 4; f.panel(u - 0.03, u + 0.03, n0 + 0.48, n1 - 0.48, -0.085, STONE_D); }
        }
      });
    };
    // plain brick-framed window with a soldier-course head and stone sill
    const sash = (f, uc, w, y0, y1, pair) => {
      const a = uc - w / 2, c = uc + w / 2, d = -DEPTH + 0.04;
      f.panel(a, a + 0.08, y0, y1, d, FRAME); f.panel(c - 0.08, c, y0, y1, d, FRAME);
      f.panel(a, c, y0, y0 + 0.08, d, FRAME); f.panel(a, c, y1 - 0.08, y1, d, FRAME);
      if (pair) f.box(uc - 0.11, uc + 0.11, y0, y1, -DEPTH, 0, BRICK_B, SURF.brick);
      else f.panel(uc - 0.025, uc + 0.025, y0, y1, d, FRAME);
      f.panel(a, c, y0 + (y1 - y0) * 0.64, y0 + (y1 - y0) * 0.64 + 0.06, d + 0.005, FRAME);
      f.ledge(a - 0.1, c + 0.1, y0 - 0.14, y0, 0.09, STONE_D);
      f.panel(a - 0.08, c + 0.08, y1, y1 + 0.24, 0.035, BRICK_D);
    };
    // brick wall with everything on it. items: {u, w, tiers, lights} bays or {u, w, y0, y1, pair} sashes
    const elev = (f, top, items = [], { y0 = base, color = BRICK } = {}) => {
      const ok = items.filter((q) => q.u - q.w / 2 > 0.3 && q.u + q.w / 2 < f.L - 0.3);
      kit.wall(f.p(0), f.p(f.L), y0, top, color, { surf: SURF.brick, depth: DEPTH, glass: PANE, trim: BRICK_B,
        openings: ok.map((q) => {
          const lo = q.tiers ? q.tiers[0][0] : q.y0, hi = q.tiers ? q.tiers[q.tiers.length - 1][1] : q.y1;
          return { u: q.u - q.w / 2, w: q.w, sill: lo - y0, h: hi - lo };
        }) });
      for (const q of ok) q.tiers ? bay(f, q.u, q.w, q.tiers, q.lights) : sash(f, q.u, q.w, q.y0, q.y1, q.pair);
    };
    // darker brick base with a moulded course; basement windows where asked
    const plinth = (f, lights = [], u0 = 0, u1 = f.L) => {
      let a = u0;
      for (const u of [...lights.filter((u) => u - 0.65 > u0 && u + 0.65 < u1), u1 + 0.65]) {
        f.panel(a, Math.min(u - 0.65, u1), base, H(1.72), 0.05, BRICK_D, SURF.brick);
        if (u < u1) {
          // where the ground falls away the basement windows come down with it
          const g = ground(...f.p(u, 0.4)), deep = H(1.72) - g > 2.7;
          const lo = deep ? g + 0.55 : H(0.45), hi = deep ? g + 1.85 : H(1.45);
          f.panel(u - 0.65, u + 0.65, base, lo, 0.05, BRICK_D, SURF.brick);
          f.panel(u - 0.65, u + 0.65, hi, H(1.72), 0.05, BRICK_D, SURF.brick);
          f.panel(u - 0.65, u + 0.65, lo, hi, 0.02, PANE, SURF.glass);
          for (const k of [-0.6, 0, 0.6]) f.panel(u + k - 0.04, u + k + 0.04, lo, hi, 0.035, FRAME);
          f.ledge(u - 0.65, u + 0.65, lo - 0.08, lo, 0.1, BRICK_B);
          f.panel(u - 0.65, u + 0.65, hi - 0.27, hi - 0.21, 0.035, FRAME);
          f.panel(u - 0.75, u + 0.75, hi, hi + 0.22, 0.065, BRICK_B, SURF.brick);
        }
        a = u + 0.65;
      }
      f.ledge(u0, u1, H(1.72), H(1.92), 0.11, BRICK_D);
    };
    const coping = (f, y, u0 = -0.05, u1 = f.L + 0.05) => { f.box(u0, u1, y - 0.14, y + 0.08, -0.4, 0.09, BRICK_D); };
    const course = (f, y, u0 = 0, u1 = f.L) => { f.ledge(u0, u1, y, y + 0.14, 0.1, BRICK_D); f.ledge(u0, u1, y + 0.14, y + 0.26, 0.06, BRICK_B); };
    const pipe = (f, u, y1) => {
      const g = ground(...f.p(u, 0.4));
      f.bar(u, g, u, y1, 0.17, 0.14, COPPER); f.box(u - 0.22, u + 0.22, y1, y1 + 0.42, 0.02, 0.36, COPPER);
      for (let y = g + 1.4; y < y1; y += 2.6) f.box(u - 0.14, u + 0.14, y, y + 0.1, 0, 0.26, COPPER);
    };
    // the Gothic blind arcade in brick under the high parapets
    const arcade = (f, u0, u1, y, pitch = 1.05) => {
      const n = Math.max(1, Math.round((u1 - u0) / pitch)), s = (u1 - u0) / n;
      f.ledge(u0 - 0.2, u1 + 0.2, y - 0.2, y, 0.14, BRICK_D);
      for (let i = 0; i <= n; i++) f.box(u0 + i * s - 0.08, u0 + i * s + 0.08, y, y + 0.95, -0.02, 0.11, BRICK_B);
      for (let i = 0; i < n; i++) {
        const a = u0 + i * s, m = a + s / 2;
        f.panel(a + 0.16, a + s - 0.16, y, y + 0.5, 0.015, BRICK_D);
        f.bar(a, y + 0.52, a + s * 0.22, y + 0.82, 0.04, 0.13, BRICK_B);
        f.bar(a + s * 0.22, y + 0.82, m, y + 0.96, 0.04, 0.13, BRICK_B);
        f.bar(m, y + 0.96, a + s * 0.78, y + 0.82, 0.04, 0.13, BRICK_B);
        f.bar(a + s * 0.78, y + 0.82, a + s, y + 0.52, 0.04, 0.13, BRICK_B);
      }
    };

    const wr = west.r, er = east.r, W = (i) => face(wr[i], wr[(i + 1) % wr.length]), E = (i) => face(er[i], er[(i + 1) % er.length]);
    const LOW = H(9.6), MID = H(13.3), TALL = H(15.6), THEATRE = H(16.8), ATT = [H(10.7), H(12.5)];
    const TWO = [[H(2.45), H(5.05)], [H(6.35), H(8.6)]], THREE_T = [[H(2.45), H(5.05)], [H(6.6), H(9.25)], [H(10.9), H(13.6)]];
    const attic = (u) => ({ u, w: 1.7, y0: ATT[0], y1: ATT[1], pair: true });
    const range = (u) => ({ u, w: 2.0, lights: 2, tiers: [[H(2.45), H(5.05)], [H(6.45), H(9.35)]] });

    // ------------------------------------------------ tall east block of the north front (three storeys of bays)
    const TW = 7.0;                                          // tower width along the front
    {
      const f = face(front.p(TW), wr[16]);                  // east of the tower
      elev(f, TALL, [[0.12, 1, 1.0], [0.29, 3, 3.0], [0.50, 3, 3.0], [0.71, 3, 3.0], [0.88, 1, 1.0]]
        .map(([k, lights, w]) => ({ u: f.L * k, w, lights, tiers: THREE_T })));
      plinth(f); course(f, H(14.7)); coping(f, TALL);
    }
    // east return above and beside the East Wing
    const cut = [195.85, -92.45], inner = [169.3, -95.9];
    {
      const f = face(wr[16], cut);
      elev(f, TALL, [3.6, 9.6].map((u) => ({ u, w: 2.0, lights: 2, tiers: THREE_T })));
      plinth(f); course(f, H(14.7)); coping(f, TALL);
      for (const g of [face(cut, inner), face(inner, front.p(0, -6.5))]) {
        elev(g, TALL, g.L > 10 ? [4, 8, 12, 16, 20].map((u) => ({ u, w: 1.5, y0: H(13.6), y1: H(14.6), pair: true })) : [], { y0: MID - 0.3 });
        coping(g, TALL);
      }
      kit.flat([wr[15], wr[16], cut, inner, front.p(0, -6.5)], TALL - 0.2, ROOF);
    }

    // ------------------------------------------------ lower west range: two storeys, then a set-back third
    const nf = W(13), SB = 2.2;                              // u = 0 at the north-west corner
    {
      elev(nf, LOW, [0.095, 0.224, 0.354, 0.483, 0.613, 0.743, 0.871].map((k) => ({ u: nf.L * k, w: 2.0, lights: 2, tiers: TWO })));
      plinth(nf);
      course(nf, H(9.0)); coping(nf, LOW);
      const back = face(nf.p(0, -SB), nf.p(nf.L, -SB)), n = 14, pitch = (back.L - 1.6) / n;
      elev(back, MID, Array.from({ length: n }, (_, i) => ({ u: 0.8 + pitch * (i + 0.5), w: 1.25, y0: H(10.0), y1: H(11.35), pair: false })), { y0: LOW - 0.2 });
      for (let i = 0; i <= n; i++) {                        // slim buttress shafts between the top-floor windows
        const u = 0.8 + pitch * i;
        back.box(u - 0.09, u + 0.09, LOW, H(11.9), -0.02, 0.2, STONE);
        back.box(u - 0.13, u + 0.13, H(11.9), H(12.05), -0.02, 0.24, STONE_D);
      }
      back.ledge(0, back.L, H(11.5), H(11.64), 0.08, STONE);
      coping(back, MID);
      kit.flat([nf.p(0), nf.p(nf.L), nf.p(nf.L, -SB), nf.p(0, -SB)], LOW - 0.2, ROOF);
    }
    // step between the range and the tower block
    { const f = W(14); elev(f, TALL, []); plinth(f); }
    // north-west end
    {
      const a = nf.p(0, -SB), f = face(wr[12], a), g = face(a, wr[13]);
      elev(f, MID, [range(f.L / 2), attic(f.L / 2)]); plinth(f, [f.L / 2]); coping(f, MID);
      elev(g, LOW, []); plinth(g); coping(g, LOW);
    }
    for (const i of [9, 10, 11]) { const f = W(i); elev(f, MID, f.L > 4 ? [range(f.L / 2), attic(f.L / 2)] : []); plinth(f); coping(f, MID); }

    // ------------------------------------------------ west side: lecture theatre wall with crest, then the range
    {
      const f = W(8);                                       // u = 0 at the south-west corner
      const us = [4.9, 9.0, 13.1], north = [19.6, 23.6, 27.6, 31.6, 35.6, 39.0];
      const dg = ground(...f.p(17.6, 0.5)), door = { u: 17.6, w: 1.5, y0: dg + 0.05, y1: dg + 2.7 };
      elev(f, MID, [...us.map((u) => ({ u, w: 2.1, lights: 2, tiers: [[H(2.45), H(5.05)], [H(6.45), H(9.35)]] })),
        ...north.flatMap((u) => [range(u), attic(u)]), door]);
      f.panel(door.u - 0.68, door.u + 0.68, door.y0, door.y1 - 0.1, -DEPTH + 0.06, FRAME);
      plinth(f, [...us, ...north.slice(1)], 0, 16.7); plinth(f, north, 18.5, f.L);
      course(f, H(10.15), 17, f.L); coping(f, MID, 16);
      // raised theatre wall
      const t = face(f.p(1.6), f.p(16.2));
      elev(t, THEATRE, [], { y0: MID - 0.1 });
      arcade(t, 2.0, t.L - 2.0, H(14.3)); coping(t, THEATRE);
      const back = face(f.p(16.2, -10), f.p(1.6, -10)), n = face(f.p(16.2), f.p(16.2, -10)), s = face(f.p(1.6, -10), f.p(1.6));
      for (const g of [back, n, s]) { elev(g, THEATRE, [], { y0: MID - 0.3 }); coping(g, THEATRE); }
      kit.flat([f.p(1.6), f.p(16.2), f.p(16.2, -10), f.p(1.6, -10)], THEATRE - 0.2, ROOF);
      // crest tablet
      const c = us[1];
      f.box(c - 0.75, c + 0.75, H(11.3), H(12.9), -0.02, 0.1, STONE);
      f.box(c - 1.6, c + 1.6, H(12.25), H(12.5), -0.02, 0.08, STONE);
      const q = f.at(c, H(12.1), 0.14);
      kit.cylinder(q.x, q.y - 0.05, q.z, 0.48, 0.1, STONE_D, { seg: 10 });
      f.box(c - 0.48, c + 0.48, H(11.62), H(12.55), 0.08, 0.17, STONE_D);
      f.box(c - 0.24, c + 0.24, H(11.8), H(12.35), 0.16, 0.2, STONE);
      // corner pier, downpipes and lanterns
      f.box(-0.05, 1.6, base, MID + 0.5, -0.1, 0.22, BRICK, SURF.brick); coping(face(f.p(0, 0.22), f.p(1.6, 0.22)), MID + 0.5);
      pipe(f, 16.6, H(12.2)); pipe(f, 37.3, H(12.2));
      for (const u of [16.2 + 0.3, 18.9]) { f.box(u - 0.13, u + 0.13, dg + 2.0, dg + 2.8, 0.02, 0.24, P.iron); f.panel(u - 0.08, u + 0.08, dg + 2.08, dg + 2.72, 0.25, 0xffd99a, SURF.lamp); }
    }

    // ------------------------------------------------ south and rear faces: two stone storeys plus an attic
    for (const i of [7, 6, 5, 4, 3, 2, 1, 0]) {
      const f = W(i);
      let us = [];
      if (i === 7) us = [8.2, 12.5, 16.8, 21.1, 25.0, 28.4];
      else if (f.L > 6) us = [f.L / 2 - 2.2, f.L / 2 + 2.2];
      const items = us.flatMap((u) => [range(u), attic(u)]);
      if (i === 7) items.push(...[2.0, 4.8].flatMap((u) => [[2.6, 4.4], [6.4, 8.4], [10.7, 12.5]].map(([a, c]) => ({ u, w: 1.5, y0: H(a), y1: H(c), pair: true }))));
      elev(f, MID, items); plinth(f, us); course(f, H(10.15)); coping(f, MID);
      if (i === 7) { pipe(f, 19.0, H(12.2)); pipe(f, 6.4, H(12.2)); }
    }
    kit.flat([nf.p(0, -SB), nf.p(nf.L, -SB), inner, cut, wr[0], wr[1], wr[2], wr[3], wr[4], wr[5], wr[6], wr[7], wr[8], wr[9], wr[10], wr[11], wr[12]], MID - 0.25, ROOF);

    // ------------------------------------------------ East Wing (154): same idiom
    const ETOP = H(15.4);
    for (const i of [0, 1, 2, 3, 5]) {
      const f = E(i), n = Math.max(1, Math.floor((f.L - 0.8) / 4.3)), pitch = (f.L - 0.8) / n;
      const us = Array.from({ length: n }, (_, k) => 0.4 + pitch * (k + 0.5));
      elev(f, ETOP, us.map((u) => ({ u, w: f.L < 11 ? 1.9 : 2.2, lights: 2, tiers: THREE_T })));
      plinth(f, us); course(f, H(14.45)); coping(f, ETOP);
      if (i === 0) for (const u of [f.L * 0.3, f.L * 0.7]) pipe(f, 0.4 + pitch * Math.round((u - 0.4) / pitch), H(14));
    }
    elev(E(4), ETOP, [], { y0: MID - 0.3 }); coping(E(4), ETOP);
    kit.flat(er, ETOP - 0.2, ROOF);

    // ------------------------------------------------ entrance tower
    const colliders = [{ r: wr, top: THEATRE }, { r: er, top: ETOP }];
    {
      const OUT = 0.6, D = 6.5, T = H(21.2), uc = TW / 2;
      const t = face(front.p(0, OUT), front.p(TW, OUT));   // u = 0 at the west
      const DOOR = H(1.2);
      // front wall: door recess and the tall window slot
      kit.wall(t.p(0), t.p(t.L), base, T, BRICK, { surf: SURF.brick, depth: 0.36, glass: null, trim: SAND_D,
        openings: [{ u: uc - 1.15, w: 2.3, sill: DOOR - base, h: 3.9 }, { u: uc - 1.2, w: 2.4, sill: H(5.9) - base, h: 11.7 }] });
      // the three lancet strips
      const s0 = H(5.9), s1 = H(17.6);
      for (const k of [-0.8, 0, 0.8]) {
        const u = uc + k;
        t.panel(u - 0.4, u + 0.4, s0, s1, -0.25, PANE, SURF.glass);
        for (const s of [-0.28, 0.28]) t.panel(u + s - 0.035, u + s + 0.035, s0, s1 - 0.5, -0.22, FRAME);
        t.panel(u - 0.02, u + 0.02, s0, s1 - 0.5, -0.22, FRAME);
        for (let y = s0 + 0.62; y < s1 - 0.5; y += 0.68) t.panel(u - 0.28, u + 0.28, y, y + 0.055, -0.215, FRAME);
        for (const y of [H(9.5), H(14.3)]) t.panel(u - 0.3, u + 0.3, y, y + 0.34, -0.2, 0x2f4238);
        for (const s of [-1, 1]) {                          // pointed head and projecting hood
          kit.tri(t.at(u + s * 0.3, s1 - 0.62, -0.2), t.at(u + s * 0.3, s1, -0.2), t.at(u, s1, -0.2), SAND, 0, t.n);
          t.bar(u + s * 0.4, s1 - 0.45, u, s1 + 0.35, 0.02, 0.2, SAND);
        }
      }
      for (const k of [-1.2, -0.4, 0.4, 1.2]) {             // stone ribs, running on up to the crown
        const u = uc + k, o = Math.abs(k) > 1 ? 0.07 : 0.1;
        t.box(u - 0.08, u + 0.08, s0, s1, -0.36, o, SAND);
        t.box(u - 0.09, u + 0.09, s1, T + 0.15, -0.02, o - 0.02, SAND_D);
      }
      for (const k of [-0.8, 0, 0.8]) {
        t.box(uc + k - 0.07, uc + k + 0.07, s1 + 0.4, T + 0.15, -0.02, 0.1, SAND);
        for (const s of [-1, 1]) t.bar(uc + k + s * 0.4, T + 0.05, uc + k, T + 0.5, 0.06, 0.16, SAND_D);
      }
      for (let y = s0, i = 0; y < s1 - 0.6; y += 0.72, i++) for (const s of [-1, 1]) {   // toothed stone jambs
        const w = i % 2 ? 0.2 : 0.42, u = uc + s * (1.3 + w / 2);
        t.panel(u - w / 2, u + w / 2, y, y + 0.72, 0.035, SAND);
      }
      // other faces of the shaft
      const sides = [face(t.p(TW), t.p(TW, -D)), face(t.p(TW, -D), t.p(0, -D)), face(t.p(0, -D), t.p(0))];
      for (const [i, f] of sides.entries()) {
        kit.wall(f.p(0), f.p(f.L), i === 2 ? base : MID - 0.3, T, BRICK, { surf: SURF.brick });
        arcade(f, 1.1, f.L - 1.1, H(18.7), 0.75);
      }
      kit.flat([t.p(0), t.p(TW), t.p(TW, -D), t.p(0, -D)], T - 0.3, ROOF);
      // stepped parapet: raised corners and shoulders
      for (const [u0, u1] of [[0, 2.1], [TW - 2.1, TW]]) {
        t.box(u0 + (u0 ? 0 : 0.3), u1 - (u0 ? 0.3 : 0), T, T + 0.65, -0.55, -0.02, BRICK, SURF.brick);
        t.box(u0 + (u0 ? 0 : 0.26), u1 - (u0 ? 0.26 : 0), T + 0.65, T + 0.78, -0.6, 0.04, BRICK_D);
      }
      for (const f of sides) coping(f, T);
      for (const [u, v] of [[0, 0], [TW, 0], [0, -D], [TW, -D]]) {
        const q = t.p(u ? u - 0.12 : 0.12, v ? v + 0.12 : -0.12);
        kit.box(q[0], base, q[1], 0.5, H(18.4) - base, 0.5, BRICK, { rot: t.rot, surf: SURF.brick });
      }

      // ---- sandstone porch
      for (const s of [-1, 1]) {
        const u = (a, c) => [Math.min(uc + s * a, uc + s * c), Math.max(uc + s * a, uc + s * c)];
        t.box(...u(1.15, 2.05), base, H(5.2), -0.1, 0.3, SAND, SURF.stone);
        t.box(...u(2.05, 2.3), base, H(4.7), -0.1, 0.18, SAND, SURF.stone);
        t.box(...u(1.15, 1.34), DOOR, H(4.2), -0.5, 0.36, SAND_D);
      }
      t.box(uc - 1.15, uc + 1.15, H(5.1), H(5.2), -0.1, 0.3, SAND, SURF.stone);
      t.box(uc - 2.2, uc + 2.2, H(5.2), H(5.62), -0.1, 0.34, SAND, SURF.stone);
      t.box(uc - 2.35, uc + 2.35, H(5.62), H(5.8), -0.1, 0.45, SAND_D);
      t.panel(uc - 2.0, uc + 2.0, H(4.82), H(5.12), 0.345, SAND_D);          // carved frieze
      for (let u = uc - 1.8; u <= uc + 1.81; u += 0.36) {
        if (Math.abs(u - uc) < 0.4) continue;
        kit.quad(t.at(u - 0.15, H(4.97), 0.38), t.at(u, H(4.84), 0.38), t.at(u + 0.15, H(4.97), 0.38), t.at(u, H(5.1), 0.38), SAND, 0, t.n);
      }
      t.box(uc - 0.34, uc + 0.34, H(4.75), H(5.32), 0.3, 0.44, SAND);
      kit.tri(t.at(uc - 0.34, H(4.75), 0.44), t.at(uc + 0.34, H(4.75), 0.44), t.at(uc, H(4.55), 0.44), SAND, 0, t.n);
      t.panel(uc - 0.18, uc + 0.18, H(4.88), H(5.2), 0.45, SAND_D);
      {                                                     // "Department of Chemistry", reading left to right
        const s = 0.036, text = 'Department of Chemistry';
        let u = uc + text.length * s * 2;
        for (const ch of text) {
          if (ch !== ' ') for (let k = 0; k < 15; k++) if (FONT[ch][k] === '1') {
            const col = k % 3, ro = (k / 3) | 0;
            t.panel(u - (col + 1) * s, u - col * s, H(4.6) - (ro + 1) * 0.06, H(4.6) - ro * 0.06, 0.325, 0x533a2a);
          }
          u -= s * 4;
        }
      }
      t.box(uc - 1.15, uc + 1.15, H(3.95), H(5.1), -0.1, 0.3, SAND, SURF.stone);
      // fanlight with wrought iron, panelled doors
      t.panel(uc - 1.15, uc + 1.15, H(3.95) - 0.75, H(3.95), -0.45, PANE, SURF.glass);
      for (let i = 0; i <= 4; i++) t.box(uc - 1.15 + i * 0.575 - 0.05, uc - 1.15 + i * 0.575 + 0.05, H(3.2), H(3.95), -0.5, -0.32, SAND_D);
      for (let i = 0; i < 4; i++) {
        const u = uc - 0.8625 + i * 0.575;
        for (const y of [H(3.34), H(3.57), H(3.8)]) for (const s of [-1, 1]) { t.bar(u, y - 0.08, u + s * 0.17, y + 0.07, -0.42, 0.03, P.iron); t.bar(u + s * 0.17, y + 0.07, u + s * 0.04, y + 0.1, -0.42, 0.03, P.iron); }
        t.panel(u - 0.02, u + 0.02, H(3.2), H(3.95), -0.43, P.iron);
      }
      t.box(uc - 1.15, uc + 1.15, H(3.05), H(3.2), -0.52, -0.38, SAND_D);
      t.panel(uc - 1.15, uc + 1.15, DOOR, H(3.05), -0.5, FRAME);
      t.panel(uc - 0.025, uc + 0.025, DOOR, H(3.05), -0.49, 0x6d665a);
      for (const s of [-1, 1]) for (const k of [0.33, 0.78]) {
        const u = uc + s * 0.56;
        for (const y of [DOOR + 0.3, DOOR + 0.95]) t.panel(u - 0.38 + k * 0.45, u - 0.38 + k * 0.45 + 0.04, y, y + 0.55, -0.48, 0xb9b2a2);
      }
      for (const s of [-1, 1]) t.panel(uc + s * 0.56 - 0.22, uc + s * 0.56 + 0.22, H(2.15), H(2.85), -0.48, PANE, SURF.glass);
      for (const s of [-1, 1]) {                            // wall lanterns
        const u = uc + s * 1.72;
        t.box(u - 0.14, u + 0.14, H(3.15), H(3.85), 0.3, 0.52, P.iron);
        t.panel(u - 0.09, u + 0.09, H(3.22), H(3.76), 0.53, 0xffd99a, SURF.lamp);
      }

      // ---- entry steps (six risers, wider at the foot)
      const g = ground(...t.p(uc, 2.5));
      const rise = (DOOR - g) / 6;
      for (let i = 0; i < 6; i++) {
        const out = 0.75 + (5 - i) * 0.32, hw = 1.9 + (5 - i) * 0.3;
        t.box(uc - hw, uc + hw, base, g + rise * (i + 1), -0.5, out + 0.3, i % 2 ? 0xa8a199 : 0x9d968f);
      }
      colliders.push({ r: [t.p(uc - 3.4, -0.2), t.p(uc + 3.4, -0.2), t.p(uc + 3.4, 2.6), t.p(uc - 3.4, 2.6)], top: DOOR });
      // handrails
      for (const s of [-1, 1]) {
        const u = uc + s * 1.85;
        t.bar(u, DOOR + 0.95, u + s * 1.4, g + 1.0, 0.85, 0.06, P.iron);
        t.bar(u, DOOR, u, DOOR + 0.95, 0.85, 0.05, P.iron);
        t.bar(u + s * 1.4, g, u + s * 1.4, g + 1.0, 0.85, 0.05, P.iron);
      }
    }

    // ------------------------------------------------ roof plant: fume-cupboard flues and lift boxes
    for (const [x, z, h] of [[183, -100, 3.4], [184.2, -100, 3.9], [190, -98, 3.0], [204, -72, 3.6], [205.3, -72, 4.0], [206.6, -72, 3.4], [203, -60, 3.0]])
      kit.cylinder(x, x > 198 ? ETOP - 0.3 : TALL - 0.3, z, 0.28, h, 0xb8bcbf, { seg: 7 });
    for (const [x, z] of [[150, -80], [158, -92], [163, -70], [152, -98], [176, -78]]) kit.box(x, MID - 0.3, z, 2.6, 0.9, 1.4, P.lead, { rot: -0.14 });
    for (const [x, z, w, d] of [[202, -78, 5, 4], [187, -103, 4, 2.5]]) kit.box(x, x > 198 ? ETOP - 0.3 : TALL - 0.3, z, w, 1.4, d, 0x9a9690, { rot: -0.14 });

    // ------------------------------------------------ twin-globe banner lamp on the Masson Road forecourt
    {
      const [x, z] = front.p(8.6, 5.5), g = ground(x, z);
      kit.cylinder(x, g - 0.2, z, 0.09, 4.6, P.iron, { seg: 6 });
      kit.box(x, g + 3.95, z, 1.5, 0.1, 0.1, P.iron, { rot: front.rot });
      for (const s of [-0.72, 0.72]) {
        const q = front.p(8.6 + s, 5.5);
        kit.cylinder(q[0], g + 3.95, q[1], 0.05, 0.35, P.iron, { seg: 5 });
        kit.dome(q[0], g + 4.52, q[1], 0.27, 0xf2ead6, { seg: 8, surf: SURF.lamp });
        kit.cylinder(q[0], g + 4.27, q[1], 0.14, 0.25, 0xf2ead6, { seg: 8, rTop: 0.27, surf: SURF.lamp });
      }
      for (const [s, c] of [[-0.36, 0x2c3f66], [0.36, 0xb9bcc0]]) face(front.p(8.6 + s - 0.26, 5.5), front.p(8.6 + s + 0.26, 5.5)).box(0, 0.52, g + 2.4, g + 3.8, -0.02, 0.02, c);
    }

    // ------------------------------------------------ Masson Road frontage: black railing, planting, downpipe, vents
    {
      const plant = (f, u0, u1) => {
        let k = 0;
        for (let u = u0; u < u1; u += 1.15, k++) {
          const q = f.p(u, 0.85), g = ground(...q), r = 0.48 + (k % 3) * 0.08;
          kit.dome(q[0], g - 0.05, q[1], r, [0x56602c, 0x66702f, 0x4c5a30][k % 3], { seg: 6, squash: 1.1 + (k % 2) * 0.4 });
        }
      };
      const rail = (f, u0, u1, o) => {
        const n = Math.ceil((u1 - u0) / 2.2), s = (u1 - u0) / n;
        for (let i = 0; i <= n; i++) {
          const u = u0 + s * i, g = ground(...f.p(u, o));
          f.bar(u, g - 0.1, u, g + 1.05, o, 0.06, P.iron);
          if (i === n) break;
          const h = ground(...f.p(u + s, o));
          for (const y of [0.55, 1.05]) f.bar(u, g + y, u + s, h + y, o, 0.05, P.iron);
        }
      };
      rail(nf, 2, nf.L - 1.4, 1.7); plant(nf, 2.6, nf.L - 1.6);
      const block = face(front.p(TW), wr[16]);
      plant(block, 1.2, block.L - 0.6);
      for (const [f, u0, u1, d] of [[nf, 2, nf.L - 1.4, 1.75], [block, 0.8, block.L - 0.2, 1.35]])
        colliders.push({ r: [f.p(u0, -0.2), f.p(u1, -0.2), f.p(u1, d), f.p(u0, d)], top: G + 1.1 });
      const [lx, lz] = front.p(8.6, 5.5);
      colliders.push({ r: [[lx - 0.15, lz - 0.15], [lx + 0.15, lz - 0.15], [lx + 0.15, lz + 0.15], [lx - 0.15, lz + 0.15]], top: ground(lx, lz) + 4 });
      pipe(block, 0.25, H(14.4));
      for (const [f, u, y] of [[block, 3.9, 15.0], [block, 15.6, 15.0], [W(8), 7, 9.95], [W(8), 11.2, 9.95], [W(8), 2.9, 10.9], [W(7), 10.4, 2.3], [W(7), 23, 2.3]])
        for (const k of [0, 0.22]) f.panel(u + k, u + k + 0.14, H(y), H(y + 0.2), 0.02, 0x3a2c28);
    }

    return { colliders, clear: [wr, er] };
  },
};
