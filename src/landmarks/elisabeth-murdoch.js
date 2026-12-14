// Elisabeth Murdoch Building (OSM r6497755): the 1885 medical school (Reed & Barnes), second storey 1908.
// Gothic Revival: the two-storey front range faces west (three entrance arches, three gables, pierced parapet,
// pinnacles, steep slate roof); buttressed bluestone wing with a spired turret to the south; brick wings to the
// north and east round a courtyard.
// Local frame: u = metres north along the west front from its south corner, d = metres east (into the building).
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const C = {
  stone: 0xa88a64, dress: 0xdabf8e, plinth: 0x565258, wing: 0x84756a, wingDress: 0xab9878,
  brick: 0x8c5540, frame: 0x7d3a2e, dark: 0x332c2b, shade: 0x6e6050, iron: 0x9a4a38, step: 0x716d70,
};

export default {
  id: 'elisabeth-murdoch', name: 'Elisabeth Murdoch Building',
  replaces: ['r6497755'],
  build({ kit, ground, b }) {
    const bd = b('r6497755');
    const base = bd.y0 - 0.6, ring = bd.r, hole = bd.holes[0];
    const O = ring[1], N = ring[2];
    const L = Math.hypot(N[0] - O[0], N[1] - O[1]);
    const a = [(N[0] - O[0]) / L, (N[1] - O[1]) / L], w = [-a[1], a[0]];
    const Q = (u, d) => [O[0] + a[0] * u + w[0] * d, O[1] + a[1] * u + w[1] * d];
    const V = (u, d, y) => { const [x, z] = Q(u, d); return new THREE.Vector3(x, Y + y, z); };
    // Datum: the ground at the west front. The site falls about 1.5 m to the east, so bd.y (the median) would bury it.
    const Y = Math.max(bd.y, ground(...Q(L / 2, -0.6)));
    const loc = ([x, z]) => [(x - O[0]) * a[0] + (z - O[1]) * a[1], (x - O[0]) * w[0] + (z - O[1]) * w[1]];
    const W = new THREE.Vector3(-w[0], 0, -w[1]), E = W.clone().negate();
    const Nn = new THREE.Vector3(a[0], 0, a[1]), S = Nn.clone().negate(), UP = new THREE.Vector3(0, 1, 0);
    const xyz = (v) => [v.x, v.y, v.z];

    const box = (u0, u1, d0, d1, y0, y1, colour, surf = SURF.stone) => {
      const r = [Q(u0, d0), Q(u1, d0), Q(u1, d1), Q(u0, d1)];
      kit.prism(r, y0 === 0 ? base : Y + y0, Y + y1, colour, { surf });
    };
    // Wall A->B (faces outward when walking the footprint). openings: {c: distance from A to centre, w, sill, h}.
    const wall = (A, B, y1, colour, openings = [], o = {}) =>
      kit.wall(A, B, base, Y + y1, colour, {
        depth: 0.3, trim: C.dress, mullion: C.frame, ...o,
        openings: openings.map((h) => ({ ...h, u: h.c - h.w / 2, sill: Y + h.sill - base })),
      });

    // A face of the building as a 2D drawing plane: s along, y up, out = metres proud of it.
    const plane = (pt, n) => (s, y, out = 0) => pt(s, y).addScaledVector(n, out);
    const front = plane((s, y) => V(s, 0, y), W);                        // s = u
    const quad2 = (f, n, s0, s1, y0, y1, colour, out = 0.03, surf = SURF.stone) =>
      kit.quad(f(s0, y0, out), f(s1, y0, out), f(s1, y1, out), f(s0, y1, out), colour, surf, n);
    const disc = (f, n, s, y, r, colour, out, seg = 8) => {
      for (let i = 0; i < seg; i++) {
        const p = (k) => f(s + Math.cos(k / seg * Math.PI * 2) * r, y + Math.sin(k / seg * Math.PI * 2) * r, out);
        kit.tri(f(s, y, out), p(i), p(i + 1), colour, SURF.plain, n);
      }
    };
    // Points of a pointed (or round) arch head from the right springing over the crown to the left.
    const curve = (c, hw, spring, rise, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
      const e = 1 - 2 * i / n;
      return [c + e * hw, spring + rise * Math.sqrt(Math.max(0, 4 - (1 + Math.abs(e)) ** 2)) / Math.sqrt(3)];
    });
    // Raised stone moulding: a band of width t hugging the outside of the arch head.
    const hood = (f, n, c, hw, sill, h, t, colour, out = 0.07, jambs = true) => {
      const hh = hw, rise = Math.min(hh * 1.6, h * 0.7), spring = sill + h - rise;
      const inner = curve(c, hh, spring, rise), outer = curve(c, hh + t, spring, rise + t * 1.15);
      for (let i = 0; i < inner.length - 1; i++)
        kit.quad(f(...inner[i], out), f(...inner[i + 1], out), f(...outer[i + 1], out), f(...outer[i], out), colour, SURF.stone, n);
      if (jambs) for (const sgn of [-1, 1]) quad2(f, n, c + sgn * hw, c + sgn * (hw + t), sill - 0.1, spring, colour, out);
    };
    // Tudor-square window dressing: cream frame round a rectangular opening.
    const surround = (f, n, c, wd, sill, h, t = 0.18) => {
      quad2(f, n, c - wd / 2 - t, c - wd / 2, sill, sill + h, C.dress);
      quad2(f, n, c + wd / 2, c + wd / 2 + t, sill, sill + h, C.dress);
      quad2(f, n, c - wd / 2 - t, c + wd / 2 + t, sill + h, sill + h + t * 1.3, C.dress, 0.05);
      quad2(f, n, c - wd / 2 - t, c + wd / 2 + t, sill - t, sill, C.dress, 0.08);
    };
    const rect = (c, wd, sill, h) => ({ c, w: wd, sill, h });
    const lancet = (c, wd, sill, h) => ({ c, w: wd, sill, h, arch: 'pointed' });

    // ================= west front =================
    const ends = [3.1, 4.9, 27.1, 28.9];
    const slim = [9.3, 22.7];
    const lancets = [9.3, 11.7, 15.15, 16.85, 20.3, 22.7];
    const arches = [{ c: 11.7, w: 2.3, h: 4.7 }, { c: 16, w: 3.5, h: 6.0 }, { c: 20.3, w: 2.3, h: 4.7 }];
    const upperSill = (u) => (Math.abs(u - 16) < 2 ? 6.7 : 6.0);
    const fo = [
      ...ends.flatMap((u) => [rect(u, 1.25, 1.1, 2.9), rect(u, 1.25, 6.0, 3.7)]),
      ...slim.map((u) => rect(u, 0.95, 1.1, 2.9)),
      ...lancets.map((u) => lancet(u, 0.9, upperSill(u), Math.abs(u - 16) < 2 ? 3.3 : 3.8)),
    ];
    // The entrance arches are cut in their own pass (open, deeper reveals), so the wall is split at u = 10.4 / 21.6.
    const span = (u0, u1, list, o) => wall(Q(u0, 0), Q(u1, 0), 10.8, C.stone,
      list.filter((h) => h.c > u0 && h.c < u1).map((h) => ({ ...h, c: h.c - u0 })), o);
    span(0, 10.4, fo);
    span(21.6, L, fo);
    // Middle: ground arches below y = 6.3, lancets above.
    wall(Q(10.4, 0), Q(21.6, 0), 6.35, C.stone, arches.map((o) => ({ ...o, c: o.c - 10.4, sill: 0, arch: 'pointed' })),
      { glass: null, depth: 0.7 });
    kit.wall(Q(10.4, 0), Q(21.6, 0), Y + 6.35, Y + 10.8, C.stone, {
      depth: 0.3, trim: C.dress, mullion: C.frame,
      openings: fo.filter((h) => h.arch && h.c > 10.4 && h.c < 21.6).map((h) => ({ ...h, u: h.c - 10.4 - h.w / 2, sill: h.sill - 6.35 })),
    });

    for (const u of lancets) {
      const sill = upperSill(u), h = Math.abs(u - 16) < 2 ? 3.3 : 3.8;
      hood(front, W, u, 0.45, sill, h, 0.24, C.dress);
      quad2(front, W, u - 0.7, u + 0.7, sill - 0.2, sill, C.dress, 0.1);
      disc(front, W, u, sill + h - 0.62, 0.17, C.dress, -0.24);
    }
    for (const u of slim) surround(front, W, u, 0.95, 1.1, 2.9);
    for (const c of [4, 28]) {                                           // the broad stone panels of the end bays
      for (const [sill, h] of [[1.1, 2.9], [6.0, 3.7]]) {
        surround(front, W, c, 3.05, sill, h, 0.28);
        quad2(front, W, c - 0.27, c + 0.27, sill, sill + h, C.dress);
      }
      quad2(front, W, c - 1.8, c + 1.8, 4.35, 5.8, C.dress, 0.02);
      for (const du of [-0.9, 0.9]) { disc(front, W, c + du, 5.05, 0.34, C.stone, 0.05); disc(front, W, c + du, 5.05, 0.2, C.shade, 0.08); }
    }
    for (const o of arches) {
      const hw = o.w / 2;
      hood(front, W, o.c, hw, 0, o.h, 0.32, C.dress, 0.06);
      hood(front, W, o.c, hw + 0.32, 0, o.h + 0.37, 0.14, C.shade, 0.12, false);
      for (const sgn of [-1, 1]) {                                        // nook shafts and capitals
        const [x, z] = Q(o.c + sgn * (hw - 0.14), 0.28), spring = o.h - Math.min(hw * 1.6, o.h * 0.7);
        kit.cylinder(x, base, z, 0.13, Y + spring - base, C.dress, { seg: 6, surf: SURF.stone });
        kit.box(x, Y + spring - 0.12, z, 0.36, 0.24, 0.36, C.dress, { surf: SURF.stone });
      }
    }
    // Porch behind the arches, with the split stair in its red iron balustrade.
    quad2(plane((s, y) => V(s, 3.2, y), W), W, 10.4, 21.6, -0.2, 6.35, C.shade, 0);
    for (const [u, n] of [[10.4, Nn], [21.6, S]]) kit.quad(V(u, 0.3, -0.2), V(u, 3.2, -0.2), V(u, 3.2, 6.35), V(u, 0.3, 6.35), C.shade, SURF.stone, n);
    kit.quad(V(10.4, 0.3, 6.35), V(21.6, 0.3, 6.35), V(21.6, 3.2, 6.35), V(10.4, 3.2, 6.35), C.shade, 0, UP.clone().negate());
    for (let i = 0; i < 8; i++) box(15.05, 16.95, 0.75 + i * 0.27, 3.2, 0, 0.19 * (i + 1), C.step, SURF.plain);
    for (const u of [14.98, 17.02]) {
      box(u - 0.09, u + 0.09, 0.66, 0.84, 0, 1.35, C.iron, SURF.plain);
      kit.beam(xyz(V(u, 0.75, 1.2)), xyz(V(u, 2.9, 2.7)), 0.09, C.iron);
      for (let i = 1; i < 7; i++) kit.beam(xyz(V(u, 0.75 + i * 0.3, i * 0.19)), xyz(V(u, 0.75 + i * 0.3, 1.2 + i * 0.21)), 0.05, C.iron);
    }
    const back = plane((s, y) => V(s, 3.2, y), W);
    disc(back, W, 16, 3.6, 0.01, C.dark, 0.01);
    quad2(back, W, 15.45, 16.55, 1.52, 3.7, C.frame, 0.02, SURF.plain);
    quad2(back, W, 15.57, 16.43, 1.6, 3.6, P.glass, 0.04, SURF.glass);
    hood(back, W, 16, 0.6, 1.5, 3.4, 0.22, C.dress, 0.05);
    for (const c of [11.7, 20.3]) { quad2(back, W, c - 0.6, c + 0.6, 0, 2.6, C.dark, 0.02, SURF.plain); hood(back, W, c, 0.6, 0, 3.3, 0.18, C.dress, 0.04); }
    // lettering beside the central arch: two lines of small dark blocks
    for (const [y, u0, n] of [[5.55, 12.35, 9], [5.22, 12.75, 6]])
      for (let i = 0; i < n; i++) quad2(front, W, u0 + i * 0.2, u0 + i * 0.2 + 0.14, y, y + 0.2, C.dark, 0.04, SURF.plain);

    // Buttresses with bluestone weatherings.
    const buttress = (f, n, s, top = 4.3, wd = 0.56, proud = 0.62, colour = C.stone) => {
      const at = (ds, y, out) => f(s + ds, y, out), h = wd / 2;
      const y0 = base - Y;
      kit.quad(at(-h, y0, proud), at(h, y0, proud), at(h, top, proud), at(-h, top, proud), colour, SURF.stone, n);
      for (const sgn of [-1, 1]) {
        const side = at(sgn, 0, 0).sub(at(0, 0, 0));
        kit.quad(at(sgn * h, y0, 0), at(sgn * h, y0, proud), at(sgn * h, top, proud), at(sgn * h, top, 0), colour, SURF.stone, side);
        kit.tri(at(sgn * h, top, 0), at(sgn * h, top, proud), at(sgn * h, top + 0.95, 0), C.plinth, SURF.stone, side);
      }
      kit.quad(at(-h - 0.04, top, proud + 0.05), at(h + 0.04, top, proud + 0.05), at(h + 0.04, top + 0.98, 0), at(-h - 0.04, top + 0.98, 0),
        C.plinth, SURF.plain, n.clone().add(UP));
      kit.quad(at(-h - 0.05, y0, proud + 0.07), at(h + 0.05, y0, proud + 0.07), at(h + 0.05, 0.6, proud + 0.07), at(-h - 0.05, 0.6, proud + 0.07), C.plinth, SURF.stone, n);
    };
    for (const u of [0.35, 7.9, 10.25, 13.6, 18.4, 21.75, 24.1, 31.7]) buttress(front, W, u);
    for (const [u0, u1] of [[0.65, 7.6], [8.2, 9.95], [22.05, 23.8], [24.4, 31.4]]) quad2(front, W, u0, u1, -0.2, 0.55, C.plinth, 0.06);

    // Cornice, pierced parapet, gables, pinnacles.
    box(-0.12, L + 0.12, -0.16, 0.1, 10.55, 10.85, C.plinth);
    const gables = [{ c: 4, hw: 3.75, top: 17.6 }, { c: 16, hw: 3.1, top: 17.0 }, { c: 28.05, hw: 3.75, top: 17.6 }];
    for (const [u0, u1] of [[7.75, 12.9], [19.1, 24.3]]) {
      box(u0, u1, -0.04, 0.3, 10.85, 11.85, C.dress);
      box(u0, u1, -0.1, 0.34, 11.85, 12.02, C.dress);
      for (let u = u0 + 0.62; u < u1 - 0.4; u += 0.66) disc(front, W, u, 11.35, 0.23, C.dark, 0.07);
    }
    const gable = (f, n, { c, hw, top }, inward) => {
      const inner = (s, y) => f(s, y, -0.4);
      kit.tri(f(c - hw, 10.85, 0), f(c + hw, 10.85, 0), f(c, top, 0), C.stone, SURF.stone, n);
      kit.tri(inner(c - hw, 10.85), inner(c + hw, 10.85), inner(c, top), C.stone, SURF.stone, inward);
      for (const sgn of [-1, 1]) {
        kit.beam(xyz(f(c + sgn * (hw + 0.05), 10.9, -0.18)), xyz(f(c, top + 0.1, -0.18)), 0.34, C.dress, { surf: SURF.stone });
      }
      const [x, y, z] = xyz(f(c, top, -0.18));
      kit.box(x, y, z, 0.14, 0.95, 0.14, C.dress);
      kit.box(x, y + 0.6, z, 0.46, 0.14, 0.14, C.dress);
    };
    for (const g of gables) gable(front, W, g, E);
    for (const g of [gables[0], gables[2]]) {                            // round louvres in the end gables
      disc(front, W, g.c, 13.6, 0.85, C.dress, 0.04, 12);
      disc(front, W, g.c, 13.6, 0.6, C.dark, 0.07, 12);
      for (const dy of [-0.3, 0, 0.3]) quad2(front, W, g.c - 0.5, g.c + 0.5, 13.56 + dy, 13.66 + dy, C.dress, 0.1);
      quad2(front, W, g.c - 0.07, g.c + 0.07, 15.3, 16.1, C.dark, 0.04);
    }
    for (const du of [-0.95, 0, 0.95]) {                                 // three little lancets, centre gable
      const o = [[16 + du - 0.28, 12.0], [16 + du + 0.28, 12.0], ...curve(16 + du, 0.28, 12.7, 0.42, 6)];
      for (let i = 1; i < o.length - 1; i++) kit.tri(front(...o[0], 0.05), front(...o[i], 0.05), front(...o[i + 1], 0.05), C.dark, 0, W);
      hood(front, W, 16 + du, 0.28, 12.0, 1.12, 0.16, C.dress, 0.08);
    }
    quad2(front, W, 14.4, 17.6, 11.7, 11.95, C.plinth, 0.1);
    disc(front, W, 16, 14.75, 0.45, C.dress, 0.04);
    disc(front, W, 16, 14.75, 0.27, C.dark, 0.07);
    const pinnacle = (u, d) => {
      const [x, z] = Q(u, d);
      box(u - 0.25, u + 0.25, d - 0.25, d + 0.25, 10.3, 12.5, C.dress);
      box(u - 0.32, u + 0.32, d - 0.32, d + 0.32, 12.5, 12.68, C.dress);
      kit.cone(x, Y + 12.68, z, 0.29, 1.55, C.dress, { seg: 4, surf: SURF.stone });
      kit.box(x, Y + 14.1, z, 0.13, 0.36, 0.13, C.dress);
    };
    for (const u of [0.15, 7.85, 12.85, 19.15, 24.2, 31.85]) pinnacle(u, -0.02);

    // ================= roofs =================
    // Gabled roof over a local rectangle, ridge along 'u' or 'd'; gable ends filled with `fill` (null = leave open).
    const roof = (u0, u1, d0, d1, eave, ridge, axis, fill = null, fillSurf = SURF.brick) => {
      const um = (u0 + u1) / 2, dm = (d0 + d1) / 2, rise = ridge - eave;
      if (axis === 'u') {
        for (const [d, n] of [[d0, W], [d1, E]])
          kit.quad(V(u0, d, eave), V(u1, d, eave), V(u1, dm, ridge), V(u0, dm, ridge), P.slate, SURF.slate,
            n.clone().multiplyScalar(rise).setY((d1 - d0) / 2));
        if (fill) for (const [u, n] of [[u0, S], [u1, Nn]]) kit.tri(V(u, d0, eave), V(u, d1, eave), V(u, dm, ridge), fill, fillSurf, n);
      } else {
        for (const [u, n] of [[u0, S], [u1, Nn]])
          kit.quad(V(u, d0, eave), V(u, d1, eave), V(um, d1, ridge), V(um, d0, ridge), P.slate, SURF.slate,
            n.clone().multiplyScalar(rise).setY((u1 - u0) / 2));
        if (fill) for (const [d, n] of [[d0, W], [d1, E]]) kit.tri(V(u0, d, eave), V(u1, d, eave), V(um, d, ridge), fill, fillSurf, n);
      }
      kit.beam(xyz(axis === 'u' ? V(u0, dm, ridge + 0.05) : V(um, d0, ridge + 0.05)),
        xyz(axis === 'u' ? V(u1, dm, ridge + 0.05) : V(um, d1, ridge + 0.05)), 0.2, P.lead);
    };
    { // front range: hipped main roof with cross gables running back from each front gable
      const [A, B, Cc, D] = [V(0.3, 0.35, 11), V(31.8, 0.35, 11), V(31.8, 13.8, 11), V(0.3, 13.8, 11)];
      const R0 = V(4.6, 7.1, 16.6), R1 = V(27.5, 7.1, 16.6);
      kit.quad(A, B, R1, R0, P.slate, SURF.slate, W.clone().add(UP));
      kit.quad(D, Cc, R1, R0, P.slate, SURF.slate, E.clone().add(UP));
      kit.tri(A, D, R0, P.slate, SURF.slate, S.clone().add(UP));
      kit.tri(B, Cc, R1, P.slate, SURF.slate, Nn.clone().add(UP));
      kit.beam(xyz(R0), xyz(R1), 0.22, P.lead);
      for (const { c, hw, top } of gables) roof(c - hw + 0.1, c + hw - 0.1, 0.4, 7.1, 11, top - 0.3, 'd');
      kit.flat([Q(0, 13.8), Q(L, 13.8), Q(L, 18.6), Q(0, 18.6)], Y + 10.8, P.lead);
      for (const [u, d] of [[9.5, 9.5], [30.5, 11]]) {
        box(u - 0.55, u + 0.55, d - 0.4, d + 0.4, 12, 17.9, C.stone);
        box(u - 0.68, u + 0.68, d - 0.52, d + 0.52, 17.9, 18.25, C.dress);
      }
    }

    // ================= sides of the front range =================
    const P0 = ring.map(loc);
    const edge = (i) => [ring[i], ring[(i + 1) % ring.length]];
    for (const [i, n, at] of [[0, S, 0], [2, Nn, L]]) {
      const [A, B] = edge(i), len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const f = plane((d, y) => V(at, d, y), n), c = (d) => (i === 0 ? len - d : d);
      const ds = [2.6, 4.0, 5.4, 9.3, 10.7, 14.2, 15.6];
      wall(A, B, 10.8, C.stone, ds.flatMap((d) => [rect(c(d), 1.15, 1.1, 3.0), rect(c(d), 1.15, 5.8, 3.9)]));
      for (const [d0, d1] of [[1.75, 6.25], [8.45, 11.55], [13.35, 16.45]]) {
        for (const [y0, y1] of [[0.85, 1.1], [4.1, 4.4], [5.55, 5.8], [9.7, 10.05]]) quad2(f, n, d0, d1, y0, y1, C.dress, 0.05);
        for (const d of [d0, d1]) for (const [y0, y1] of [[1.1, 4.1], [5.8, 9.7]]) quad2(f, n, d - 0.12, d + 0.12, y0, y1, C.dress);
      }
      for (const d of [0.35, 7.6, 12.45, len - 0.4]) buttress(f, n, d);
      box(i === 0 ? -0.1 : L - 0.16, i === 0 ? 0.16 : L + 0.1, 0, len, 10.55, 10.85, C.plinth);
      box(i === 0 ? -0.04 : L - 0.3, i === 0 ? 0.3 : L + 0.04, 7.8, len, 10.85, 11.9, C.dress);
      for (let d = 8.5; d < len - 0.5; d += 0.66) disc(f, n, d, 11.35, 0.23, C.dark, 0.05);
      gable(f, n, { c: 4, hw: 3.75, top: 17.0 }, n.clone().negate());
      disc(f, n, 4, 13.3, 0.75, C.dress, 0.04);
      disc(f, n, 4, 13.3, 0.52, C.dark, 0.07);
      roof(at === 0 ? 0.35 : L - 5.5, at === 0 ? 5.5 : L - 0.35, 0.4, 7.6, 11, 16.7, 'u');
      for (const d of [7.9, 13, len - 0.2]) pinnacle(at === 0 ? 0.05 : L - 0.05, d);
    }
    // Rear of the front range where it rises above the wings and faces the courtyard.
    wall(Q(L, 18.6), Q(0, 18.6), 10.8, C.stone);

    // ================= wings =================
    // Even bays of two-storey windows along a footprint edge (or any wall A->B).
    const range = (A, B, H, colour, { surf = SURF.brick, bay = 3.3, arch = 'flat', trim = C.dress, sills = [[1.2, 2.6], [5.2, 2.6]] } = {}) => {
      const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const n = Math.floor((len - 0.6) / bay), step = len / (n || 1);
      const cs = Array.from({ length: n }, (_, i) => (i + 0.5) * step);
      wall(A, B, H, colour, cs.flatMap((c) => sills.map(([sill, h]) => ({ c, w: 1.15, sill, h, arch }))), { surf, trim });
      return { n, step, len };
    };
    const faceOf = (A, B) => {
      const dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz), n = new THREE.Vector3(dz / l, 0, -dx / l);
      return [plane((s, y) => new THREE.Vector3(A[0] + dx * s / l, Y + y, A[1] + dz * s / l), n), n, l];
    };
    const coping = (A, B, y, colour) => {
      const [f, n, l] = faceOf(A, B);
      quad2(f, n, 0, l, y - 0.3, y, colour, 0.08);
      kit.quad(f(0, y, 0.08), f(l, y, 0.08), f(l, y, -0.15), f(0, y, -0.15), colour, SURF.stone, UP);
    };

    // South wing (the 1885 museum): dark stone, pointed windows, close-set buttresses.
    {
      const [A, B] = edge(15);
      const info = range(A, B, 8.6, C.wing, { surf: SURF.stone, bay: 3.2, arch: 'pointed', trim: C.wingDress, sills: [[1.1, 2.2], [4.9, 2.8]] });
      const [f, n, l] = faceOf(A, B);
      for (let i = 0; i <= info.n; i++) buttress(f, n, Math.min(Math.max(i * info.step, 0.3), l - 0.3), 6.2, 0.6, 0.7, C.wing);
      quad2(f, n, 0, l, -0.2, 0.55, C.plinth, 0.04);
      coping(A, B, 8.6, C.wingDress);
      range(...edge(16), 8.6, C.wing, { surf: SURF.stone, arch: 'pointed', trim: C.wingDress });
      for (const i of [14, 13, 12, 11]) wall(...edge(i), 8.6, C.wing);
      roof(-2.6, 10.3, 18.7, 51.8, 8.5, 14.0, 'd', C.wing, SURF.stone);
      // the turret with its slate spire
      const [x, z] = Q(-2.75, 24.6);
      kit.cylinder(x, base, z, 1.05, Y + 12.2 - base, C.wing, { seg: 8, surf: SURF.stone });
      kit.cylinder(x, base, z, 1.18, Y + 0.6 - base, C.plinth, { seg: 8, surf: SURF.stone });
      for (const y of [8.6, 12.0]) kit.cylinder(x, Y + y, z, 1.2, 0.3, C.wingDress, { seg: 8, surf: SURF.stone });
      for (let i = 0; i < 8; i++) {
        const t = (i + 0.5) * Math.PI / 4, r = 1.0;
        kit.box(x + Math.sin(t) * r, Y + 9.5, z + Math.cos(t) * r, 0.24, 1.9, 0.1, C.dark, { rot: t });
      }
      kit.cone(x, Y + 12.3, z, 1.25, 4.6, P.slate, { seg: 8, surf: SURF.slate });
      kit.box(x, Y + 16.7, z, 0.12, 0.9, 0.12, P.lead);
    }
    // North wing and east range: red-brown brick.
    range(...edge(3), 9.4, C.brick);
    {
      const [A, B] = edge(4);
      const info = range(A, B, 9.4, C.brick, { bay: 3.4 });
      const [f, n] = faceOf(A, B);
      for (let i = 1; i < info.n; i++) buttress(f, n, i * info.step, 5.5, 0.5, 0.4, C.brick);
      coping(A, B, 9.4, C.dress);
      roof(22.2, 35.8, 18.0, 51.3, 9.3, 14.3, 'd', C.brick);
    }
    range(...edge(5), 9.4, C.brick);
    for (const i of [6, 7, 9, 10]) wall(...edge(i), 9.4, C.brick, [], { surf: SURF.brick });
    range(...edge(8), 9.4, C.brick);
    for (const i of [5, 8]) coping(...edge(i), 9.4, C.dress);
    roof(-0.9, 22.5, 40.3, 51.9, 9.3, 13.6, 'u', C.brick);
    for (const u of [4.5, 13, 20]) {
      box(u - 0.45, u + 0.45, 45.6, 46.6, 11.5, 15.4, 0x9c4b32, SURF.brick);
      box(u - 0.57, u + 0.57, 45.48, 46.72, 15.4, 15.75, C.dress);
    }

    // ================= courtyard =================
    const cx = hole.reduce((s, p) => s + p[0], 0) / hole.length, cz = hole.reduce((s, p) => s + p[1], 0) / hole.length;
    for (let i = 0; i < hole.length; i++) {
      let A = hole[i], B = hole[(i + 1) % hole.length];
      if ((B[1] - A[1]) * (cx - A[0]) - (B[0] - A[0]) * (cz - A[1]) < 0) [A, B] = [B, A];
      const west = loc(A)[1] < 20 && loc(B)[1] < 20;
      range(A, B, west ? 10.8 : 9.3, west ? C.stone : C.brick, { surf: west ? SURF.stone : SURF.brick });
    }
    kit.flat(hole, Math.max(...hole.map((p) => ground(p[0], p[1]))) + 0.06, P.paving);

    return {
      colliders: [ring],
      clear: [ring, [Q(-1, -1.6), Q(L + 1, -1.6), Q(L + 1, 1), Q(-1, 1)],
        [Q(5, -15), Q(27, -15), Q(27, 0), Q(5, 0)]],                     // keep the entrance view open
    };
  },
};
