// Raymond Priestley Building (152), 1967-70: a tan-brick slab standing on splayed white concrete legs. Five segmental
// arches with timber-lined vaults let you walk through under it. North face (to the road): white projecting boxes under
// every window, a white first-floor walkway with a dark canopy, external stairs at both ends, and low white-edged kerb
// steps up to the forecourt. South face: tall window strips between brick piers. End walls are almost blank.
// Local frame: u runs east along the north face, v runs south; (0,0) at the north face's west end. y = height above
// the forecourt, which is 0.45 m above the road.
import { SURF } from '../kit.js';
import * as THREE from 'three';

const O = [105.04, -146.07], C = 0.9903, S = 0.1388, ROT = -Math.atan2(S, C);
const W = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];
const L = (x, z) => [(x - O[0]) * C + (z - O[1]) * S, -(x - O[0]) * S + (z - O[1]) * C];
const UW = -5, UE = 44.8, D = 14.45;                       // footprint
const BAY0 = 2.4, BAY = 7, NB = 5, BAY1 = BAY0 + NB * BAY; // the five arches
const RISE = 0.45, ROAD = -4.3;                            // forecourt height and road edge (v)
const BRICK = 0xbb8657, BRICK_D = 0xa57248, WHITE = 0xe4ded0, SHADE = 0xbdb7aa, FRAME = 0xd6d2c8, PANE = 0x3a434c;
const SPAN = 0x454a50, TIMBER = 0x8d5c38, TIMBER_D = 0x6e442b, DARK = 0x3d3735, PAVE = 0x8b8884, PINK = 0xb07766;

const clamp = (t) => Math.max(0, Math.min(1, t));
/** Height of the forecourt above the natural ground, in local coordinates. */
const lift = (u, v) => {
  const cu = u < UW ? clamp((u - UW + 2) / 2) : u > UE + 0.2 ? clamp((UE + 2.2 - u) / 2) : 1;
  // a smooth ramp under the drawn kerb steps, never above a tread, so the fine ground mesh cannot poke through them
  const cv = v <= D ? clamp((v - ROAD) / 1.5) : clamp((D + 3 - v) / 3);
  return RISE * cu * cv;
};

