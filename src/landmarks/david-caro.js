// David Caro Building (192, School of Physics), 1970s: buff brick, full-height precast fins on the tower, level-2
// walkway entrance from the west, Tin Alley entrance, and the Laby/Hercus theatre front with Castro's Kiosk.
// The OSM outline w23024008 is split into its own building parts (w461035684 = 32 m tower, w461035685 = 16 m east
// block, the rest a low south wing), so nothing is drawn twice.
import { SURF, insideRing } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

const BRICK = 0xbd9566, BRICK_D = 0xab8358, BRICK_W = 0xa9774e, PRE = 0xbba98b, PRE_D = 0x9d8d74, ROOF = 0x9b968d,
  ROOF_L = 0xc3bcae, GLASS = 0x3c4048, FRAME = 0x35302e, STEEL = 0x3d3c40, PAVE = 0xb79b7c, PAVE_D = 0x9a7a64;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// parts, all walked with the outward normal (dz,-dx)
const TOWER = [[290.09,-229.6],[294.06,-229.08],[293.95,-228.25],[296.91,-227.86],[297.01,-228.67],[316.14,-226.17],[316.02,-225.24],
  [318.96,-224.86],[319.06,-225.71],[322.35,-225.28],[321.39,-217.97],[324.4,-217.57],[324.53,-217.79],[334.24,-216.51],[334.1,-215.51],
  [337.58,-215.81],[335.1,-197.1],[315.12,-199.7],[316.03,-206.54],[312.44,-207.01],[306.26,-207.82],[307.11,-214.22],[304.19,-214.6],
  [304.08,-213.83],[291.84,-215.42],[292.02,-216.8],[288.36,-216.61]];
const EAST = [[337.67,-216.51],[362.97,-213.21],[362.83,-212.21],[366.29,-211.76],[365.97,-209.32],[369.58,-208.84],[368.89,-203.67],
  [370.98,-203.39],[370.53,-200.02],[368.36,-200.3],[367.75,-195.69],[364.16,-196.17],[363.8,-193.25],[335,-196.34],[335.1,-197.1],[337.58,-215.81]];
const SOUTH = [[312.44,-207.01],[316.03,-206.54],[315.12,-199.7],[335.1,-197.1],[335,-196.34],[363.8,-193.25],[364.16,-196.17],
  [362.45,-183.21],[314.44,-189.48],[314.14,-187.2],[309.89,-187.75]];
const THEATRE = [[284.42,-195.85],[310.46,-192.03],[308.92,-180.09],[311.5,-179.73],[309.92,-164.05],[307.17,-164.51],[306.46,-161.43],
  [300.76,-162.26],[291.64,-166.07],[283.83,-176.34],[282.65,-183.51]];
const LABS = [[311.5,-179.73],[347.64,-174.61],[344.54,-155.67],[309.33,-160.66],[309.92,-164.05]];

