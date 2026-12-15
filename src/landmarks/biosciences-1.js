// BioSciences 1 (Building 123) on Tin Alley: cream glazed brick shot with tan courses, two ribbon windows under
// folded white metal hoods, a tall wedge-shaped entry cut into the wall, and at the west end angular silver-panelled
// volumes riding on a buff-brick base. From Google Street View (Tin Alley, 2014) and 2017/2019 photospheres;
// the south face is mostly hidden by the garden and is inferred.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

const CREAM = 0xd9d3b9, TAN = 0xc4a462, BUFF = 0xae8a5a, METAL = 0xc3c6c6, METAL2 = 0xaeb3b6, JOINT = 0x8e9498;
const PANE = 0x55646a, BAR = 0xdfe0da, YELLOW = 0xc99a26, ORANGE = 0xb4522a;
const TOP = 8.6;                                  // parapet of the brick range (the alley falls about 2 m westward)
const LOW = [-0.05, 1.6], HIGH = [4.5, 6.1];      // the two ribbons
const DOOR_X = -51;

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default {
  id: 'biosciences-1', name: 'BioSciences 1 (Building 123)',
  replaces: ['w22881703'],
  build({ kit, ground, b }) {
    const bd = b('w22881703'), r = bd.r, base = bd.y0 - 0.9;
    let seed = 123;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const colliders = [r];

    const face = (p0, p1) => {
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
      const n = V(uz, 0, -ux), rot = Math.atan2(-uz, ux);
      const at = (u, y, o = 0) => V(p0[0] + ux * u + n.x * o, y, p0[1] + uz * u + n.z * o);
      const rect = (u0, u1, y0, y1, o, color, surf = 0) =>
        kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), color, surf, n);
      const slab = (u0, u1, y0, y1, o0, o1, color, surf = 0) => {
        const c = at((u0 + u1) / 2, 0, (o0 + o1) / 2);
        kit.box(c.x, y0, c.z, u1 - u0, y1 - y0, o1 - o0, color, { rot, surf });
      };
      const gy = (u, o = 0.5) => { const q = at(u, 0, o); return ground(q.x, q.z); };
      return { p0, p1, L, n, at, rect, slab, gy };
    };
    const edge = (i) => face(r[i], r[(i + 1) % r.length]);

    /** White-framed lights filling a ribbon from u0 to u1. */
    const lights = (f, u0, u1, [y0, y1], o) => {
      f.rect(u0, u1, y0, y1, o, PANE, SURF.glass);
      const n = Math.max(1, Math.round((u1 - u0) / 1.25));
      for (let k = 0; k <= n; k++) { const u = u0 + ((u1 - u0) * k) / n; f.rect(u - 0.045, u + 0.045, y0, y1, o + 0.03, BAR); }
      f.rect(u0, u1, y0 - 0.02, y0 + 0.07, o + 0.04, BAR);
      f.rect(u0, u1, y1 - 0.07, y1 + 0.02, o + 0.04, BAR);
    };

    /**
     * A folded metal hood over a ribbon: in section a wedge from the wall at yTop out to a nose and back to yBot,
     * dying into the wall at both ends. Bent in ~3 m leaves of two greys.
     */
    const hood = (f, u0, u1, yBot, yTop, depth, taper = 1.8) => {
      const n = Math.max(3, Math.round((u1 - u0) / 3));
      const stations = [[u0, 0]];
      for (let k = 0; k <= n - 2; k++) {
        const u = u0 + taper + ((u1 - u0 - 2 * taper) * k) / Math.max(1, n - 2);
        stations.push([u, depth * (k % 2 ? 0.82 : 1)]);
      }
      stations.push([u1, 0]);
      for (let k = 0; k + 1 < stations.length; k++) {
        const [a, da] = stations[k], [c, dc] = stations[k + 1];
        const nose = (d) => yBot + (yTop - yBot) * 0.3 * (d / depth) + (yTop - yBot) * 0.1;
        const A = f.at(a, yTop, 0.02), C = f.at(c, yTop, 0.02), An = f.at(a, nose(da), da + 0.02), Cn = f.at(c, nose(dc), dc + 0.02);
        const Ab = f.at(a, yBot, 0.02), Cb = f.at(c, yBot, 0.02);
        const col = k % 2 ? METAL : METAL2;
        kit.quad(A, C, Cn, An, col, 0, f.n.clone().add(V(0, 1.1, 0)));
        kit.quad(An, Cn, Cb, Ab, k % 2 ? 0x9da2a6 : 0xb4b8ba, 0, f.n.clone().add(V(0, -0.8, 0)));
        kit.beam([An.x, An.y, An.z], [A.x, A.y, A.z], 0.035, JOINT);
      }
    };

    /** Tan header courses scattered through the cream brick in short broken runs. */
    const streaks = (f, u0, u1, y0, y1, keep, density = 0.55) => {
      const count = Math.round((u1 - u0) * (y1 - y0) * density * 0.28);
      for (let k = 0; k < count; k++) {
        const len = 0.5 + rnd() * 1.8, u = u0 + rnd() * Math.max(0, u1 - u0 - len);
        const y = y0 + Math.floor((rnd() * (y1 - y0)) / 0.172) * 0.172;
        if (keep.some(([a, c, b0, b1]) => u + len > a && u < c && y + 0.09 > b0 && y < b1)) continue;
        if (y < f.gy(u)) continue;
        f.rect(u, u + len, y, y + 0.086, 0.012, TAN);
      }
    };

    const skirt = (f, u0, u1, color = 0x8d877d) => {
      const n = Math.max(1, Math.ceil((u1 - u0) / 3));
      for (let k = 0; k < n; k++) {
        const a = u0 + ((u1 - u0) * k) / n, c = u0 + ((u1 - u0) * (k + 1)) / n;
        kit.quad(f.at(a, base, 0.03), f.at(c, base, 0.03), f.at(c, f.gy(c) + 0.3, 0.03), f.at(a, f.gy(a) + 0.3, 0.03), color, 0, f.n);
      }
    };

    // ---------- the Tin Alley front (edge 17, west to east) ----------
    const N = edge(17);
    const uDoor = ((DOOR_X - N.p0[0]) / (N.p1[0] - N.p0[0])) * N.L;
    const WEST = 12;                                           // metres of the west end that are silver over buff brick
    {
      const hw = 2.7, apex = 5.9, g = N.gy(uDoor, 0.2);
      // wall up to the parapet, with the wedge-shaped entry cut out of it (triangular hole)
      const shape = [[WEST, base], [N.L, base], [N.L, TOP], [WEST, TOP]];
      const hole = [[uDoor - hw, g - 0.05], [uDoor + hw * 0.65, g - 0.05], [uDoor + 0.9, apex]];
      const to2 = (q) => q.map(([u, y]) => new THREE.Vector2(u, y));
      const all = [...shape, ...hole];
      for (const t of THREE.ShapeUtils.triangulateShape(to2(shape), [to2(hole)])) {
        const [a, c, d] = t.map((i) => N.at(all[i][0], all[i][1]));
        kit.tri(a, c, d, CREAM, SURF.brick, N.n);
      }
      // the recess: yellow splayed reveals, an orange flank and glass doors
      const D = 1.5;
      for (let i = 0; i < 3; i++) {
        const [au, ay] = hole[i], [cu, cy] = hole[(i + 1) % 3];
        if (i === 0) continue;
        kit.quad(N.at(au, ay), N.at(cu, cy), N.at(cu, cy, -D), N.at(au, ay, -D), YELLOW, 0,
          V((uDoor - (au + cu) / 2), 2 - (ay + cy) / 2, 0).applyAxisAngle(V(0, 1, 0), Math.atan2(-(N.p1[1] - N.p0[1]), N.p1[0] - N.p0[0])));
      }
      kit.tri(N.at(hole[0][0], hole[0][1], -D), N.at(hole[1][0], hole[1][1], -D), N.at(hole[2][0], hole[2][1], -D), YELLOW, 0, N.n);
      N.rect(uDoor - hw + 0.35, uDoor - 0.95, g, g + 2.2, -D + 0.04, ORANGE);
      lights(N, uDoor - 0.95, uDoor + 1.35, [g + 0.02, g + 2.5], -D + 0.06);
      N.rect(uDoor - 0.95, uDoor + 1.35, g + 2.5, g + 2.75, -D + 0.07, METAL2);
      N.rect(uDoor - 0.55, uDoor - 0.25, g + 1.15, g + 1.45, -D + 0.12, 0x2b5b9c);
      // slanting metal edge to the western side of the wedge
      const p = N.at(hole[0][0], g, 0.05), q = N.at(hole[2][0], apex, 0.05);
      kit.beam([p.x, p.y, p.z], [q.x, q.y, q.z], 0.14, METAL2);
      // a leaning fin of brick marks the step between the two halves of the front
      const fin = [N.at(uDoor + hw * 0.65, g - 0.2, 0.55), N.at(uDoor + hw * 0.65 + 0.9, g - 0.2, 0.02), N.at(uDoor + 1.3, TOP, 0.02)];
      kit.tri(fin[0], fin[1], fin[2], CREAM, SURF.brick, N.n.clone().add(V(0.4, 0.1, 0)));
      kit.tri(fin[0], fin[2], N.at(uDoor + hw * 0.65, g - 0.2, 0.02), TAN, SURF.brick, V(-1, 0.1, -0.3));
    }

    // ribbons: west of the entry long and hooded at both levels, east of it shorter
    const RIBBONS = [
      [WEST + 1.5, uDoor - 3.2, LOW, 1.0], [WEST - 1, uDoor - 1.8, HIGH, 0.55],
      [uDoor + 3.6, N.L - 1.4, LOW, 0.3], [uDoor + 3.4, N.L - 1.0, HIGH, 0.4],
    ];
    const keep = [[uDoor - 3, uDoor + 2.6, base, 6.0]];
    for (const [u0, u1, lv, depth] of RIBBONS) {
      const a = Math.max(u0, WEST + 0.15);
      lights(N, a, u1, lv, 0.04);
      hood(N, u0, u1 + 0.4, lv[1], lv[1] + (depth > 0.7 ? 1.05 : 0.65), depth, depth > 0.7 ? 2.2 : 1.3);
      N.slab(a, u1, lv[0] - 0.14, lv[0], 0, 0.12, BAR);
      keep.push([a - 0.1, u1 + 0.1, lv[0] - 0.2, lv[1] + 0.9]);
    }
    // the projecting dark-framed window near the middle
    N.slab(WEST + 7, WEST + 9.6, LOW[0] + 0.15, LOW[1] - 0.15, 0.03, 0.45, 0x3a4348);
    N.rect(WEST + 7.12, WEST + 9.48, LOW[0] + 0.27, LOW[1] - 0.27, 0.47, PANE, SURF.glass);
    streaks(N, WEST, N.L, -2.2, TOP - 0.4, keep, 2.4);
    skirt(N, WEST, uDoor - 3);
    skirt(N, uDoor + 2.6, N.L);
    N.slab(WEST, N.L, TOP - 0.12, TOP + 0.08, -0.3, 0.1, METAL);

    // ---------- the west end: buff brick below, folded silver volumes above ----------
    const panels = (f, u0, u1, y0, y1, o, step = 1.15) => {
      for (let u = u0 + step; u < u1 - 0.2; u += step) f.rect(u - 0.012, u + 0.012, y0, y1, o + 0.012, JOINT);
      for (let y = y0 + 2.3; y < y1 - 0.3; y += 2.3) f.rect(u0, u1, y - 0.012, y + 0.012, o + 0.014, JOINT);
    };
    const SILL = 0.55;
    N.rect(0, WEST, base, SILL, 0, BUFF, SURF.brick);
    lights(N, WEST - 3.4, WEST - 0.6, [-0.9, 0.3], 0.04);
    N.rect(2.2, 3.4, N.gy(2.8) - 0.05, N.gy(2.8) + 2.2, 0.04, 0x5a4a3c);              // service door
    skirt(N, 0, WEST);
    {
      // the silver volume leans out over the footpath in three folds
      const folds = [[0, 0.5], [3.6, 1.3], [6.8, 0.45], [9.4, 1.1], [WEST, 0.2]];
      for (let k = 0; k + 1 < folds.length; k++) {
        const [a, oa] = folds[k], [c, oc] = folds[k + 1], y1 = TOP + 1.3;
        const A = N.at(a, SILL + 0.6, oa), C = N.at(c, SILL + 0.6, oc), D = N.at(c, y1, oc), E = N.at(a, y1, oa);
        kit.quad(A, C, D, E, k % 2 ? METAL : METAL2, 0, N.n);
        kit.quad(N.at(a, SILL, 0), N.at(c, SILL, 0), C, A, METAL2, 0, V(0, -1, -0.3));
        kit.quad(E, D, N.at(c, y1, -0.3), N.at(a, y1, -0.3), METAL, 0, V(0, 1, 0));
        kit.beam([C.x, C.y, C.z], [D.x, D.y, D.z], 0.05, JOINT);
        for (const y of [3.6, 6.6]) {
          const p = N.at(a, y, oa + 0.015), q = N.at(c, y, oc + 0.015);
          kit.beam([p.x, p.y, p.z], [q.x, q.y, q.z], 0.03, JOINT);
        }
      }
      // wedge-shaped window pods
      for (const [u, y, o] of [[4.3, 4.2, 1.2], [10, 2.6, 1.0]]) {
        N.slab(u, u + 1.6, y, y + 1.3, o - 0.4, o + 0.35, BAR);
        N.rect(u + 0.12, u + 1.48, y + 0.15, y + 1.15, o + 0.37, PANE, SURF.glass);
      }
      // sharp prows where the folds project
      for (const [u, y, o] of [[3.6, 7.6, 1.3], [9.4, 5.0, 1.1]]) {
        const tip = N.at(u, y, o + 0.9);
        const pts = [N.at(u - 1.5, y, o - 0.2), N.at(u, y + 1.1, o - 0.1), N.at(u + 1.5, y, o - 0.2), N.at(u, y - 1.1, o - 0.1)];
        for (let k = 0; k < 4; k++) kit.tri(pts[k], pts[(k + 1) % 4], tip, k % 2 ? METAL : METAL2, 0, N.n.clone().add(V(0, k < 2 ? 0.6 : -0.6, 0)));
      }
    }

    // ---------- the other sides ----------
    const STEEL = new Set([8, 9, 10, 11, 12, 13, 14, 15, 16]);
    for (let i = 0; i < r.length; i++) {
      if (i === 17) continue;
      const f = edge(i);
      if (STEEL.has(i)) {
        f.rect(0, f.L, base, SILL, 0, BUFF, SURF.brick);
        f.rect(0, f.L, SILL, TOP + 1.3, 0, i % 2 ? METAL : METAL2);
        panels(f, 0, f.L, SILL, TOP + 1.3, 0);
        if (f.L > 3) lights(f, 0.6, f.L - 0.6, [2.6, 3.8], 0.035);
        skirt(f, 0, f.L);
        continue;
      }
      const openings = [], marks = [];
      if (f.L > 3.2) for (const [y0, y1] of [LOW, [2.6, 3.7], HIGH]) {
        if (y0 < f.gy(f.L / 2) + 0.3) continue;
        openings.push({ u: 0.7, w: f.L - 1.4, sill: y0 - base, h: y1 - y0 });
        marks.push([0.7, f.L - 0.7, y0, y1]);
      }
      kit.wall(f.p0, f.p1, base, TOP, CREAM, { openings, depth: 0.12, glass: PANE, trim: BAR, surf: SURF.brick });
      for (const [u0, u1, y0, y1] of marks) {
        const n = Math.max(1, Math.round((u1 - u0) / 1.25));
        for (let k = 1; k < n; k++) { const u = u0 + ((u1 - u0) * k) / n; f.rect(u - 0.04, u + 0.04, y0, y1, -0.09, BAR); }
        if (y0 === HIGH[0]) hood(f, u0 - 0.4, u1 + 0.4, y1, y1 + 0.55, 0.4, 1.0);
      }
      streaks(f, 0, f.L, -1.6, TOP - 0.4, marks.map(([a, c, b0, b1]) => [a - 0.1, c + 0.1, b0 - 0.1, b1 + 0.6]), 1.6);
      f.slab(0, f.L, TOP - 0.12, TOP + 0.08, -0.3, 0.1, METAL);
      skirt(f, 0, f.L);
    }

    // south-west entry: round concrete column under the overhang, a ramp landing and its rails
    {
      const cx = -100.2, cz = -272.6, g = ground(cx, cz);
      kit.cylinder(cx, g - 0.3, cz, 0.32, 3.9, P.concrete, { seg: 10 });
      kit.box(-99.3, g + 3.5, -273.7, 3.4, 0.35, 5.4, METAL, {});
      for (const z of [-271.2, -275.2]) {
        kit.beam([-101.4, g + 0.95, z], [-98.6, ground(-98.6, z) + 1.0, z], 0.06, 0xbfc3c6);
        for (const x of [-101.4, -100, -98.8]) kit.box(x, ground(x, z), z, 0.06, 0.98, 0.06, 0xbfc3c6);
      }
      colliders.push({ r: [[cx - 0.35, cz - 0.35], [cx + 0.35, cz - 0.35], [cx + 0.35, cz + 0.35], [cx - 0.35, cz + 0.35]] });
    }

    // ---------- roof: deck, set-back plant rooms, ducts and fans ----------
    kit.flat(r, TOP - 0.35, 0x8f8f8c);
    const room = (x, z, w, h, d, color) => kit.box(x, TOP - 0.35, z, w, h, d, color, { rot: -0.157 });
    room(-92.5, -279.5, 5.5, 2.4, 7.5, METAL2);
    room(-78, -279, 15, 1.9, 5, 0x9da1a2);
    room(-60, -276, 6, 1.4, 4, METAL2);
    for (let k = 0; k < 6; k++) kit.cylinder(-84 + k * 2.3, TOP + 1.55, -278.6 + k * 0.36, 0.7, 0.45, 0x6d7174, { seg: 8 });
    for (let k = 0; k < 8; k++) {
      const x = -73 + k * 3.4, z = -276 + k * 0.5;
      kit.cylinder(x, TOP - 0.35, z, 0.22, 1.2 + rnd(), METAL, { seg: 6 });
    }
    kit.beam([-86, TOP + 0.2, -274], [-62, TOP + 0.2, -271.5], 0.55, METAL);
    kit.beam([-70, TOP + 0.3, -280], [-48, TOP + 0.3, -276], 0.45, 0xa3a7a9);

    // ---------- brush fences: along the alley east of the building, and round the western yard ----------
    const fence = (p0, p1, h = 1.9) => {
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), n = Math.ceil(L / 0.55), rot = Math.atan2(-dz, dx);
      for (let k = 0; k < n; k++) {
        const x = p0[0] + (dx * (k + 0.5)) / n, z = p0[1] + (dz * (k + 0.5)) / n, g = ground(x, z);
        kit.box(x, g - 0.2, z, L / n + 0.02, h + 0.2 + rnd() * 0.1, 0.16 + (k % 2) * 0.03, k % 3 ? 0x74604a : 0x665440, { rot });
        for (const y of [0.45, h - 0.35]) kit.box(x, g + y, z, L / n + 0.02, 0.06, 0.24, 0x54473a, { rot });
        kit.box(x, g + h, z, L / n + 0.02, 0.16, 0.26, 0x7d6a50, { rot });
      }
      const nx = (-dz / L) * 0.15, nz = (dx / L) * 0.15;
      colliders.push({ r: [[p0[0] + nx, p0[1] + nz], [p1[0] + nx, p1[1] + nz], [p1[0] - nx, p1[1] - nz], [p0[0] - nx, p0[1] - nz]], top: Math.max(ground(...p0), ground(...p1)) + h });
    };
    fence([-35.5, -276.3], [-18.5, -273.8]);
    fence([-102.6, -286.6], [-103.2, -272.4]);

    return { colliders };
  },
};
