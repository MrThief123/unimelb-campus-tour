// Every mapped stairway. levels.js (planStairs) decides how high each one climbs; this file draws it in the style
// baked into world.json: `tread` (from OSM surface and the buildings around it) and `side` (cheek walls).
// Seen in photos (Wikimedia Commons): bluestone treads with sandstone walls (Old Pathology porch, Old Quad flags);
// pale precast treads with a dark insert and a stainless tube rail (Arts West cloister). The rest are defaults.
import * as THREE from 'three';
import { worldMaterial, casts } from './shading.js';
import { Kit, SURF } from './kit.js';
import { PALETTE as P } from './palette.js';

const TREAD = {   // two tones laid in blocks `block` metres long; nose: colour, width, setback from the edge
  bluestone: { tone: [0x6a6c74, 0x5e6069, 0x74757b], block: 1.1, nose: [0x8f9096, 0.06, 0], surf: SURF.stone },
  paver: { tone: [0xa89a8b, 0x9c8f82], block: 0.75, nose: [0x6f6660, 0.12, 0], surf: SURF.plain },
  precast: { tone: [0xd8d1c2, 0xd2cbbd], block: 1.6, nose: [0x47413d, 0.05, 0.07], surf: SURF.plain },
  concrete: { tone: [0xb6b1a8, 0xaea9a1], block: 9, nose: [0xd6ad3a, 0.07, 0.03], surf: SURF.plain },
  asphalt: { tone: [0x5d5955, 0x57534f], block: 9, nose: [0xc4beb2, 0.16, 0], surf: SURF.plain },
  brick: { tone: [0x9c4b32, 0x8f4530], block: 9, nose: [0x6a6c74, 0.3, 0], surf: SURF.brick },
  timber: { tone: [0x8a603d, 0x7c5535, 0x936a45], block: 0.62, nose: [0x5d3f28, 0.05, 0], surf: SURF.plain },
};
const SIDE = {   // wall face, coping (null = none), surface, and whether the ends get piers
  sandstone: { wall: P.sandstone, cope: P.sandstoneLight, surf: SURF.stone, pier: true },
  brick: { wall: P.redBrick, cope: 0x6a6c74, surf: SURF.brick, pier: true },
  bluestone: { wall: 0x5f616a, cope: 0x85868c, surf: SURF.stone },
  concrete: { wall: 0xa9a59d, cope: null, surf: SURF.plain },
};
const RAIL = {   // metal, post spacing, bar size, extra mid rail
  bluestone: [P.iron, 1.1, 0.06, false], paver: [P.iron, 1.6, 0.055, false], precast: [0xc9ccce, 2.0, 0.05, false],
  concrete: [0xaeb3b7, 1.5, 0.05, true], asphalt: [0xaeb3b7, 1.5, 0.05, true], brick: [0x2e2a2c, 1.2, 0.055, false],
  timber: [0x6e4a2e, 1.2, 0.1, false], metal: [0x8f969c, 1.0, 0.045, true],
};

/** A wall segment a->b, `half` thick each way, whose foot and top slope from one end to the other. */
function slab(kit, a, b, half, lo, hi, color, surf = 0) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = (-dz / L) * half, nz = (dx / L) * half;
  const v = (p, s, y) => new THREE.Vector3(p[0] + nx * s, y, p[1] + nz * s);
  for (const s of [1, -1]) kit.quad(v(a, s, lo[0]), v(b, s, lo[1]), v(b, s, hi[1]), v(a, s, hi[0]), color, surf, new THREE.Vector3(nx * s, 0, nz * s));
  kit.quad(v(a, -1, hi[0]), v(b, -1, hi[1]), v(b, 1, hi[1]), v(a, 1, hi[0]), color, surf, new THREE.Vector3(0, 1, 0));
  for (const [p, i, s] of [[a, 0, -1], [b, 1, 1]]) kit.quad(v(p, -1, lo[i]), v(p, 1, lo[i]), v(p, 1, hi[i]), v(p, -1, hi[i]), color, surf, new THREE.Vector3((dx / L) * s, 0, (dz / L) * s));
}

