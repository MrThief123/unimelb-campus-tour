// Old Quadrangle (Building 150). North, east and west wings 1854-57, north annexe 1875, south side 1969.
// Everything is laid out in a local frame squared to the quad lawn: u runs east, v runs south, (0,0) = north-west
// corner of the OSM courtyard hole. The lawn is ringed by cloisters you can walk through; ways in are the east-west
// walk along the north side (open at both ends) and the five open arches of the south front, facing South Lawn.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { flight } from '../levels.js';

const O = [55.69, -113.32], C = 0.9909, S = 0.1340, ROT = -Math.atan2(S, C);
const xz = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const STONE = 0xcbae84, STONE2 = 0xc0a178, TRIM = 0xdfc9a2, BACK = 0xb3966f, CAP = 0x6e6762, SLATE = 0x565360;
const GLASS = 0x3f4550, BRICK = 0xa25a3c, PLASTER = 0xd59a5c, RIB = 0xbfa884, TIMBER = 0x553522, IRON = 0x2e2a2b;
const PALE = 0xd6c6a3, PALE_TRIM = 0xe6d7b4, FRAME = 0x6e3d2c, STEP = [0x9b958c, 0xa39d93];
const JUNIPER = [0x3f5a3c, 0x4b6641, 0x36503a, 0x55704a];
// South front: five arches about the middle of the quad; loggia floor a little above the lawn, four steps down.
const MID = 11.17, BAY = 4, ARCHES = [-2, -1, 0, 1, 2].map((k) => MID + k * BAY), OPEN = 2.75;
const FRONT = 36.3, LAND = 37.5, FOOT = 39.6;
const FLAGS = [0x9c8f80, 0xa29484, 0x968a7d, 0xa69783, 0x998c7e];

