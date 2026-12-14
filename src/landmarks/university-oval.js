// University Oval (1872 Recreation Reserve): turf, footy markings, cricket square, white picket fence with gates,
// goal posts, light towers, scoreboard, the old timber grandstand, the Ernie Cropley Pavilion (COX, 2014, with the
// kept weatherboard social room and its turret) and the cricket practice nets.
// References: Wikimedia Commons (cricket club panorama, 2021 ground-level and 2023 aerial views) and COX's photos.
import * as THREE from 'three';
import { SURF, obb, insideRing } from '../kit.js';

const OVAL = 'University Oval', NETS = 'Cricket Practice Nets';
const CENTRE = [132.5, -478];
// The playing field: level across, with a gentle fall from north to south.
const level = (z) => 3.2 - (z + 478) * 0.0125;

const WHITE = 0xe9e5da, CONCRETE = 0xbdb6a8, CONCRETE_DARK = 0x969086, TIMBER = 0x9a6534, SOFFIT = 0xa96c34, CHAR = 0x2b282c;
const STEEL = 0x9c9a98, BRICK = 0x5e443c, FRAME = 0x23242a, GLASS = 0x56606a;
const TURF = [0x6d8434, 0x7d953e], SQUARE = 0x657631, STRIP = 0x9a9156, ROLLED = 0xb5a468, LINE = 0xe8e6da;
const STAND_ROOF = 0x9c9a66, STAND_CREAM = 0xd9d0ac, STAND_POST = 0x4b4a3c;

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Distance from (x,z) to a ring, negative inside. */
function signedDistance(x, z, r) {
  let d = 1e9;
  for (let i = 0; i < r.length; i++) {
    const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], dx = bx - ax, dz = bz - az;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return insideRing(x, z, r) ? -d : d;
}