/** Rails each side of the straight run a->b (ground points [x,y,z]), `off` metres from its centreline. */
function rails(kit, a, b, off, style) {
  const [color, gap, t, mid] = RAIL[style];
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, posts = Math.max(1, Math.round(L / gap));
  for (const side of [-1, 1]) {
    const at = (u, h) => [a[0] + dx * u + nx * off * side, a[1] + (b[1] - a[1]) * u + h, a[2] + dz * u + nz * off * side];
    for (let k = 0; k <= posts; k++) { const [x, y, z] = at(k / posts, -0.05); kit.box(x, y, z, t, 1.0, t, color); }
    kit.beam(at(0, 0.97), at(1, 0.97), t * (style === 'timber' ? 1.1 : 1), color);
    if (mid) kit.beam(at(0, 0.52), at(1, 0.52), t * 0.7, color);
    if (style === 'bluestone') for (const u of [0, 1]) { const [x, y, z] = at(u, 0.95); kit.box(x, y, z, 0.11, 0.11, 0.11, color); }
  }
}

/** Treads following world.ground: the ramp under the flight gives them their rise. */
function flightTreads(kit, world, s, style) {
  const lens = s.p.slice(1).map((q, i) => Math.hypot(q[0] - s.p[i][0], q[1] - s.p[i][1]));
  const total = lens.reduce((a, c) => a + c, 0);
  const count = s.mode === 'classic' ? Math.max(2, Math.min(s.n || Math.round(total / 0.34), Math.ceil(total / 0.26))) : s.n;
  const t = TREAD[style];
  lens.forEach((L, i) => {
    if (L < 0.2) return;
    const [ax, az] = s.p[i], [bx, bz] = s.p[i + 1], ux = (bx - ax) / L, uz = (bz - az) / L;
    const rot = Math.atan2(-uz, ux), n = Math.max(1, Math.round((count * L) / total)), d = L / n;
    const up = world.ground(bx, bz) >= world.ground(ax, az);
    for (let j = 0; j < n; j++) {
      const m = (j + 0.5) * d, x = ax + ux * m, z = az + uz * m;
      const top = world.ground(x, z) + 0.06;
      const low = Math.min(world.ground(x - ux * d * 0.5, z - uz * d * 0.5), world.ground(x + ux * d * 0.5, z + uz * d * 0.5), top) - 0.25;
      const blocks = Math.max(1, Math.round(s.w / t.block)), bw = s.w / blocks;
      for (let k = 0; k < blocks; k++) {       // separate blocks across the tread, so the joints read
        const o = -s.w / 2 + bw * (k + 0.5);
        kit.box(x - uz * o, low, z + ux * o, d + 0.01, top - low, bw - (blocks > 1 ? 0.015 : 0), t.tone[(j * 2 + k) % t.tone.length], { rot, surf: t.surf });
      }
      const [color, wide, back] = t.nose, e = (up ? -1 : 1) * (d / 2 - back - Math.min(wide, d * 0.6) / 2);
      kit.box(x + ux * e, top - 0.03, z + uz * e, Math.min(wide, d * 0.6), 0.04, s.w - (back ? 0.12 : 0), color, { rot });
    }
    if (s.mode === 'classic' ? s.rail || count >= 8 : s.rail) {
      const g = (x, z) => [x, world.ground(x, z) + 0.06, z];
      rails(kit, g(ax, az), g(bx, bz), s.w / 2 - 0.08, s.mode !== 'classic' && (s.side === 'sandstone' || s.side === 'brick') && style !== 'timber' ? 'bluestone' : style);
    }
  });
}

