// Building 189 (Percy Everett, 1939, former Frank Tate Building) and the New Student Precinct amphitheatre beside it.
// Levels after the landscape section by Aspect Studios / GLAS: a sunken stage floor, tiers up to the Student Pavilion
// forecourt and the upper walk, a looped ramp behind a curved stone wall, and lawns sloping up to Swanston Street.
import { insideRing, SURF } from '../kit.js';
import { flight } from '../levels.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

// ---------- levels (world y) ----------
const L0 = -3.3;      // stage floor and the ground floor of 189
const L1 = -0.09;     // Student Pavilion forecourt, top of the tiers, upper walk
const LAWN = 0.5;     // upper lawn
const EAST = 0.6;     // strip along the Sidney Myer Asia Centre
const C = [278, 26], R0 = 8.3, DR = 1.15, NT = 6, RISE = (L1 - L0) / NT;   // tier circle
const A0 = -80, A1 = 16;                                                   // degrees from +x toward +z

// ---------- plan (OSM ways) ----------
const PATCH = [[230, 16], [262, 16], [264, 4], [264, -3], [319, -3], [318, 36], [318, 54], [330, 57], [330, 70], [313, 92], [255, 91], [252, 55], [230, 50]];
const NORTH_GARDEN = [[264.5, 4], [272, 3], [279, 8], [281.6, 10.3], [280.3, 18.4], [275.3, 19], [268.9, 18], [264.5, 17]];
const TERRACE = [[271.5, 4.2], [264, 4.3], [264, -3], [319, -3], [318, 9], [309, 9], [309, 31], [308.6, 32.2], [312.7, 32.8], [307.4, 42.1], [311.1, 52.7], [312, 55], [310.6, 64.5], [310.6, 65.6], [308, 64.2], [302.2, 60.2],
  [305.8, 55.7], [306.6, 54.8], [305.1, 53.4], [302.3, 51], [301.2, 49.8], [300.6, 48.3], [300.6, 46.9], [302.2, 43.3], [303.5, 40.6], [303.1, 37.7], [301.7, 35.7], [299.7, 34.4], [296.7, 34.3], [294.7, 33.6],
  [293.1, 31.1], [293.4, 29], [293.6, 23.5], [292.4, 18.7], [289.4, 14.5], [285, 11.3], [281.2, 10.6], [279, 8]];
