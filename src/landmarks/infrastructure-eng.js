// Infrastructure Engineering (blocks B and C, Building 174, and block D, Building 176) and the brick lane between it and Old Engineering.
// B and D are the brutalist ribbed concrete blocks: horizontally board-ribbed spandrels over ribbon windows, square
// concrete piers, and a ribbed ground storey. C is the older cream precast block between them: two storeys of steel
// curtain wall under two storeys of egg-crate sun fins. D's lane face has the roller doors, the orange hydrant booster
// cabinet and the recessed door lettered "Mechanical Engineering".
// Sources: Google Street View 2017-2025 (the lane, Kernot Road, Grattan Street). Roofs and the rhythm of bays on
// faces hidden by trees are inferred.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const CONC = 0x9e9c98, RIB = 0x8b8985, CONC_L = 0xaaa8a3, CONC_D = 0x77746f, CREAM = 0xd3bf97, CREAM_D = 0xbba87f;
const BRICK = 0xb98a58, STEEL = 0x767c7e, ALU = 0xb9bbb6, PANE = 0x58666e, PANE_D = 0x3f474d, SHUTTER = 0xa39a8b;
const SHUTTER_D = 0x857d71, ORANGE = 0xd2571f, TIMBER = 0xa8683a, RED = 0xa8332b, WHITE = 0xe4e0d4, BLUE = 0x2b4f8c;
const DARK = 0x35302e;

// brick paving of the lane, from Kernot Road east to the yard beside the workshops
const LANE = [[118, 109.7], [126.97, 111.03], [129.77, 112.43], [128.95, 118.13], [145.37, 120.47], [146.35, 113.64],
  [152.82, 114.55], [154.68, 101.69], [158.24, 102.2], [156.29, 115.74], [164.43, 116.9], [166.56, 102.1], [163.26, 101.64], [165.6, 85.45],
  [165.45, 77.6], [178.32, 79.33], [175.03, 103.65], [179.75, 104.35], [176.66, 127.2], [123.22, 120.1], [122.68, 124.0], [119.92, 123.66], [120.3, 120.42], [118, 120.1]];

// 3 x 5 pixel letters as strokes on a 2 x 4 grid
const G5 = {
  M: [[0, 0, 0, 4], [0, 4, 1, 2], [1, 2, 2, 4], [2, 4, 2, 0]], E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.5, 2], [0, 0, 2, 0]],
  C: [[2, 4, 0, 4], [0, 4, 0, 0], [0, 0, 2, 0]], H: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 2, 2, 2]],
  A: [[0, 0, 1, 4], [1, 4, 2, 0], [0.5, 1.6, 1.5, 1.6]], N: [[0, 0, 0, 4], [0, 4, 2, 0], [2, 0, 2, 4]], I: [[1, 0, 1, 4]],
  L: [[0, 4, 0, 0], [0, 0, 2, 0]], G: [[2, 4, 0, 4], [0, 4, 0, 0], [0, 0, 2, 0], [2, 0, 2, 2], [2, 2, 1, 2]],
  R: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 2], [2, 2, 0, 2], [0.7, 2, 2, 0]],
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Cut a polygon down to the axis-aligned cell [x0,x1] x [z0,z1] (Sutherland-Hodgman). */
function clip(poly, x0, x1, z0, z1) {
  for (const [k, lim, s] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], da = (a[k] - lim) * s, db = (b[k] - lim) * s;
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    poly = out;
    if (poly.length < 3) return null;
  }
  return poly;
}