export default {
  id: 'david-caro', name: 'David Caro Building',
  replaces: ['w23024008', 'w23024009', 'w461035684', 'w461035685'],
  build({ kit, world, ground, b }) {
    const N = b('w23024008'), S = b('w23024009');
    const g0 = N.y, base = Math.min(N.y0, S.y0) - 0.8;
    const colliders = [N.r, S.r];

    // ---------- helpers ----------
    const frame = (p0, p1) => {
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
      return { L, ux, uz, nx: uz, nz: -ux, rot: Math.atan2(-uz, ux), at: (u, o = 0) => [p0[0] + ux * u + uz * o, p0[1] + uz * u - ux * o] };
    };
    /** Box in wall coordinates: along u0..u1, height y0..y1, from `in_` to `out` metres proud of the face. */
    const slab = (F, u0, u1, y0, y1, out, color, { inn = 0, surf = SURF.stone } = {}) => {
      const [x, z] = F.at((u0 + u1) / 2, (out + inn) / 2);
      kit.box(x, y0, z, u1 - u0, y1 - y0, out - inn, color, { rot: F.rot, surf });
    };
    const P3 = (F, u, y, o) => { const [x, z] = F.at(u, o); return V(x, y, z); };
    /** Flat strip on a wall face: 2 triangles, for frames, sills and lettering. */
    const strip = (F, u0, u1, y0, y1, o, color, surf = 0) =>
      kit.quad(P3(F, u0, y0, o), P3(F, u1, y0, o), P3(F, u1, y1, o), P3(F, u0, y1, o), color, surf, V(F.nx, 0, F.nz));
    const wall = (p0, p1, y0, y1, color, openings, extra = {}) =>
      kit.wall(p0, p1, y0, y1, color, { openings, surf: SURF.brick, depth: 0.3, glass: GLASS, trim: PRE_D, ...extra });
    const plain = (ring, i0, y0, y1, color = BRICK, surf = SURF.brick) => {
      const p = ring[i0], q = ring[(i0 + 1) % ring.length];
      wall(p, q, y0, y1, color, [], { surf });
    };
    /** Coping round a roof. */
    const coping = (ring, y, h = 0.45, color = PRE) => ring.forEach((p, i) => {
      const F = frame(p, ring[(i + 1) % ring.length]);
      slab(F, -0.06, F.L + 0.06, y - h, y + 0.08, 0.08, color, { inn: -0.3 });
    });
    const roofDeck = (ring, y, color) => kit.flat(ring, y - 0.3, color, { surf: SURF.plain });
    /** Facade of precast fins with dark windows and brick spandrels between them. */
    const finned = (p0, p1, top, { bay = 3.5, first = g0 + 0.5, fh = 3.35, gw = true, fin = 0.55 } = {}) => {
      const F = frame(p0, p1), n = Math.max(1, Math.round(F.L / bay)), w = F.L / n;
      const floors = Math.floor((top - 0.9 - first) / fh);
      const ops = [];
      for (let i = 0; i < n; i++) for (let k = gw ? 0 : 1; k < floors; k++) {
        ops.push({ u: i * w + fin / 2 + 0.12, w: w - fin - 0.24, sill: first - base + k * fh + 0.95, h: 1.85 });
      }
      wall(p0, p1, base, top, BRICK, ops);
      for (const o of ops) {                                       // frames: two mullions and a concrete sill
        for (const t of o.w > 2 ? [1 / 3, 2 / 3] : [0.5]) strip(F, o.u + o.w * t - 0.04, o.u + o.w * t + 0.04, base + o.sill, base + o.sill + o.h, -0.25, FRAME);
        strip(F, o.u - 0.06, o.u + o.w + 0.06, base + o.sill - 0.14, base + o.sill, 0.04, PRE);
      }
      for (let i = 0; i <= n; i++) {
        const u = Math.min(Math.max(i * w, fin / 2), F.L - fin / 2), a = u - fin / 2, c = u + fin / 2;
        slab(F, a, c, g0 + 1.3, top + 0.25, 0.5, PRE);
        // splayed foot
        const lo = g0 - 0.3, hi = g0 + 1.3;
        kit.quad(P3(F, a, hi, 0.5), P3(F, c, hi, 0.5), P3(F, c, lo, 1.0), P3(F, a, lo, 1.0), PRE, SURF.stone, V(F.nx, 0.3, F.nz));
        for (const [uu, s] of [[a, -1], [c, 1]]) kit.quad(P3(F, uu, lo, 0), P3(F, uu, hi, 0), P3(F, uu, hi, 0.5), P3(F, uu, lo, 1.0), PRE_D, SURF.stone, V(F.ux * s, 0, F.uz * s));
      }
      slab(F, 0, F.L, g0 - 0.6, g0 + 0.45, 0.22, BRICK_D, { surf: SURF.brick });   // plinth
      return F;
    };

    // ---------- stroke lettering ----------
    const GL = { A: '00-04-24-20,02-22', B: '00-04-14-23-12-21-10-00,02-12', C: '24-04-00-20', D: '00-04-14-23-21-10-00', G: '24-04-00-20-22-12',
      H: '00-04,20-24,02-22', I: '10-14,00-20,04-24', K: '00-04,24-02-20', L: '04-00-20', N: '00-04-20-24', O: '00-04-24-20-00',
      P: '00-04-24-22-02', R: '00-04-24-22-02,12-20', S: '24-04-02-22-20-00', T: '04-24,14-10', U: '04-00-20-24', V: '04-10-24', Y: '04-12-24,12-10', E: '24-04-00-20,02-12' };
    const text = (F, str, uc, y, size, color, out = 0.05) => {
      // uc = centre. For someone facing an outward wall, u runs from right to left, so glyphs are laid out mirrored in u.
      const adv = size * 0.82, total = str.length * adv - size * 0.22, t = size * 0.065;
      [...str].forEach((ch, i) => {
        for (const stroke of (GL[ch] || '').split(',').filter(Boolean)) {
          const pts = stroke.split('-').map((s) => [uc + total / 2 - i * adv - (+s[0] / 2) * size * 0.6, y + (+s[1] / 4) * size]);
          for (let k = 0; k + 1 < pts.length; k++) {
            const [u0, v0] = pts[k], [u1, v1] = pts[k + 1], L = Math.hypot(u1 - u0, v1 - v0);
            const du = (u1 - u0) / L * t, dv = (v1 - v0) / L * t;
            kit.quad(P3(F, u0 - du + dv, v0 - dv - du, out), P3(F, u1 + du + dv, v1 + dv - du, out),
              P3(F, u1 + du - dv, v1 + dv + du, out), P3(F, u0 - du - dv, v0 - dv + du, out), color, 0, V(F.nx, 0, F.nz));
          }
        }
      });
    };
    const lamp = (F, u, y, out = 0.55) => {
      slab(F, u - 0.08, u + 0.08, y - 0.75, y - 0.1, 0.16, STEEL, { surf: 0 });
      slab(F, u - 0.05, u + 0.05, y - 0.2, y - 0.1, out, STEEL, { surf: 0 });
      const [x, z] = F.at(u, out);
      kit.add(new THREE.SphereGeometry(0.33, 10, 7), 0xf2ead8, SURF.lamp, new THREE.Matrix4().setPosition(x, y + 0.2, z));
    };

    // ---------- tower (32 m) ----------
    const TT = g0 + 30, edges = TOWER.length;
    for (let i = 0; i < edges; i++) {
      const p = TOWER[i], q = TOWER[(i + 1) % edges], F = frame(p, q);
      if (i === 9) continue;                                        // Tin Alley entrance wall, below
      if (F.L >= 8) finned(p, q, TT);
      else {
        const ops = [];
        if (F.L > 2.6 && F.L < 8) for (let k = 0; k < 8; k++) ops.push({ u: F.L / 2 - 0.5, w: 1.0, sill: g0 - base + 1.2 + k * 3.35, h: 2.1 });
        wall(p, q, base, TT, BRICK, ops);
      }
    }
    coping(TOWER, TT, 0.7);
    roofDeck(TOWER, TT, ROOF);
    // plant rooms
    const plant = (cx, cz, w, d, h, rot = -0.13) => {
      kit.box(cx, TT - 0.3, cz, w, h, d, BRICK_D, { rot, surf: SURF.brick });
      kit.box(cx, TT - 0.3 + h, cz, w + 0.4, 0.35, d + 0.4, PRE, { rot, surf: SURF.stone });
    };
    plant(326, -207.5, 13, 9, 2.6); plant(296, -222.5, 6, 6.5, 2.0); plant(318, -221, 4, 4, 3.2);
    for (let k = 0; k < 4; k++) kit.box(320.5 + k * 3.6, TT + 2.6, -207.5 + k * 0.47, 0.5, 0.25, 8, ROOF_L, { rot: -0.13 });

    // ---------- Tin Alley entrance (east face of the west block, in the notch) ----------
    {
      const p = TOWER[9], q = TOWER[10], F = frame(p, q);           // p north, q south
      // u = 0 at the Tin Alley corner; the lettered pier is first, then the recessed door.
      const d0 = 3.7, d1 = F.L - 1.0, H = 3.2, deep = 1.6;
      wall(p, F.at(d0), base, TT, BRICK, []);
      wall(F.at(d1), q, base, TT, BRICK, []);
      const A = F.at(d0, -deep), B = F.at(d1, -deep);
      wall(A, B, base, g0 + H + 0.9, PRE_D, []);
      wall(F.at(d0), A, base, g0 + 5.6, BRICK, []); wall(B, F.at(d1), base, g0 + 5.6, BRICK, []);
      const ww = [];
      for (let k = 0; k < 7; k++) ww.push({ u: (d1 - d0) / 2 - 0.55, w: 1.1, sill: 3.2 + k * 3.35, h: 1.9 });
      wall(F.at(d0), F.at(d1), g0 + 5.6, TT, BRICK, ww);
      // doors
      const Fd = frame(A, B);
      slab(Fd, 0.25, Fd.L - 0.25, g0, g0 + H - 0.35, 0.06, GLASS, { surf: SURF.glass });
      for (const u of [0.25, Fd.L / 2, Fd.L - 0.25]) slab(Fd, u - 0.05, u + 0.05, g0, g0 + H - 0.35, 0.11, FRAME, { surf: 0 });
      slab(Fd, 0.25, Fd.L - 0.25, g0 + 1.15, g0 + 1.45, 0.09, 0x2b4a8c, { surf: 0 });
      text(Fd, 'PHYSICS', Fd.L / 2, g0 + H, 0.42, FRAME);
      // splayed concrete soffit and the box balcony over it
      kit.quad(P3(F, d0, g0 + H + 0.9, -deep), P3(F, d1, g0 + H + 0.9, -deep), P3(F, d1, g0 + 5.6, 1.1), P3(F, d0, g0 + 5.6, 1.1), PRE_D, SURF.stone, V(F.nx, -0.8, F.nz));
      slab(F, d0 - 0.15, d1 + 0.15, g0 + 5.6, g0 + 7.5, 1.15, PRE);
      text(F, 'DAVID CARO', 1.85, g0 + 6.0, 0.36, 0x6e5a36);
      text(F, 'BUILDING', 1.85, g0 + 5.45, 0.36, 0x6e5a36);
      lamp(F, 2.2, g0 + 3.2);
      lamp(frame(TOWER[8], TOWER[9]), 0.8, g0 + 3.4);
    }

    text(frame(TOWER[20], TOWER[21]), 'PHYSICS', 3.2, g0 + 2.7, 0.55, FRAME);

    // ---------- east block (16 m): horizontal sunshade bands over ribbon windows ----------
    const ET = g0 + 15.5;
    for (let i = 0; i < EAST.length - 2; i++) {
      const p = EAST[i], q = EAST[(i + 1) % EAST.length], F = frame(p, q);
      if (F.L < 3) { plain(EAST, i, base, ET); continue; }
      const n = Math.max(1, Math.round(F.L / 3.2)), w = F.L / n, ops = [];
      for (let k = 0; k < 4; k++) for (let j = 0; j < n; j++) ops.push({ u: j * w + 0.22, w: w - 0.44, sill: g0 - base + 1.0 + k * 3.6, h: 1.8 });
      wall(p, q, base, ET, BRICK, ops);
      for (let k = 0; k < 4; k++) {
        slab(F, 0, F.L, g0 + 2.85 + k * 3.6, g0 + 3.15 + k * 3.6, 0.55, PRE);
        slab(F, 0, F.L, g0 + 0.82 + k * 3.6, g0 + 1.0 + k * 3.6, 0.1, PRE_D);
      }
    }
    coping(EAST, ET);
    roofDeck(EAST, ET, ROOF_L);
    kit.box(348, ET - 0.3, -209, 5, 1.8, 6, BRICK_D, { rot: -0.13, surf: SURF.brick });

    // ---------- south wing of the north building (10 m, 3 storeys) ----------
    const ST = g0 + 10.2;
    for (let i = 0; i < SOUTH.length; i++) {
      const p = SOUTH[i], q = SOUTH[(i + 1) % SOUTH.length], F = frame(p, q);
      if ([0, 1, 2, 3, 4, 5].includes(i)) continue;                 // shared with the taller parts
      if (F.L < 3) { plain(SOUTH, i, base, ST); continue; }
      const n = Math.max(1, Math.round(F.L / 3.0)), w = F.L / n, ops = [];
      for (let k = 0; k < 3; k++) for (let j = 0; j < n; j++) ops.push({ u: j * w + 0.55, w: w - 1.1, sill: g0 - base + 1.0 + k * 3.35, h: 1.6 });
      wall(p, q, base, ST, BRICK, ops);
      slab(F, 0, F.L, g0 + 6.9, g0 + 7.5, 0.3, PRE);
    }
    coping(SOUTH, ST);
    roofDeck(SOUTH, ST, ROOF_L);

    // ---------- east entrance from the over-bridge (level 2) ----------
    const deckY = g0 + 6.5;                                     // clears the tram wires' road by ~5 m
    {
      const F = frame([364.16, -196.17], [362.45, -183.21]);
      const u = 2.4;
      slab(F, u - 1.5, u + 1.5, deckY, deckY + 2.7, 0.08, GLASS, { surf: SURF.glass });
      for (const t of [-1.5, 0, 1.5]) slab(F, u + t - 0.06, u + t + 0.06, deckY, deckY + 2.7, 0.14, FRAME, { surf: 0 });
      slab(F, u - 2.2, u + 2.2, deckY + 2.9, deckY + 3.25, 1.8, STEEL, { surf: 0 });
    }
    /** Elevated footway: deck, concrete upstands with slots, a rail. */
    const deck = (p0, y0, p1, y1, width = 2.4) => {
      const F = frame(p0, p1), h = width / 2;
      const Q = (u, o, y) => P3(F, u, y, o), y = (u) => y0 + (y1 - y0) * u / F.L;
      const along = (o0, o1, lo, hi, color) => {
        const c = [[0, o0], [F.L, o0], [F.L, o1], [0, o1]];
        const top = c.map(([u, o]) => Q(u, o, y(u) + hi)), bot = c.map(([u, o]) => Q(u, o, y(u) + lo));
        kit.quad(...top, color, SURF.stone, V(0, 1, 0)); kit.quad(...bot, color, 0, V(0, -1, 0));
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4, m = top[i].clone().add(top[j]).multiplyScalar(0.5).sub(top[0].clone().add(top[2]).multiplyScalar(0.5));
          kit.quad(bot[i], bot[j], top[j], top[i], color, SURF.stone, m.setY(0));
        }
      };
      along(-h, h, -0.45, 0, PRE_D);
      for (const s of [-1, 1]) {
        along(s * (h - 0.18), s * h, 0, 0.4, PRE);
        along(s * (h - 0.18), s * h, 0.62, 1.05, PRE);
        for (let u = 0.1; u < F.L; u += 3) { const [x, z] = F.at(u, s * (h - 0.09)); kit.box(x, y(u) + 0.4, z, 0.3, 0.22, 0.16, PRE, { rot: F.rot }); }
      }
    };
    const column = (x, z, top, s = 0.45) => {
      const g = ground(x, z);
      kit.box(x, g - 0.4, z, s, top - g + 0.4, s, PRE, { surf: SURF.stone });
      colliders.push([[x - s / 2, z - s / 2], [x + s / 2, z - s / 2], [x + s / 2, z + s / 2], [x - s / 2, z + s / 2]]);
    };
    // over Swanston Street
    deck([363.6, -193.4], deckY, [406.3, -187.4], deckY + 0.3, 2.6);
    for (const [x, z] of [[370.6, -192.4], [383.5, -190.6], [398, -188.6]]) column(x, z, deckY - 0.3, 0.55);
    // stair up to it, beside the east face
    {
      const n = 26, z0 = -180, z1 = -192.1, x = 364.75, gs = ground(x, z0);
      for (let i = 0; i < n; i++) {
        const za = z0 + (z1 - z0) * (i + 0.5) / n, xa = x - (za + 181.2) * -0.02, top = gs + (deckY - gs) * (i + 1) / n;
        kit.box(xa, top - 0.35, za, 2.2, 0.35, (z0 - z1) / n + 0.04, i % 2 ? 0x9c8f82 : 0xa89a8b, { surf: SURF.stone });
      }
      for (const s of [-1.1, 1.1]) kit.beam([x + s, gs + 1.0, z0], [x + s - 0.2, deckY + 1.0, z1], 0.08, STEEL);
      for (const s of [-1.1, 1.1]) for (let k = 0; k <= 6; k++) kit.box(x + s - 0.2 * k / 6, gs + (deckY - gs) * k / 6, z0 + (z1 - z0) * k / 6, 0.06, 1.0, 0.06, STEEL);
      colliders.push([[363.5, -192], [365.9, -192], [366, -180.2], [363.6, -180.2]]);
      // far side of Swanston Street: the flight back down to the footpath
      const fx = 405.4, fz = -187.5, gf = ground(fx, fz + 12);
      for (let i = 0; i < 20; i++) {
        const top = gf + (deckY + 0.3 - gf) * (20 - i) / 20;
        kit.box(fx, top - 0.5, fz + 0.3 + i * 0.6, 2.2, 0.5, 0.64, i % 2 ? 0x9c8f82 : 0xa89a8b, { surf: SURF.stone });
      }
      for (const s of [-1.1, 1.1]) kit.beam([fx + s, deckY + 1.3, fz], [fx + s, gf + 1.0, fz + 12], 0.08, STEEL);
      column(fx, fz - 0.5, deckY, 0.6);
      colliders.push([[fx - 1.2, fz + 4], [fx + 1.2, fz + 4], [fx + 1.2, fz + 12], [fx - 1.2, fz + 12]]);
    }

    // ---------- walkway from the west to the level-2 teaching entrance ----------
    {
      const y2 = g0 + 4.3;
      deck([272.6, -195.1], ground(272.6, -195.1) + 0.15, [280.6, -200.4], y2);
      deck([280.2, -200.3], y2, [305.4, -197.2], y2);
      deck([305, -197.25], y2, [310.9, -199.6], y2);
      for (const [x, z] of [[281, -200.4], [289, -199.4], [297, -198.4], [305.3, -197.3]]) column(x, z, y2 - 0.3, 0.4);
      colliders.push([[272, -196], [273.8, -197.2], [278, -199.5], [276.6, -197.8]]);
      const F = frame([310.46, -192.69], [312.44, -207.01]);      // west face of the stem
      const u = 6.9;
      slab(F, u - 1.2, u + 1.2, y2, y2 + 2.6, 0.56, GLASS, { surf: SURF.glass, inn: 0.45 });
      for (const t of [-1.2, 0, 1.2]) slab(F, u + t - 0.06, u + t + 0.06, y2, y2 + 2.6, 0.62, FRAME, { surf: 0, inn: 0.45 });
      slab(F, u - 1.8, u + 1.8, y2 + 2.8, y2 + 3.15, 1.6, STEEL, { surf: 0 });
    }

    // ---------- Laby / Hercus theatres and the lab block (South Wing) ----------
    const gT = ground(281, -176);                                  // forecourt level, ~2 m above the Tin Alley side
    const HT = gT + 8.2;
    for (let i = 0; i < THEATRE.length; i++) {
      const p = THEATRE[i], q = THEATRE[(i + 1) % THEATRE.length], F = frame(p, q);
      if (i === 2 || i === 3) continue;                             // shared with the lab block
      if (i === 8) continue;                                        // kiosk front, below
      wall(p, q, base, HT, BRICK_W, i === 9 ? [{ u: 2.6, w: 1.3, sill: gT - base, h: 2.6 }] : []);
      if (i !== 0 && F.L > 4) slab(F, 0, F.L, gT + 3.3, gT + 4.55, 0.25, PRE_D);
    }
    coping(THEATRE, HT, 0.35, PRE_D);
    kit.flat(THEATRE, HT - 0.3, ROOF_L);
    // shallow hipped fan roof over the two raked theatres
    {
      const apex = V(299, HT + 1.6, -180);
      for (let i = 0; i < THEATRE.length; i++) {
        const [ax, az] = THEATRE[i], [bx, bz] = THEATRE[(i + 1) % THEATRE.length];
        const f = (x, z) => V(x + (299 - x) * 0.04, HT - 0.25, z + (-180 - z) * 0.04);
        kit.tri(f(ax, az), f(bx, bz), apex, i % 2 ? ROOF_L : 0xb5aea1, SURF.plain, V(0, 1, 0));
      }
    }
    // west front: name band, banner, stair balustrade, kiosk
    {
      const Fk = frame(THEATRE[8], THEATRE[9]);                     // faces south-west: recess and kiosk
      const p = THEATRE[8], q = THEATRE[9];
      wall(p, q, gT + 3.3, HT, BRICK_W, []);
      const L = Fk.L, deep = 1.5;
      // u runs from south-east to north-west: kiosk first (on the right for a visitor), dark recess to its left
      const kw = L - 4.2;
      wall(p, Fk.at(kw), base, gT + 3.3, PRE_D, []);
      wall(Fk.at(kw, -deep), Fk.at(L, -deep), base, gT + 3.3, BRICK_D, [{ u: 2.2, w: 1.2, sill: gT - base, h: 2.4 }], { glass: FRAME });
      wall(Fk.at(kw), Fk.at(kw, -deep), base, gT + 3.3, BRICK_D, []);
      wall(Fk.at(L, -deep), Fk.at(L), base, gT + 3.3, BRICK_D, []);
      kit.quad(P3(Fk, kw, gT + 3.3, 0), P3(Fk, L, gT + 3.3, 0), P3(Fk, L, gT + 3.3, -deep), P3(Fk, kw, gT + 3.3, -deep), PRE_D, 0, V(0, -1, 0));
      slab(Fk, 0.15, kw - 0.15, gT - 0.8, gT + 3.0, 0.55, 0xc9d2d2, { surf: 0 });             // kiosk box
      slab(Fk, 0.6, kw - 0.6, gT + 1.35, gT + 2.6, 0.58, GLASS, { surf: SURF.glass });
      for (let k = 0; k <= 4; k++) slab(Fk, 0.6 + k * (kw - 1.25) / 4, 0.66 + k * (kw - 1.25) / 4, gT + 1.35, gT + 2.6, 0.62, STEEL, { surf: 0 });
      slab(Fk, 0.3, kw - 0.3, gT + 2.75, gT + 2.95, 1.1, 0x7a2f2c, { surf: 0 });        // awning
      slab(Fk, 0.6, kw - 0.6, gT + 0.2, gT + 1.25, 0.58, 0xe8e2d4, { surf: 0 });
      text(Fk, 'KIOSK', kw / 2, gT + 0.38, 0.7, 0x1e1c1e, 0.62);
      slab(Fk, 0, L, gT + 3.3, gT + 4.55, 0.3, PRE);
      colliders.push([Fk.at(0.1, 0.65), Fk.at(kw - 0.1, 0.65), Fk.at(kw - 0.1, -0.2), Fk.at(0.1, -0.2)]);

      const Fw = frame(THEATRE[9], THEATRE[10]);                    // name band wall (faces west)
      text(Fw, 'PHYSICS SOUTH BUILDING', Fw.L / 2, gT + 4.1, 0.22, 0x5d4f38, 0.29);
      text(Fw, 'LABY THEATRE', Fw.L / 2, gT + 3.77, 0.22, 0x5d4f38, 0.29);
      text(Fw, 'HERCUS THEATRE', Fw.L / 2, gT + 3.45, 0.22, 0x5d4f38, 0.29);
      // banner billboard high on the brick
      slab(Fw, 0.2, Fw.L - 0.2, gT + 5.3, gT + 8.1, 0.12, 0xd9dde0, { surf: 0 });
      slab(Fw, 0.6, 2.6, gT + 5.3, gT + 7.4, 0.16, 0x8c5a48, { surf: 0 });
      for (let k = 0; k < 3; k++) slab(Fw, 3.4, Fw.L - 0.8 - k * 0.6, gT + 7.1 - k * 0.5, gT + 7.35 - k * 0.5, 0.16, 0x2c4a78, { surf: 0 });

      // parapet ramps up toward the south, following the rake of the theatre seats
      const Fr = frame(THEATRE[10], THEATRE[0]);
      for (const [F, h0, h1] of [[Fr, 1.0, 0], [Fw, 1.5, 1.0]]) {
        kit.quad(P3(F, 0, HT, 0.03), P3(F, F.L, HT, 0.03), P3(F, F.L, HT + h1, 0.03), P3(F, 0, HT + h0, 0.03), BRICK_W, SURF.brick, V(F.nx, 0, F.nz));
        kit.quad(P3(F, 0, HT + h0, 0.03), P3(F, F.L, HT + h1, 0.03), P3(F, F.L, HT, -0.5), P3(F, 0, HT, -0.5), PRE_D, 0, V(-F.nx, 1, -F.nz));
      }

      // the stair balustrade climbing to the band (north end of the west face)
      const Fs = frame(THEATRE[10], THEATRE[0]);
      const lo = gT + 0.2, hi = gT + 3.3;
      const quad = [P3(Fs, 0, hi, 0.45), P3(Fs, Fs.L, lo, 0.45), P3(Fs, Fs.L, lo + 1.25, 0.45), P3(Fs, 0, hi + 1.25, 0.45)];
      kit.quad(...quad, PRE, SURF.stone, V(Fs.nx, 0, Fs.nz));
      kit.quad(quad[3], quad[2], P3(Fs, Fs.L, lo + 1.25, 0), P3(Fs, 0, hi + 1.25, 0), PRE, 0, V(0, 1, 0));
      kit.quad(quad[0], quad[1], P3(Fs, Fs.L, lo, 0), P3(Fs, 0, hi, 0), PRE_D, 0, V(0, -1, 0));
      slab(Fs, Fs.L * 0.45, Fs.L * 0.8, gT + 0.5, gT + 1.6, 0.06, STEEL, { surf: 0 });   // plant louvre
    }
    // lab block
    const LT = g0 + 9.6;
    for (let i = 0; i < LABS.length; i++) {
      const p = LABS[i], q = LABS[(i + 1) % LABS.length], F = frame(p, q);
      const n = Math.max(1, Math.round(F.L / 3.4)), w = F.L / n, ops = [];
      if (F.L > 5) for (let k = 0; k < 3; k++) for (let j = 0; j < n; j++) ops.push({ u: j * w + 0.6, w: w - 1.2, sill: g0 - base + 1.0 + k * 3.0, h: 1.5 });
      wall(p, q, base, LT, BRICK_W, ops);
    }
    coping(LABS, LT, 0.4, PRE_D);
    roofDeck(LABS, LT, ROOF);
    kit.box(322, LT - 0.3, -170, 12, 0.9, 1.6, ROOF_L, { rot: -0.14 });
    kit.box(321.6, LT - 0.3, -173.3, 12, 0.9, 1.6, ROOF_L, { rot: -0.14 });

    // ---------- ground around the entrances ----------
    const solid = [N.r, S.r];
    /** Brick paving over a polygon, in ~1.6 m tiles that follow the terrain. */
    const pave = (ring, lift = 0.05, color = PAVE) => {
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), s = 2.4;
      for (let x = Math.min(...xs); x < Math.max(...xs); x += s) for (let z = Math.min(...zs); z < Math.max(...zs); z += s) {
        const cx = x + s / 2, cz = z + s / 2;
        if (!insideRing(cx, cz, ring) || solid.some((r) => insideRing(cx, cz, r))) continue;
        const c = [[x, z], [x + s, z], [x + s, z + s], [x, z + s]].map(([px, pz]) => V(px, ground(px, pz) + lift, pz));
        kit.quad(...c, (Math.round(x / s) + Math.round(z / s)) % 2 ? color : color - 0x060606, SURF.stone, V(0, 1, 0));
      }
    };
    // theatre forecourt by the kiosk
    pave([[268, -194], [284, -195], [283, -176], [292, -165], [300, -161], [292, -158], [278, -163], [268, -176]]);
    // Tin Alley entrance court
    pave([[321.6, -226], [337.5, -222.5], [337.5, -216], [321.4, -218]], 0.07);

    // raised bed of strappy grasses in front of the theatres: thin open blades, three to a clump
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996, r = Math.sqrt(i / 40), x = 274.5 + Math.cos(a) * r * 4.2, z = -188 + Math.sin(a) * r * 3.4;
      for (let k = 0; k < 3; k++) {
        const bx = x + Math.cos(a + k * 2.1) * 0.22, bz = z + Math.sin(a + k * 2.1) * 0.22;
        kit.cylinder(bx, ground(bx, bz) - 0.05, bz, 0.11, 0.55 + ((i + k) % 3) * 0.17, [0x7d8556, 0x8d8f5a, 0x6f7a4c][i % 3],
          { seg: 3, rTop: 0.005, open: true, rot: a + k });
      }
    }
    // bike hoops by the brick wall, hydrant
    const hoop = (x, z, rot) => {
      const g = ground(x, z), c = Math.cos(rot) * 0.3, s = -Math.sin(rot) * 0.3;
      kit.beam([x - c, g, z - s], [x - c, g + 0.85, z - s], 0.06, STEEL); kit.beam([x + c, g, z + s], [x + c, g + 0.85, z + s], 0.06, STEEL);
      kit.beam([x - c, g + 0.85, z - s], [x + c, g + 0.85, z + s], 0.06, STEEL);
    };
    const Fn = frame(THEATRE[9], THEATRE[10]);
    for (let k = 0; k < 5; k++) { const [x, z] = Fn.at(1 + k * 1.4, 1.1); hoop(x, z, Fn.rot + Math.PI / 2); }
    kit.cylinder(277.5, ground(277.5, -181), -181, 0.14, 0.75, 0xe6e2d8, { seg: 8 });
    kit.dome(277.5, ground(277.5, -181) + 0.75, -181, 0.18, 0xb3352c, { seg: 8 });
    // kiosk seating: umbrellas, tables, benches
    for (const [x, z] of [[280.5, -169.5], [285, -165]]) {
      const g = ground(x, z);
      kit.cylinder(x, g, z, 0.05, 2.4, STEEL, { seg: 6 });
      kit.cone(x, g + 2.1, z, 1.6, 0.55, 0x3a2a2a, { seg: 8 });
      kit.cylinder(x, g + 0.72, z, 0.5, 0.06, 0x6b442b, { seg: 10 });
      for (const s of [-1, 1]) {
        kit.box(x + s * 1.0, g + 0.4, z, 0.45, 0.08, 1.4, P.timber);
        for (const t of [-0.55, 0.55]) kit.box(x + s * 1.0, g, z + t, 0.4, 0.4, 0.08, P.timber);
      }
    }
    // parked bikes by the Tin Alley door
    const bike = (x, z, rot, col) => {
      const g = ground(x, z), c = Math.cos(rot), s = -Math.sin(rot);
      const Q = (u, y) => [x + c * u, g + y, z + s * u];
      for (const u of [-0.55, 0.55]) kit.add(new THREE.TorusGeometry(0.33, 0.028, 3, 9), 0x222022, 0,
        new THREE.Matrix4().makeRotationY(rot).setPosition(...Q(u, 0.36)));
      for (const [a, d] of [[[-0.55, 0.36], [-0.15, 0.75]], [[-0.15, 0.75], [0.4, 0.75]], [[0.4, 0.75], [0.05, 0.34]], [[0.05, 0.34], [-0.55, 0.36]],
        [[-0.2, 0.92], [0.05, 0.34]], [[0.55, 0.36], [0.38, 0.95]]]) kit.beam(Q(...a), Q(...d), 0.04, col);
    };
    for (let k = 0; k < 4; k++) bike(325.6 + k * 0.75, -219.4 - k * 0.1, Math.PI / 2 - 0.13, [0x2f5d8a, 0x9a2f28, 0x2e2a2b][k % 3]);
    // west lawn: parked bikes at the mapped stands
    for (let k = 0; k < 5; k++) bike(278.2 + k * 0.1, -211 + k * 1.6, -0.1, [0x2f5d8a, 0x9a2f28, 0x2e2a2b, 0x4c7a46][k % 4]);

    const around = (x, z, r = 1.5) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
    return { colliders, clear: [around(321.1, -226.9), around(330.1, -225.4)] };
  },
};