const UPPER_LAWN = [[294.6, 9.6], [296.5, 8], [309, 9.3], [309, 30], [304, 31], [301, 29.5], [297.6, 24], [296, 18.5], [293.6, 13]];
const EASTSIDE = [[309, 9], [319, 9], [318, 36], [318, 54], [329, 57], [329, 69.5], [310.6, 64.5], [312, 55], [311.1, 52.7], [307.4, 42.1], [312.7, 32.8], [308.6, 32.2], [309, 31]];
const SLOPE_GARDEN = [[286.8, 29.2], [293, 30.1], [294.7, 33.6], [288.5, 40], [286.7, 41.7], [286.4, 33.5]];
const WALL_OUT = [[293.4, 30.6], [294.7, 33.6], [295.6, 34.1], [296.7, 34.3], [298.3, 34.2], [299.7, 34.4], [300.8, 35], [301.7, 35.7], [302.4, 36.5], [303.1, 37.7], [303.4, 39.3], [303.5, 40.6], [303, 41.9], [302.2, 43.3], [300.9, 45.4], [300.6, 46.9], [300.6, 48.3], [301.2, 49.8], [302.3, 51], [305.1, 53.4], [306.6, 54.8]];
const WALL_MID = [[296.6, 36.7], [297.5, 36.7], [298.5, 36.8], [299.7, 37.3], [300.5, 37.9], [301.1, 39], [301.2, 39.9], [301, 41.1], [300.5, 42.1], [299.5, 43.5], [298.6, 44.9], [298.3, 45.9], [298.2, 47.1], [298.3, 48.8], [298.6, 50.1], [299.1, 51], [299.6, 51.9], [302.4, 54.4], [305, 56.7]];
const WALL_GARDEN = [[286.7, 41.7], [288.5, 40], [291.4, 37.2], [294.7, 33.6]];
const FENCE_EAST = [[312.7, 32.8], [312, 33.9], [307.4, 42.1], [311.1, 52.7], [312.3, 53.8], [312.6, 54.6], [311.6, 58], [310.9, 63]];
const INNER = [...[...WALL_MID].reverse(), [293, 36], [288.5, 40], [286.7, 41.7], [290.5, 48.7], [296.3, 53.4], [302.8, 59.2]];
const RAMP_ZONE = [...WALL_GARDEN, ...WALL_OUT.slice(2), [305.8, 55.7], [302.8, 59.2], [296.3, 53.4], [290.5, 48.7]];
const LEG1 = [[296.8, 46], [297.9, 43.8], [299.3, 41.2], [299.8, 39.6], [298.8, 38], [297.8, 37.7], [294.7, 37.5]];
const LEG2 = [[295.3, 35.4], [298.7, 35.5], [299.9, 35.9], [301.1, 37.1], [302, 39], [301.9, 41.1], [299.8, 45.5], [299.3, 47], [299.2, 48.7], [299.9, 50.6], [301.4, 52.2], [305.8, 55.7]];
const STAGE_CLEAR = [[261, 17], [281, 10], [291, 15], [295, 25], [294, 30], [287, 41], [290, 49], [264, 47], [260, 46]];
const BOULDER_GARDEN = [[273.2, 6], [276.9, 9.5], [279, 11], [276, 17.8], [272.5, 17], [270.8, 15.5], [271, 12]];
const SCRUB = [[292, 60], [293.5, 57], [295.2, 56], [301.5, 61], [304.6, 63.8], [305, 66.8], [299.3, 63.8], [292, 62.6]];
// mapped stairs that change level here: [from, to, width, yFrom, yTo]
const STAIRS = [
  [[268.94, 12.13], [271.54, 4.17], 2.6, L0, L1],          // 17 steps beside the Arts & Cultural Building
  [[280.16, 18.15], [281.18, 10.54], 2.6, L0, L1],         // 18 steps, north end of the tiers
  [[285.44, 27.84], [293.36, 28.89], 2.6, L0, L1],         // 18 steps, south end of the tiers
  [[296.29, 53.25], [302.83, 58.96], 2.6, -2.9, L1],       // 15 steps
  [[310.3, 44.26], [314.59, 33.26], 2.6, -2.0, EAST],      // 28 steps along the Asia Centre
  [[293.24, 10.18], [295.03, 8.6], 2.6, L1, LAWN],         // 4 steps to the upper lawn
  [[309.83, 32.18], [308.12, 31.93], 2.6, EAST, L1],       // 5 steps
  [[314.69, 61.04], [314.47, 62.34], 2.6, -0.2, 0.4],      // 4 steps
];
const NEIGHBOURS = ['w23766620', 'w23766613', 'w1154158296', 'w591457114'];

const clamp = (t) => Math.max(0, Math.min(1, t));
const lerp = (a, b, t) => a + (b - a) * clamp(t);
function along(line, x, z) {          // fraction of the polyline's length at the point nearest (x,z)
  let best = 1e9, at = 0, run = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, az] = line[i], dx = line[i + 1][0] - ax, dz = line[i + 1][1] - az, L = Math.hypot(dx, dz);
    const u = clamp(((x - ax) * dx + (z - az) * dz) / (L * L)), d = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (d < best) { best = d; at = run + u * L; }
    run += L;
  }
  return at / run;
}
const polar = (x, z) => [Math.hypot(x - C[0], z - C[1]), Math.atan2(z - C[1], x - C[0]) * 180 / Math.PI];
const tierY = (r) => L0 + RISE * Math.max(0, Math.min(NT, Math.floor((r - R0) / DR) + 1));