/** An open steel stair climbing from the ground to a landing: stringers, grating treads, legs. */
function openStair(kit, world, s) {
  const [ax, az] = s.p[0], [bx, bz] = s.p[s.p.length - 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
  const rot = Math.atan2(-uz, ux), y0 = world.ground(ax, az), run = L - 1.3, steel = 0x6b7278;
  const at = (u, o) => [ax + ux * u - uz * o, az + uz * u + ux * o];
  for (let j = 0; j < s.n; j++) {
    const [x, z] = at((run * (j + 0.5)) / s.n, 0), top = y0 + (s.rise * (j + 1)) / s.n;
    if (s.solid) kit.box(x, top - 0.34, z, run / s.n + 0.01, 0.34, s.w, TREAD.concrete.tone[j % 2], { rot });
    else kit.box(x, top - 0.05, z, run / s.n * 0.85, 0.05, s.w, steel, { rot });
  }
  if (s.solid) for (const side of [-1, 1]) {      // concrete balustrade walls climbing with the flight, on a pier
    const o = (s.w / 2 + 0.1) * side, a = at(0, o), b = at(run, o), c = at(L, o), hi = y0 + s.rise;
    slab(kit, a, b, 0.12, [y0 - 0.2, hi - 0.6], [y0 + 0.7, hi + 0.7], SIDE.concrete.wall);
    slab(kit, b, c, 0.12, [hi - 0.6, hi - 0.6], [hi + 0.7, hi + 0.7], SIDE.concrete.wall);
    kit.box(b[0], world.ground(...b) - 0.2, b[1], 0.3, hi - world.ground(...b) - 0.3, 0.3, SIDE.concrete.wall);
  }
  for (const side of s.solid ? [] : [-1, 1]) {
    const o = (s.w / 2) * side, [x0, z0] = at(0, o), [x1, z1] = at(run, o), [x2, z2] = at(L, o);
    kit.beam([x0, y0, z0], [x1, y0 + s.rise - 0.1, z1], 0.14, 0x454b52);
    for (const [x, z] of [[x1, z1], [x2, z2]]) kit.box(x, world.ground(x, z) - 0.1, z, 0.12, y0 + s.rise - world.ground(x, z), 0.12, 0x454b52);
  }
  const [mx, mz] = at(run + 0.65, 0);
  kit.box(mx, y0 + s.rise - 0.08, mz, 1.32, 0.08, s.w + 0.1, steel, { rot });
  const [x1, z1] = at(run, 0), [x2, z2] = at(L, 0);
  rails(kit, [ax, y0, az], [x1, y0 + s.rise, z1], s.w / 2, 'metal');
  rails(kit, [x1, y0 + s.rise, z1], [x2, y0 + s.rise, z2], s.w / 2, 'metal');
}

function door(kit, { at: [x, z], d: [ux, uz], y }) {
  const rot = Math.atan2(-uz, ux);
  kit.box(x, y - 0.05, z, 0.14, 2.35, 1.2, 0x3b302c, { rot });
  kit.box(x - ux * 0.08, y, z - uz * 0.08, 0.03, 2.2, 0.06, P.timber, { rot });
  for (const o of [-0.7, 0.7]) kit.box(x - uz * o, y - 0.05, z + ux * o, 0.24, 2.45, 0.18, P.sandstoneLight, { rot });
  kit.box(x, y + 2.36, z, 0.3, 0.22, 1.7, P.sandstoneLight, { rot });
}

export function buildStairs(scene, world) {
  const chunks = new Map();
  const kitAt = ([x, z]) => {
    const key = Math.floor(x / 250) + ',' + Math.floor(z / 250);
    if (!chunks.has(key)) chunks.set(key, new Kit());
    return chunks.get(key);
  };
  const plan = world.stairs;
  for (const s of plan.flights) {
    const kit = kitAt(s.p[0]);
    if (s.mode === 'open') { openStair(kit, world, s); continue; }
    // flights whose levels a landmark made (the amphitheatre and around it) keep their look
    flightTreads(kit, world, s, s.mode === 'classic' ? 'paver' : s.tread);
    if (s.door) door(kit, s.door);
  }
  for (const w of plan.walls) {
    const st = SIDE[w.side], kit = kitAt(w.a);
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz), rot = Math.atan2(-dz, dx);
    const [ta, tb] = w.hi.map((y) => y + 0.14);
    slab(kit, w.a, w.b, 0.3, [w.lo[0] - 0.35, w.lo[1] - 0.35], [ta, tb], st.wall, st.surf);
    if (st.cope !== null) slab(kit, w.a, w.b, 0.34, [ta, tb], [ta + 0.09, tb + 0.09], st.cope);
    if (st.pier && w.end !== null && Math.abs(w.hi[w.end] - w.lo[w.end]) + Math.abs(w.hi[1 - w.end] - w.lo[1 - w.end]) > 0.5) {
      const [x, z] = w.end ? w.b : w.a, top = (w.end ? tb : ta) + 0.22, foot = w.lo[w.end] - 0.3;
      kit.box(x, foot, z, 0.68, top - foot, 0.68, st.wall, { rot, surf: st.surf });
      kit.box(x, top, z, 0.78, 0.12, 0.78, st.cope, { rot });
    }
  }
  for (const kit of chunks.values()) if (kit.triangles) scene.add(casts(new THREE.Mesh(kit.build(), worldMaterial)));
}
