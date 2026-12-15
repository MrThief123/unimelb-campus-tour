// Engineering Workshops (Building 169, 1938, Percy Everett for the Public Works Department). Three parts: a tall
// north-south machine hall with full-height steel windows and a shallow metal roof in six bays; a two-storey gabled
// wing running west; and a lower south-west block. The front door is on the west face of the hall's north end: a
// buff brick bay under a white cap, "School of Engineering / Workshops", a gridded glass door, maroon downpipes and
// a low brick annex beside it. The 2017 glazed linkway (DesignInc) is walkable: it carries the mapped footway
// through the building, past black stairs, perforated white panels and the glass wall of the workshop.
// Sources: storeyofmelbourne.org photos (entrance, hall interior), DesignInc project photos (linkway, hall),
// satellite imagery (roofs). The outer elevations of the hall and wings are inferred from the interior views.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const BRICK = 0x9d4a36, BRICK_D = 0x7f3b2c, BUFF = 0xc99260, WHITE = 0xe6e1d3, STONE = 0xc9bea6, MAROON = 0x7b3129;
const STEEL = 0x34383a, ALU = 0xb9bdbd, PANE = 0x6f7b7e, PANE_D = 0x3c454b, METAL = 0x9a9d99, METAL_D = 0x7b7f7e;
const BRONZE = 0x46604f, BLACK = 0x1d1b1c, PANEL = 0xdcdbd5, TEAL = 0x86b5b0, JARRAH = 0x6e3426, LAMP = 0xf4dfa8;

// the linkway: from the west wall to the east wall along the mapped footway
const WA = [176.96, 89.42], EA = [199.11, 90.42], EB = [198.57, 94.39], WB = [176.42, 93.39];
const FW = -1.6, FE = -1.36;                       // floor level at the west and east doors
const floorAt = (x) => FW + (FE - FW) * Math.min(1, Math.max(0, (x - 176.8) / 21.8));
const HEAD = 4.3;                                  // clear height of the linkway

// where the three parts meet (on the lines of the footprint edges)
const JN = [189.38, 80.81], HSW = [186.1, 105.12];
const ANNEX = [[185.9, 65.9], [190.7, 66.55], [190.4, 68.75], [185.6, 68.1]];

// stroke font for the lettering: segments on a 2 x 4 grid
const GLYPH = {
  S: '2414 1403 0312 1221 2110 1000',
  C: '2414 1403 0301 0110 1020', H: '0004 2024 0222', O: '0103 0314 1423 2321 2110 1001', L: '0400 0020', F: '0004 0424 0212',
  E: '0004 0424 0212 0020', N: '0004 0420 2024', G: '2414 1403 0301 0110 1021 2122 2212', I: '1014 0020 0424',
  R: '0004 0414 1423 2312 1202 1220', W: '0400 0012 1220 2024', K: '0004 2402 0220', P: '0004 0424 2422 2202',
};