export default {
  id: 'university-oval', name: 'University Oval',
  replaces: ['w701043431', 'w753198513'],

  // The elevation grid tilts the oval by several metres; photos show a level ground cut into the slope. The height
  // grid is re-cut in place (no patch, so the ground mesh keeps its 4 m cells and costs no extra triangles). The
  // banks fade out within 26 m of the fence, short of every building that is not built here.
  terrain({ world }) {
    const oval = world.areas.find((a) => a.name === OVAL).r, { x0, z0, step, nx, nz } = world.core;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * step, z = z0 + j * step;
      if (x < 20 || x > 245 || z < -580 || z > -375) continue;
      const d = signedDistance(x, z, oval), k = j * nx + i, h = world.heights[k], target = level(z);
      const w = Math.min(22, Math.max(14, Math.abs(target - h) * 4.5)), t = Math.min(1, Math.max(0, (d - 4) / w));
      world.heights[k] = h + (target - h) * (1 - t * t * (3 - 2 * t));
    }
    return [];
  },

  build({ kit, world, ground, b }) {
    const oval = world.areas.find((a) => a.name === OVAL).r;
    const colliders = [], clear = [];
    const G = (x, z, up = 0) => V(x, ground(x, z) + up, z);
    const up = V(0, 1, 0);

    // ---------- helpers ----------
    /** Distance from the centre to the fence along angle a. */
    const reach = (a) => {
      const dx = Math.cos(a), dz = Math.sin(a);
      let best = 0;
      for (let i = 0; i < oval.length; i++) {
        const [ax, az] = oval[i], [bx, bz] = oval[(i + 1) % oval.length], ex = bx - ax, ez = bz - az, den = dx * ez - dz * ex;
        if (Math.abs(den) < 1e-9) continue;
        const t = ((ax - CENTRE[0]) * ez - (az - CENTRE[1]) * ex) / den, u = ((ax - CENTRE[0]) * dz - (az - CENTRE[1]) * dx) / den;
        if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.max(best, t);
      }
      return best;
    };
    const polar = (a, inset) => { const r = reach(a) - inset; return [CENTRE[0] + Math.cos(a) * r, CENTRE[1] + Math.sin(a) * r]; };
    const flatQuad = (p, q, r, s, lift, color) => kit.quad(G(...p, lift), G(...q, lift), G(...r, lift), G(...s, lift), color, 0, up);
    /** Painted line through [x,z] points, hugging the ground in pieces of 4 m or less. */
    const line = (pts, color = LINE, w = 0.16, lift = 0.1) => {
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
        if (L < 0.01) continue;
        const n = Math.ceil(L / 4), nx = (-(bz - az) / L) * w / 2, nz = ((bx - ax) / L) * w / 2;
        for (let k = 0; k < n; k++) {
          const px = ax + (bx - ax) * k / n, pz = az + (bz - az) * k / n, qx = ax + (bx - ax) * (k + 1) / n, qz = az + (bz - az) * (k + 1) / n;
          flatQuad([px + nx, pz + nz], [qx + nx, qz + nz], [qx - nx, qz - nz], [px - nx, pz - nz], lift, color);
        }
      }
    };
    const circle = (cx, cz, r, n, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
    });
    const segmentRing = (a, c, w) => {
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (c[1] - a[1]) / L * w / 2, nz = -(c[0] - a[0]) / L * w / 2;
      return [[a[0] + nx, a[1] + nz], [c[0] + nx, c[1] + nz], [c[0] - nx, c[1] - nz], [a[0] - nx, a[1] - nz]];
    };
    const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
    const bar = (p, q, t, color) => kit.beam([p.x, p.y, p.z], [q.x, q.y, q.z], t, color);

    // ---------- turf: concentric mowing bands, as in the aerial view ----------
    const SEG = 96, RINGS = 22;
    const rays = Array.from({ length: SEG }, (_, i) => { const a = (i / SEG) * Math.PI * 2; return { a, r: reach(a) - 0.25 }; });
    const onRay = (s, f) => [CENTRE[0] + Math.cos(s.a) * s.r * f, CENTRE[1] + Math.sin(s.a) * s.r * f];
    for (let i = 0; i < SEG; i++) {
      const s = rays[i], t = rays[(i + 1) % SEG];
      for (let k = 0; k < RINGS; k++) {
        const color = TURF[(k >> 1) & 1], f0 = k / RINGS, f1 = (k + 1) / RINGS, wide = k < RINGS / 2;
        if (wide && i % 2) continue;                        // the inner half needs only half as many spokes
        const u = wide ? rays[(i + 2) % SEG] : t;
        if (!k) kit.tri(G(...CENTRE, 0.06), G(...onRay(s, f1), 0.06), G(...onRay(u, f1), 0.06), color, 0, up);
        else flatQuad(onRay(s, f0), onRay(s, f1), onRay(u, f1), onRay(u, f0), 0.06, color);
      }
    }

    // ---------- cricket square and pitches (dormant in footy season, still plain to see) ----------
    const SQ = [133, -475], ca = Math.cos(0.49), sa = Math.sin(0.49);
    const sq = (u, v) => [SQ[0] + u * ca - v * sa, SQ[1] + u * sa + v * ca];
    const patch = (u0, u1, v0, v1, lift, color) => {
      const nu = Math.ceil((u1 - u0) / 4), nv = Math.ceil((v1 - v0) / 4);
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = u0 + (u1 - u0) * i / nu, c = u0 + (u1 - u0) * (i + 1) / nu, d = v0 + (v1 - v0) * j / nv, e = v0 + (v1 - v0) * (j + 1) / nv;
        flatQuad(sq(a, d), sq(c, d), sq(c, e), sq(a, e), lift, color);
      }
    };
    patch(-13.5, 13.5, -12.5, 12.5, 0.075, SQUARE);
    for (let i = -3; i <= 3; i++) patch(i * 3.3 - 1.25, i * 3.3 + 1.25, -10.2, 10.2, 0.09, i === 0 ? ROLLED : STRIP);
    for (const v of [-8.8, 8.8]) line([sq(-1.5, v), sq(1.5, v)], LINE, 0.08, 0.11);

    // ---------- Australian football markings and goals ----------
    const AXIS = 0.17;   // radians: the goals face each other a little off due east-west
    line(Array.from({ length: 121 }, (_, i) => polar((i / 120) * Math.PI * 2, 3.2)));
    line([[-25, -25], [25, -25], [25, 25], [-25, 25], [-25, -25]].map(([x, z]) => [CENTRE[0] + x, CENTRE[1] + z]), LINE, 0.12);
    for (const r of [1.5, 5]) line(circle(...CENTRE, r, r > 2 ? 20 : 10), LINE, 0.12, 0.12);
    for (const side of [0, Math.PI]) {
      const a = AXIS + side, fx = Math.cos(a), fz = Math.sin(a), R = reach(a) - 3.2;
      const at = (back, across) => [CENTRE[0] + fx * (R - back) - fz * across, CENTRE[1] + fz * (R - back) + fx * across];
      line([at(0, -3.2), at(9, -3.2), at(9, 3.2), at(0, 3.2)]);
      line([at(0, -9.6), at(0, 9.6)]);
      const g = at(0, 0);
      line(circle(...g, 50, 34, a + Math.PI - 1.15, a + Math.PI + 1.15).filter(([x, z]) => insideRing(x, z, oval)));
      for (const [across, h, t] of [[-9.6, 6.5, 0.09], [-3.2, 11, 0.13], [3.2, 11, 0.13], [9.6, 6.5, 0.09]]) {
        const [x, z] = at(0, across), y = ground(x, z);
        kit.cylinder(x, y, z, t, h, WHITE, { seg: 6, rTop: t * 0.7 });
        kit.cylinder(x, y, z, t + 0.14, 2.1, 0x223a63, { seg: 8, open: true });
        colliders.push({ r: square(x, z, 0.28), top: y + h });
      }
    }

    // ---------- picket fence with gates ----------
    const ring = [];   // fence line resampled evenly, with running distance
    {
      let run = 0;
      for (let i = 0; i < oval.length; i++) {
        const [ax, az] = oval[i], [bx, bz] = oval[(i + 1) % oval.length], L = Math.hypot(bx - ax, bz - az);
        ring.push({ x: ax, z: az, s: run, dx: (bx - ax) / L, dz: (bz - az) / L, L });
        run += L;
      }
      ring.total = run;
    }
    const along = (s) => {
      s = ((s % ring.total) + ring.total) % ring.total;
      let e = ring[0];
      for (const q of ring) if (q.s <= s) e = q; else break;
      return { p: [e.x + e.dx * (s - e.s), e.z + e.dz * (s - e.s)], dx: e.dx, dz: e.dz };
    };
    const nearestS = ([x, z]) => {
      let best = 1e9, s = 0;
      for (const e of ring) {
        const u = Math.max(0, Math.min(e.L, (x - e.x) * e.dx + (z - e.z) * e.dz)), d = Math.hypot(x - e.x - e.dx * u, z - e.z - e.dz * u);
        if (d < best) { best = d; s = e.s + u; }
      }
      return s;
    };
    const GATE = 1.5;   // half width of each opening
    const gates = [[122.5, -545], [59, -503], [130, -410], [212, -478], [62, -446]].map(nearestS).sort((p, q) => p - q);
    const picket = (s, h) => {
      const { p, dx, dz } = along(s), y = ground(...p), w = 0.08, nx = dz, nz = -dx;
      const A = V(p[0] - dx * w, y + 0.12, p[1] - dz * w), B = V(p[0] + dx * w, y + 0.12, p[1] + dz * w);
      const C = V(B.x, y + h, B.z), D = V(A.x, y + h, A.z);
      kit.quad(A, B, C, D, WHITE, 0, V(nx, 0, nz));
      kit.quad(A, B, C, D, WHITE, 0, V(-nx, 0, -nz));
    };
    const rail = (p, q, lift, color = WHITE) => {
      const a = G(...p, lift), c = G(...q, lift), t = V(0, 0.09, 0), n = V(q[1] - p[1], 0, p[0] - q[0]).normalize();
      for (const o of [n, n.clone().negate()]) {
        const off = o.clone().multiplyScalar(0.035);
        kit.quad(a.clone().add(off), c.clone().add(off), c.clone().add(off).add(t), a.clone().add(off).add(t), color, 0, o);
      }
    };
    const post = (p, h = 1.22) => kit.box(p[0], ground(...p) - 0.05, p[1], 0.13, h, 0.13, WHITE, { rot: Math.atan2(CENTRE[0] - p[0], CENTRE[1] - p[1]) });
    for (let g = 0; g < gates.length; g++) {
      const from = gates[g] + GATE, to = (g + 1 < gates.length ? gates[g + 1] : gates[0] + ring.total) - GATE;
      const bays = Math.ceil((to - from) / 2.45), bay = (to - from) / bays;
      for (let i = 0; i < bays; i++) {
        const s0 = from + i * bay, p = along(s0).p, q = along(s0 + bay).p;
        post(p);
        for (const lift of [0.3, 0.82]) rail(p, q, lift);
        for (let s = s0 + 0.22; s < s0 + bay - 0.1; s += 0.45) picket(s, 1.1);
        colliders.push({ r: segmentRing(p, q, 0.16), top: ground(...p) + 1.1 });
      }
      post(along(to).p);
      // gate leaves standing open, swung outward, with their diagonal brace
      for (const [s, dir] of [[from, -1], [to, 1]]) {
        const { p, dx, dz } = along(s), out = [dz, -dx];
        const sign = Math.sign((p[0] - CENTRE[0]) * out[0] + (p[1] - CENTRE[1]) * out[1]);
        const end = [p[0] + out[0] * sign * 1.3 + dx * dir * 0.25, p[1] + out[1] * sign * 1.3 + dz * dir * 0.25];
        for (const lift of [0.3, 0.82]) rail(p, end, lift);
        bar(G(...p, 0.3), G(...end, 0.9), 0.07, WHITE);
        for (let i = 1; i <= 4; i++) {
          const x = p[0] + (end[0] - p[0]) * i / 4.3, z = p[1] + (end[1] - p[1]) * i / 4.3;
          kit.box(x, ground(x, z) + 0.12, z, 0.09, 0.98, 0.09, WHITE);
        }
        post(end, 1.15);
      }
    }
    // keep trees off the field and its fence
    clear.push(Array.from({ length: 48 }, (_, i) => polar((i / 48) * Math.PI * 2, -2.5)));

    // ---------- benches and bins round the fence ----------
    const bench = (x, z, fx, fz) => {   // slatted seat facing (fx,fz)
      const L = Math.hypot(fx, fz); fx /= L; fz /= L;
      const rot = Math.atan2(fx, fz), y = ground(x, z), at = (d) => [x + fx * d, z + fz * d];
      const slat = (d, yy, h, depth) => { const [px, pz] = at(d); kit.box(px, y + yy, pz, 1.9, h, depth, 0x8d7a66, { rot }); };
      slat(0, 0, 0.36, 0.3); slat(0.05, 0.38, 0.08, 0.5); slat(-0.25, 0.55, 0.14, 0.07); slat(-0.28, 0.76, 0.14, 0.07);
    };
    for (const deg of [188, 195, 202, 226, 233, 252, 298, 306, 20, 32, 140, 148]) {
      const [x, z] = polar((deg * Math.PI) / 180, -3.4);
      bench(x, z, CENTRE[0] - x, CENTRE[1] - z);
      colliders.push({ r: square(x, z, 0.6), top: ground(x, z) + 0.9 });
      if (deg % 2 === 0 && deg % 4 === 0) {
        const bx = x + 1.6 * Math.sin((deg * Math.PI) / 180), bz = z - 1.6 * Math.cos((deg * Math.PI) / 180);
        kit.cylinder(bx, ground(bx, bz), bz, 0.34, 0.9, 0x7c6248, { seg: 8 });
      }
    }

    // ---------- light towers ----------
    // (north-west of the pavilion, then the south and east sides, as seen in the 2023 aerial and the panorama)
    for (const [x, z] of [polar(4.04, -1.2), [116, -405.5], [86, -418], [58.5, -439], [196, -525.5], [199, -436]]) {
      const y = ground(x, z), H = 22, dx = CENTRE[0] - x, dz = CENTRE[1] - z, L = Math.hypot(dx, dz), ux = -dz / L, uz = dx / L;
      kit.cylinder(x, y - 0.2, z, 0.24, H, STEEL, { seg: 6, rTop: 0.13 });
      const rot = Math.atan2(dx, dz);
      for (const [h, n] of [[H - 0.25, 4], [H - 1.0, 2]]) {
        kit.box(x, y + h, z, n * 0.75, 0.09, 0.09, STEEL, { rot });
        for (let i = 0; i < n; i++) {
          const u = (i - (n - 1) / 2) * 0.75;
          kit.box(x + ux * u + dx / L * 0.2, y + h + 0.05, z + uz * u + dz / L * 0.2, 0.55, 0.42, 0.32, 0xd9d6cc, { rot, surf: SURF.lamp });
        }
      }
      colliders.push({ r: square(x, z, 0.3), top: y + H });
    }

    // ---------- scoreboard (south-west): white gabled frame, black board ----------
    {
      const x = 52.5, z = -441.5, dx = CENTRE[0] - x, dz = CENTRE[1] - z, L = Math.hypot(dx, dz), fx = dx / L, fz = dz / L;
      const rot = Math.atan2(fx, fz), y = ground(x, z);
      const at = (u, yy, d) => V(x + u * fz + d * fx, y + yy, z - u * fx + d * fz);
      const box = (u, yy, d, w, h, dp, color) => { const p = at(u, yy, d); kit.box(p.x, p.y, p.z, w, h, dp, color, { rot }); };
      for (const u of [-2.8, 2.8]) box(u, -0.3, 0, 0.45, 7.3, 0.6, WHITE);
      box(0, 2.5, -0.05, 5.6, 4.5, 0.45, 0x17171a);
      box(0, 2.3, 0.05, 6.05, 0.2, 0.6, WHITE);
      box(0, 7.0, 0.05, 6.05, 0.25, 0.6, WHITE);
      box(0, 0, -0.7, 4.6, 2.2, 0.8, 0x2a2826);
      for (const d of [0.28, -0.3]) kit.tri(at(-3.05, 7.2, d), at(3.05, 7.2, d), at(0, 9.6, d), WHITE, 0, V(fx * Math.sign(d), 0, fz * Math.sign(d)));
      for (const s of [-1, 1]) kit.quad(at(s * 3.05, 7.2, 0.28), at(s * 3.05, 7.2, -0.3), at(0, 9.6, -0.3), at(0, 9.6, 0.28), 0xcfcabd, 0, V(s * fz, 1.3, -s * fx));
      box(0, 7.7, 0.3, 0.55, 0.55, 0.04, 0x1d3461);
      for (let row = 0; row < 4; row++) for (const u of [-1.75, 0, 1.75]) box(u, 2.85 + row * 1.0, 0.2, 1.45, 0.42, 0.05, row === 3 ? 0x6d6a62 : 0x45444a);
      const half = (s) => [x + s * 3.1 * fz, z - s * 3.1 * fx];
      colliders.push({ r: segmentRing(half(-1), half(1), 1.2), top: y + 9 });
      clear.push(square(x, z, 5));
    }

    // ---------- the old grandstand: khaki iron gable roof, timber posts, tiered benches ----------
    {
      const bd = b('w701043431'), o = obb(bd.r);
      let ux = Math.cos(o.rot), uz = -Math.sin(o.rot);
      if (uz > 0) { ux = -ux; uz = -uz; }          // u runs north along the stand
      const fx = -uz, fz = ux;                     // front faces the oval (ESE)
      const HL = o.length / 2, HW = o.width / 2, rot = Math.atan2(-uz, ux);
      const floor = Math.max(...bd.r.map(([x, z]) => ground(x, z))) + 0.15;
      const at = (u, y, d) => V(o.cx + ux * u + fx * d, floor + y, o.cz + uz * u + fz * d);
      const box = (u, y, d, w, h, dp, color) => { const p = at(u, y, d); kit.box(p.x, p.y, p.z, w, h, dp, color, { rot }); };
      box(0, -2, 0, o.length, 2, o.width, CONCRETE_DARK);
      for (let i = 0; i < 4; i++) {                // tiers, climbing toward the back
        const d = HW - 2.6 - i * 1.9;
        box(0, 0, d - 0.95, o.length - 0.5, 0.34 * (i + 1), 1.9, CONCRETE);
        box(0, 0.34 * (i + 1) + 0.38, d - 0.9, o.length - 1.2, 0.08, 0.42, TIMBER);
        box(0, 0.34 * (i + 1) + 0.75, d - 1.3, o.length - 1.2, 0.2, 0.07, TIMBER);
        for (let u = -HL + 1; u < HL - 0.8; u += 2.4) box(u, 0.34 * (i + 1), d - 0.95, 0.08, 0.38, 0.3, STAND_POST);
      }
      const EAVE = 3.5, RISE = 1.9;
      for (let i = 0; i <= 6; i++) {               // posts with little knee braces
        const u = -HL + 0.2 + i * (o.length - 0.4) / 6;
        for (const d of [HW - 0.4, -HW + 0.15]) box(u, 0, d, 0.18, EAVE, 0.18, STAND_POST);
        for (const s of [-0.55, 0.55]) if (Math.abs(u + s) < HL) bar(at(u, EAVE - 0.65, HW - 0.4), at(u + s, EAVE - 0.08, HW - 0.4), 0.09, STAND_POST);
      }
      box(0, EAVE - 0.14, HW - 0.4, o.length, 0.22, 0.2, STAND_CREAM);
      box(0, 0, -HW + 0.05, o.length, EAVE, 0.12, 0x5d5a4c);           // back wall
      for (const s of [-1, 1]) {                   // end walls: dark slatted screen under a cream gable
        box(s * (HL - 0.05), 0, -0.3, 0.08, 2.5, o.width - 0.9, 0x45443c);
        box(s * HL, 2.45, -0.1, 0.14, EAVE - 2.45, o.width - 0.2, STAND_CREAM);
        for (let d = -HW + 0.8; d < HW; d += 2.2) box(s * HL, 0, d, 0.12, 2.5, 0.12, STAND_CREAM);
        box(s * HL, 1.15, -0.2, 0.12, 0.1, o.width - 0.7, STAND_CREAM);
        for (const k of [-1, 1]) bar(at(s * (HL + 0.4), EAVE - 0.1, k * (HW + 0.3)), at(s * (HL + 0.4), EAVE + RISE + 0.08, 0), 0.14, STAND_CREAM);
      }
      kit.roof(o.cx, floor + EAVE, o.cz, o.length + 0.5, o.width, RISE, STAND_ROOF, { rot, gableColor: STAND_CREAM, gableSurf: SURF.plain, surf: SURF.plain });
      for (const [u, w] of [[1.6, 3.6], [-HL + 2.0, 3.0]]) {   // small gables over the front
        const L = o.width / 2 + 0.5, p = at(u, 0, L / 2);
        kit.roof(p.x, floor + EAVE - 0.05, p.z, L, w, 1.1, STAND_ROOF, { rot: rot - Math.PI / 2, overhang: 0.2, gableColor: STAND_CREAM, gableSurf: SURF.plain, surf: SURF.plain });
        for (const k of [-1, 1]) bar(at(u + k * (w / 2 + 0.1), EAVE - 0.1, L + 0.06), at(u, EAVE + 1.08, L + 0.06), 0.12, STAND_CREAM);
      }
      const flag = at(1.6, EAVE + 1.0, HW - 0.2);
      kit.cylinder(flag.x, flag.y, flag.z, 0.06, 2.6, WHITE, { seg: 5 });
      colliders.push({ r: bd.r, top: floor + EAVE + RISE });
      clear.push([at(-HL - 3, 0, -HW - 3), at(HL + 3, 0, -HW - 3), at(HL + 3, 0, HW + 3), at(-HL - 3, 0, HW + 3)].map((p) => [p.x, p.z]));
    }

    // ---------- Ernie Cropley Pavilion ----------
    {
      const bd = b('w753198513'), F = bd.y + 0.05, LOW = level(-546) - 1.6;
      const slab = (ringXZ, y0, y1, color, surf = 0, capColor = color) => kit.prism(ringXZ, y0, y1, color, { surf, capColor, capSurf: 0 });
      const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      const block = (x0, y0, z0, x1, y1, z1, color, surf = 0) => kit.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, color, { surf });

      // podium, and the stepped concrete terraces with timber seats that run down to the fence
      slab([[97.5, -555], [137, -555], [140, -552], [132.8, -575.5], [96.5, -570.5]], LOW, F, CONCRETE);
      const rise = (F - level(-548) - 0.15) / 4;
      for (let i = 0; i < 4; i++) {
        const top = F - rise * (i + 1), z0 = -555 + i * 1.75, z1 = z0 + 1.75;
        block(110.5, LOW, z0, 134.5, top, z1, i % 2 ? CONCRETE : 0xcfc8ba);
        for (const [x0, x1] of [[111.5, 118.5], [125.5, 130], [130.8, 133.8]]) block(x0, top, z0 + 0.75, x1, top + 0.36, z1 - 0.15, TIMBER);
      }
      // central and western stairs: flights of treads with steel handrails
      for (const [x0, x1] of [[120.3, 123.7], [108.2, 110.5]]) {
        for (let i = 0; i < 12; i++) block(x0, LOW, -555 + i * 0.58, x1, F - (i + 1) * rise / 3, -555 + (i + 1) * 0.58, 0xd8d2c6);
        for (const x of [x0 + 0.15, x1 - 0.15]) {
          bar(V(x, F + 0.95, -555), V(x, F - 4 * rise + 0.95, -548.1), 0.09, TIMBER);
          for (const [z, y] of [[-555, F], [-551.6, F - 2 * rise], [-548.2, F - 4 * rise]]) block(x - 0.04, y, z - 0.04, x + 0.04, y + 0.95, z + 0.04, FRAME);
        }
      }
      // sloped board-marked concrete walls with the pavilion's name
      const wedge = (x0, x1, zBack, zFront, yBack, yFront) => {
        const A = (x) => V(x, LOW, zBack), B = (x) => V(x, yBack, zBack), C = (x) => V(x, yFront, zFront), D = (x) => V(x, LOW, zFront);
        for (const [x, s] of [[x0, -1], [x1, 1]]) kit.quad(A(x), B(x), C(x), D(x), CONCRETE_DARK, SURF.stone, V(s, 0, 0));
        kit.quad(B(x0), B(x1), C(x1), C(x0), CONCRETE, 0, V(0, 1, 0.3));
        kit.quad(D(x0), D(x1), C(x1), C(x0), CONCRETE_DARK, SURF.stone, V(0, 0, 1));
      };
      wedge(123.9, 125.2, -555, -549, F + 1.2, F - 1.1);
      wedge(134.5, 138.5, -555, -548.3, F + 0.4, level(-548) + 0.5);
      block(125.2, F, -555.1, 130, F + 0.85, -554.7, WHITE);
      block(126.3, F + 0.3, -554.69, 129.6, F + 0.55, -554.65, 0x223a63);
      for (let x = 111; x < 134; x += 2.3) if (x < 119.5 || x > 130.5) block(x, F, -555, x + 0.07, F + 1.0, -554.93, FRAME);
      block(111, F + 0.98, -555.02, 119.6, F + 1.06, -554.9, TIMBER);
      block(130.6, F + 0.98, -555.02, 134.2, F + 1.06, -554.9, TIMBER);

      // glazed function room
      const glassWall = (p, q, y0, y1) => {
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.7)), nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L;
        const at = (t, y, o = 0) => V(p[0] + (q[0] - p[0]) * t + nx * o, y, p[1] + (q[1] - p[1]) * t + nz * o);
        kit.quad(at(0, y0), at(1, y0), at(1, y1), at(0, y1), GLASS, SURF.glass, V(nx, 0, nz));
        for (let i = 0; i <= n; i++) bar(at(i / n, y0, 0.05), at(i / n, y1, 0.05), 0.09, i % 3 ? FRAME : TIMBER);
        for (const y of [y0 + 0.06, y0 + 2.5, y1 - 0.06]) bar(at(0, y, 0.05), at(1, y, 0.05), 0.11, FRAME);
      };
      glassWall([111, -557], [133.5, -557], F, F + 3.5);
      glassWall([133.5, -557], [136.6, -561], F, F + 3.5);
      glassWall([111, -564], [111, -557], F, F + 3.5);
      slab([[111, -557.2], [133.4, -557.2], [136.4, -561.1], [135.2, -565], [111, -565]], F + 3.45, F + 3.7, FRAME);

      // dark brick wing behind, with the timber door seen from the car park
      const brick = [[136.6, -561], [133, -573.8], [110.5, -571.7], [111, -564]];
      for (let i = 0; i < brick.length - 1; i++) kit.wall(brick[i], brick[i + 1], F - 0.2, F + 3.9 - (i === 1 ? 0.4 : 0), BRICK, {
        surf: SURF.brick, glass: 0x8a5a2c, depth: 0.15, openings: i === 1 ? [{ u: 4, w: 2.2, sill: 0.2, h: 2.6 }, { u: 12, w: 4, sill: 1.8, h: 0.8 }] : [] });
      kit.flat(brick.concat([[111, -557]]), F + 3.45, 0x55524f);

      // the folded roof: a thin dark-edged wedge with a timber soffit, floating over the terraces
      const P = (x, y, z) => V(x, F + y, z);
      const rim = [P(106.5, 4.55, -548.8), P(116, 3.95, -550), P(128, 3.9, -546.8), P(143, 4.75, -548.5),
        P(138.5, 4.4, -558), P(134, 4.35, -564), P(112, 4.2, -564), P(108, 4.35, -557)];
      const topC = P(123, 4.75, -556), botA = P(116, 3.25, -556.5), botB = P(130, 2.85, -555);
      const lift = V(0, 0.34, 0);
      const soffit = [botA, botA, botB, botB, botB, botB, botA, botA];
      for (let i = 0; i < rim.length; i++) {
        const a = rim[i], c = rim[(i + 1) % rim.length], sa2 = soffit[i], sc = soffit[(i + 1) % rim.length];
        const tone = i % 2 ? SOFFIT : 0x97602d;
        kit.tri(a, c, sa2, tone, 0, V(0, -1, 0));
        if (sa2 !== sc) kit.tri(c, sc, sa2, i % 2 ? 0x8a5628 : SOFFIT, 0, V(0, -1, 0));
        const at = a.clone().add(lift), ct = c.clone().add(lift);
        kit.tri(at, ct, topC, 0x4a474c, 0, V(0, 1, 0));
        const mid = a.clone().add(c).multiplyScalar(0.5);
        kit.quad(a, c, ct, at, CHAR, 0, V(mid.x - topC.x, 0, mid.z - topC.z));
      }
      for (let i = 0; i < rim.length; i++) {       // board joints running into the folds
        const a = rim[i], c = rim[(i + 1) % rim.length];
        for (const f of [0.25, 0.5, 0.75]) bar(a.clone().lerp(c, f).add(V(0, -0.03, 0)), soffit[i].clone().lerp(soffit[(i + 1) % rim.length], f).add(V(0, -0.03, 0)), 0.035, 0x6e431f);
      }
      kit.tri(botA, botB, botB.clone().add(V(0, 0.001, -1)), SOFFIT, 0, V(0, -1, 0));
      for (const x of [112, 116, 120.1, 124]) kit.cylinder(x, F, -555.3, 0.09, 3.7, FRAME, { seg: 6 });
      // the big splayed timber leg
      const leg = (y, x0, x1, z0, z1) => [V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)];
      const foot = leg(F - 1.1, 131.6, 133.4, -555.4, -553.6), head = leg(F + 3.6, 130.6, 137, -555.8, -551.4);
      for (const [i, n] of [[0, V(0, 0, -1)], [1, V(1, -0.5, 0)], [2, V(0, -0.2, 1)], [3, V(-1, -0.2, 0)]])
        kit.quad(foot[i], foot[(i + 1) % 4], head[(i + 1) % 4], head[i], i % 2 ? 0x8f5a2a : TIMBER, 0, n);

      // clock and chimney tower in blackened timber
      const tx0 = 126.2, tx1 = 130.6, tz0 = -566, tz1 = -562;
      const apex = F + 9.4;
      block(tx0, F, tz0, tx1, F + 7.4, tz1, CHAR);
      const tm = (tx0 + tx1) / 2 - 0.7;
      for (const [z, s] of [[tz1, 1], [tz0, -1]]) kit.tri(V(tx0, F + 7.4, z), V(tx1, F + 7.4, z), V(tm, apex, z), CHAR, 0, V(0, 0, s));
      kit.quad(V(tx0, F + 7.4, tz0), V(tx0, F + 7.4, tz1), V(tm, apex, tz1), V(tm, apex, tz0), 0x37343a, 0, V(-1, 0.8, 0));
      kit.quad(V(tx1, F + 7.4, tz0), V(tx1, F + 7.4, tz1), V(tm, apex, tz1), V(tm, apex, tz0), 0x37343a, 0, V(1, 1, 0));
      const cx = tm + 0.35, cy = F + 6.7, cz = tz1 + 0.04;
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        bar(V(cx + Math.sin(a) * 0.95, cy + Math.cos(a) * 0.95, cz), V(cx + Math.sin(a) * 1.3, cy + Math.cos(a) * 1.3, cz), 0.07, WHITE);
      }
      bar(V(cx, cy, cz), V(cx + 0.95, cy + 0.15, cz), 0.08, WHITE);
      bar(V(cx, cy, cz), V(cx - 0.2, cy + 0.65, cz), 0.1, WHITE);

      // the kept weatherboard social room: hip iron roof, verandah and the round turret
      const H = F + 3.1, IRON_ROOF = 0xaeb2b4;
      const win = (u) => ({ u, w: 1.1, sill: 0.75, h: 1.75 });
      const house = [[99, -567.5], [99, -554], [110.2, -554], [110.2, -567.5]];
      house.forEach((p, i) => {
        const q = house[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        kit.wall(p, q, F - 0.1, H, WHITE, { surf: 0, depth: 0.12, glass: GLASS, mullion: WHITE, trim: 0xb9b5aa,
          openings: Array.from({ length: Math.floor(L / 2.8) }, (_, k) => win(1.3 + k * 2.9)).filter((o) => o.u + o.w < L - 0.4) });
        for (let y = F + 0.5; y < H - 0.2; y += 0.55) if (y < F + 0.65 || y > F + 2.55) {
          const n = V((q[1] - p[1]) / L, 0, -(q[0] - p[0]) / L).multiplyScalar(0.02);
          bar(V(p[0], y, p[1]).add(n), V(q[0], y, q[1]).add(n), 0.03, 0xc3bfb3);
        }
      });
      kit.roof(104.6, H, -560.75, 13.5, 11.2, 2.4, IRON_ROOF, { rot: Math.PI / 2, hip: 5.0, overhang: 0.45, surf: 0 });
      // verandah toward the oval
      kit.quad(V(101.5, H - 0.15, -554), V(110.6, H - 0.15, -554), V(110.6, H - 0.6, -551.6), V(101.5, H - 0.6, -551.6), IRON_ROOF, 0, V(0, 1, 0.2));
      kit.quad(V(101.5, H - 0.2, -554), V(110.6, H - 0.2, -554), V(110.6, H - 0.65, -551.6), V(101.5, H - 0.65, -551.6), WHITE, 0, V(0, -1, -0.2));
      block(101.5, H - 0.72, -551.68, 110.6, H - 0.58, -551.56, WHITE);
      for (const x of [102, 104.7, 107.4, 110.4]) block(x - 0.05, F, -551.7, x + 0.05, H - 0.65, -551.6, WHITE);
      // turret
      const tc = [99.6, -553.6], R = 2.7;
      kit.cylinder(tc[0], F - 0.1, tc[1], R, 3.45, WHITE, { seg: 14 });
      for (let i = 0; i < 14; i++) {
        const a = (i + 0.5) / 14 * Math.PI * 2;
        if (!(Math.sin(a) > -0.3 || Math.cos(a) < -0.3)) continue;
        const r = R * Math.cos(Math.PI / 14) + 0.05, x = tc[0] + Math.sin(a) * r, z = tc[1] + Math.cos(a) * r;
        if (i % 2) kit.box(x, F + 0.8, z, 0.8, 1.7, 0.06, GLASS, { rot: a, surf: SURF.glass });
      }
      kit.cylinder(tc[0], F + 3.3, tc[1], R + 0.45, 0.18, 0xc9c6bd, { seg: 14 });
      kit.cone(tc[0], F + 3.45, tc[1], R + 0.35, 4.0, IRON_ROOF, { seg: 14 });
      kit.cylinder(tc[0], F + 7.3, tc[1], 0.05, 1.1, FRAME, { seg: 5 });
      kit.tri(V(tc[0] - 0.55, F + 8.2, tc[1]), V(tc[0] + 0.2, F + 8.35, tc[1]), V(tc[0] + 0.5, F + 8.8, tc[1]), 0xd46a2a, 0, V(0, 0, 1));
      kit.tri(V(tc[0] - 0.55, F + 8.2, tc[1]), V(tc[0] + 0.2, F + 8.35, tc[1]), V(tc[0] + 0.5, F + 8.8, tc[1]), 0xd46a2a, 0, V(0, 0, -1));
      // white retaining wall and timber seat tier in front of the old room
      slab([[95.8, -555], [97.5, -550.3], [100.5, -548.9], [108, -550.8], [108, -555]], LOW, F, 0xd9d4c8);
      block(100.8, LOW, -550.2, 107.8, level(-548) + 0.9, -549, 0xd9d4c8);
      block(101, level(-548) + 0.9, -549.9, 107.6, level(-548) + 1.02, -549.15, TIMBER);

      colliders.push({ r: [[95.8, -555], [97.5, -550.3], [100.5, -548.9], [108.2, -548], [110.5, -547.7], [138.5, -548], [141, -552],
        [133.2, -575.8], [96, -571]], top: F + 3.6 });
      clear.push([[94, -546], [144, -545], [144, -560], [134, -577], [93, -573]]);
    }

    // ---------- cricket practice nets ----------
    {
      const nr = world.areas.find((a) => a.name === NETS).r.slice(0, 4), o = obb(nr);
      let ux = Math.cos(o.rot), uz = -Math.sin(o.rot);
      if (uz < 0) { ux = -ux; uz = -uz; }                  // u runs south, toward the open end
      const HL = o.length / 2, HW = Math.max(o.width / 2, 2.7);
      const at = (u, v) => [o.cx + ux * u - uz * v, o.cz + uz * u + ux * v];
      for (let i = 0; i < 6; i++) {                        // artificial turf and two pitch mats
        const u0 = -HL + i * o.length / 6, u1 = u0 + o.length / 6;
        flatQuad(at(u0, -HW), at(u1, -HW), at(u1, HW), at(u0, HW), 0.06, 0x4f7a3c);
        for (const v of [-HW / 2, HW / 2]) flatQuad(at(u0, v - 0.8), at(u1, v - 0.8), at(u1, v + 0.8), at(u0, v + 0.8), 0.08, 0xa89a62);
      }
      const NET = 0x3d4348, H = 3.0;
      const netWall = (p, q) => {
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(L / 0.9);
        const P = (t, y) => { const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; return G(x, z, y); };
        for (let i = 0; i <= n; i++) bar(P(i / n, 0), P(i / n, H), i % 4 ? 0.018 : 0.08, i % 4 ? NET : STEEL);
        for (const y of [0.6, 1.2, 1.8, 2.4, H]) for (let i = 0; i < 2; i++) bar(P(i / 2, y), P((i + 1) / 2, y), y === H ? 0.07 : 0.018, y === H ? STEEL : NET);
        colliders.push({ r: segmentRing(p, q, 0.2), top: ground(...p) + H });
      };
      for (const v of [-HW, 0, HW]) netWall(at(-HL, v), at(HL - (v ? 4 : 2), v));
      netWall(at(-HL, -HW), at(-HL, HW));
      for (const v of [-HW / 2, HW / 2]) for (const d of [-0.12, 0, 0.12]) {   // stumps
        const [x, z] = at(-HL + 1.6, v + d);
        kit.box(x, ground(x, z), z, 0.04, 0.72, 0.04, 0xd8c48a);
      }
      clear.push([at(-HL - 2, -HW - 2), at(HL + 2, -HW - 2), at(HL + 2, HW + 2), at(-HL - 2, HW + 2)]);
    }

    return { colliders, clear };
  },
};