/** The finished ground of the precinct; `base` is the smoothed terrain. */
function heightAt(base, x, z) {
  // sunken floor, returning to natural ground south (beside 189) and west (the lane under Building 168)
  const low = lerp(L0, base, Math.max((z - 47) / 43, (262 - x) / 30));
  if (Math.hypot(x - 303.1, z - 59.4) < 1.1) return L1;                                             // head of the 15 steps
  if (insideRing(x, z, RAMP_ZONE)) return insideRing(x, z, INNER) ? lerp(-3.0, -2.2, along(LEG1, x, z)) : lerp(-2.2, L1, along(LEG2, x, z));
  if (insideRing(x, z, EASTSIDE)) {
    if (z < 33.4) return lerp(base, EAST, (z - 9) / 6);
    if (z < 44.3) return lerp(EAST, -2.0, (z - 33.4) / 10.9);
    const way = z < 61 ? lerp(-2.0, -0.2, (z - 50) / 11) : z < 62.4 ? lerp(-0.2, 0.4, (z - 61) / 1.4) : lerp(0.4, base, (z - 62.4) / 7);
    // the Asia Centre's walls stop at about 0.5, so the ground under and south of it must reach them
    return z < 53 ? way : lerp(way, Math.max(base, 0.7), clamp((x - 313) / 3.5) * clamp((z - 53) / 2.5));
  }
  if (insideRing(x, z, UPPER_LAWN)) return LAWN;
  if (insideRing(x, z, TERRACE)) {
    const t = z < 12 ? (x - 303) / 11 : z > 55 ? ((x - 303) / 7.6) * clamp((z - 55) / 6) : 0;   // meet the paths east
    return lerp(base, lerp(L1, base, t), (z + 3) / 4);
  }
  const [r, a] = polar(x, z);
  if (a > A0 && a < A1 && r < 16.6) return tierY(r - 0.3);
  if (insideRing(x, z, NORTH_GARDEN)) return x < 270.6 ? lerp(L1, L0, (z - 4.2) / 7.8) : lerp(L1, L0, (z - 6) / 11);   // stair side, garden
  if (insideRing(x, z, SLOPE_GARDEN)) return lerp(L0, L1, ((x - 287) / 6.5) * (1 - clamp((z - 31) / 12)));
  if (x > 291 && z > 46) return lerp(low, base, ((x - 292) / 20) * clamp((z - 52) / 8));   // lawn and rock garden east of 189
  if (x > 290 && z < 40) return base;
  return low;
}