export default {
  id: 'old-quadrangle', name: 'Old Quadrangle',
  replaces: ['r15584008', 'w459734246'],
  terrain({ world, ground }) {
    for (const s of world.steps || []) if (s.id === 1155959646) s.mode = 'omit';     // the old stoop and its rails
    const floor = ground(...xz(MID, FRONT)) + 0.4, foot = ground(...xz(MID, FOOT));
    return [
      { ring: [xz(-3.8, 23), xz(26.1, 23), xz(26.1, LAND), xz(-3.8, LAND)], y: (x, z) => Math.max(floor, ground(x, z)) },
      flight(xz(11, LAND), xz(11, FOOT), 23.6, floor, foot),
    ];
  },
  build({ kit, world, ground }) {
    const colliders = [];
    const P = (u, y, v) => { const [x, z] = xz(u, v); return V3(x, y, z); };
    const g = (u, v) => ground(...xz(u, v));
    const solid = (u0, u1, v0, v1, top = 25) => colliders.push({ r: [xz(u0, v0), xz(u1, v0), xz(u1, v1), xz(u0, v1)], top });
    const box = (u, y, v, w, h, d, col, o = {}) => { const [x, z] = xz(u, v); kit.box(x, y, z, w, h, d, col, { rot: ROT, ...o }); };
    const bar = (a, b, t, col, o) => kit.beam([a.x, a.y, a.z], [b.x, b.y, b.z], t, col, o);

    // A wall plane facing 'n','s','e' or 'w' at v (n/s) or u (e/w) = line, covering a..b of the other axis.
    const plane = (dir, line, a, b) => {
      const ns = dir === 'n' || dir === 's', fwd = dir === 'n' || dir === 'e';
      const s0 = fwd ? a : b, s1 = fwd ? b : a, sign = dir === 's' || dir === 'e' ? 1 : -1;
      const uv = (s, out = 0) => (ns ? [s, line + sign * out] : [line + sign * out, s]);
      return { dir, line, a, b, L: b - a, uv, p0: xz(...uv(s0)), p1: xz(...uv(s1)),
        local: (s) => (fwd ? s - a : b - s), pt: (s, y, out = 0) => { const q = uv(s, out); return P(q[0], y, q[1]); },
        yaw: ns ? ROT : ROT + Math.PI / 2 };
    };
    // Box lying along a plane: centred at s, standing on y, `out` = distance its centre sits proud of the face.
    const along = (f, s, y, len, h, d, col, out = 0, o = {}) => {
      const [x, z] = xz(...f.uv(s, out));
      kit.box(x, y, z, len, h, d, col, { rot: f.yaw, ...o });
    };
    // A moulding or block on a face without its unseen back and bottom (8 triangles). `back` adds the rear face.
    const block = (f, s, y, len, h, d, col, out = 0, back = false, sides = true) => {
      const q = (ds, dy, o) => f.pt(s + ds * len / 2, y + dy * h, out + o * d / 2);
      const n = f.pt(f.a, 0, 1).sub(f.pt(f.a, 0, 0)), t = f.pt(f.a + 1, 0).sub(f.pt(f.a, 0));
      kit.quad(q(-1, 0, 1), q(1, 0, 1), q(1, 1, 1), q(-1, 1, 1), col, 0, n);
      kit.quad(q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), q(-1, 1, -1), col, 0, V3(0, 1, 0));
      if (sides) for (const k of [-1, 1]) kit.quad(q(k, 0, 1), q(k, 1, 1), q(k, 1, -1), q(k, 0, -1), col, 0, t.clone().multiplyScalar(k));
      if (back) kit.quad(q(-1, 0, -1), q(1, 0, -1), q(1, 1, -1), q(-1, 1, -1), col, 0, n.clone().negate());
    };
    // Flat strip from a to b, `w` wide, facing n (2 triangles): mullions, ribs.
    const strip = (a, b, w, col, n) => {
      const side = b.clone().sub(a).cross(n).normalize().multiplyScalar(w / 2);
      kit.quad(a.clone().add(side), b.clone().add(side), b.clone().sub(side), a.clone().sub(side), col, 0, n);
    };
    const band = (f, y, col = TRIM, h = 0.22, proud = 0.14) => block(f, (f.a + f.b) / 2, y, f.L + 0.05, h, proud * 2, col);

    // Crenellated parapet. y = top of the wall below. dark = slate-capped merlons (cloister and courtyard).
    const crenel = (f, y, { dark = false, step = 2.8, h = 0.5, col = STONE } = {}) => {
      band(f, y - 0.62, TRIM, 0.2, 0.17);
      block(f, (f.a + f.b) / 2, y - 0.02, f.L, 0.14, 0.42, TRIM, -0.12, true);
      const n = Math.max(1, Math.round(f.L / step)), w = f.L / n;
      for (let i = 0; i < n; i++) {
        const s = f.a + (i + 0.5) * w;
        block(f, s, y + 0.1, w * 0.56, h, 0.34, col, -0.12, true);
        block(f, s, y + 0.1 + h, w * 0.66, 0.14, 0.46, dark ? CAP : TRIM, -0.1, false, false);
      }
    };

    // Stepped buttress with sloped, dark weatherings.
    const buttress = (f, s, y0, y1, d = 0.55, w = 0.55) => {
      const mid = y0 + (y1 - y0) * 0.58;
      block(f, s, y0, w + 0.16, 0.75, d + 0.12, STONE2, (d + 0.12) / 2, false, y1 - y0 > 4.5);
      block(f, s, y0 + 0.75, w, mid - y0 - 0.75, d, STONE, d / 2);
      block(f, s, mid, w * 0.86, y1 - mid - 0.4, d * 0.62, STONE, d * 0.31);
      for (const [y, dd, h] of [[mid, d, 0.45], [y1 - 0.4, d * 0.62, 0.4]]) {
        const q = [-w / 2 - 0.06, w / 2 + 0.06].map((k) => [f.pt(s + k, y - 0.05, dd + 0.08), f.pt(s + k, y + h, 0.02)]);
        kit.quad(q[0][0], q[1][0], q[1][1], q[0][1], CAP, 0, f.pt(s, 1, 1).sub(f.pt(s, 0, 0)));
        for (let e = 0; e < 2; e++) kit.tri(q[e][0], q[e][1], f.pt(s + (e ? 1 : -1) * (w / 2 + 0.06), y - 0.05, 0.02), CAP, 0, f.pt(s + (e ? 1 : -1), 0).sub(f.pt(s, 0)));
      }
    };

    // Wall with rectangular Tudor windows. wins: [{s, w, sill, h, lights}] sill/y are absolute heights.
    const wall = (f, y0, y1, wins = [], col = STONE) => {
      kit.wall(f.p0, f.p1, y0, y1, col, { depth: 0.28, glass: GLASS, trim: TRIM, openings: wins.map((o) => ({ u: f.local(o.s) - o.w / 2, w: o.w, sill: o.sill - y0, h: o.h, arch: o.arch || 'flat' })) });
      for (const o of wins) {
        const top = o.sill + o.h, l = o.lights || 2;
        block(f, o.s, top + 0.1, o.w + 0.45, 0.17, 0.24, TRIM, 0.06);             // hood mould
        block(f, o.s, o.sill - 0.16, o.w + 0.28, 0.16, 0.26, TRIM, 0.06, false, false);
        const n = f.pt(o.s, 0, 1).sub(f.pt(o.s, 0, 0));
        for (let i = 1; i < l; i++) strip(f.pt(o.s - o.w / 2 + i * o.w / l, o.sill, -0.2), f.pt(o.s - o.w / 2 + i * o.w / l, top, -0.2), 0.1, TRIM, n);
        if (o.h > 2) strip(f.pt(o.s - o.w / 2, o.sill + o.h * 0.56, -0.19), f.pt(o.s + o.w / 2, o.sill + o.h * 0.56, -0.19), 0.12, TRIM, n);
      }
    };
    // Evenly spaced windows for a run of wall: n bays, each window in every storey.
    const bays = (a, b, n, storeys) => Array.from({ length: n }, (_, i) => a + (b - a) * (i + 0.5) / n)
      .flatMap((s) => storeys.map((t) => ({ s, ...t })));
    // Full outer facade: plinth, windows, string course, buttresses between bays, parapet.
    const facade = (f, top, n, { lo = 1.3, hi = 6.2, w = 1.7, butt = true, y0 } = {}) => {
      const base = Math.min(g(...f.uv(f.a)), g(...f.uv(f.b)));
      const gm = g(...f.uv((f.a + f.b) / 2));
      wall(f, y0 ?? base - 0.6, top, bays(f.a, f.b, n, [{ w, sill: gm + lo, h: 2.6, lights: 2 }, { w, sill: gm + hi, h: 2.8, lights: 3 }]));
      band(f, gm + 0.55, STONE2, 0.25, 0.12);
      band(f, gm + 4.85, TRIM, 0.2, 0.12);
      if (butt) for (let i = 0; i <= n; i++) {
        const s = f.a + f.L * i / n;
        buttress(f, Math.min(Math.max(s, f.a + 0.3), f.b - 0.3), base - 0.3, top - 1.1, 0.42, 0.5);
      }
      crenel(f, top);
    };

    // Four-centred arch wall with open (walk-through) arches, both faces. arches: [{s, w, base}]
    const arcade = (f, y0, y1, arches, { depth = 0.6, col = STONE, trim = TRIM, hood = true, spring = 2.35, rise = 0.95, point = 0.26 } = {}) => {
      const H = y1 - y0, L = f.L, v2 = (a, b) => new THREE.Vector2(a, b);
      const at = (p, off = 0) => { const s = f.dir === 'n' || f.dir === 'e' ? f.a + p.x : f.b - p.x; return f.pt(s, y0 + p.y, -off); };
      const n = f.pt(f.a, 0, 1).sub(f.pt(f.a, 0, 0)).normalize();
      // the profile runs down to y0, so the outline is one notched polygon (holes may not touch the outline)
      const profiles = arches.map((o) => {
        const c = f.local(o.s), hw = o.w / 2, sp = o.base - y0 + spring, k = hw * rise, pts = [];
        for (let i = 0; i <= 8; i++) {
          const q = i / 8, x = c - hw + q * o.w, e = Math.abs(x - c) / hw;
          pts.push(v2(x, sp + k * ((1 - point) * Math.sqrt(Math.max(0, 1 - e * e)) + point * (1 - e))));
        }
        return { c, hw, sp, k, pts };
      }).sort((a, b) => a.c - b.c);
      const outline = [v2(0, 0)];
      for (const p of profiles) outline.push(v2(p.c - p.hw, 0), ...p.pts, v2(p.c + p.hw, 0));
      outline.push(v2(L, 0), v2(L, H), v2(0, H));
      for (const t of THREE.ShapeUtils.triangulateShape(outline, [])) {
        const [a, b, c] = t.map((i) => outline[i]);
        kit.tri(at(a), at(b), at(c), col, SURF.stone, n);
        kit.tri(at(a, depth), at(b, depth), at(c, depth), col, SURF.stone, n.clone().negate());
      }
      for (const p of profiles) {
        const path = [v2(p.c - p.hw, 0), ...p.pts, v2(p.c + p.hw, 0)], mid = at(v2(p.c, p.sp * 0.6), depth / 2);
        for (let i = 0; i + 1 < path.length; i++) {
          const a = path[i], b = path[i + 1];
          kit.quad(at(a), at(b), at(b, depth), at(a, depth), trim, 0, mid.clone().sub(at(v2((a.x + b.x) / 2, (a.y + b.y) / 2), depth / 2)));
        }
        if (hood) for (let i = 0; i + 1 < p.pts.length; i++) {           // raised moulding round the head
          const a = p.pts[i], b = p.pts[i + 1];
          const grow = (q, d) => v2(p.c + (q.x - p.c) * (1 + d / p.hw), q.y + d);
          kit.quad(at(grow(a, 0.08), -0.06), at(grow(b, 0.08), -0.06), at(grow(b, 0.28), -0.06), at(grow(a, 0.28), -0.06), trim, 0, n);
        }
      }
    };

    // Groin vault over one bay of a walk, with ribs.
    const vault = (u0, u1, v0, v1, col, across = 3) => {
      const gy = g((u0 + u1) / 2, (v0 + v1) / 2), s = gy + 2.75, a = gy + 4.3, um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
      const corners = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], apex = P(um, a, vm), down = V3(0, -1, 0);
      for (let i = 0; i < 4; i++) {
        const p = corners[i], q = corners[(i + 1) % 4];
        const edge = [0, 0.22, 0.5, 0.78, 1].map((t, k) => P(p[0] + (q[0] - p[0]) * t, s + (a - s) * [0, 0.68, 0.92, 0.68, 0][k], p[1] + (q[1] - p[1]) * t));
        for (let k = 0; k < 4; k++) kit.tri(edge[k], edge[k + 1], apex, col, col === BRICK ? SURF.brick : SURF.plain, down);
        const lift = (pt) => pt.clone().setY(pt.y - 0.04);
        const half = P(p[0] + (um - p[0]) * 0.45, s + (a - s) * 0.72, p[1] + (vm - p[1]) * 0.45);
        strip(lift(P(p[0], s, p[1])), lift(half), 0.16, RIB, down); strip(lift(half), lift(apex), 0.16, RIB, down);
        if (i === across) for (let k = 0; k < 4; k++) strip(lift(edge[k]), lift(edge[k + 1]), 0.24, RIB, down);
      }
      box(um, a - 0.16, vm, 0.3, 0.14, 0.3, RIB);
    };

    // Stone flags following the terrain.
    const flags = (u0, u1, v0, v1) => {
      const nu = Math.max(1, Math.round((u1 - u0) / 1.9)), nv = Math.max(1, Math.round((v1 - v0) / 2));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => {
          const u = u0 + (u1 - u0) * a / nu, v = v0 + (v1 - v0) * b / nv; return P(u, g(u, v) + 0.06, v);
        });
        kit.quad(...q, FLAGS[(i * 7 + j * 3 + i * j) % FLAGS.length], SURF.plain, V3(0, 1, 0));
      }
    };
    const door = (f, s, w = 1.7, h = 3) => {
      const y = g(...f.uv(s));
      block(f, s, y - 0.2, w + 0.5, h + 0.45, 0.12, TRIM, 0.03);
      block(f, s, y - 0.2, w, h + 0.2, 0.1, TIMBER, 0.07);
      strip(f.pt(s, y, 0.13), f.pt(s, y + h, 0.13), 0.08, IRON, f.pt(s, 0, 1).sub(f.pt(s, 0, 0)));
      block(f, s, y + h + 0.25, w + 0.8, 0.16, 0.26, TRIM, 0.08);
    };
    const lantern = (f, s, y, out) => {
      along(f, s, y, 0.3, 0.42, 0.26, 0xffd9a0, out + 0.13, { surf: SURF.lamp });
      block(f, s, y + 0.42, 0.42, 0.1, 0.38, IRON, out + 0.13, true);
    };

    // ---------------- cloisters ----------------
    const U0 = 0.2, U1 = 22.13, V0 = 0.5, V1 = 22.8;           // lawn-side faces of the four arcades
    const D = 0.6, BW = -3.8, BE = 26.1, BN = -3.45, BS = 27;  // arcade thickness; back walls of the walks
    const split = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
    const PIER = 0.8;

    // Piers, buttresses, lanterns and arches for one side of the quad.
    const side = (f, top, chains) => {
      const marks = split(f.a, f.b, 5), gs = marks.map((s) => g(...f.uv(s)));
      const arches = marks.slice(1).map((s, i) => ({ s: (s + marks[i]) / 2, w: s - marks[i] - PIER, base: g(...f.uv((s + marks[i]) / 2)) }));
      arcade(f, Math.min(...gs) - 0.6, top, arches, { depth: D });
      marks.forEach((s, i) => {
        const y = gs[i], end = i === 0 || i === 5, t = end ? s + (i ? -0.2 : 0.2) : s;
        block(f, s, y - 0.3, end ? PIER / 2 + 0.3 : PIER + 0.2, 0.85, D + 0.2, STONE2, -D / 2, true);   // pier plinth
        block(f, s, y + 2.28, end ? PIER / 2 : PIER + 0.1, 0.22, D + 0.14, TRIM, -D / 2, true);          // capital
        buttress(f, t, y - 0.3, y + 3.7, 0.42, end ? 0.36 : 0.5);
        const q = [f.uv(s - (end && i ? 0 : PIER / 2), 0.02), f.uv(s + (end && !i ? 0 : PIER / 2), -D - 0.02)];
        solid(Math.min(q[0][0], q[1][0]), Math.max(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][1], q[1][1]), top);
        if (i > 0 && i < 5 && i % 2) lantern(f, s, y + 2.7, -D - 0.28);
      });
      if (chains) for (let i = 0; i < 5; i++) {
        if (i === 2) continue;                                   // the middle bay is the way on to the lawn
        const a = marks[i] + PIER / 2, b = marks[i + 1] - PIER / 2;
        const pts = [0, 0.25, 0.5, 0.75, 1].map((t) => f.pt(a + (b - a) * t, gs[i] + 0.85 - 1.4 * t * (1 - t), -D / 2));
        const n = f.pt(a, 0, 1).sub(f.pt(a, 0, 0));
        for (let k = 0; k < 4; k++) { strip(pts[k], pts[k + 1], 0.06, IRON, n); strip(pts[k], pts[k + 1], 0.06, IRON, n.clone().negate()); }
        const q = [f.uv(a, -D / 2 + 0.05), f.uv(b, -D / 2 - 0.05)];
        solid(Math.min(q[0][0], q[1][0]), Math.max(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][1], q[1][1]), gs[i] + 0.8);
      }
    };

    const fN = plane('s', V0, U0, U1), fW = plane('e', U0, V0, V1), fE = plane('w', U1, V0, V1), fS = plane('n', V1, U0, U1);
    const topN = g(11, V0) + 4.9, topW = g(0, 11) + 4.9, topE = g(22, 11) + 4.9, topS = g(11, V1) + 4.95;
    side(fN, topN, true); side(fW, topW, true); side(fE, topE, true); side(fS, topS, false);
    crenel(fN, topN, { dark: true, step: 1.85, h: 0.4 });
    crenel(fW, topW, { dark: true, step: 1.85, h: 0.4 });
    crenel(fE, topE, { dark: true, step: 1.85, h: 0.4 });

    // cloister lead roofs (N, W, E)
    const lead = (u0, u1, v0, v1, y) => kit.quad(P(u0, y, v0), P(u1, y, v0), P(u1, y, v1), P(u0, y, v1), 0x6f6c70, 0, V3(0, 1, 0));
    lead(BW, BE, BN, V0 - 0.15, topN - 0.1);
    lead(BW, U0 - 0.15, V0, V1, topW - 0.1);
    lead(U1 + 0.15, BE, V0, V1, topE - 0.1);

    // vaults
    const us = [BW, ...split(U0, U1, 5), BE], vs = split(V0, V1, 5), inner = U0 - D, innerE = U1 + D;
    for (let i = 0; i + 1 < us.length; i++) vault(us[i], us[i + 1], BN, V0 - D, BRICK);
    for (let i = 0; i < 5; i++) { vault(BW, inner, i ? vs[i] : V0 - D, vs[i + 1], BRICK, 0); vault(innerE, BE, i ? vs[i] : V0 - D, vs[i + 1], BRICK, 0); }
    for (let i = 0; i + 1 < us.length; i++) vault(us[i], us[i + 1], V1 + D, BS, PLASTER);

    // floors
    flags(BW, BE, BN, V0); flags(BW, U0, V0, V1 + D); flags(U1, BE, V0, V1 + D); flags(U0, U1, V1, V1 + D);
    flags(BW, BE, V1 + D, BS);

    // ---------------- the lawn ----------------
    {
      const nu = 6, nv = 6;
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => {
          const u = U0 + (U1 - U0) * a / nu, v = V0 + (V1 - V0) * b / nv; return P(u, g(u, v) + 0.045, v);
        });
        kit.quad(...q, 0x767f33, SURF.plain, V3(0, 1, 0));
      }
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const leaf = [0xc9822f, 0xb4521f, 0xd9a63a, 0x8f3a22];
      const scatter = (u, v, i) => {
        const y = g(u, v) + 0.085, a = rnd() * 6.3, r = 0.1 + rnd() * 0.08;
        kit.tri(...[0, 2.1, 4.2].map((k) => P(u + Math.cos(a + k) * r, y, v + Math.sin(a + k) * r)), leaf[i % 4], 0, V3(0, 1, 0));
      };
      for (let i = 0; i < 60; i++) {
        const u = U0 + rnd() * (U1 - U0), v = V0 + rnd() * (V1 - V0);
        scatter(u, v, i);
      }
      // the two camellias by the north corners
      for (const [u, v] of [[4.2, 4.6], [18.2, 4.4]]) {
        const y = g(u, v), [x, z] = xz(u, v);
        kit.cylinder(x, y, z, 2.1, 0.09, 0x5a3f2c, { seg: 10 });
        for (const k of [-0.5, 0, 0.55]) bar(P(u, y, v), P(u + k, y + 2, v + k * 0.4), 0.16, 0x6a5444);
        for (const [du, dy, dv, r] of [[0, 2.7, 0, 1.35], [-0.95, 2.15, 0.3, 0.9], [1, 2.3, -0.2, 0.95], [0.1, 3.55, 0.1, 0.8]]) {
          const c = P(u + du, y + dy, v + dv);
          kit.add(new THREE.IcosahedronGeometry(r, 0), 0x4d6030, 0, new THREE.Matrix4().makeTranslation(c.x, c.y, c.z));
        }
        for (let i = 0; i < 14; i++) {
          const a = rnd() * 6.3, b = rnd() * 2 - 0.6, r = 1.38, c = P(u + Math.cos(a) * Math.cos(b) * r, y + 2.7 + Math.sin(b) * r, v + Math.sin(a) * Math.cos(b) * r);
          kit.add(new THREE.TetrahedronGeometry(0.13), 0xc4566a, 0, new THREE.Matrix4().makeTranslation(c.x, c.y, c.z));
        }
        solid(u - 0.35, u + 0.35, v - 0.35, v + 0.35, y + 4);
      }
    }

    // ---------------- upper walls facing the quad ----------------
    const pilaster = (f, s, y0, y1) => {
      block(f, s, y0, 0.45, y1 - y0, 0.24, STONE, 0.12);
      block(f, s, y1, 0.56, 0.18, 0.36, CAP, 0.14, false, false);
    };
    const YN = 15.0, YW = 14.0, YS = topS + 5.0;
    // north wing, south face: doors in the cloister, tall two-tier hall windows above
    {
      const f = plane('s', BN, -13.5, 36.15);
      wall(f, 4.0, YN, [
        ...[2.4, 6.8, 11.15, 15.5, 19.9].map((s) => ({ s, w: 2.0, sill: topN + 0.55, h: 3.5, lights: 3 })),
        ...[-9, 30].map((s) => ({ s, w: 1.5, sill: topN + 1.1, h: 2.4 })),
        { s: 34.7, w: 1.2, sill: 6, h: 2 },
      ]);
      crenel(f, YN, { dark: true });
      for (const s of [0.2, 4.6, 9, 13.3, 17.7, 22.1]) pilaster(f, s, topN - 0.2, YN - 1.6);
      door(f, 11.15, 2.2, 3.1); door(f, 2.4); door(f, 19.9);
      for (const s of [6.8, 15.5]) { along(f, s, g(s, BN) + 1.2, 1.8, 1.25, 0.08, IRON, 0.04); along(f, s, g(s, BN) + 1.3, 1.6, 1.05, 0.06, 0x8b9a6c, 0.07); }
      // square stair bays in the two corners of the quad
      for (const [a, b] of [[-3.6, -0.4], [22.9, 26.0]]) {
        const fr = plane('s', BN + 0.7, a, b);
        wall(fr, topN - 0.2, YN - 0.5, [{ s: (a + b) / 2, w: 1.1, sill: topN + 1.2, h: 2, lights: 2 }], STONE2);
        for (const [dir, line] of [['w', a], ['e', b]]) wall(plane(dir, line, BN, BN + 0.7), topN - 0.2, YN - 0.5, [], STONE2);
        lead(a, b, BN, BN + 0.7, YN - 0.55);
        crenel(fr, YN - 0.5, { dark: true, step: 1.05 });
      }
    }
    // west and east ranges above the cloisters
    for (const [dir, line, top, tc] of [['e', BW, YW, topW], ['w', BE, YW, topE]]) {
      const f = plane(dir, line, BN, V1);
      wall(f, tc - 0.4, top, [2.4, 8.2, 14, 19.8].map((s) => ({ s, w: 1.4, sill: tc + 1.3, h: 1.9, lights: 2 })));
      crenel(f, top, { dark: true });
      for (const s of [5.3, 11.1, 16.9]) pilaster(f, s, tc - 0.2, top - 1.5);
      // back wall of the walk: doors and boards
      const back = plane(dir, line, V0, BS);
      wall(back, 3.5, tc, [], BACK);
      for (const s of [4.9, 13.8]) door(back, s);
      along(back, 9.4, g(line, 9.4) + 1.2, 1.7, 1.2, 0.08, IRON, 0.04);
    }
    // south side (1969): flush two storeys, plain square-headed windows with hood moulds
    {
      const f = plane('n', V1, BW, BE);
      wall(plane('n', V1, U0, U1), topS, YS, split(U0, U1, 5).slice(1).map((s, i) => ({ s: s - (U1 - U0) / 10, w: 1.3, sill: topS + 1.0, h: 2.4, lights: 1 })), TRIM);
      for (const [a, b] of [[BW, U0], [U1, BE]]) wall(plane('n', V1, a, b), topS, YS, [{ s: (a + b) / 2, w: 1.2, sill: topS + 1.0, h: 2.4, lights: 1 }], TRIM);
      band(f, topS - 0.05, TRIM, 0.25, 0.14);
      crenel(f, YS, { col: TRIM, step: 2.1 });
    }

    // ---------------- the loggia through the south range ----------------
    const FY = g(MID, FRONT), GY = FY - 0.4;                     // patched floor; the ground as it was
    const arches = ARCHES.map((c) => ({ s: c, w: OPEN, base: FY }));
    const pointed = { spring: 2.6, rise: 0.85, point: 0.45, col: PALE, trim: PALE_TRIM };
    // piers only are solid: the gaps between them are the arches
    const piers = (v0, v1, u0, u1) => {
      const edges = [u0, ...ARCHES.flatMap((c) => [c - OPEN / 2, c + OPEN / 2]), u1];
      for (let i = 0; i < edges.length; i += 2) solid(edges[i], edges[i + 1], v0, v1);
    };
    const imposts = (f, v) => [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].forEach((k) => {
      const c = MID + k * BAY;
      block(f, c, FY - 0.3, 1.33, 0.8, 0.2, PALE_TRIM, 0.04);                                  // plinth
      block(f, c, FY + 2.5, 0.62, 0.34, 0.16, PALE_TRIM, 0.05);
      block(f, c, FY + 2.62, 0.5, 0.1, 0.19, CAP, 0.05, false, false);
    });
    {
      const back = plane('n', BS, BW, BE);
      arcade(back, GY - 0.6, topS, arches, { ...pointed, depth: 0.6, hood: false });
      piers(BS, BS + 0.6, BW, BE);
      const L = ARCHES[0] - BAY / 2, R = ARCHES[4] + BAY / 2;
      for (const [dir, u] of [['e', L], ['w', R]]) wall(plane(dir, u, BS + 0.6, FRONT - 0.8), GY - 0.6, FY + 4.6, [], BACK);
      for (const c of ARCHES) vault(c - BAY / 2, c + BAY / 2, BS + 0.6, FRONT - 0.8, BACK, 0);
      flags(L, R, BS, FRONT);
      solid(BW, L, BS, FRONT); solid(R, BE, BS, FRONT);
    }

    // ---------------- outer faces ----------------
    // south front, facing South Lawn: five open arches under five hooded windows, between two lower ranges
    {
      const top = GY + 10.6, mid = plane('s', FRONT, -0.8, 22.8);
      arcade(mid, GY - 0.6, FY + 4.9, arches, { ...pointed, depth: 0.8 });
      piers(FRONT - 0.8, FRONT, -0.8, 22.8);
      imposts(mid);
      const wins = ARCHES.map((c) => ({ s: c, w: 1.15, sill: FY + 5.9, h: 2.25, lights: 1 }));
      wall(mid, FY + 4.9, top, wins, PALE);
      const n = V3(-S, 0, C);
      for (const o of wins) {
        const t = o.sill + o.h, h = o.w / 2 - 0.05;
        for (const k of [-1, 1]) {
          block(mid, o.s + k * (o.w / 2 + 0.3), t - 0.3, 0.14, 0.57, 0.2, PALE_TRIM, 0.05);       // hood returns
          block(mid, o.s + k * (o.w / 2 + 0.42), t - 0.3, 0.2, 0.14, 0.2, PALE_TRIM, 0.05);
          strip(mid.pt(o.s + k * h, o.sill, -0.22), mid.pt(o.s + k * h, t, -0.22), 0.12, FRAME, n);
        }
        block(mid, o.s, t + 0.1, o.w + 0.74, 0.17, 0.2, PALE_TRIM, 0.05);
        for (const y of [o.sill + 0.06, t - 0.06]) strip(mid.pt(o.s - o.w / 2, y, -0.22), mid.pt(o.s + o.w / 2, y, -0.22), 0.12, FRAME, n);
      }
      // parapet: a long merlon over each pier and a short one over each arch
      band(mid, top - 1.05, PALE_TRIM, 0.22, 0.18);
      block(mid, (mid.a + mid.b) / 2, top - 0.02, mid.L, 0.14, 0.46, PALE_TRIM, -0.12, true);
      const merlon = (a, b) => {
        block(mid, (a + b) / 2, top + 0.1, b - a, 0.5, 0.36, PALE, -0.12, true);
        block(mid, (a + b) / 2, top + 0.6, b - a + 0.08, 0.14, 0.48, CAP, -0.1, true);
      };
      for (let k = -2.5; k <= 2.5; k++) merlon(Math.max(mid.a, MID + k * BAY - 1.3), Math.min(mid.b, MID + k * BAY + 1.3));
      for (const c of ARCHES) merlon(c - 0.34, c + 0.34);
      for (const s of [-0.45, 22.45]) buttress(mid, s, GY - 0.6, top - 1.2, 0.4, 0.6);

      // the flanking ranges, two storeys, stepping forward
      const low = GY + 8.6;
      for (const [a, b] of [[-11.4, -0.8], [22.8, 33.3]]) {
        const f = plane('s', 40, a, b);
        wall(f, GY - 0.8, low, bays(a, b, 3, [{ w: 1.8, sill: GY + 1.1, h: 2.4, lights: 3 }, { w: 1.4, sill: GY + 5.1, h: 1.9, lights: 2 }]), PALE);
        band(f, GY + 0.4, STONE2, 0.25, 0.12);
        band(f, GY + 4.3, PALE_TRIM, 0.2, 0.12);
        for (let i = 0; i <= 3; i++) buttress(f, Math.min(Math.max(a + f.L * i / 3, a + 0.3), b - 0.3), GY - 0.5, low - 1.1, 0.42, 0.5);
        crenel(f, low, { col: PALE });
        for (const [dir, line] of [['w', a], ['e', b]]) {
          const side = plane(dir, line, FRONT, 40);
          wall(side, GY - 0.8, low, [], PALE); crenel(side, low, { col: PALE });
        }
        const rear = plane('s', FRONT, a, b);
        wall(rear, low - 0.2, GY + 10.2, [], PALE); crenel(rear, GY + 10.2, { col: PALE });
      }
    }

    // ---------------- steps, hedge and trees on the South Lawn side ----------------
    {
      const rise = (FY - g(MID, FOOT)) / 4;
      for (let k = 0; k < 4; k++) {
        const v0 = k ? LAND + 0.3 + (k - 1) * 0.6 : FRONT, v1 = LAND + 0.3 + k * 0.6, y = g(MID, FOOT) - 0.3;
        box(11, y, (v0 + v1) / 2, 23.55, FY + 0.05 - k * rise - y, v1 - v0, STEP[k % 2]);
      }
      for (const u of [-0.45, 22.45]) {
        const a = P(u, FY + 0.95, 37.6), b = P(u, g(u, FOOT) + 0.95, FOOT);
        bar(a, b, 0.06, IRON);
        for (const q of [a, b]) kit.box(q.x, q.y - 1, q.z, 0.06, 1, 0.06, IRON);
      }

      // juniper west of the path: low spreading bushes, crowded together, with sprigs standing out of them
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const HU0 = -6.2, HU1 = 5.8, HV0 = 47, HV1 = 75;
      const up = V3(0, 1, 0);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) {
        const u = HU0 + (HU1 - HU0) * (i + 0.5) / 3 + (rnd() - 0.5) * 1.6, v = HV0 + (HV1 - HV0) * (j + 0.5) / 9 + (rnd() - 0.5) * 1.3;
        const c = P(u, g(u, v) + 0.12, v), r = 1.55 + rnd() * 0.6;
        const m = new THREE.Matrix4().compose(c, new THREE.Quaternion().setFromAxisAngle(up, rnd() * 6.3), V3(r, 0.45 + rnd() * 0.4, r * (0.75 + rnd() * 0.25)));
        const blob = new THREE.IcosahedronGeometry(1, 0);
        kit.add(blob, JUNIPER[(rnd() * 4) | 0], 0, m); blob.dispose();
      }
      for (let i = 0; i < 100; i++) {
        const u = HU0 + rnd() * (HU1 - HU0), v = HV0 + rnd() * (HV1 - HV0), y = g(u, v) + 0.55 + rnd() * 0.3, a = rnd() * 6.3;
        const tip = P(u + Math.cos(a) * 0.35, y + 0.3 + rnd() * 0.2, v + Math.sin(a) * 0.35);
        kit.tri(P(u - Math.sin(a) * 0.22, y, v + Math.cos(a) * 0.22), P(u + Math.sin(a) * 0.22, y, v - Math.cos(a) * 0.22), tip, JUNIPER[i % 4], 0, up);
      }
      solid(HU0, HU1, HV0, HV1, g(0, HV0) + 1);

      // a plane each side, close to the front
      for (const [u, v] of [[-7.5, 43], [23.5, 43]]) {
        const [x, z] = xz(u, v);
        if (!world.trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 3)) world.trees.push([x, z]);
      }
    }

    // west front of the west range, and the east front
    facade(plane('w', -11.4, 0.15, 23.2), YW, 5);
    facade(plane('e', 33.35, 0.5, 36.3), YW, 7);
    // where the east-west walk comes out: an arch in each end, with a room over it
    for (const [dir, line, v1, inward] of [['w', -13.5, 0.15, 1], ['e', 33.35, 0.5, -1]]) {
      const gy = g(line, -1.5), f = plane(dir, line, BN, v1);
      arcade(f, gy - 0.8, topN, [{ s: -1.55, w: 2.7, base: gy }], { depth: 0.55, spring: 2.4, rise: 0.85 });
      wall(f, topN, YW, [{ s: -1.6, w: 1.3, sill: topN + 1, h: 2.2, lights: 2 }]);
      crenel(f, YW);
      lantern(f, -3.1, gy + 2.6, 0.02);
      solid(Math.min(line, line + inward * 0.55), Math.max(line, line + inward * 0.55), BN, -2.95, topN);
      solid(Math.min(line, line + inward * 0.55), Math.max(line, line + inward * 0.55), -0.15, v1, topN);
    }
    wall(plane('s', 0.15, -13.5, -11.4), 3.5, YW); crenel(plane('s', 0.15, -13.5, -11.4), YW);
    // passage walls and ceiling inside the west and east ranges
    for (const [a, b, gu] of [[-13.0, BW, -8], [BE, 32.8, 29]]) {
      wall(plane('n', V0, a, b), 3.5, topN, [], BACK);
      const n = 3;
      for (let i = 0; i < n; i++) vault(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, BN, V0, BRICK);
      flags(a - 0.5, b, BN, V0);
      door(plane('n', V0, a, b), gu, 1.4, 2.7);
    }

    // south-west wing running out to the west
    {
      const top = g(-25, 30) + 10.4;
      facade(plane('n', 23.2, -30.2, -11.4), top, 5, { butt: false, w: 1.5 });
      facade(plane('s', 36, -30.2, -11.4), top, 5, { butt: false, w: 1.5 });
      facade(plane('w', -30.2, 23.2, 31.5), top, 2, { butt: false });
      facade(plane('n', 31.5, -39.6, -30.2), top + 0.6, 2, { butt: false });
      facade(plane('w', -39.6, 31.5, 40.3), top + 0.6, 2, { butt: false });
      facade(plane('s', 40.3, -39.6, -30.2), top + 0.6, 2, { butt: false });
      facade(plane('e', -30.2, 36, 40.3), top + 0.6, 1, { butt: false, w: 1.3 });
      wall(plane('e', -30.2, 31.5, 36), top - 1, top + 0.6); crenel(plane('e', -30.2, 31.5, 36), top + 0.6);
    }

    // ---------------- north wing outer faces ----------------
    facade(plane('n', -13.8, -13.5, -0.7), YN, 3, { hi: 6.0 });
    facade(plane('n', -13.8, 23.4, 36.15), YN, 3, { hi: 6.0 });
    facade(plane('e', 36.15, -13.8, BN), YN, 2);

    // ---------------- the gabled oriel bay (west end of the north wing) ----------------
    const gable = (f, y, rise, col = STONE) => {
      const m = (f.a + f.b) / 2, n = f.pt(m, 0, 1).sub(f.pt(m, 0, 0));
      kit.tri(f.pt(f.a, y), f.pt(f.b, y), f.pt(m, y + rise), col, SURF.stone, n);
      for (const s of [f.a, f.b]) { bar(f.pt(s, y, 0.05), f.pt(m, y + rise + 0.05, 0.05), 0.34, CAP); bar(f.pt(s, y - 0.3, 0.12), f.pt(m, y + rise - 0.3, 0.12), 0.16, TRIM); }
      const tip = f.pt(m, y + rise, 0);
      kit.cylinder(tip.x, tip.y - 0.1, tip.z, 0.2, 0.9, TRIM, { seg: 8 });
      kit.cylinder(tip.x, tip.y + 0.8, tip.z, 0.34, 0.2, TRIM, { seg: 8 });
      kit.cone(tip.x, tip.y + 1.0, tip.z, 0.2, 0.7, TRIM, { seg: 8 });
    };
    const turret = (u, v, y0, y1) => {
      const [x, z] = xz(u, v);
      kit.cylinder(x, y0, z, 0.55, y1 - y0, STONE, { seg: 8, surf: SURF.stone });
      for (const y of [y0 + 5, y0 + 10.2, y1 - 0.2]) kit.cylinder(x, y, z, 0.68, 0.22, TRIM, { seg: 8 });
      kit.cylinder(x, y1, z, 0.42, 0.9, STONE, { seg: 8 });
      kit.cylinder(x, y1 + 0.9, z, 0.56, 0.2, TRIM, { seg: 8 });
      kit.cone(x, y1 + 1.1, z, 0.42, 0.9, CAP, { seg: 8 });
    };
    {
      const U = -13.75, gy = g(U, -8.6), f = plane('w', U, -13.8, BN), top = gy + 11, m = -8.62;
      wall(f, gy - 0.8, top);
      wall(plane('n', -13.8, U, -13.4), gy - 0.8, top); wall(plane('s', BN, U, -13.4), gy - 0.8, top);
      gable(f, top, 5.2);
      turret(U, -13.55, gy - 0.6, top + 1.1); turret(U, -3.7, gy - 0.6, top + 1.1);
      band(f, gy + 0.55, STONE2, 0.25, 0.14); band(f, gy + 5.0); band(f, top - 0.25, TRIM, 0.2, 0.12);
      along(f, m, top + 1.9, 3.4, 0.5, 0.14, STONE2, 0.05);                       // carved date panel
      for (const s of [-1.6, 1.6]) along(f, m + s, top + 1.8, 0.45, 0.7, 0.18, TRIM, 0.07);
      // three-sided, two-storey oriel
      const o = 1.25;
      const pts = [[U, m - 3], [U - o, m - 1.75], [U - o, m + 1.75], [U, m + 3]];   // north to south
      for (let i = 0; i < 3; i++) {
        const a = pts[i + 1], b = pts[i], p0 = xz(...a), p1 = xz(...b), L = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const w = L - (i === 1 ? 0.8 : 0.6), y0 = gy - 0.6;
        const open = [1.1, 5.9].map((h) => ({ u: (L - w) / 2, w, sill: gy + h - y0, h: 3.2 }));
        kit.wall(p0, p1, y0, gy + 9.9, STONE2, { openings: open, depth: 0.22, glass: GLASS, trim: TRIM });
        const at = (t, y, out) => {
          const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
          return V3(p0[0] + dx * t + dz / L * out, y, p0[1] + dz * t - dx / L * out);
        };
        const lights = i === 1 ? 3 : 1, t0 = (L - w) / 2 / L, t1 = 1 - t0;
        for (const h of [1.1, 5.9]) {
          for (let k = 1; k < lights; k++) strip(at(t0 + (t1 - t0) * k / lights, gy + h, -0.14), at(t0 + (t1 - t0) * k / lights, gy + h + 3.2, -0.14), 0.12, TRIM, at(0, 0, 1).sub(at(0, 0, 0)));
          strip(at(t0, gy + h + 1.9, -0.13), at(t1, gy + h + 1.9, -0.13), 0.14, TRIM, at(0, 0, 1).sub(at(0, 0, 0)));
        }
        for (const [y, t] of [[0.6, 0.25], [4.55, 0.24], [5.55, 0.2], [9.35, 0.3], [9.9, 0.2]]) bar(at(0, gy + y, 0.04), at(1, gy + y, 0.04), t, y === 0.6 ? STONE2 : TRIM);
        const n = i === 1 ? 4 : 2;
        for (let k = 0; k < n; k++) bar(at((k + 0.2) / n, gy + 10.3, -0.05), at((k + 0.75) / n, gy + 10.3, -0.05), 0.42, STONE);
      }
      kit.flat(pts.map((p) => xz(...p)), gy + 9.9, 0x6f6c70);
      solid(U - 0.6, -13.5, -14.1, BN);
      solid(U - o, U, m - 3, m + 3);
    }

    // ---------------- north annexe (1875): the hall with the great window ----------------
    {
      const a = -0.7, b = 23.4, m = (a + b) / 2, gy = g(m, -30.7), top = gy + 9.8;
      const north = plane('n', -30.7, a, b);
      wall(north, gy - 0.8, top, [
        ...[2.2, 6.4, 16.3, 20.5].map((s) => ({ s, w: 1.7, sill: gy + 5.2, h: 3, lights: 2 })),
        ...[2.2, 6.4, 16.3, 20.5].map((s) => ({ s, w: 1.7, sill: gy + 1.2, h: 2.5, lights: 2 })),
        { s: m, w: 4.4, sill: gy + 2.6, h: 6.9, lights: 1, arch: 'pointed' },
      ]);
      for (const k of [-0.75, 0, 0.75]) bar(north.pt(m + k * 1.45, gy + 2.6, -0.18), north.pt(m + k * 1.45, gy + (k ? 7.4 : 9.3), -0.18), 0.14, TRIM);
      for (const y of [4.7, 6.7]) bar(north.pt(m - 2.2, gy + y, -0.18), north.pt(m + 2.2, gy + y, -0.18), 0.14, TRIM);
      gable(plane('n', -30.71, m - 7.3, m + 7.3), top, 6);
      for (const s of [a + 0.35, 4.3, m - 3.1, m + 3.1, 18.4, b - 0.35]) buttress(north, s, gy - 0.6, top - 0.4, 0.7, 0.6);
      crenel(plane('n', -30.7, a, m - 7.3), top); crenel(plane('n', -30.7, m + 7.3, b), top);
      facade(plane('w', a, -30.7, -13.8), top, 3, { butt: false, hi: 5.4 });
      facade(plane('e', b, -30.7, -13.8), top, 3, { butt: false, hi: 5.4 });
      turret(a, -30.7, gy - 0.6, top + 0.8); turret(b, -30.7, gy - 0.6, top + 0.8);
      solid(a, b, -30.7, -13.8);
    }

    // ---------------- roofs and chimneys ----------------
    const roof = (u, v, y, len, wid, rise, axis, hip = 0, gableColor = STONE) => {
      const [x, z] = xz(u, v);
      kit.roof(x, y, z, len, wid, rise, SLATE, { rot: axis === 'v' ? ROT - Math.PI / 2 : ROT, hip, overhang: 0, gableColor });
      const along_ = axis === 'v' ? [0, 1] : [1, 0], half = Math.max(len / 2 - hip, 0);
      bar(P(u - along_[0] * half, y + rise + 0.05, v - along_[1] * half), P(u + along_[0] * half, y + rise + 0.05, v + along_[1] * half), 0.22, CAP);
    };
    roof(11.3, -8.62, YN - 0.3, 49.4, 9.6, 3.6, 'u');                        // north wing
    roof(11.35, -20.8, g(11, -30) + 9.7, 19.8, 14.6, 5.9, 'v', 0);           // annexe hall
    lead(-0.7, 4.1, -30.7, -13.8, g(11, -30) + 9.65); lead(18.6, 23.4, -30.7, -13.8, g(11, -30) + 9.65);
    roof(-7.6, 13.5, YW - 0.3, 34, 7.2, 2.8, 'v', 3.6);                      // west range
    roof(29.7, 17, YW - 0.3, 40.5, 6.9, 2.8, 'v', 3.4);                      // east range
    roof(11.2, 29.6, YS - 0.4, 30, 13, 2.6, 'u', 6);                         // south
    roof(-6.1, 38, GY + 8.4, 9.6, 4, 1.2, 'u', 2);
    roof(28.05, 38, GY + 8.4, 9.6, 4, 1.2, 'u', 2);
    roof(-20.6, 29.6, g(-25, 30) + 10.0, 19, 12.4, 2.8, 'u', 4);             // south-west wing
    roof(-34.9, 35.9, g(-25, 30) + 10.6, 8.8, 9, 2.8, 'v', 4);
    // flat infill under the hips where the ranges meet
    lead(-11.4, BW, BN, 0.5, YW - 0.35); lead(BE, 33.3, BN, 0.5, YW - 0.35);
    lead(-11.4, BW, V1, 36.3, YS - 0.45); lead(BE, 33.3, V1, 36.3, YS - 0.45);
    lead(-11.4, -0.8, 36.3, 40, GY + 8.5); lead(22.8, 33.3, 36.3, 40, GY + 8.5);
    lead(-13.5, -11.4, BN, 0.15, YW - 0.35);
    const chimney = (u, v, y0, h) => {
      box(u, y0, v, 0.95, h, 0.75, STONE, { surf: SURF.stone });
      box(u, y0 + h, v, 1.2, 0.25, 1.0, TRIM);
      for (const k of [-0.25, 0.25]) { const [x, z] = xz(u + k, v); kit.cylinder(x, y0 + h + 0.25, z, 0.16, 0.55, TRIM, { seg: 6 }); }
    };
    for (const u of [-6, 6, 17, 29]) chimney(u, -8.6, YN + 1.8, 3.4);
    for (const v of [4, 18]) { chimney(-7.6, v, YW + 1, 3.2); chimney(29.7, v, YW + 1, 3.2); }

    // ---------------- solid blocks ----------------
    solid(-13.5, 36.15, -13.8, BN);                                  // north wing
    solid(-11.4, BW, V0, 36.3); solid(BE, 33.35, V0, 36.3);          // west and east ranges
    solid(-11.4, -0.8, 36.3, 40); solid(22.8, 33.35, 36.3, 40);      // pavilions
    solid(-30.2, -11.4, 23.2, 36); solid(-39.6, -30.2, 31.5, 40.3);  // south-west wing

    return {
      colliders,
      clear: [[xz(-4, -4), xz(27, -4), xz(27, 37), xz(-4, 37)],
        [xz(-4, 36), xz(14.8, 36), xz(14.8, 80), xz(-4, 80)]],                       // the path and the juniper
    };
  },
};