/** Red-brown brick pavers with darker bands, laid square to the lane face of block D. */
function pave(kit, ground, ring) {
  const a = Math.atan2(7.16, 53.43), c = Math.cos(a), s = Math.sin(a);
  const local = ring.map(([x, z]) => [x * c + z * s, -x * s + z * c]);
  const world = ([u, v]) => { const x = u * c - v * s, z = u * s + v * c; return V(x, ground(x, z) + 0.05, z); };
  const us = local.map((p) => p[0]), vs = local.map((p) => p[1]), up = V(0, 1, 0);
  const TONE = [0xb2735a, 0xb8795f, 0xac6d55, 0xbc7f64, 0xa96852], BAND = 0x8a4d3d;
  // long pavers in running bond; a darker soldier row every eighth course and a cross band every five metres
  const ROW = 0.42, LEN = 1.15, EVERY = 5.2;
  for (let j = Math.floor(Math.min(...vs) / ROW); j * ROW < Math.max(...vs); j++) {
    const v0 = j * ROW, v1 = v0 + ROW, rowBand = ((j % 8) + 8) % 8 === 0;
    for (let k = Math.floor(Math.min(...us) / EVERY); k * EVERY < Math.max(...us); k++) {
      const s0 = k * EVERY, s1 = s0 + EVERY - 0.32;
      const cuts = [s0];
      for (let u = s0 + (j & 1 ? LEN / 2 : LEN); u < s1 - 0.2; u += LEN) cuts.push(u);
      cuts.push(s1, s0 + EVERY);
      for (let i = 0; i + 1 < cuts.length; i++) {
        const q = clip(local, cuts[i], cuts[i + 1], v0, v1);
        if (!q) continue;
        const colour = rowBand || i === cuts.length - 2 ? BAND : TONE[Math.abs(i * 7 + j * 13 + k * 3 + ((i * j) % 5)) % TONE.length];
        const v2 = q.map((p) => new THREE.Vector2(...p));
        for (const t of THREE.ShapeUtils.triangulateShape(v2, [])) kit.tri(...t.map((n) => world(q[n])), colour, 0, up);
      }
    }
  }
}

