// Old Geology (Buildings 155 and 156, PWD 1927): red brick with buff cast-stone window surrounds, string course and
// crenellated parapet; gabled stone-arched porch on the north front; cobbled courtyard with bluestone planters,
// well, creeper, red steel stair and the covered bridge across its west end.
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

const BRICK = 0xa65038, BRICK_D = 0x86402f, STONE = 0xc8b28c, STONE_D = 0x9d8a6c, FRAME = 0xe2d8c2, PANE = 0x3b3c43;
const TIMBER = 0x85522a, PIPE = 0x8f2f28, ROOF = 0x86847f, BLUE = 0x55535a, LEAD = 0x6f6c6e, HEDGE = 0x56602c, FERN = 0x5f7034;
const IVY = [0x9a3b22, 0xa8461f, 0x8f3a22, 0x5d6a2e, 0x6e7232, 0xa8482a, 0x4f602c];
const FONT = { O: '111101101101111', L: '100100100100111', D: '110101101101110', G: '111100101101111', E: '111100110100111', Y: '101101010010010' };

export default {
  id: 'old-geology', name: 'Old Geology',
  replaces: ['w1262053697', 'w1262053939'],
  build({ kit, world, ground, b }) {
    const south = b('w1262053697'), north = b('w1262053939');
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const at = (u, y, o = 0) => V(p0[0] + ux * u + nx * o, y, p0[1] + uz * u + nz * o);
      const n = V(nx, 0, nz), rot = Math.atan2(-uz, ux);
      const p = (u, o = 0) => [p0[0] + ux * u + nx * o, p0[1] + uz * u + nz * o];
      return {
        L, at, n, rot, p, g: (u, o = 0.5) => ground(...p(u, o)),
        box(u0, u1, y0, y1, o0, o1, c, surf = 0) {
          const q = at((u0 + u1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, u1 - u0, y1 - y0, o1 - o0, c, { rot, surf });
        },
        panel(u0, u1, y0, y1, o, c, surf = 0) { kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), c, surf, n); },
        ledge(u0, u1, y0, y1, o, c) {
          this.panel(u0, u1, y0, y1, o, c);
          kit.quad(at(u0, y1, o), at(u1, y1, o), at(u1, y1, -0.02), at(u0, y1, -0.02), c, 0, V(0, 1, 0));
        },
        bar(u0, y0, u1, y1, o, t, c) { kit.beam(at(u0, y0, o).toArray(), at(u1, y1, o).toArray(), t, c); },
      };
    };

    const DEPTH = 0.3;
    // one face of the building. wins: {u (centre), w, y0, y1 (world y), lights, arch}
    const elevation = (f, F, base, top, wins, plain = false) => {
      const ok = wins.filter((w) => w.u - w.w / 2 > 0.25 && w.u + w.w / 2 < f.L - 0.25);
      // small basement windows wherever the ground falls away below the ground floor
      for (const w of [...ok]) {
        if (w.y0 !== F + 1.2) continue;
        const lo = f.g(w.u) + 0.45, hi = F + 0.45;
        if (hi - lo > 0.6) ok.push({ u: w.u, w: w.w, y0: Math.max(lo, hi - 1.5), y1: hi, lights: 2 });
      }
      kit.wall(f.p(0), f.p(f.L), base, top, BRICK, { surf: SURF.brick, trim: STONE_D, depth: DEPTH, glass: PANE,
        openings: ok.map((w) => ({ u: w.u - w.w / 2, w: w.w, sill: w.y0 - base, h: w.y1 - w.y0, arch: w.arch || 'flat' })) });
      for (const w of ok) {
        if (w.arch) continue;
        const a = w.u - w.w / 2, c = w.u + w.w / 2, d = -DEPTH + 0.04, h = w.y1 - w.y0, lights = w.lights || 2;
        // stone surround with alternate long quoins
        f.panel(a - 0.16, a, w.y0, w.y1, 0.075, STONE); f.panel(c, c + 0.16, w.y0, w.y1, 0.075, STONE);
        for (let y = w.y0 + 0.15; !plain && h > 1.8 && y < w.y1 - 0.4; y += 1.15) { f.panel(a - 0.34, a - 0.16, y, y + 0.36, 0.075, STONE); f.panel(c + 0.16, c + 0.34, y, y + 0.36, 0.075, STONE); }
        f.ledge(a - 0.34, c + 0.34, w.y1, w.y1 + 0.28, 0.1, STONE);
        f.ledge(a - 0.2, c + 0.2, w.y0 - 0.18, w.y0, 0.13, STONE);
        for (let i = 1; i < lights; i++) { const u = a + w.w * i / lights; f.panel(u - 0.05, u + 0.05, w.y0, w.y1, d, FRAME); }
        f.panel(a, a + 0.07, w.y0, w.y1, d, FRAME); f.panel(c - 0.07, c, w.y0, w.y1, d, FRAME);
        for (const k of h > 1.8 && !plain ? [0.34, 0.7] : [0.55]) f.panel(a, c, w.y0 + h * k, w.y0 + h * k + (k === 0.7 ? 0.1 : 0.05), d + 0.005, FRAME);
        f.panel(a, c, w.y1 - 0.07, w.y1, d, FRAME);
      }
      // cast-stone plinth, split around anything that reaches down into it
      const cuts = ok.filter((w) => w.y0 < F + 0.8).map((w) => [w.u - w.w / 2 - (w.arch ? 0.25 : 0), w.u + w.w / 2 + (w.arch ? 0.25 : 0), w.y0, w.y1]).sort((p, q) => p[0] - q[0]);
      let a = 0;
      for (const [l, r, y0, y1] of [...cuts, [f.L, f.L, 0, 0]]) {
        if (l > a) { f.panel(a, l, base, F + 0.62, 0.06, STONE, SURF.stone); f.ledge(a, l, F + 0.62, F + 0.82, 0.12, STONE_D); }
        if (r > l) {   // below and above the opening
          if (y0 > base) f.panel(l, r, base, Math.min(y0 - 0.02, F + 0.62), 0.06, STONE, SURF.stone);
          if (y1 < F + 0.6) f.panel(l, r, y1 + 0.02, F + 0.62, 0.06, STONE, SURF.stone);
        }
        a = Math.max(a, r);
      }
      return f;
    };
    // string course, brick parapet and stone-capped crenellations
    const parapet = (f, y, merlons = true, ends = 0.06) => {
      f.ledge(-ends, f.L + ends, y - 0.75, y - 0.5, 0.14, STONE); f.ledge(-ends, f.L + ends, y - 0.5, y - 0.38, 0.22, STONE_D);
      f.box(0, f.L, y, y + 0.6, -0.34, 0.02, BRICK, SURF.brick);
      f.box(-0.02, f.L + 0.02, y + 0.6, y + 0.72, -0.38, 0.08, STONE);
      if (!merlons) return;
      const n = Math.max(1, Math.round(f.L / 1.55));
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) * f.L / n;
        f.panel(u - 0.32, u + 0.32, y + 0.72, y + 1.08, 0.02, BRICK, SURF.brick);
        f.ledge(u - 0.37, u + 0.37, y + 1.08, y + 1.22, 0.09, STONE);
        kit.quad(f.at(u + 0.32, y + 0.72, -0.32), f.at(u - 0.32, y + 0.72, -0.32), f.at(u - 0.32, y + 1.14, -0.32), f.at(u + 0.32, y + 1.14, -0.32), BRICK, SURF.brick, f.n.clone().negate());
      }
    };
    const pipe = (f, u, y0, y1) => {
      f.bar(u, y0, u, y1, 0.16, 0.13, PIPE); f.box(u - 0.2, u + 0.2, y1, y1 + 0.35, 0.02, 0.32, PIPE);
      for (let y = y0 + 1.6; y < y1; y += 2.8) f.box(u - 0.14, u + 0.14, y, y + 0.12, 0, 0.25, PIPE);
    };
    const row = (L, pitch = 3.1) => { const n = Math.max(0, Math.floor((L - 0.6) / pitch)); return Array.from({ length: n }, (_, k) => (L - n * pitch) / 2 + (k + 0.5) * pitch); };
    const floors = (F, us, storeys = [[1.2, 4.0], [5.3, 8.0]], w = 1.15) => us.flatMap((u) => storeys.map(([a, c]) => ({ u, w, y0: F + a, y1: F + c })));
    // stone-dressed pointed doorway with timber leaves and mullioned fanlight
    const doorway = (f, u, y0, w, h) => {
      const hw = w / 2, rise = Math.min(hw * 1.6, h * 0.7), spring = y0 + h - rise;
      const arch = (r, o, t, c, foot) => {
        const R = rise * r / hw;
        for (const s of [-1, 1]) {
          const pt = (i) => { const e = 1 - i / 5; return [u + s * r * e, spring + R * Math.sqrt(Math.max(0, 4 - (1 + e) * (1 + e))) / Math.sqrt(3)]; };
          if (foot !== undefined) f.bar(u + s * r, foot, u + s * r, spring, o, t, c);
          for (let i = 0; i < 5; i++) { const a = pt(i), d = pt(i + 1); f.bar(a[0], a[1], d[0], d[1], o, t, c); }
        }
      };
      arch(hw + 0.1, 0.02, 0.24, STONE, y0); arch(hw + 0.3, 0.06, 0.2, STONE, y0); arch(hw + 0.47, 0.1, 0.12, STONE_D);
      for (const s of [-1, 1]) f.box(u + s * (hw + 0.47) - 0.16, u + s * (hw + 0.47) + 0.16, spring - 0.14, spring, 0.02, 0.2, STONE_D);
      const d = -DEPTH + 0.03;
      f.panel(u - hw + 0.02, u + hw - 0.02, y0, spring, d, TIMBER);
      f.panel(u - 0.025, u + 0.025, y0, spring, d + 0.01, 0x4a2a14);
      for (const s of [-1, 1]) f.panel(u + s * hw * 0.5 - 0.24, u + s * hw * 0.5 + 0.24, spring - 0.75, spring - 0.25, d + 0.015, PANE, SURF.glass);
      f.panel(u - hw, u + hw, spring, spring + 0.14, d + 0.02, TIMBER);
      for (const k of [-0.5, -0.17, 0.17, 0.5]) f.panel(u + k * w * 0.8 - 0.035, u + k * w * 0.8 + 0.035, spring + 0.12, spring + rise * (Math.abs(k) > 0.3 ? 0.5 : 0.82), d + 0.02, TIMBER);
    };
    const lettering = (f, text, u, y, s) => {             // u = viewer's left edge (u runs right to left)
      for (const ch of text) {
        if (ch !== ' ') for (let k = 0; k < 15; k++) if (FONT[ch][k] === '1') {
          const col = k % 3, ro = (k / 3) | 0;
          f.panel(u - (col + 1) * s, u - col * s, y - (ro + 1) * s, y - ro * s, 0.09, 0xf0e8d4);
        }
        u -= s * 4;
      }
    };

    // ------------------------------------------------------------ north building (155)
    const nr = north.r, F = 5.45, TOP = F + 9.3, base = north.y0 - 0.6;
    const nf = (i) => face(nr[i], nr[(i + 1) % nr.length]);
    const courtyardFaces = new Set([2, 3, 4, 5, 6, 7, 8, 9]);
    for (let i = 0; i < nr.length; i++) {
      const f = nf(i);
      let wins, top = TOP;
      if (i === 13) {                                     // projecting central bay of the north front, with the porch
        top = TOP + 0.7;
        wins = [
          ...floors(F, [1.15, 7.6, 10.4], [[1.2, 4.0]]),
          ...floors(F, [1.7, 10.2], [[5.3, 8.2]]),
          ...[-0.95, 0, 0.95].map((d) => ({ u: 6.0 + d, w: 0.72, y0: F + 5.3, y1: F + 8.3, lights: 2 })),
        ];
      } else if (i === 16) {                              // long east front
        wins = floors(F, [2.2, 5.4, 8.6, 11.8, 15, 26.2, 29.4, 32.6, 35.8, 39]);
        wins.push(...[18.4, 20.6, 22.8].flatMap((u) => floors(F, [u], [[1.2, 4.0], [5.3, 8.3]], 1.5)));
      } else wins = floors(F, row(f.L));
      elevation(f, F, base, top, wins, courtyardFaces.has(i));
      parapet(f, top, !courtyardFaces.has(i) && f.L > 2.2);
      if (i === 13) for (const u of [0.12, f.L - 0.12]) {
        f.box(u - 0.28, u + 0.28, base, F + 9.6, -0.1, 0.22, BRICK, SURF.brick);
        f.box(u - 0.34, u + 0.34, F + 9.6, F + 9.95, -0.14, 0.3, STONE);
      }
    }
    kit.flat(nr, TOP - 0.04, ROOF);
    for (const [i, u] of [[13, 0.5], [13, 11.7], [16, 16.8], [16, 24.6], [10, 8], [0, 6], [19, 9]]) pipe(nf(i), u, ground(...nf(i).p(u, 0.4)), TOP - 0.9);
    for (const [x, z, w, d] of [[249, -88, 6, 4], [253, -81, 3, 2.5], [229, -93, 1.4, 6], [243, -65, 14, 1.6], [243, -68.5, 14, 1.6]])
      kit.box(x, TOP - 0.1, z, w, 1.0, d, P.lead, { rot: -0.14 });

    // gabled porch on the central bay
    const colliders = [{ r: nr, top: TOP + 1 }];
    {
      const C = nf(13), uc = 4.0, hw = 1.95, D = 1.7, G = C.g(uc, D + 0.3), EAVE = F + 3.9, APEX = F + 5.25;
      const P0 = C.p(uc - hw, D), P1 = C.p(uc + hw, D), front = face(P0, P1);
      const door = { u: hw, w: 1.9, y0: G + 0.02, y1: G + 3.35, arch: 'pointed' };
      kit.wall(front.p(0), front.p(front.L), base, EAVE, BRICK, { surf: SURF.brick, trim: STONE, depth: DEPTH, glass: PANE,
        openings: [{ u: door.u - door.w / 2, w: door.w, sill: door.y0 - base, h: door.y1 - door.y0, arch: 'pointed' }] });
      doorway(front, hw, door.y0, door.w, door.y1 - door.y0);
      for (const f of [face(C.p(uc - hw), P0), face(P1, C.p(uc + hw))]) {
        kit.wall(f.p(0), f.p(f.L), base, EAVE, BRICK, { surf: SURF.brick });
        f.panel(0, f.L, base, G + 0.7, 0.05, STONE, SURF.stone);
        f.ledge(0, f.L, EAVE - 0.2, EAVE, 0.09, STONE);
      }
      // gable, stone coping and slate roof
      kit.tri(front.at(0, EAVE), front.at(front.L, EAVE), front.at(hw, APEX), BRICK, SURF.brick, front.n);
      for (const s of [-1, 1]) {
        const eu = hw + s * (hw + 0.08), nn = front.at(hw + s, 1.4, 0).sub(front.at(hw, 0, 0));
        kit.quad(front.at(eu, EAVE, 0), front.at(hw, APEX, 0), front.at(hw, APEX, -D), front.at(eu, EAVE, -D), LEAD, SURF.slate, nn);
        front.bar(eu, EAVE + 0.05, hw, APEX + 0.14, -0.06, 0.3, STONE);
        // diagonal-faced buttresses with weathered stone caps
        const u = hw + s * (hw - 0.18);
        front.box(u - 0.27, u + 0.27, base, G + 2.95, -0.1, 0.42, BRICK, SURF.brick);
        front.box(u - 0.31, u + 0.31, G + 2.95, G + 3.15, -0.1, 0.48, STONE);
        kit.quad(front.at(u - 0.31, G + 3.15, 0.48), front.at(u + 0.31, G + 3.15, 0.48), front.at(u + 0.31, G + 3.65, 0), front.at(u - 0.31, G + 3.65, 0), STONE, 0, front.n.clone().add(V(0, 0.9, 0)));
        front.box(u - 0.3, u + 0.3, base, G + 0.55, -0.1, 0.47, STONE, SURF.stone);
      }
      front.box(hw - 0.14, hw + 0.14, APEX + 0.1, APEX + 0.55, -0.2, 0.06, STONE);
      lettering(front, 'OLD GEOLOGY', hw + 0.755, G + 4.55, 0.035);
      colliders.push({ r: [C.p(uc - hw), C.p(uc + hw), C.p(uc + hw, D + 0.4), C.p(uc - hw, D + 0.4)], top: APEX });
      // clipped hedge either side of the porch
      for (const i of [11, 13, 15]) {
        const f = nf(i);
        for (let u = 0.3; u < f.L - 0.8; u += 1.6) {
          if (i === 13 && u + 1.6 > uc - hw - 0.3 && u < uc + hw + 0.3) continue;
          const w = Math.min(1.6, f.L - 0.3 - u), g = f.g(u + w / 2, 1.9);
          f.box(u, u + w, g - 0.2, g + 0.8, 1.55, 2.2, HEDGE);
        }
      }
    }

    // ------------------------------------------------------------ south building (156): three storeys
    const sr = south.r, SF = 2.6, STOP = SF + 12.4, sbase = south.y0 - 0.6;
    const SS = [[1.2, 3.8], [5.0, 7.5], [8.7, 11.0]];
    for (let i = 0; i < sr.length; i++) {
      const f = face(sr[i], sr[(i + 1) % sr.length]);
      let wins, top = STOP;
      if (i === 3) {                                      // entrance bay at the south-east corner
        const g = f.g(f.L / 2);
        top = STOP + 0.6;
        wins = [{ u: f.L / 2, w: 2.0, y0: g + 0.02, y1: g + 3.7, arch: 'pointed' },
          ...[-0.95, 0, 0.95].map((d) => ({ u: f.L / 2 + d, w: 0.75, y0: SF + 5.0, y1: SF + 7.6 })),
          ...[-0.95, 0, 0.95].map((d) => ({ u: f.L / 2 + d, w: 0.75, y0: SF + 8.7, y1: SF + 11.0 }))];
        elevation(f, SF, sbase, top, wins);
        doorway(f, f.L / 2, g + 0.02, 2.0, 3.68);
        for (const u of [0.3, f.L - 0.3]) { f.box(u - 0.28, u + 0.28, sbase, SF + 7.8, -0.05, 0.4, BRICK, SURF.brick); f.box(u - 0.34, u + 0.34, SF + 7.8, SF + 8.15, -0.05, 0.46, STONE); }
      } else {
        let us = row(f.L, 3.2);
        if (i === 6) us = [2.4, 5.5, 8.6];
        elevation(f, SF, sbase, top, floors(SF, us, SS));
      }
      parapet(f, top, f.L > 2.2);
    }
    kit.flat(sr, STOP - 0.04, ROOF);
    for (const [i, u] of [[5, 7.2], [5, 21.6], [7, 12], [7, 25]]) { const f = face(sr[i], sr[(i + 1) % sr.length]); pipe(f, u, ground(...f.p(u, 0.4)), STOP - 0.9); }
    for (const [x, z, w, d] of [[226, -51, 5, 2], [244, -48, 2, 1.6]]) kit.box(x, STOP - 0.1, z, w, 1.0, d, P.lead, { rot: -0.13 });
    colliders.push({ r: sr, top: STOP + 1 });

    // ------------------------------------------------------------ courtyard
    const court = world.areas.find((a) => a.name === 'Old Geology Courtyard');
    if (court) {                                          // cobbles over the mapped courtyard, following the slope
      const tile = (a, c, d, k) => {
        const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (k < 6 && Math.max(len(a, c), len(c, d), len(d, a)) > 2.5) {
          const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ac = m(a, c), cd = m(c, d), da = m(d, a);
          tile(a, ac, da, k + 1); tile(ac, c, cd, k + 1); tile(da, cd, d, k + 1); tile(ac, cd, da, k + 1); return;
        }
        const v = (p) => V(p[0], ground(p[0], p[1]) + 0.06, p[1]);
        kit.tri(v(a), v(c), v(d), [P.cobble, 0x918274, 0x897b6f][(rnd() * 3) | 0], 0, V(0, 1, 0));
      };
      for (const t of THREE.ShapeUtils.triangulateShape(court.r.map(([x, z]) => new THREE.Vector2(x, z)), []))
        tile(...t.map((i) => court.r[i]), 0);
    }
    const planter = (f, u0, u1, d) => {
      for (let u = u0; u < u1 - 0.1; u += 2.2) {
        const w = Math.min(2.2, u1 - u), g = f.g(u + w / 2, d);
        f.box(u, u + w, g - 0.4, g + 0.55, d - 0.14, d + 0.14, BLUE, SURF.stone);
        f.box(u, u + w, g - 0.4, g + 0.4, 0, d - 0.14, 0x4a3a2c);
        for (let k = 0; k < 2; k++) {
          const q = f.p(u + w * (0.25 + 0.5 * k), d * 0.5 - 0.05), y = g + 0.4;
          for (let j = 0; j < 6; j++) {
            const a = j + rnd(), r = 0.35 + rnd() * 0.35, tip = V(q[0] + Math.cos(a) * r, y + 0.3 + rnd() * 0.45, q[1] + Math.sin(a) * r);
            kit.tri(V(q[0] - Math.sin(a) * 0.11, y, q[1] + Math.cos(a) * 0.11), V(q[0] + Math.sin(a) * 0.11, y, q[1] - Math.cos(a) * 0.11), tip, FERN, 0, V(0, 1, 0));
          }
        }
      }
    };
    planter(nf(9), 2.5, 17, 1.2);                          // along the north range
    planter(nf(1), 1, 10.5, 1.1);
    planter(nf(3), 2, 12.5, 0.9);
    // bluestone well
    {
      const x = 229.5, z = -75.6, g = ground(x, z);
      kit.cylinder(x, g - 0.2, z, 0.78, 0.9, BLUE, { seg: 10, surf: SURF.stone });
      kit.cylinder(x, g + 0.7, z, 0.88, 0.14, 0x66646a, { seg: 10 });
      kit.cylinder(x, g + 0.84, z, 0.6, 0.12, 0x45434a, { seg: 10 });
      colliders.push({ r: [[x - 0.85, z - 0.85], [x + 0.85, z - 0.85], [x + 0.85, z + 0.85], [x - 0.85, z + 0.85]], top: g + 0.95 });
    }
    // creeper on the courtyard walls
    const ivy = (f, u0, u1, y0, y1, n) => {
      for (let i = 0; i < n; i++) {
        const u = u0 + (u1 - u0) * (rnd() + rnd()) / 2, y = y0 + (y1 - y0) * rnd() * rnd(), s = 0.14 + rnd() * 0.17, d = 0.1 + rnd() * 0.09;
        const t = rnd() * Math.PI, cs = Math.cos(t) * s, sn = Math.sin(t) * s;
        kit.quad(f.at(u - cs, y - sn, d), f.at(u + sn * 0.7, y - cs * 0.7, d + 0.03), f.at(u + cs, y + sn, d), f.at(u - sn * 0.7, y + cs * 0.7, d + 0.03), IVY[(rnd() * IVY.length) | 0], 0, f.n);
      }
    };
    ivy(nf(1), 0, 8, 4.2, 11, 180); ivy(nf(9), 8, 19, 4.6, 10.5, 160); ivy(nf(3), 0, 6, 4.2, 9.5, 80);
    pipe(nf(9), 2.2, ground(...nf(9).p(2.2, 0.4)), TOP - 0.9); pipe(nf(3), 8, ground(...nf(3).p(8, 0.4)), TOP - 0.9);
    // red steel stair climbing into the slot at the east end
    {
      const x = 242.2, z0 = -78.6, n = 16, run = 0.34, g = ground(x, z0), rise = (F + 4.6 - g) / n;
      for (let i = 0; i < n; i++) kit.box(x - (z0 - i * run - z0) * 0.02, g + rise * (i + 1) - 0.06, z0 - i * run, 1.3, 0.06, 0.34, PIPE, { rot: -0.14 });
      const top = [x, g + rise * n, z0 - n * run];
      for (const s of [-0.68, 0.68]) {
        kit.beam([x + s, g, z0], [top[0] + s, top[1], top[2]], 0.12, PIPE);
        kit.beam([x + s, g + 1, z0], [top[0] + s, top[1] + 1, top[2]], 0.07, PIPE);
        for (let i = 0; i <= n; i += 4) kit.beam([x + s, g + rise * i, z0 - i * run], [x + s, g + rise * i + 1, z0 - i * run], 0.06, PIPE);
      }
      kit.box(x + 0.15, top[1] - 0.1, top[2] - 1.0, 2.2, 0.12, 2.0, PIPE, { rot: -0.14 });
      colliders.push({ r: [[x - 0.8, z0 - n * run], [x + 0.8, z0 - n * run], [x + 0.8, z0], [x - 0.8, z0]], top: F + 4.6 });
    }
    // covered bridge across the west mouth of the courtyard (walk underneath)
    {
      const x = 222.4, za = -80.3, zb = -71.3, zc = (za + zb) / 2, len = zb - za, deck = ground(x, zc) + 3.0;
      const xa = x - 0.6, xb = x + 0.6;
      const span = (off, y, w, c) => kit.beam([xa + off, y, za], [xb + off, y, zb], w, c);
      const slab = (off, y0, w, h, c, surf = 0) => kit.box(x + off, y0, zc, w, h, len + 0.2, c, { rot: Math.atan((xb - xa) / len), surf });
      slab(0, deck, 1.8, 0.35, P.concrete);
      for (const s of [-0.9, 0.9]) slab(s, deck - 0.05, 0.16, 1.15, 0xaaa294);
      for (const s of [-0.85, 0.85]) {
        for (let t = 0.04; t < 1; t += 0.23) {
          const px = xa + (xb - xa) * t + s, pz = za + len * t;
          kit.beam([px, deck + 1.0, pz], [px, deck + 2.45, pz], 0.07, FRAME);
        }
        span(s, deck + 2.42, 0.09, FRAME);
      }
      slab(0, deck + 2.48, 2.2, 0.09, LEAD);
      for (let k = 0; k <= 12; k++) {                     // corrugations
        const t = k / 12;
        kit.box(xa + (xb - xa) * t, deck + 2.57, za + len * t, 2.2, 0.05, 0.16, 0x8c8a8c);
      }
    }

    return { colliders, clear: [nr, sr, [[228, -118], [243, -118], [243, -103], [228, -103]], ...(court ? [court.r] : [])] };   // and the north porch
  },
};