export default {
  id: 'engineering-workshops', name: 'Engineering Workshops',
  replaces: ['w23766410'],
  terrain() {
    // level floor inside the linkway (ends kept just inside the walls so the mapped steps outside are untouched)
    return [{ ring: [[176.9, 89.5], [198.9, 90.5], [198.45, 94.3], [176.5, 93.3]], y: (x) => floorAt(x) }];
  },
  build({ kit, ground, b }) {
    const bd = b('w23766410'), r = bd.r, G = bd.y, base = bd.y0 - 0.9;
    const TH = G + 12.0, TW = G + 8.6, TS = G + 8.0;       // wall tops: hall, west wing, south-west block
    const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

    const face = (p0, p1) => {                              // s runs from p0 (viewer's right); o is out from the wall
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const at = (s, y, o = 0) => V(p0[0] + ux * s + nx * o, y, p0[1] + uz * s + nz * o);
      const n = V(nx, 0, nz), rot = Math.atan2(-uz, ux);
      const f = {
        L, at, n,
        p: (s, o = 0) => [p0[0] + ux * s + nx * o, p0[1] + uz * s + nz * o],
        box(s0, s1, y0, y1, o0, o1, col, surf = 0) {
          const q = at((s0 + s1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, s1 - s0, y1 - y0, o1 - o0, col, { rot, surf });
        },
        panel(s0, s1, y0, y1, o, col, surf = 0) { kit.quad(at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o), col, surf, n); },
        ledge(s0, s1, y0, y1, o, col, surf = 0) {
          f.panel(s0, s1, y0, y1, o, col, surf);
          kit.quad(at(s0, y1, o), at(s1, y1, o), at(s1, y1, -0.02), at(s0, y1, -0.02), col, surf, UP);
          kit.quad(at(s0, y0, o), at(s1, y0, o), at(s1, y0, -0.02), at(s0, y0, -0.02), col, surf, V(0, -1, 0));
          for (const [s, d] of [[s0, -1], [s1, 1]]) kit.quad(at(s, y0, o), at(s, y1, o), at(s, y1, -0.02), at(s, y0, -0.02), col, surf, V(ux * d, 0, uz * d));
        },
        // wall from a to b along this face, holes given as {s0, s1, y0, y1} in world heights
        wall(a, c, y0, y1, holes = [], col = BRICK, depth = 0.24, glass = PANE) {
          kit.wall(f.p(a), f.p(c), y0, y1, col, {
            surf: SURF.brick, depth, glass, trim: BRICK_D,
            openings: holes.map((q) => ({ u: q.s0 - a, w: q.s1 - q.s0, sill: q.y0 - y0, h: q.y1 - q.y0 })),
          });
        },
      };
      return f;
    };
    // steel-framed multi-pane glazing set into an opening
    const glazing = (f, q, cols, rows, depth = 0.24, col = STEEL, t = 0.08) => {
      const o = -depth + 0.04, w = q.s1 - q.s0, h = q.y1 - q.y0;
      for (let i = 0; i <= cols; i++) {
        const s = q.s0 + (w * i) / cols, k = i === 0 || i === cols ? t : t * 0.55;
        f.panel(Math.max(q.s0, s - k), Math.min(q.s1, s + k), q.y0, q.y1, o, col);
      }
      for (let j = 0; j <= rows; j++) {
        const y = q.y0 + (h * j) / rows, k = j === 0 || j === rows ? t : t * 0.45;
        f.panel(q.s0, q.s1, Math.max(q.y0, y - k), Math.min(q.y1, y + k), o + 0.006, col);
      }
    };
    const downpipe = (f, s, top) => {
      f.box(s - 0.55, s + 0.55, top - 0.75, top - 0.2, 0, 0.36, MAROON);
      f.box(s - 0.66, s + 0.66, top - 0.2, top - 0.02, 0, 0.44, MAROON);
      f.box(s - 0.09, s + 0.09, ground(...f.p(s, 0.2)) - 0.1, top - 0.75, 0.04, 0.2, MAROON);
    };
    const coping = (f, a, c, top) => f.ledge(a - 0.12, c + 0.12, top - 0.22, top + 0.08, 0.14, STONE);
    const plinth = (f, a, c, col = BRICK_D) => f.ledge(a, c, base, G + 0.35, 0.07, col, SURF.brick);
    // two storeys of steel windows with concrete sills and lintels; `skip` = [s0, s1] left blank below first floor
    const storeys = (f, a, c, top, { pitch = 4.1, width = 2.6, skip = null } = {}) => {
      const n = Math.max(1, Math.floor((c - a - 0.6) / pitch)), lead = a + (c - a - n * pitch) / 2, holes = [];
      const w = Math.min(width, c - a - 1.2);
      for (let i = 0; i < n; i++) {
        const s = lead + pitch * (i + 0.5), s0 = s - w / 2, s1 = s + w / 2;
        if (!skip || s1 < skip[0] - 0.2 || s0 > skip[1] + 0.2) holes.push({ s0, s1, y0: G + 1.05, y1: G + 3.55 });
        holes.push({ s0, s1, y0: G + 4.75, y1: Math.min(top - 1.0, G + 7.35) });
      }
      for (const q of holes) {
        glazing(f, q, 3, 4);
        f.ledge(q.s0 - 0.12, q.s1 + 0.12, q.y0 - 0.14, q.y0, 0.12, STONE);
        f.ledge(q.s0 - 0.12, q.s1 + 0.12, q.y1, q.y1 + 0.2, 0.06, STONE);
      }
      return holes;
    };

    // ------------------------------------------------------------ front: west face of the hall's north end
    {
      const f = face(r[1], r[2]), g = ground(...f.p(f.L / 2, 1)), c = f.L / 2, P0 = c - 3.8, P1 = c + 3.8, PT = g + 10.8, O = 0.26;
      f.wall(0, P0, base, TH); f.wall(P1, f.L, base, TH); f.wall(P0, P1, PT, TH);
      plinth(f, 0, P0); plinth(f, P1, f.L);
      coping(f, 0, f.L, TH);
      // buff bay, standing proud, with the glass door recessed in it
      const front = face(f.p(P0, O), f.p(P1, O)), W = P1 - P0, m = W / 2;
      const door = { s0: m - 1.85, s1: m + 1.85, y0: g, y1: g + 4.35 };
      front.wall(0, W, base, PT, [door], BUFF, 0.42, PANE_D);
      glazing(front, door, 2, 4, 0.42, ALU, 0.07);
      f.box(P0, P0 + 0.02, base, PT, 0, O, BUFF, SURF.brick); f.box(P1 - 0.02, P1, base, PT, 0, O, BUFF, SURF.brick);
      front.ledge(-0.08, W + 0.08, PT - 0.68, PT + 0.04, 0.12, WHITE);
      for (const s of [door.s0 - 0.16, door.s1 + 0.04]) front.box(s, s + 0.12, g, g + 4.35, -0.02, 0.1, WHITE);
      // flat white canopy lintel with ribbed ends
      front.box(m - 2.65, m + 2.65, g + 4.62, g + 5.45, -0.02, 0.34, WHITE);
      for (const s of [m - 2.65, m + 1.92]) for (let k = 0; k < 3; k++) front.box(s, s + 0.73, g + 4.24 + k * 0.13, g + 4.32 + k * 0.13, 0, 0.22, STEEL);
      // wall lamps
      for (const s of [0.55, W - 0.55]) {
        front.box(s - 0.17, s + 0.17, g + 3.25, g + 4.3, 0, 0.16, BRONZE);
        front.box(s - 0.09, s + 0.09, g + 3.38, g + 4.16, 0.1, 0.19, LAMP, SURF.lamp);
      }
      // octagonal plaque
      {
        const cy = g + 8.25, R = 0.62, pts = Array.from({ length: 8 }, (_, i) => {
          const a = Math.PI / 8 + (i * Math.PI) / 4;
          return front.at(m + Math.cos(a) * R, cy + Math.sin(a) * R, 0.05);
        });
        for (let i = 1; i < 7; i++) kit.tri(pts[0], pts[i], pts[i + 1], 0xa9805a, 0, front.n);
      }
      // lettering, reading from the viewer's left (high s) to right
      const write = (text, y, h, o, col = BRONZE) => {
        const gw = h * 0.62, gap = h * 0.3, t = h * 0.14;
        let x = -(text.length * (gw + gap) - gap) / 2;
        for (const ch of text) {
          for (const seg of (GLYPH[ch] || '').split(' ').filter(Boolean)) {
            const [ax, ay, bx, by] = [...seg].map(Number);
            let p = [x + (ax / 2) * gw, y + (ay / 4) * h], q = [x + (bx / 2) * gw, y + (by / 4) * h];
            const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, ex = (dx / L) * t / 2, ey = (dy / L) * t / 2;
            p = [p[0] - ex, p[1] - ey]; q = [q[0] + ex, q[1] + ey];
            const P = (u, v) => front.at(m - u, v, o);
            kit.quad(P(p[0] - ey, p[1] + ex), P(q[0] - ey, q[1] + ex), P(q[0] + ey, q[1] - ex), P(p[0] + ey, p[1] - ex), col, 0, front.n);
          }
          x += gw + gap;
        }
      };
      write('SCHOOL', g + 6.95, 0.42, 0.03);
      write('OF', g + 6.55, 0.22, 0.03);
      write('ENGINEERING', g + 5.95, 0.42, 0.03);
      write('WORKSHOPS', g + 4.9, 0.27, 0.355);
      downpipe(f, P0 - 1.35, g + 10.85); downpipe(f, P1 + 1.35, g + 10.85);
      // threshold slab and drain
      const slab = (s0, s1, o0, o1, col, lift) => {
        const q = [[s0, o0], [s1, o0], [s1, o1], [s0, o1]].map(([s, o]) => f.p(s, o));
        kit.quad(...q.map(([x, z]) => V(x, ground(x, z) + lift, z)), col, 0, UP);
      };
      slab(c - 2.1, c + 2.1, O - 0.4, 2.1, 0xaaa59a, 0.06);
      slab(c - 2.6, c + 2.6, 2.1, 2.35, 0x3f3b3a, 0.07);
      // planting bed to the north of the door
      for (const [s, o, rr, h] of [[9.9, 0.9, 0.55, 0.75], [10.8, 1.1, 0.7, 0.95], [11.6, 0.7, 0.5, 0.65], [10.4, 1.8, 0.45, 0.5]]) {
        const [x, z] = f.p(s, o);
        kit.cylinder(x, ground(x, z) - 0.1, z, rr, h, o > 1.5 ? 0x6e744a : 0x4f5c36, { seg: 7, rTop: rr * 0.55 });
      }
    }

    // ------------------------------------------------------------ low brick annex beside the door
    {
      const a = ANNEX, top = G + 3.2;
      for (let i = 0; i < 4; i++) {
        const f = face(a[i], a[(i + 1) % 4]), holes = [];
        if (i === 3) for (const s of [0.22, 1.25]) holes.push({ s0: s, s1: s + 0.72, y0: ground(...f.p(s, 0.2)), y1: G + 2.5 });
        f.wall(0, f.L, base, top, holes, BRICK, 0.14, PANE_D);
        for (const q of holes) glazing(f, q, 4, 3, 0.14, ALU, 0.03);
      }
      // corrugated skillion roof, high against the wing
      const o = a.map(([x, z], i) => V(x + (i === 1 || i === 2 ? 0.25 : -0.25), top + (i < 2 ? 0.15 : 0.7), z + (i < 2 ? -0.45 : 0)));
      kit.quad(o[0], o[1], o[2], o[3], METAL_D, SURF.slate);
      kit.quad(o[0], o[1], o[1].clone().setY(o[1].y - 0.14), o[0].clone().setY(o[0].y - 0.14), WHITE);
    }

    // ------------------------------------------------------------ hall: north end window and east side
    {
      const f = face(r[2], r[3]), c = f.L / 2;
      const win = { s0: c - 3.3, s1: c + 3.3, y0: G + 2.5, y1: G + 10.0 };
      f.wall(0, f.L, base, TH, [win]);
      glazing(f, win, 3, 6);
      for (const s of [win.s0 + 2.2, win.s0 + 4.4]) f.box(s - 0.09, s + 0.09, win.y0, win.y1, -0.22, -0.1, STEEL);
      f.ledge(win.s0 - 0.25, win.s1 + 0.25, win.y0 - 0.22, win.y0, 0.16, STONE);
      f.ledge(win.s0 - 0.25, win.s1 + 0.25, win.y1, win.y1 + 0.34, 0.1, STONE);
      f.ledge(0, 0.9, base, TH - 0.2, 0.16, BRICK, SURF.brick); f.ledge(f.L - 0.9, f.L, base, TH - 0.2, 0.16, BRICK, SURF.brick);
      coping(f, 0, f.L, TH);
      plinth(f, 0.9, f.L - 0.9);
    }
    {
      const f = face(r[3], r[4]), s = face(f.p(0), f.p(f.L)), DOOR = 34.26, PITCH = 6.1, N = 7, start = DOOR - PITCH * 5.5;
      const end = start + PITCH * N, dg = FE, holes = [];
      for (let i = 0; i < N; i++) {
        const m = start + PITCH * (i + 0.5), s0 = m - 2.45, s1 = m + 2.45;
        if (i === 5) {
          holes.push({ s0: m - 2.0, s1: m + 2.0, y0: dg, y1: dg + HEAD, door: true });
          holes.push({ s0, s1, y0: G + 4.3, y1: G + 10.0, rows: 4 });
        } else holes.push({ s0, s1, y0: G + 1.25, y1: G + 10.0, rows: 7 });
      }
      for (const m of [end + 1.5, f.L - 1.4]) for (const y of [1.25, 5.2]) holes.push({ s0: m - 0.75, s1: m + 0.75, y0: G + y, y1: G + y + 2.5, rows: 3, cols: 2 });
      const door = holes.find((q) => q.door), rest = holes.filter((q) => !q.door);
      // the doorway reaches the floor, so the wall is built in three lengths
      f.wall(0, door.s0, base, TH, rest.filter((q) => q.s1 <= door.s0), BRICK);
      f.wall(door.s1, f.L, base, TH, rest.filter((q) => q.s0 >= door.s1), BRICK);
      const over = rest.filter((q) => q.s0 < door.s1 && q.s1 > door.s0);
      f.wall(door.s0, door.s1, dg + HEAD, TH, over.map((q) => ({ ...q, s0: Math.max(q.s0, door.s0), s1: Math.min(q.s1, door.s1) })), BRICK);
      for (const q of rest) {
        const top = over.includes(q) ? { ...q, s0: door.s0, s1: door.s1 } : q;
        glazing(f, top, q.cols || 3, q.rows);
        f.ledge(top.s0 - 0.15, top.s1 + 0.15, q.y0 - 0.2, q.y0, 0.15, STONE);
        f.ledge(top.s0 - 0.15, top.s1 + 0.15, q.y1, q.y1 + 0.3, 0.08, STONE);
        if (q.rows === 7) f.panel(q.s0, q.s1, q.y0 + 5.0 - 0.12, q.y0 + 5.0 + 0.12, -0.17, STEEL);   // crane-rail transom
      }
      for (let i = 0; i <= N; i++) {
        const m = start + PITCH * i, a = Math.max(0, m - 0.48), c = Math.min(f.L, m + 0.48);
        f.ledge(a, c, base, TH - 0.55, 0.2, BRICK, SURF.brick);
        f.ledge(a - 0.05, c + 0.05, TH - 0.55, TH - 0.36, 0.25, STONE);
      }
      for (const i of [2, 4]) downpipe(f, start + PITCH * i, TH - 0.5);
      plinth(s, 0, door.s0); plinth(s, door.s1, f.L);
      coping(f, 0, f.L, TH);
      // hood over the linkway door
      f.box(door.s0 - 0.4, door.s1 + 0.4, dg + HEAD, dg + HEAD + 0.28, -0.02, 0.9, STEEL);
      for (const k of [door.s0 + 0.2, door.s1 - 0.2]) f.box(k - 0.08, k + 0.08, dg + HEAD - 0.4, dg + HEAD - 0.12, 0, 0.18, LAMP, SURF.lamp);
    }
    // south end (against Mechanical Engineering) and the hall wall standing above the two lower parts
    face(r[4], HSW).wall(0, Math.hypot(r[4][0] - HSW[0], r[4][1] - HSW[1]), base, TH);
    {
      const f = face(HSW, r[1]);                            // hall's west side, above the lower roofs
      f.wall(0, f.L, TS - 0.3, TH);
      coping(f, 0, f.L, TH);
      // high windows looking west over the lower block
      for (let s = 4; s < 22; s += 6.1) {
        f.panel(s - 1.6, s + 1.6, TS + 1.3, TH - 0.9, 0.04, PANE, SURF.glass);
        for (const k of [-1.6, -0.55, 0.55, 1.6]) f.panel(s + k - 0.05, s + k + 0.05, TS + 1.3, TH - 0.9, 0.06, STEEL);
      }
    }

    // ------------------------------------------------------------ west wing (two storeys, gabled)
    {
      const north = face(r[0], r[1]);
      north.wall(0, north.L, base, TW, storeys(north, 0.4, north.L - 5.4, TW));
      const south = face(JN, r[7]);
      south.wall(0, south.L, base, TW, storeys(south, 11.2, south.L - 0.3, TW));
      const west = face(r[7], r[0]);
      west.wall(0, west.L, base, TW, storeys(west, 0.3, west.L - 0.3, TW));
      for (const f of [north, south, west]) { plinth(f, 0, f.L); coping(f, 0, f.L, TW); }
      downpipe(north, 0.8, TW - 0.25); downpipe(north, north.L - 6.0, TW - 0.25); downpipe(south, south.L - 0.8, TW - 0.25);
      // gable roof, ridge running back into the hall
      const mid = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
      const nw = r[0], sw = r[7], ne = r[1], se = JN, rise = 2.3;
      const R0 = mid(nw, sw, 0.5), R1 = mid(ne, se, 0.5);
      const P = ([x, z], y) => V(x, y, z);
      const out = (a, c, t) => mid(a, c, t);
      const NW = out(sw, nw, 1.025), SW = out(nw, sw, 1.025), NE = out(se, ne, 1.025), SE = out(ne, se, 1.025);
      kit.quad(P(NW, TW), P(NE, TW), P(R1, TW + rise), P(R0, TW + rise), METAL, SURF.slate);
      kit.quad(P(SW, TW), P(SE, TW), P(R1, TW + rise), P(R0, TW + rise), METAL, SURF.slate);
      kit.tri(P(nw, TW), P(sw, TW), P(R0, TW + rise), BRICK, SURF.brick);
      kit.beam([R0[0], TW + rise, R0[1]], [R1[0], TW + rise, R1[1]], 0.25, METAL_D);
      for (const t of [0.34, 0.54]) {                       // two skylights on the north slope
        const a = mid(R0, R1, t);
        kit.box(a[0], TW + rise - 0.3, a[1] - 0.9, 1.4, 0.45, 1.1, WHITE, { rot: -0.133 });
      }
      // a small round louvre in the west gable
      west.box(west.L / 2 - 0.45, west.L / 2 + 0.45, TW + 0.55, TW + 1.45, -0.05, 0.08, STONE);
      west.panel(west.L / 2 - 0.32, west.L / 2 + 0.32, TW + 0.68, TW + 1.32, 0.1, STEEL);
    }

    {                                                     // its south face, towards Mechanical Engineering
      const f = face(HSW, r[5]);
      f.wall(0, f.L, base, TS, storeys(f, 0.3, f.L - 0.3, TS));
      plinth(f, 0, f.L); coping(f, 0, f.L, TS);
      downpipe(f, 0.6, TS - 0.25); downpipe(f, f.L - 0.6, TS - 0.25);
    }

    // ------------------------------------------------------------ south-west block and the linkway's west door
    {
      const f = face(r[5], r[6]), DOOR = 12.36, a = DOOR - 2.0, c = DOOR + 2.0;
      const holes = storeys(f, 0.3, f.L - 0.3, TS, { skip: [a - 0.3, c + 0.3] });
      const lo = (q) => q.y0 < G + 3;
      f.wall(0, a, base, TS, holes.filter((q) => (q.s0 + q.s1) / 2 < a));
      f.wall(c, f.L, base, TS, holes.filter((q) => (q.s0 + q.s1) / 2 > c));
      f.wall(a, c, FW + HEAD, TS, holes.filter((q) => !lo(q) && q.s0 < c && q.s1 > a)
        .map((q) => ({ ...q, s0: Math.max(a, q.s0), s1: Math.min(c, q.s1) })));
      plinth(f, 0, a); plinth(f, c, f.L);
      coping(f, 0, f.L, TS);
      downpipe(f, 0.9, TS - 0.25); downpipe(f, f.L - 0.9, TS - 0.25);
      // black steel door frame, as in the linkway photos, with a lamp either side
      f.box(a - 0.25, a, base, FW + HEAD, -0.1, 0.12, BLACK); f.box(c, c + 0.25, base, FW + HEAD, -0.1, 0.12, BLACK);
      f.box(a - 0.4, c + 0.4, FW + HEAD, FW + HEAD + 0.3, -0.05, 0.9, BLACK);
      for (const s of [a - 0.55, c + 0.55]) f.box(s - 0.1, s + 0.1, FW + 2.6, FW + 3.1, 0, 0.16, LAMP, SURF.lamp);

      // roofs: flat deck inside a parapet, with two low metal skillions and plant
      kit.flat([r[6], JN, HSW, r[5]], TS - 0.25, 0x66605c);
      coping(face(r[6], JN), 0, 11.1, TS);
      const k = face(r[5], r[6]);
      const shed = (s0, s1, d0, d1, h0, h1, col) => {
        const q = [k.at(s0, TS - 0.2 + h0, -d0), k.at(s1, TS - 0.2 + h0, -d0), k.at(s1, TS - 0.2 + h1, -d1), k.at(s0, TS - 0.2 + h1, -d1)];
        kit.quad(...q, col, SURF.slate);
        for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) kit.quad(q[i], q[j], q[j].clone().setY(TS - 0.25), q[i].clone().setY(TS - 0.25), WHITE);
      };
      shed(1, 9.5, 0.7, 8.6, 0.35, 1.2, METAL);
      shed(10.3, 16.5, 0.7, 7.4, 0.35, 1.1, METAL);
      shed(16.8, f.L - 1, 1.5, 7.8, 0.5, 1.3, METAL_D);
    }

    // ------------------------------------------------------------ hall roof: six bays, ridge north-south
    {
      const E = face(r[3], r[4]), Wd = Math.hypot(r[3][0] - r[2][0], r[3][1] - r[2][1]);
      const EY = TH - 0.45, RY = G + 13.15, LEN = 39, BAY = LEN / 6;
      const P = (s, d, y) => E.at(s, y, -d);              // d = metres in from the east wall
      kit.flat([r[2], r[3], r[4], HSW], TH - 0.6, 0x625d59);
      for (let i = 0; i < 6; i++) {
        const s0 = 0.4 + BAY * i, s1 = s0 + BAY - 0.14, col = i % 2 ? METAL : 0xa3a59f;
        kit.quad(P(s0, 0.6, EY), P(s1, 0.6, EY), P(s1, Wd / 2, RY), P(s0, Wd / 2, RY), col, SURF.slate);
        kit.quad(P(s0, Wd - 0.6, EY), P(s1, Wd - 0.6, EY), P(s1, Wd / 2, RY), P(s0, Wd / 2, RY), col, SURF.slate);
        for (const s of [s0, s1]) {
          kit.tri(P(s, 0.6, EY), P(s, Wd - 0.6, EY), P(s, Wd / 2, RY), METAL_D, 0);
          kit.beam(P(s, 0.6, EY + 0.04).toArray(), P(s, Wd / 2, RY + 0.04).toArray(), 0.14, WHITE);
          kit.beam(P(s, Wd - 0.6, EY + 0.04).toArray(), P(s, Wd / 2, RY + 0.04).toArray(), 0.14, WHITE);
        }
      }
      kit.beam(P(0.4, Wd / 2, RY + 0.1).toArray(), P(0.4 + LEN, Wd / 2, RY + 0.1).toArray(), 0.42, METAL_D);
      const rot = Math.atan2(-(r[4][1] - r[3][1]), r[4][0] - r[3][0]);
      for (const [s, d, w, h] of [[42, 3, 1.8, 1.1], [43.5, 7.2, 2.4, 0.9], [45.8, 3.6, 1.2, 0.7]]) {
        const q = P(s, d, TH - 0.6);
        kit.box(q.x, q.y, q.z, w, h, 1.3, 0xb9b8b0, { rot });
      }
    }

    // ------------------------------------------------------------ the linkway
    {
      const top = (x) => floorAt(x) + HEAD;
      const north = face(EA, WA), south = face(WB, EB);   // both face into the passage
      const lining = (f, y0, col) => {
        const q = [f.at(0, y0), f.at(f.L, y0), f.at(f.L, FE + HEAD), f.at(0, FE + HEAD)];
        kit.quad(...q, col, 0, f.n);
      };
      lining(north, base, WHITE); lining(south, base, WHITE);
      // timber floor in short pieces, then the ceiling
      const N = 24;
      for (let i = 0; i < N; i++) {
        const t0 = i / N, t1 = (i + 1) / N;
        for (let k = 0; k < 6; k++) {
          const at = (t, v, lift) => {
            const x = (WA[0] + (EA[0] - WA[0]) * t) * (1 - v) + (WB[0] + (EB[0] - WB[0]) * t) * v;
            const z = (WA[1] + (EA[1] - WA[1]) * t) * (1 - v) + (WB[1] + (EB[1] - WB[1]) * t) * v;
            return V(x, Math.max(floorAt(x), ground(x, z)) + lift, z);   // the stair landing outside runs a little way in
          };
          kit.quad(at(t0, k / 6, 0.13), at(t1, k / 6, 0.13), at(t1, (k + 1) / 6, 0.13), at(t0, (k + 1) / 6, 0.13),
            [JARRAH, 0x7a3b2a, 0x63301f][(i + k * 2) % 3], 0, UP);
        }
      }
      const ceil = [V(WA[0], top(WA[0]) - 0.02, WA[1]), V(EA[0], top(EA[0]) - 0.02, EA[1]), V(EB[0], top(EB[0]) - 0.02, EB[1]), V(WB[0], top(WB[0]) - 0.02, WB[1])];
      kit.quad(...ceil, 0xcfcdc6, 0, V(0, -1, 0));
      for (let t = 0.1; t < 1; t += 0.16) {
        const x = WA[0] + (EA[0] - WA[0]) * t, z = (WA[1] + WB[1]) / 2 + (EA[1] - WA[1]) * t;
        kit.box(x, top(x) - 0.22, z, 0.16, 0.2, 3.9, BLACK, { rot: -0.045 });
        kit.box(x + 1.4, top(x + 1.4) - 0.34, z, 0.34, 0.16, 0.34, LAMP, { surf: SURF.lamp });
        kit.box(x + 1.4, top(x + 1.4) - 0.19, z, 0.04, 0.17, 0.04, BLACK);
      }
      // north side (s from the east door): glass to the workshop, the black stair, perforated panels above
      const fl = FW + 0.08, gy = fl + 3.0;
      north.panel(3.2, 15.2, fl, gy, 0.02, 0x55666c, SURF.glass);
      for (let s = 3.2; s <= 15.21; s += 1.5) north.panel(s - 0.035, s + 0.035, fl, gy, 0.035, ALU);
      north.panel(3.2, 15.2, fl + 1.05, fl + 1.12, 0.04, ALU);
      const band = (a, c, w, o, col) => {                  // a sloped strip from [s, y] to [s, y]
        const dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy), ex = (-dy / L) * w / 2, ey = (dx / L) * w / 2;
        kit.quad(north.at(a[0] - ex, a[1] - ey, o), north.at(c[0] - ex, c[1] - ey, o), north.at(c[0] + ex, c[1] + ey, o), north.at(a[0] + ex, a[1] + ey, o), col, 0, north.n);
      };
      // perforated sheet: the head band and the solid ends
      north.panel(0.2, 3.2, fl, FE + HEAD - 0.05, 0.05, PANEL);
      north.panel(15.2, north.L - 0.2, fl, FE + HEAD - 0.05, 0.05, PANEL);
      north.panel(3.2, 15.2, gy, FE + HEAD - 0.05, 0.05, PANEL);
      let h = 7;
      for (let s = 0.45; s < north.L - 0.4; s += 0.34) {
        for (let y = (s < 3.1 || s > 15.3 ? fl + 0.3 : gy + 0.2); y < FE + HEAD - 0.2; y += 0.34) {
          h = (h * 137 + 71) % 997;
          if (h % 5 < 2) continue;
          const d = 0.03 + (h % 7) * 0.012;
          kit.quad(north.at(s - d, y, 0.062), north.at(s, y - d, 0.062), north.at(s + d, y, 0.062), north.at(s, y + d, 0.062), 0x35302f, 0, north.n);
        }
      }
      for (const [apex, half] of [[8.2, 4.6], [17.4, 2.0]]) {   // the folded black soffits over the stairs
        const y1 = FE + HEAD - 0.45;
        band([apex - half, fl], [apex, y1], 0.5, 0.075, BLACK);
        band([apex, y1], [apex + half, fl], 0.5, 0.08, BLACK);
      }
      for (let i = 0; i < 12; i++) north.box(4.9 + i * 0.36, 5.3 + i * 0.36, fl + i * 0.23, fl + i * 0.23 + 0.07, 0.02, 0.45, BLACK);
      band([4.9, fl], [9.2, fl + 2.75], 0.16, 0.47, BLACK);
      band([4.9, fl + 0.95], [9.2, fl + 3.7], 0.06, 0.47, STEEL);
      // south side: the frosted teal room and white-painted brick with a sign board
      south.box(7.5, 12.5, FW - 0.1, FW + 3.1, -0.02, 0.22, TEAL);
      for (let s = 7.5; s <= 12.6; s += 1.25) south.panel(s - 0.025, s + 0.025, FW, FW + 3.1, 0.235, ALU);
      south.panel(3.0, 4.6, FW + 1.0, FW + 2.3, 0.02, 0x1f3f66);
      south.panel(15.5, 19.5, FW + 0.9, FW + 2.6, 0.02, 0x55666c, SURF.glass);
      for (let s = 15.5; s <= 19.6; s += 1.0) south.panel(s - 0.03, s + 0.03, FW + 0.9, FW + 2.6, 0.035, STEEL);
    }

    return {
      // two rings either side of the linkway, plus the annex
      colliders: [[r[0], r[1], r[2], r[3], EA, WA, r[6], r[7]], [WB, EB, r[4], r[5]], ANNEX],
      clear: [ANNEX, r, [[186, 58], [192.4, 58], [191, 69], [186, 68.5]]],
    };
  },
};