export default {
  id: 'infrastructure-eng', name: 'Infrastructure Engineering',
  replaces: ['w23766423', 'w23766422', 'w23766413'],
  build({ kit, b, ground }) {
    const B = b('w23766423'), C = b('w23766422'), D = b('w23766413');

    /** A wall face on p0->p1: u along it, y absolute, o out from the wall. */
    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L;
      const nx = uz, nz = -ux, rot = Math.atan2(-uz, ux), n = V(nx, 0, nz), side = V(ux, 0, uz);
      const at = (u, y, o = 0) => V(p0[0] + ux * u + nx * o, y, p0[1] + uz * u + nz * o);
      const f = {
        L, p0, p1, at, n, rot,
        p: (u, o = 0) => [p0[0] + ux * u + nx * o, p0[1] + uz * u + nz * o],
        g: (u) => ground(p0[0] + ux * u + nx * 0.3, p0[1] + uz * u + nz * 0.3),
        panel(u0, u1, y0, y1, o, c, surf = 0) { kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), c, surf, n); },
        box(u0, u1, y0, y1, o0, o1, c, surf = 0) {
          const q = at((u0 + u1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, u1 - u0, y1 - y0, o1 - o0, c, { rot, surf });
        },
        // a projecting strip: front, top, underside and both ends
        slab(u0, u1, y0, y1, o, c, ends = true) {
          f.panel(u0, u1, y0, y1, o, c);
          for (const [y, up] of [[y0, -1], [y1, 1]]) kit.quad(at(u0, y, 0), at(u1, y, 0), at(u1, y, o), at(u0, y, o), c, 0, V(0, up, 0));
          if (ends) for (const [u, s] of [[u0, -1], [u1, 1]]) kit.quad(at(u, y0, 0), at(u, y1, 0), at(u, y1, o), at(u, y0, o), c, 0, side.clone().multiplyScalar(s));
        },
        // vertical fin: front and two cheeks
        fin(u, w, y0, y1, o, c) {
          f.panel(u - w / 2, u + w / 2, y0, y1, o, c);
          for (const s of [-1, 1]) kit.quad(at(u + s * w / 2, y0, 0), at(u + s * w / 2, y1, 0), at(u + s * w / 2, y1, o), at(u + s * w / 2, y0, o), c, 0, side.clone().multiplyScalar(s));
        },
        // horizontally slatted roller door standing proud of the wall
        shutter(u0, u1, y0, y1, o) {
          const n2 = Math.round((y1 - y0) / 0.24);
          for (let i = 0; i < n2; i++) f.panel(u0, u1, y0 + (y1 - y0) * i / n2, y0 + (y1 - y0) * (i + 1) / n2, o + (i % 2 ? 0 : 0.02), i % 2 ? SHUTTER_D : SHUTTER);
          f.box(u0 - 0.12, u0, y0, y1, o - 0.05, o + 0.1, STEEL); f.box(u1, u1 + 0.12, y0, y1, o - 0.05, o + 0.1, STEEL);
          f.box(u0 - 0.12, u1 + 0.12, y1, y1 + 0.28, o - 0.05, o + 0.16, STEEL);
        },
        glazing(u0, u1, y0, y1, o, bay, transoms = [], frame = ALU) {
          f.panel(u0, u1, y0, y1, o, PANE, SURF.glass);
          const k = Math.max(1, Math.round((u1 - u0) / bay));
          for (let i = 0; i <= k; i++) { const u = u0 + (u1 - u0) * i / k; f.panel(u - 0.04, u + 0.04, y0, y1, o + 0.05, frame); }
          for (const t of [0, ...transoms, 1]) { const y = y0 + (y1 - y0) * t; f.panel(u0, u1, Math.max(y0, y - 0.035), Math.min(y1, y + 0.035), o + 0.04, frame); }
        },
      };
      return f;
    };
    const edge = (bd, i) => face(bd.r[i], bd.r[(i + 1) % bd.r.length]);

    // ------------------------------------------------------------ the ribbed concrete blocks (B and D)
    /** Four storeys of ribbed spandrel and ribbon window from `head` up to the parapet. */
    const ribbed = (f, head, top, { glaze = true, u0 = 0, u1 = f.L, o = 0.4 } = {}) => {
      const fh = (top - head) / 4, long = u1 - u0 > 1.4;
      for (let k = 0; k < 4; k++) {
        const y = head + fh * k, sp = fh * 0.66;
        for (let i = 0; i < 5; i++) {
          const a = y + sp * i / 5, z = y + sp * (i + 1) / 5;
          if (i === 0 || i === 4) f.slab(u0 - (long ? 0.05 : 0), u1 + (long ? 0.05 : 0), a, z, o - i * 0.02, i ? RIB : CONC_L);
          else f.panel(u0, u1, a, z, o - i * 0.02 - (i % 2 ? 0.07 : 0), i % 2 ? RIB : CONC_L);
        }
        if (glaze && long) f.glazing(u0 + 0.25, u1 - 0.25, y + sp + 0.05, y + fh - 0.05, 0.04, 1.45);
      }
      f.slab(u0, u1, top - 0.02, top + 0.6, o - 0.1, CONC);
    };
    /** Plain shell of a face: ground storey (with recesses) and the wall behind the spandrels. */
    const shell = (f, bd, head, top, colour, openings = []) => {
      const y0 = bd.y0 - 0.6;
      kit.wall(f.p0, f.p1, y0, head, colour, { openings: openings.map((q) => ({ ...q, sill: q.base - y0, h: q.h })), depth: 0.4, glass: PANE_D, trim: CONC_D, surf: 0 });
      f.panel(0, f.L, head, top + 0.6, 0, colour);
    };
    /** Vertical board ribs under a sill line: the plinth of the concrete blocks. */
    const boards = (f, u0, u1, yTop, o = 0.18) => {
      for (let u = u0 + 0.25; u < u1 - 0.1; u += 0.5) f.fin(u, 0.24, f.g(u) - 0.25, yTop, o, RIB);
    };
    const pier = (f, u, head, top, w = 1.1, o = 0.75) => f.box(u - w / 2, u + w / 2, f.g(u) - 0.6, top + 0.9, -0.1, o, CONC_L);

    const colliders = [B, C, D].map((bd) => ({ r: bd.r, top: bd.y + bd.h }));
    const solid = (f, u0, u1, o, h) => colliders.push({ r: [f.p(u0, -0.1), f.p(u0, o), f.p(u1, o), f.p(u1, -0.1)].reverse(), top: f.g(u0) + h });

    // --- D
    {
      const top = D.y + D.h, head = 1.25;
      // the lane face: hydrant cabinet and stair core at the west, roller doors, then the door to Mechanical Engineering
      {
        const f = edge(D, 10), gE = f.g(43.5);
        shell(f, D, head, top, CONC, [{ u: 40.6, w: 5.6, base: gE, h: 3.15 }]);
        // stair core: ribbed all the way, a small window at each half landing
        ribbed(f, head, top, { glaze: false, u0: 0, u1: 7.6, o: 0.55 });
        const fh = (top - head) / 4;
        for (let k = 0; k < 4; k++) {
          const y = head + fh * k + fh * 0.66;
          f.box(2.0, 3.7, y - 0.15, y + 1.15, 0, 0.6, CONC_L);
          f.glazing(2.2, 3.5, y, y + 1.0, 0.63, 0.65, [], WHITE);
        }
        for (let i = 0; i < 7; i++) f.panel(0.1, 7.6, f.g(4) - 0.4 + i * (head - f.g(4) + 0.4) / 7, f.g(4) - 0.4 + (i + 0.62) * (head - f.g(4) + 0.4) / 7, 0.06, RIB);
        // hydrant booster cabinet
        {
          const g = f.g(3);
          f.box(1.5, 4.6, g - 0.1, g + 1.65, 0, 0.72, ORANGE);
          f.box(1.45, 4.65, g + 1.65, g + 1.74, 0, 0.77, 0xa8441a);
          f.panel(3.04, 3.07, g + 0.1, g + 1.55, 0.735, DARK);
          for (const u of [1.9, 3.5]) f.panel(u, u + 0.8, g + 1.15, g + 1.35, 0.735, WHITE);
          solid(f, 1.5, 4.6, 0.75, 1.75);
        }
        ribbed(f, head, top, { u0: 7.6, u1: 39.2 });
        // roller doors with ribbed concrete between
        for (const [a, z] of [[13.2, 20.4], [20.9, 24.4], [28.4, 36.6]]) f.shutter(a, z, f.g((a + z) / 2) - 0.15, f.g((a + z) / 2) + 3.35, 0.07);
        for (const u of [8.4, 9.4, 10.4, 11.4, 25.4, 26.4, 27.4, 37.6]) f.fin(u, 0.45, f.g(u) - 0.3, head, 0.14, RIB);
        pier(f, 39.6, head, top, 1.3, 1.0); solid(f, 38.95, 40.25, 1.0, 20);
        // recessed doorway: glass doors, timber soffit, cream reveals, fire indicator panel
        f.glazing(40.9, 45.9, gE, gE + 2.75, -0.32, 1.25, [0.82]);
        f.panel(41.3, 45.5, gE + 1.05, gE + 1.25, -0.24, BLUE);
        f.slab(40.6, 46.2, gE + 2.9, gE + 3.15, 0.5, TIMBER);
        f.box(40.62, 40.85, gE, gE + 2.9, -0.35, 0.04, CREAM);
        f.box(45.85, 46.18, gE, gE + 2.9, -0.35, 0.04, CREAM);
        f.box(45.9, 46.1, gE + 0.9, gE + 1.95, 0.04, 0.12, RED);
        // fin plinth east of the door, two small windows and a round vent under the canopy band
        boards(f, 46.5, 51.6, gE + 2.05, 0.26);
        f.slab(46.7, 51.4, gE + 2.05, gE + 2.28, 0.46, CONC);
        for (const [a, z] of [[47.0, 48.2], [50.0, 51.2]]) f.glazing(a, z, gE + 2.35, gE + 3.05, 0.05, 1.2, [], WHITE);
        kit.add(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 10), DARK, 0,
          new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 2, 0, f.rot, 'ZXY')).setPosition(f.at(49.1, gE + 2.7, 0.06)));
        // the lettered band and the narrow balcony above it
        const b0 = gE + 3.15, b1 = gE + 4.35;
        f.slab(40.25, 51.9, b0, b1, 1.05, CONC);
        for (let i = 1; i < 4; i++) if (i !== 2) f.panel(40.25, 51.9, b0 + i * 0.3 - 0.02, b0 + i * 0.3 + 0.02, 1.09, RIB);
        {
          const text = 'MECHANICAL ENGINEERING', gw = 0.23, gap = 0.085, h = 0.36, w = text.length * (gw + gap) - gap;
          let x = 0;
          for (const ch of text) {
            for (const [x0, y0, x1, y1] of G5[ch] || []) {
              // the lane is read from the north, so the line runs from high u to low u
              const P = (gx, gy) => [43.9 + w / 2 - x - gx * gw / 2, b0 + 0.42 + gy * h / 4];
              const [au, av] = P(x0, y0), [cu, cv] = P(x1, y1), dx = cu - au, dy = cv - av, l = Math.hypot(dx, dy) || 1, ex = -dy / l * 0.024, ey = dx / l * 0.024;
              kit.quad(f.at(au + ex, av + ey, 1.11), f.at(cu + ex, cv + ey, 1.11), f.at(cu - ex, cv - ey, 1.11), f.at(au - ex, av - ey, 1.11), DARK, 0, f.n);
            }
            x += gw + gap;
          }
        }
        for (let u = 40.4; u <= 51.8; u += 1.42) f.box(u - 0.025, u + 0.025, b1, b1 + 1.0, 0.95, 1.0, ALU);
        for (const y of [0.5, 1.0]) f.box(40.3, 51.85, b1 + y - 0.03, b1 + y + 0.02, 0.95, 1.0, ALU);
        ribbed(f, b1, top, { u0: 40.25, u1: 51.9 });
        pier(f, 52.7, head, top, 1.4, 0.9); solid(f, 52.0, 53.4, 0.9, 20);
      }
      // Grattan Street face: ribbed bands broken by square piers, board-ribbed ground storey
      {
        const f = edge(D, 4);
        shell(f, D, head, top, CONC);
        ribbed(f, head, top);
        boards(f, 0, f.L, head - 1.1);
        for (let u = 3; u < f.L - 3; u += 4.4) f.glazing(u, u + 3.2, head - 0.95, head - 0.05, 0.05, 1.05, [], STEEL);
        for (const u of [8, 22.5, 37]) pier(f, u, head, top);
      }
      // short returns (edge 7 is shared with C, edge 11 with Mechanical Engineering)
      for (const i of [0, 1, 2, 3, 5, 6, 8, 9]) {
        const f = edge(D, i);
        if (f.L < 0.5) continue;
        shell(f, D, head, top, CONC);
        ribbed(f, head, top, { glaze: f.L > 2.6, o: 0.25 });
      }
      kit.flat(D.r, top, CONC_D);
      for (const [x, z, w, d] of [[134, 133, 9, 6], [152, 137, 6, 5], [167, 135, 5, 8]]) kit.box(x, top, z, w, 1.7, d, CONC, { rot: -0.133 });
    }

    // --- B
    {
      const top = B.y + B.h, head = 2.5;
      // Kernot Road face: board plinth with windows, square pier, glass doors beside block C
      {
        const f = edge(B, 8), gd = f.g(17.5);
        shell(f, B, head, top, CONC, [{ u: 14.2, w: 6.6, base: gd, h: 3.0 }]);
        f.glazing(14.3, 20.7, gd, gd + 2.95, -0.32, 1.3, [0.75]);
        ribbed(f, head, top);
        boards(f, 0, 11.4, head - 1.35);
        f.glazing(0.4, 11.3, head - 1.2, head - 0.05, 0.06, 1.3, [], WHITE);
        pier(f, 12.4, head, top, 1.2, 1.0); solid(f, 11.8, 13.0, 1.0, 20);
      }
      for (const i of [2, 3, 5]) {
        const f = edge(B, i);
        shell(f, B, head, top, CONC);
        ribbed(f, head, top);
        boards(f, 0, f.L, head - 1.35);
        f.glazing(0.5, f.L - 0.5, head - 1.2, head - 0.05, 0.06, 1.35, [], STEEL);
        if (i === 2) for (const u of [6.5, 17]) pier(f, u, head, top);
      }
      for (const i of [0, 1, 4, 6, 7, 9, 10, 11]) {
        const f = edge(B, i);
        shell(f, B, head, top, CONC);
        ribbed(f, head, top, { glaze: f.L > 2.6 && i !== 11, o: 0.25 });
      }
      kit.flat(B.r, top, CONC_D);
      for (const [x, z, w, d] of [[56, 118, 7, 5], [62, 125, 5, 4]]) kit.box(x, top, z, w, 1.8, d, CONC, { rot: -0.133 });
    }

    // ------------------------------------------------------------ block C: cream frame, curtain wall, sun fins
    {
      const top = C.y + C.h, head = 1.2, mid = 8.5, y0 = C.y0 - 0.6;
      const long = (f, north) => {
        f.panel(0, f.L, y0, top + 0.6, 0, CREAM);
        // ground storey: buff brick between cream columns, with windows; on the lane end, shutter and glass doors
        const bays = 7, bw = f.L / bays;
        for (let i = 0; i < bays; i++) {
          const a = i * bw, z = a + bw, g = f.g(a + bw / 2);
          f.panel(a, z, y0, head - 0.2, 0.03, BRICK, SURF.brick);
          if (north && i === 6) {
            f.glazing(a + 0.35, z - 0.35, g - 0.05, head - 0.3, 0.07, 1.35, [0.68], ALU);
            f.panel(a + 0.35, z - 0.35, g + 1.35, g + 1.75, 0.14, BLUE);
            f.panel(a + 1.6, z - 2.2, g + 1.5, g + 1.6, 0.16, WHITE);
          } else if (north && i === 4) f.shutter(a + 0.6, z - 0.4, g - 0.15, head - 0.6, 0.08);
          else f.glazing(a + 0.8, z - 0.8, Math.min(g + 1.0, head - 1.2), head - 0.45, 0.07, 1.2, [], STEEL);
          f.box(a - 0.25, a + 0.25, f.g(a) - 0.5, head, -0.05, 0.28, CREAM);
        }
        f.box(f.L - 0.25, f.L + 0.02, f.g(f.L) - 0.5, head, -0.05, 0.28, CREAM);
        // two storeys of steel curtain wall
        f.slab(0, f.L, head - 0.3, head + 0.2, 0.42, CREAM);
        f.glazing(0.4, f.L - 0.4, head + 0.2, mid - 0.25, 0.08, 1.15, [0.22, 0.5, 0.72]);
        for (let u = 0.4; u <= f.L; u += bw - 0.1) f.fin(Math.min(u, f.L - 0.4), 0.16, head + 0.2, mid - 0.25, 0.22, ALU);
        f.slab(0, f.L, mid - 0.25, mid + 0.25, 0.45, CREAM);
        // two storeys of egg-crate sun fins
        const fh = (top - mid - 0.25) / 2;
        for (let k = 0; k < 2; k++) {
          const a = mid + 0.25 + fh * k;
          f.glazing(0.4, f.L - 0.4, a + 0.85, a + fh - 0.45, 0.05, 2.3, [], STEEL);
          for (let u = 0.5; u < f.L - 0.2; u += 1.12) f.fin(u, 0.13, a + 0.55, a + fh - 0.2, 0.5, CREAM);
          f.slab(0, f.L, a + 0.55, a + 0.82, 0.52, CREAM_D);
          f.slab(0, f.L, a + fh - 0.3, a + fh, 0.52, CREAM);
        }
        f.slab(0, f.L, top, top + 0.6, 0.2, CREAM);
      };
      const north = edge(C, 3);
      long(north, true);
      long(edge(C, 1), false);
      // Kernot Road entry: a shallow balcony and flat canopy at first-floor level
      {
        const f = north;
        f.slab(5, 14.5, head - 0.05, head + 0.22, 1.5, CREAM_D);
        for (let u = 5.1; u <= 14.4; u += 0.93) f.box(u - 0.025, u + 0.025, head + 0.22, head + 1.25, 1.42, 1.47, STEEL);
        f.box(5, 14.5, head + 1.22, head + 1.29, 1.4, 1.48, STEEL);
        f.slab(7, 12, head + 2.75, head + 3.05, 1.7, WHITE);
        f.panel(8, 11, head + 0.22, head + 2.75, 0.13, PANE_D, SURF.glass);
      }
      // ends: east abuts D, west abuts B; only what shows above or beside them
      for (const i of [0, 4]) {
        const f = edge(C, i);
        f.panel(0, f.L, y0, top + 0.6, 0, CREAM);
      }
      kit.flat(C.r, top, CONC_D);
      for (const [x, z, w, d] of [[84, 124, 6, 6], [103, 128, 10, 5]]) kit.box(x, top, z, w, 1.6, d, CREAM_D, { rot: -0.133 });
    }

    pave(kit, ground, LANE);

    return { colliders };
  },
};