export default {
  id: 'raymond-priestley', name: 'Raymond Priestley Building',
  replaces: ['w22979215'],
  terrain({ ground }) {
    return [{
      ring: [W(UW - 2, ROAD), W(UE + 2.2, ROAD), W(UE + 2.2, D + 3), W(UW - 2, D + 3)],
      y: (x, z) => ground(x, z) + lift(...L(x, z)),
    }];
  },
  build({ kit, world, ground, b }) {
    const bd = b('w22979215');
    const Y = bd.y + RISE, base = bd.y0 - 0.8 - Y, TOP = bd.y + bd.h - Y;
    const g = world.baseGround || ground;                  // natural ground, without the forecourt
    const V3 = (u, v, y) => { const [x, z] = W(u, v); return new THREE.Vector3(x, Y + y, z); };
    const box = (u0, u1, v0, v1, y0, y1, col, surf = 0) => {
      const [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2);
      kit.box(x, Y + y0, z, u1 - u0, y1 - y0, v1 - v0, col, { rot: ROT, surf });
    };
    const N = (du, dv, dy) => new THREE.Vector3(du * C - dv * S, dy, du * S + dv * C);
    const quad = (pts, col, surf = 0, n = null) => kit.quad(...pts.map((p) => V3(...p)), col, surf, n && N(...n));
    const beam = (a, c, t, col) => kit.beam(V3(...a).toArray(), V3(...c).toArray(), t, col);
    const wall = (a, c, y0, y1, col, opt = {}) => kit.wall(W(...a), W(...c), Y + y0, Y + y1, col, { surf: SURF.brick, ...opt });

    // ---------------- the slab ----------------
    const Y0 = 5.2, PITCH = 2.72, FL = 3.0, F0 = 8.2, NF = 9;    // floors with windows: F0 + i * FL
    const ROOF = TOP - 0.55;
    const strips = [];
    for (let u = -2.9; u < UE - 1.4; u += PITCH) strips.push(u);

    // south face: full-height slots, dark spandrels and pale frames
    wall([UE, D], [UW, D], Y0, ROOF, BRICK, {
      depth: 0.28, glass: PANE, trim: BRICK_D,
      openings: strips.map((u) => ({ u: UE - u - 0.68, w: 1.36, sill: 0.45, h: ROOF - Y0 - 1.1 })),
    });
    for (const u of strips) {
      for (let y = 7.5; y < ROOF - 1.5; y += FL) {
        quad([[u - 0.68, D - 0.24, y], [u + 0.68, D - 0.24, y], [u + 0.68, D - 0.24, y + 0.95], [u - 0.68, D - 0.24, y + 0.95]], SPAN, 0, [0, 1, 0]);
        box(u - 0.7, u + 0.7, D - 0.26, D - 0.17, y + 0.95, y + 1.07, FRAME);
        box(u - 0.7, u + 0.7, D - 0.26, D - 0.17, y - 0.1, y + 0.02, FRAME);
      }
      beam([u, D - 0.2, 5.7], [u, D - 0.2, ROOF - 0.7], 0.08, FRAME);
      box(u + PITCH / 2 - 0.1, u + PITCH / 2 + 0.1, D, D + 0.14, Y0, ROOF, BRICK_D, SURF.brick);     // brick rib
    }

    // north face: a window and a white box on every floor of every bay
    const north = [];
    for (let i = 0; i < NF; i++) for (const u of strips) north.push({ u: u - UW - 0.75, w: 1.5, sill: F0 - Y0 + i * FL + 0.75, h: 1.75 });
    wall([UW, 0], [UE, 0], Y0, ROOF, BRICK, { openings: north, depth: 0.22, glass: PANE, trim: FRAME });
    for (let i = 0; i < NF; i++) for (const u of strips) {
      const y = F0 + i * FL;
      box(u - 0.86, u + 0.86, -0.5, 0.04, y + 0.05, y + 0.75, WHITE);
      beam([u + 0.18, -0.02, y + 0.75], [u + 0.18, -0.02, y + 2.5], 0.07, FRAME);
    }

    // end walls, each with one column of slot windows
    for (const [p0, p1, off] of [[[UE, 0], [UE, D], 6.2], [[UW, D], [UW, 0], 7.4]]) {
      const openings = [];
      for (let i = 0; i < NF; i++) openings.push({ u: off, w: 0.7, sill: F0 - Y0 + i * FL + 0.6, h: 1.5 });
      wall(p0, p1, Y0, ROOF, BRICK, { openings, depth: 0.2, glass: PANE, trim: FRAME });
    }

    // thin white roof edge, parapet and lift plant
    box(UW - 0.45, UE + 0.45, -0.65, D + 0.45, ROOF, ROOF + 0.35, WHITE);
    box(UW, UE, 0, D, ROOF + 0.35, TOP, BRICK_D, SURF.brick);
    box(8, 26, 3, 11.5, TOP, TOP + 2.4, 0xb9b2a4);
    box(30, 36, 4, 10, TOP, TOP + 1.5, 0x9b968d);

    // ---------------- ground floor: end cores ----------------
    for (const [u0, u1] of [[UW, BAY0], [BAY1, UE]]) {
      const door = u0 < 0 ? { u: u1 - u0 - 3.1, w: 1.5, sill: -base, h: 2.6 } : { u: 2, w: 1.5, sill: -base, h: 2.6 };
      wall([u1, D], [u0, D], base, Y0, BRICK, { openings: [door], glass: PANE, trim: FRAME, mullion: FRAME, depth: 0.25 });
      wall([u0, 0], [u1, 0], base, Y0, BRICK);
    }
    wall([UW, D], [UW, 0], base, Y0, BRICK, { openings: [{ u: 0.9, w: 1.1, sill: -base, h: 2.5 }], glass: DARK, depth: 0.2 });
    wall([UE, 0], [UE, D], base, Y0, BRICK);
    wall([BAY0, 0], [BAY0, D], base, Y0, BRICK_D);
    wall([BAY1, D], [BAY1, 0], base, Y0, BRICK_D);
    // glazed lobbies under the two outer arches
    for (const [u0, u1] of [[BAY0, BAY0 + BAY], [BAY1 - BAY, BAY1]]) {
      for (const [a, c] of [[[u0, 8.5], [u1, 8.5]], [[u1, 8.6], [u0, 8.6]]]) wall(a, c, base, 4.8, DARK, { surf: 0 });
      for (const v of [8.45, 8.65]) {
        for (let u = u0 + 0.9; u < u1; u += 1.3) box(u, u + 1.1, v - 0.02, v + 0.02, 0.15, 2.7, PANE, SURF.glass);
        box(u0, u1, v - 0.04, v + 0.04, 2.75, 3.05, FRAME);
      }
    }

    // ---------------- legs, arches and timber vaults ----------------
    const SPRING = 3.1, CROWN = 4.55, HEAD = 5.2;
    const arch = (t) => SPRING + (CROWN - SPRING) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
    const SEG = 10, inset = 0.45;                          // the arch opening starts this far inside each leg line
    for (let k = 0; k < NB; k++) {
      const a = BAY0 + k * BAY + inset, w = BAY - 2 * inset;
      for (let i = 0; i < SEG; i++) {
        const t0 = i / SEG, t1 = (i + 1) / SEG, u0 = a + w * t0, u1 = a + w * t1, y0 = arch(t0), y1 = arch(t1);
        for (const [v, n] of [[-0.06, -1], [D + 0.06, 1]]) quad([[u0, v, y0], [u1, v, y1], [u1, v, HEAD], [u0, v, HEAD]], WHITE, 0, [0, n, 0]);
        quad([[u0, -0.06, y0], [u1, -0.06, y1], [u1, D + 0.06, y1], [u0, D + 0.06, y0]], i % 2 ? TIMBER : TIMBER_D, 0, [0, 0, -1]);
      }
      box(a + w / 2 - 0.3, a + w / 2 + 0.3, 6.6, 7.8, CROWN - 0.12, CROWN - 0.02, 0xf2ead2, SURF.lamp);
    }
    const legs = [];
    for (let k = 0; k <= NB; k++) {
      const u = BAY0 + k * BAY, l = k === 0 ? 0 : 1, r = k === NB ? 0 : 1;
      box(u - (l ? inset : 0), u + (r ? inset : 0), -0.06, D + 0.06, SPRING, HEAD, WHITE);     // cross beam
      for (const [v0, v1] of [[-0.12, 0.6], [D - 0.6, D + 0.12]]) {
        const tl = l ? 0.95 : 0.1, tr = r ? 0.95 : 0.1, bl = l ? 0.36 : 0.1, br = r ? 0.36 : 0.1;
        const A = [u - tl, SPRING + 0.35], B = [u + tr, SPRING + 0.35], Cc = [u + br, -RISE], Dd = [u - bl, -RISE];
        for (const [v, n] of [[v0, -1], [v1, 1]]) quad([[A[0], v, A[1]], [B[0], v, B[1]], [Cc[0], v, Cc[1]], [Dd[0], v, Dd[1]]], WHITE, 0, [0, n, 0]);
        quad([[A[0], v0, A[1]], [Dd[0], v0, Dd[1]], [Dd[0], v1, Dd[1]], [A[0], v1, A[1]]], SHADE, 0, [-1, 0, 0]);
        quad([[B[0], v0, B[1]], [Cc[0], v0, Cc[1]], [Cc[0], v1, Cc[1]], [B[0], v1, B[1]]], SHADE, 0, [1, 0, 0]);
        legs.push([W(u - bl - 0.05, v0), W(u + br + 0.05, v0), W(u + br + 0.05, v1), W(u - bl - 0.05, v1)]);
      }
    }
    box(BAY0, BAY1, -0.04, D + 0.04, HEAD - 0.12, HEAD + 0.02, WHITE);

    // ---------------- north: walkway, glazed first floor, canopy ----------------
    box(-1.2, UE + 0.2, -2.0, 0, 4.55, 5.0, WHITE);                          // cantilevered slab
    box(-1.2, UE + 0.2, -2.2, -1.9, 4.75, 5.9, WHITE);                       // deep white balustrade
    quad([[BAY0, -0.07, 5.15], [BAY1, -0.07, 5.15], [BAY1, -0.07, 7.6], [BAY0, -0.07, 7.6]], PANE, SURF.glass, [0, -1, 0]);
    for (let u = BAY0; u <= BAY1; u += 1.75) box(u - 0.05, u + 0.05, -0.14, -0.06, 5.1, 7.7, FRAME);
    box(-0.6, UE + 0.2, -2.3, 0, 7.75, 8.0, DARK);                           // canopy
    for (let u = 0; u < UE; u += 1.36) box(u, u + 0.22, -2.36, 0, 8.0, 8.12, WHITE);
    for (let u = 0.6; u < UE; u += BAY / 2) beam([u, -2.05, 5.9], [u, -2.05, 7.75], 0.09, FRAME);

    // ---------------- external stairs ----------------
    const solid = (u0, y0, u1, y1, v0, v1, t) => {        // a sloping white concrete stair with its solid parapet
      const flip = u1 < u0, [a, ya, c, yc] = flip ? [u1, y1, u0, y0] : [u0, y0, u1, y1];
      for (const [v, n] of [[v0, -1], [v1, 1]]) quad([[a, v, ya - 0.3], [c, v, yc - 0.3], [c, v, yc + t], [a, v, ya + t]], WHITE, 0, [0, n, 0]);
      quad([[a, v0, ya + t], [c, v0, yc + t], [c, v1, yc + t], [a, v1, ya + t]], SHADE, 0, [0, 0, 1]);
      quad([[a, v0, ya - 0.3], [c, v0, yc - 0.3], [c, v1, yc - 0.3], [a, v1, ya - 0.3]], SHADE, 0, [0, 0, -1]);
      for (const [u, y, n] of [[a, ya, -1], [c, yc, 1]]) quad([[u, v0, y - 0.3], [u, v1, y - 0.3], [u, v1, y + t], [u, v0, y + t]], WHITE, 0, [n, 0, 0]);
    };
    // west end: a long flight up to the walkway, then a second run back up to a small landing under a folded canopy
    solid(-4.4, 0.2, 1.6, 4.3, -2.05, -0.2, 1.05);
    box(-4.8, -4.1, -2.1, -0.15, -RISE, 1.35, WHITE);
    box(1.4, 3.2, -2.25, -0.05, 4.0, 5.9, WHITE);
    box(0.2, 1.8, -1.6, -0.1, -RISE, 4.2, WHITE);                            // stair pier
    solid(2.6, 5.0, -3.2, 6.3, -2.3, -0.9, 1.0);
    box(-4.6, -3.0, -2.3, -0.05, 6.0, 7.3, WHITE);
    box(-4.3, -1.4, -0.9, -0.05, 5.0, 8.6, WHITE);
    box(-5.1, -0.8, -2.6, 0, 8.7, 8.95, WHITE);
    box(-4.9, -1.0, -2.5, -0.02, 8.95, 9.05, DARK);
    // east end: a shorter flight
    solid(44.4, 0.1, 39.2, 4.3, -2.05, -0.3, 1.0);
    box(37.8, 39.4, -2.25, -0.05, 4.0, 5.9, WHITE);
    // three dark steps and a low white wall at the west end of the forecourt
    for (let i = 0; i < 3; i++) box(UW - 1.6 + i * 0.1, UW + 0.1 - i * 0.45, -2.9, -0.1, -0.1, 0.13 * (i + 1), 0x6a5348);
    box(UW - 2, UW - 1.6, -3.0, 0, -RISE - 0.3, 0.95, WHITE);

    // end-wall details: lettering strip, wall lamps, downpipe, hydrant cabinet
    box(UW - 0.06, UW, 4.2, 8.4, 2.5, 2.85, 0xd8cfbb);
    for (const v of [2.2, 11.5]) {
      beam([UW, v, 3.2], [UW - 0.55, v, 3.45], 0.08, DARK);
      const [x, z] = W(UW - 0.6, v);
      kit.cylinder(x, Y + 3.3, z, 0.24, 0.42, 0xf4ecd8, { seg: 8, surf: SURF.lamp });
    }
    beam([UW - 0.08, 12.9, 0], [UW - 0.08, 12.9, ROOF], 0.14, BRICK_D);
    box(2.55, 3.9, -0.45, -0.1, 0, 1.25, 0xa3362a);

    // ---------------- forecourt paving, kerb steps ----------------
    const rnd = (i) => { const s = Math.sin(i * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); };
    const at = (u, v, h) => { const [x, z] = W(u, v); return new THREE.Vector3(x, g(x, z) + h, z); };
    const flat = (u0, u1, v0, v1, h, col, surf = 0) => kit.quad(at(u0, v0, h), at(u1, v0, h), at(u1, v1, h), at(u0, v1, h), col, surf, new THREE.Vector3(0, 1, 0));
    let n = 0;
    for (let u = UW; u < UE - 0.1; u += 1.5) {
      const u1 = Math.min(UE, u + 1.5);
      // forecourt pavers, with the big panels of pink brick either side of the arches
      for (let v = ROAD + 1; v < -0.05; v += 1.1) flat(u, u1, v, Math.min(0, v + 1.1), RISE + 0.05, rnd(++n) < 0.5 ? PAVE : 0x817e7b);
      // undercroft floor: red pavers
      for (let v = 0; v < D; v += 3.6) flat(u, u1, v, Math.min(D, v + 3.6), RISE + 0.045, rnd(++n) < 0.5 ? 0x94604f : 0x8a5748, SURF.brick);
      // two kerb steps with white edges, and the white edge of the top one
      for (let k = 0; k < 2; k++) {
        const v = ROAD + k * 0.5, h = (RISE * (k + 1)) / 3 + 0.035;
        flat(u, u1, v + 0.13, v + 0.5, h, 0x7d7b78);
        flat(u, u1, v, v + 0.13, h + 0.01, WHITE);
      }
      flat(u, u1, ROAD + 1, ROAD + 1.14, RISE + 0.085, WHITE);
      for (let k = 0; k < 3; k++) {
        const v = ROAD + k * 0.5, h0 = (RISE * k) / 3, h1 = (RISE * (k + 1)) / 3 + 0.045;
        kit.quad(at(u, v, h0), at(u1, v, h0), at(u1, v, h1), at(u, v, h1), k ? 0xcfc9bc : WHITE, 0, N(0, -1, 0));
      }
    }
    for (const [u0, u1] of [[3.5, 10], [20, 26], [33, 36]]) flat(u0, u1, ROAD + 1.3, -2.4, RISE + 0.09, PINK, SURF.brick);

    const ring = (u0, u1, v0, v1, top = 1e4) => ({ r: [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)], top });
    return {
      colliders: [
        ring(UW, BAY0, 0, D, bd.y + bd.h), ring(BAY1, UE, 0, D, bd.y + bd.h),
        ring(BAY0, BAY0 + BAY, 8.4, 8.7, Y + 5), ring(BAY1 - BAY, BAY1, 8.4, 8.7, Y + 5),
        ring(-4.8, 1.8, -2.05, 0, Y + 5), ring(39.4, 44.6, -2.05, 0, Y + 4), ring(UW - 2, UW - 1.6, -3, 0, Y + 1),
        ...legs,
      ],
      clear: [ring(UW - 2, UE + 1, ROAD, D + 1).r],
    };
  },
};