export default {
  id: 'building-189', name: 'Building 189 and Amphitheatre',
  replaces: ['w23766654'],

  terrain({ ground }) {
    return [
      { ring: PATCH, y: (x, z) => heightAt(ground(x, z), x, z) },
      ...STAIRS.map(([a, b, w, y0, y1]) => flight(a, b, w, y0, y1)),
    ];
  },

  build({ kit, world, ground, b }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
    const colliders = [];
    const nearStair = (x, z, m = 1.45) => STAIRS.some(([a, c]) => {
      const dx = c[0] - a[0], dz = c[1] - a[1], u = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
      return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) < m;
    });
    const rect = (a, c, t) => {
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * t / 2, nz = dx / L * t / 2;
      return [[a[0] + nx, a[1] + nz], [c[0] + nx, c[1] + nz], [c[0] - nx, c[1] - nz], [a[0] - nx, a[1] - nz]];
    };
    /** Retaining wall on a mapped line: only where the ground really drops, with a railing over the bigger drops. */
    const retain = (line, color = 0x8f8578, rail = true) => {
      for (let i = 0; i + 1 < line.length; i++) {
        const [a, c] = [line[i], line[i + 1]], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), n = Math.ceil(L / 1.1);
        const nx = -dz / L, nz = dx / L, rot = Math.atan2(-dz, dx);
        for (let j = 0; j < n; j++) {
          const at = (t) => [a[0] + dx * t / n, a[1] + dz * t / n];
          const p = at(j), q = at(j + 1), m = at(j + 0.5);
          if (nearStair(m[0], m[1])) continue;
          const hs = [p, m, q].flatMap(([x, z]) => [-0.65, 0.65].map((o) => ground(x + nx * o, z + nz * o)));
          const lo = Math.min(...hs), hi = Math.max(...hs);
          if (hi - lo < 0.3) continue;
          kit.box(m[0], lo - 0.4, m[1], L / n + 0.12, hi - lo + 0.55, 0.62, color, { rot, surf: SURF.stone });
          kit.box(m[0], hi + 0.15, m[1], L / n + 0.14, 0.1, 0.72, 0xcfc4ae, { rot });
          if (rail && hi - lo > 0.8) {
            kit.box(p[0], hi + 0.2, p[1], 0.06, 0.95, 0.06, P.iron, { rot });
            kit.box((p[0] + m[0]) / 2, hi + 0.2, (p[1] + m[1]) / 2, 0.035, 0.95, 0.035, P.iron, { rot });
            kit.box(m[0], hi + 1.12, m[1], L / n + 0.04, 0.06, 0.07, P.iron, { rot });
          }
          colliders.push({ r: rect(p, q, 0.62), top: hi + 1.1 });
        }
      }
    };
    /** Paving or planting draped on the ground inside a ring (flat areas and gentle slopes). */
    const drape = (ring, color, { step = 1, lift = 0.05, surf = 0, skip = null } = {}) => {
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
      for (let x = Math.min(...xs); x < Math.max(...xs); x += step) for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
        const cx = x + step / 2, cz = z + step / 2;
        if (!insideRing(cx, cz, ring) || nearStair(cx, cz, 1.5) || (skip && skip(cx, cz))) continue;
        const h = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]].map(([u, v]) => V(u, ground(u, v) + lift, v));
        const ys = h.map((v) => v.y); if (Math.max(...ys) - Math.min(...ys) > 0.45 * step) continue;
        const tone = Array.isArray(color) ? color[Math.abs(Math.round(cx * 7.3 + cz * 13.7 + Math.round(cx * cz))) % color.length] : color;
        kit.quad(...h, tone, surf, UP);
      }
    };
    const strip = (line, w, color, lift = 0.07) => {
      for (let i = 0; i + 1 < line.length; i++) {
        const [a, c] = [line[i], line[i + 1]], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), n = Math.ceil(L / 0.9);
        const nx = -dz / L * w / 2, nz = dx / L * w / 2;
        const at = (t, s) => { const x = a[0] + dx * t / n + nx * s, z = a[1] + dz * t / n + nz * s; return V(x, ground(a[0] + dx * t / n + nx * s * 0.6, a[1] + dz * t / n + nz * s * 0.6) + lift, z); };
        for (let j = 0; j < n; j++) kit.quad(at(j, -1), at(j + 1, -1), at(j + 1, 1), at(j, 1), color, 0, UP);
      }
    };

    // ---------- amphitheatre ----------
    const pt = (r, deg, y) => { const a = deg * Math.PI / 180; return V(C[0] + r * Math.cos(a), y, C[1] + r * Math.sin(a)); };
    /** Curved solid between radii r0..r1 and angles a..c, from y0 to y1. */
    const arc = (r0, r1, a, c, y0, y1, color, n = 18, surf = SURF.plain) => {
      for (let i = 0; i < n; i++) {
        const p = a + (c - a) * i / n, q = a + (c - a) * (i + 1) / n, mid = (p + q) / 2 * Math.PI / 180;
        const out = V(Math.cos(mid), 0, Math.sin(mid)), inn = out.clone().negate();
        kit.quad(pt(r0, p, y1), pt(r0, q, y1), pt(r1, q, y1), pt(r1, p, y1), color, surf, UP);
        kit.quad(pt(r0, p, y0), pt(r0, q, y0), pt(r0, q, y1), pt(r0, p, y1), color, surf, inn);
        kit.quad(pt(r1, p, y0), pt(r1, q, y0), pt(r1, q, y1), pt(r1, p, y1), color, surf, out);
      }
      for (const [d, s] of [[a, -1], [c, 1]]) {
        const t = d * Math.PI / 180;
        kit.quad(pt(r0, d, y0), pt(r1, d, y0), pt(r1, d, y1), pt(r0, d, y1), color, surf, V(-Math.sin(t) * s, 0, Math.cos(t) * s));
      }
    };
    const SETT = 0x9d968c, SETTS = [0x9d968c, 0xa19a90, 0x99928a, 0x9f978c], SEAT = 0xd9d0bb, a0 = -68.5, a1 = 5.5;
    for (let i = 1; i <= NT; i++) {
      const r = R0 + (i - 1) * DR, y = L0 + RISE * i;
      arc(r + 0.3, i === NT ? 16.4 : r + DR + 0.3, a0, a1, y - 0.3, y + 0.04, i % 2 ? SETT : 0xa8a094, 16);   // tread
      arc(r - 0.2, r + 0.34, a0, a1, y - RISE - 0.1, y + 0.1, SEAT);                                    // seat lip
    }
    arc(R0 - 1.15, R0 - 0.2, -66, 4, L0 - 0.2, L0 + 0.1, 0x8a603d);                                      // timber deck at the foot
    arc(R0 - 1.35, R0 - 1.15, -66, 4, L0 - 0.2, L0 + 0.16, SEAT);
    // stage floor and the paving around it
    const STAGE = [[262, 17], [268.5, 19], [280, 19], [286, 28], [286.5, 41], [289, 48], [284, 50], [276, 43], [268, 49], [262, 48], [261, 28]];
    drape(STAGE, SETTS, { step: 1.2, skip: (x, z) => { const [r, a] = polar(x, z); return r > R0 - 1.4 && a > -72 && a < 9; } });
    drape([[268, 18], [280, 18], ...[-60, -40, -20, 0, 10].map((d) => { const q = pt(R0 - 1.3, d, 0); return [q.x, q.z]; }), [284, 29], [270, 29]], SETTS, { step: 1.2 });
    drape(TERRACE, [0xada392, 0xb0a695, 0xa9a08f], { step: 1.4, lift: 0.045, skip: (x, z) => insideRing(x, z, UPPER_LAWN) || (polar(x, z)[0] < 17 && polar(x, z)[1] < 14) });
    drape(UPPER_LAWN, P.lawn, { step: 1.4, lift: 0.07 });
    strip(LEG1, 1.9, 0xc4a57c); strip(LEG2, 1.9, 0xc4a57c);
    strip([[310.3, 44.3], [311.5, 48], [314, 50.4], [315.5, 55], [314.7, 61]], 2.4, 0xa59a8a);
    drape(SCRUB, 0x6f6a3a, { lift: 0.06 });

    // ---------- walls ----------
    retain(WALL_OUT); retain(WALL_MID, 0x99896f); retain(WALL_GARDEN); retain(FENCE_EAST, 0x8a8178);
    retain([[302.8, 59.2], [305.8, 55.7]]);
    // cheek walls beside the tier stairs and the long stair
    for (const [a, c, w, y0, y1] of STAIRS.slice(0, 5)) {
      const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, rot = Math.atan2(-dz, dx), n = Math.ceil(L / 0.7);
      for (const s of [-1, 1]) for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n, x = a[0] + dx * t + nx * s * (w / 2 + 0.05), z = a[1] + dz * t + nz * s * (w / 2 + 0.05);
        const y = y0 + (y1 - y0) * t, beside = ground(x + nx * s * 0.6, z + nz * s * 0.6);
        const hi = Math.max(y, beside) + 0.14, lo = Math.min(y, beside) - 0.35;
        if (Math.abs(beside - y) > 0.12) kit.box(x, lo, z, L / n + 0.05, hi - lo, 0.28, SEAT, { rot });
      }
    }

    // ---------- planting: boulders, grasses, young trees, the curved timber bench ----------
    let seed = 189; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rocks = (ring, n, size) => {
      const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
      for (let k = 0, made = 0; k < n * 8 && made < n; k++) {
        const x = lerp(Math.min(...xs), Math.max(...xs), rnd()), z = lerp(Math.min(...zs), Math.max(...zs), rnd());
        if (!insideRing(x, z, ring) || nearStair(x, z, 1.9)) continue;
        made++;
        const s = size * (0.6 + rnd() * 0.7), y = ground(x, z);
        kit.box(x, y - 0.35, z, s * 1.5, s * 0.55 + 0.35, s, rnd() < 0.5 ? 0x8d6b55 : 0x9a7a60, { rot: rnd() * 3, surf: SURF.stone });
        if (rnd() < 0.7) kit.cone(x + s, ground(x + s, z + 0.4) - 0.05, z + 0.4, 0.3, 0.45 + rnd() * 0.3, rnd() < 0.5 ? 0x77763a : 0xa9702c, { seg: 5 });
      }
    };
    drape(BOULDER_GARDEN, 0x5f4a38, { step: 0.7 }); drape(SLOPE_GARDEN, 0x6a5a3c, { step: 0.7 });
    rocks(BOULDER_GARDEN, 26, 0.9); rocks(SLOPE_GARDEN, 18, 0.8); rocks(SCRUB, 14, 0.9);
    colliders.push({ r: BOULDER_GARDEN, top: L1 + 0.6 }, { r: SCRUB, top: ground(298, 61) + 0.6 }, { r: [[287.6, 30.5], [292, 31], [293, 33.6], [288, 38.6]], top: L1 });
    const sapling = (x, z) => {
      const y = ground(x, z), tone = rnd() < 0.5 ? 0xb9973c : 0x98904a;
      kit.cylinder(x, y - 0.2, z, 0.05, 2.5, 0x8a7560, { seg: 4 });
      for (const [dx, dy, r] of [[0.2, 2.0, 0.4], [-0.18, 2.45, 0.38], [0.04, 2.95, 0.28]]) {
        kit.add(new THREE.IcosahedronGeometry(r, 0), tone, 0, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, 0)).setPosition(x + dx, y + dy, z + dx * 0.6));
      }
    };
    // the precinct was replanted in 2022: the mapped trees here are young and slender, not full-grown elms
    const inBowl = (x, z) => [TERRACE, UPPER_LAWN, RAMP_ZONE, STAGE_CLEAR, SLOPE_GARDEN, NORTH_GARDEN].some((q) => insideRing(x, z, q));
    world.trees.filter(([x, z]) => inBowl(x, z) && !nearStair(x, z, 1.6)).forEach(([x, z], i) => { if (i % 3 !== 2) sapling(x, z); });
    const BENCH = [[295.9, 13], [297.5, 11.6], [299.2, 13.6], [300.7, 16.2], [301.5, 21], [302.5, 23.9], [303.1, 24.8], [305.6, 26.5]];
    for (let i = 0; i + 1 < BENCH.length; i++) {
      const [a, c] = [BENCH[i], BENCH[i + 1]], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, rot = Math.atan2(-dz, dx);
      kit.box(mx, ground(mx, mz) - 0.1, mz, L + 0.1, 0.55, 0.6, 0x8a603d, { rot });
    }

    // ---------- plinths under neighbouring buildings where the ground was cut away ----------
    for (const id of NEIGHBOURS) {
      const nb = world.byId.get(id); if (!nb) continue;
      // the Asia Centre's ground floor is set back behind columns, so its plinth needs a top (above the EAST strip)
      const smac = id === 'w591457114', foot = smac ? Math.max(nb.y0 - 0.55, EAST + 0.05) : nb.y0 - 0.55;
      if (smac) kit.flat(nb.r, foot, 0xa59b8c, { surf: SURF.stone });
      for (let i = 0; i < nb.r.length; i++) {
        const a = nb.r[i], c = nb.r[(i + 1) % nb.r.length], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
        if (L < 0.05) continue;
        const nx = dz / L, nz = -dx / L, n = Math.ceil(L / 1.5);
        for (let j = 0; j < n; j++) {
          const p = [a[0] + dx * j / n - nx * 0.04, a[1] + dz * j / n - nz * 0.04], q = [a[0] + dx * (j + 1) / n - nx * 0.04, a[1] + dz * (j + 1) / n - nz * 0.04];
          const yp = ground(p[0] + nx * 0.6, p[1] + nz * 0.6), yq = ground(q[0] + nx * 0.6, q[1] + nz * 0.6);
          if (Math.min(yp, yq) > foot) continue;
          kit.quad(V(p[0], yp - 0.6, p[1]), V(q[0], yq - 0.6, q[1]), V(q[0], foot, q[1]), V(p[0], foot, p[1]), 0x8b8378, SURF.stone, V(nx, 0, nz));
        }
      }
    }

    // ---------- Building 189 ----------
    const bd = b('w23766654'), ring = bd.r, F = L0, TOP = bd.y + bd.h, base = F - 0.6;
    const BRICK = 0xb4754f, BRICK2 = 0x9e6243, CREAM = 0xe0d2b0, FRAME = 0x9aa58c, GLASS = 0x46505a;
    const H0 = F - base;          // wall-local height of the floor
    const edge = (i) => {
      const a = ring[i], c = ring[(i + 1) % ring.length], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
      return { a, c, L, ux: dx / L, uz: dz / L, nx: dz / L, nz: -dx / L, rot: Math.atan2(-dz, dx) };
    };
    const on = (e, u, o = 0) => [e.a[0] + e.ux * u + e.nx * o, e.a[1] + e.uz * u + e.nz * o];
    const block = (e, u, o, y0, h, w, d, color, surf = 0) => { const [x, z] = on(e, u, o); kit.box(x, y0, z, w, h, d, color, { rot: e.rot, surf }); };
    const wall = (e, openings) => kit.wall(e.a, e.c, base, TOP, BRICK, { openings, depth: 0.28, glass: GLASS, trim: FRAME, surf: SURF.brick, mullion: FRAME });
    const win = (u, w, sill, h) => ({ u: u - w / 2, w, sill: H0 + sill, h });
    // two storeys of windows with a cream spandrel between brick fins (hall wings and apse)
    const finBays = (e, u0, u1, n) => {
      const bw = (u1 - u0) / n, out = [];
      for (let k = 0; k < n; k++) {
        const u = u0 + bw * (k + 0.5), w = Math.min(1.7, bw - 0.8);
        out.push(win(u, w, 0.9, 2.4), win(u, w, 5.6, 2.9));
        block(e, u, 0.04, F + 3.9, 1.45, w, 0.08, CREAM);
      }
      for (let k = 0; k <= n; k++) block(e, u0 + bw * k, 0.16, F, TOP - F - 0.9, 0.55, 0.36, BRICK2, SURF.brick);
      return out;
    };
    // the taller southern block: stacked tall windows in threes, cream panels, one blank cream bay
    const tallBays = (e, u0, u1, n, blank) => {
      const bw = (u1 - u0) / n, out = [];
      for (let k = 0; k < n; k++) {
        const u = u0 + bw * (k + 0.5), w = Math.min(2.6, bw - 0.9);
        if (k === blank) { block(e, u, 0.05, F + 0.6, 8.6, w, 0.1, CREAM); continue; }
        out.push(win(u, w, 1.0, 3.2), win(u, w, 5.7, 3.6));
        block(e, u, 0.05, F + 4.35, 1.2, w, 0.1, CREAM);
        for (const s of [-1, 1]) for (const [y, h] of [[1.0, 3.2], [5.7, 3.6]]) block(e, u + s * w / 6, -0.2, F + y, h, 0.09, 0.1, FRAME);
        for (const y of [3.0, 7.0, 8.2]) block(e, u, -0.2, F + y, 0.09, w, 0.1, FRAME);
      }
      return out;
    };
    for (let i = 0; i < ring.length; i++) {
      const e = edge(i); let openings = [];
      if (i === 0) {             // east, north to south
        openings = [...finBays(e, 0.3, 17.2, 6), ...tallBays(e, 21, 32.4, 3, -1)];
        for (const o of openings) if (o.sill < H0 + 2 && o.u < 17) { o.sill = H0 + 0.05; o.h = 3.2; }   // doors under the canopy
      } else if (i === 8) {      // west, south to north
        openings = [...tallBays(e, 0.4, 12, 3, -1), ...finBays(e, 15.8, 32.4, 6)];
      } else if (i === 1) openings = tallBays(e, 0.3, 4.9, 1, 0);
      else if (i === 5) openings = tallBays(e, 0.6, 12.2, 3, 1);
      else if (i >= 9) {         // the rounded north end
        if (e.L > 1.9) { openings = finBays(e, 0, e.L, 1); for (const o of openings) if (o.sill < H0 + 2) { o.sill = H0 + 0.05; o.h = 3.2; } }
        else block(e, e.L / 2, 0.1, F, TOP - F - 0.9, 0.5, 0.3, BRICK2, SURF.brick);
      }
      wall(e, openings);
      block(e, e.L / 2, 0.1, TOP - 0.95, 0.18, e.L + 0.2, 0.22, BRICK2);
      block(e, e.L / 2, -0.05, TOP - 0.1, 0.2, e.L + 0.15, 0.4, CREAM);
      // cantilevered canopy round the north end and along the eastern entries
      if (i >= 9 || i === 0) {
        const len = i === 0 ? 18.5 : e.L + 0.9;
        block(e, i === 0 ? len / 2 : e.L / 2, 0.8, F + 3.45, 0.3, len, 1.6, CREAM);
      }
    }
    // pylons at the junction of the two blocks
    for (const [i, u] of [[0, 19], [8, 13.6]]) {
      const e = edge(i);
      block(e, u, 0.15, base, TOP + 1.5 - base, 3, 0.7, BRICK, SURF.brick);
      block(e, u, 0.52, F + 2.8, TOP - F - 1.6, 0.8, 0.08, CREAM);
      for (let y = F + 3.4; y < TOP - 1; y += 1.7) block(e, u, 0.58, y, 0.9, 0.5, 0.04, GLASS);
    }
    kit.flat(ring, TOP - 0.55, 0x55504e);
    kit.box(272.5, TOP - 0.6, 72, 11, 1.5, 17, 0x66605c, { rot: 0.135 });
    colliders.push({ r: ring, top: TOP });

    return {
      colliders,
      clear: [TERRACE, UPPER_LAWN, RAMP_ZONE, STAGE_CLEAR, SLOPE_GARDEN, NORTH_GARDEN],
    };
  },
};
