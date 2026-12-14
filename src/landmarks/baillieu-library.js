// Baillieu Library (Scarborough, 1957-59): the east curtain wall facing South Lawn (pale stone piers, salmon
// spandrels, a few double-height reading windows), cantilevered entrance canopy, tan brick planters.
// West side has strip windows with aluminium sun louvres (National Trust statement). The north end butts Arts West.
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

const C = {
  pier: 0xd3c4a4, stone: 0xc6b393, spandrel: [0xc2745f, 0xc9816b, 0xb9684f], alu: 0xb4b2aa, fascia: 0x6d655c,
  blind: [0x8fa79a, 0xa9b8a8, 0x6f8a84], tint: [0x4f6b68, 0x5d7d76, 0x46605f], brick: 0xc69a5e, soffit: 0xa8987c, marble: 0x26232a, lintel: 0xd9bd83,
  letter: 0x55401c, cream: 0xc9a975, shrub: [0x6f7a48, 0x8a8a4e, 0x7d8a70, 0xa4672c, 0x8f4a2a], soil: 0x4a3b2c,
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Local frame on a footprint edge: u along p0->p1, o outward, y world height. */
function frame(kit, p0, p1) {
  const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = uz, nz = -ux;
  const at = (u, y, o = 0) => V(p0[0] + ux * u + nx * o, y, p0[1] + uz * u + nz * o);
  const xz = (u, o) => [p0[0] + ux * u + nx * o, p0[1] + uz * u + nz * o];
  const n = V(nx, 0, nz), along = V(ux, 0, uz);
  const panel = (u0, u1, y0, y1, o, col, surf = 0) =>
    kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), col, surf, n);
  /** Box from o0 (back, not drawn) to o1 (front). */
  const slab = (u0, u1, y0, y1, o0, o1, col, surf = 0) => {
    panel(u0, u1, y0, y1, o1, col, surf);
    kit.quad(at(u0, y0, o0), at(u0, y0, o1), at(u0, y1, o1), at(u0, y1, o0), col, surf, along.clone().negate());
    kit.quad(at(u1, y0, o0), at(u1, y0, o1), at(u1, y1, o1), at(u1, y1, o0), col, surf, along);
    kit.quad(at(u0, y1, o0), at(u1, y1, o0), at(u1, y1, o1), at(u0, y1, o1), col, surf, V(0, 1, 0));
    kit.quad(at(u0, y0, o0), at(u1, y0, o0), at(u1, y0, o1), at(u0, y0, o1), col, surf, V(0, -1, 0));
  };
  return { L, at, xz, n, along, panel, slab };
}

// 3x5 pixel letters
const FONT = {
  B: ['110', '101', '110', '101', '110'], A: ['010', '101', '111', '101', '101'], I: ['010', '010', '010', '010', '010'],
  L: ['100', '100', '100', '100', '111'], E: ['111', '100', '110', '100', '111'], U: ['101', '101', '101', '101', '111'],
  R: ['110', '101', '110', '101', '101'], Y: ['101', '101', '010', '010', '010'],
};

export default {
  id: 'baillieu-library', name: 'Baillieu Library',
  replaces: ['w22871257'],
  build({ kit, ground, b }) {
    const bd = b('w22871257'), r = bd.r, y = bd.y, base = bd.y0 - 0.6, top = y + 14.6;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const colliders = [{ r, top: y + bd.h }];

    // ---------- curtain wall ----------
    const ROWS = [[0.45, 2.8, 'g'], [2.8, 3.9, 's'], [3.9, 6.4, 'g'], [6.4, 7.5, 's'], [7.5, 10.1, 'g'], [10.1, 11.2, 's'], [11.2, 14.1, 'g']];
    function curtain(f, u0, u1, { tall = false, skip = null } = {}) {
      const w = (u1 - u0) / 4;
      f.panel(u0, u1, base, y + 0.45, 0.02, C.stone, SURF.stone);                   // plinth
      for (let i = 0; i < ROWS.length; i++) {
        const [a, c, kind] = ROWS[i];
        if (skip && a < skip) continue;
        const doubled = tall && i >= 2 && i <= 4;
        for (let k = 0; k < 4; k++) {
          const l = u0 + k * w, h = l + w;
          if (kind === 's' && !(tall && i === 3)) f.panel(l, h, y + a, y + c, 0.01, C.spandrel[(rnd() * 3) | 0]);
          else {
            // the old glazing reads teal-green; the rest reflects the sky (and lights up at night)
            if (rnd() < 0.42) f.panel(l, h, y + a, y + c, -0.04, C.tint[(rnd() * 3) | 0]);
            else f.panel(l, h, y + a, y + c, -0.04, P.glass, SURF.glass);
            if (!doubled && i > 0 && rnd() < 0.22) f.panel(l + 0.08, h - 0.08, y + c - (c - a) * (0.35 + rnd() * 0.55), y + c - 0.08, -0.025, C.blind[(rnd() * 3) | 0]);
          }
        }
        f.slab(u0, u1, y + c - 0.05, y + c + 0.05, -0.04, 0.07, C.alu);              // transom
      }
      f.slab(u0, u1, y + (skip || 0.45) - 0.05, y + (skip || 0.45) + 0.05, -0.04, 0.07, C.alu);
      for (let k = 1; k < 4; k++) f.slab(u0 + k * w - 0.04, u0 + k * w + 0.04, y + (skip || 0.45), y + 14.1, -0.04, 0.1, C.alu);
    }
    const pier = (f, u, from = base) => f.slab(u - 0.22, u + 0.22, from, y + 14.15, -0.05, 0.34, C.pier);
    const eave = (f, u0, u1) => {
      f.slab(u0, u1, y + 14.1, top, -0.1, 0.38, C.fascia);
      f.panel(u0, u1, top, y + bd.h, 0, C.stone, SURF.stone);                         // parapet
    };

    // ---------- east front ----------
    const east = frame(kit, r[1], r[2]), NB = 14, bw = east.L / NB, EB = 5;          // entrance bay
    for (let i = 0; i < NB; i++) {
      curtain(east, i * bw, (i + 1) * bw, { tall: i === 7 || i === 8 || i === 12, skip: i === EB ? 3.9 : null });
    }
    for (let i = 0; i <= NB; i++) pier(east, Math.min(Math.max(i * bw, 0.22), east.L - 0.22), i === EB || i === EB + 1 ? y + 3.9 : base);
    eave(east, 0, east.L);

    // ---------- entrance ----------
    {
      const c = (EB + 0.5) * bw, u0 = c - 3.9, u1 = c + 3.9;
      // stone pylon and black marble surrounds
      east.slab(u1, u1 + 1.5, base, y + 3.95, -0.05, 0.55, C.stone, SURF.stone);
      east.slab(u0 - 0.5, u0, base, y + 3.95, -0.05, 0.45, C.stone, SURF.stone);
      east.panel(u0, u1, base, y + 3.95, 0.03, C.marble);
      east.panel(c - 3.5, c + 3.5, y + 2.55, y + 3.25, 0.06, C.lintel);
      east.panel(c - 2.6, c + 2.6, y + 0.02, y + 2.5, 0.07, P.glass, SURF.glass);
      for (const du of [-2.6, -1.3, 0, 1.3, 2.6]) east.slab(c + du - 0.04, c + du + 0.04, y, y + 2.5, 0.05, 0.13, C.alu);
      east.slab(c - 2.6, c + 2.6, y + 2.46, y + 2.54, 0.05, 0.14, C.alu);
      // lettering reads left to right for someone facing west, i.e. towards decreasing u
      const text = 'BAILLIEU LIBRARY', px = 0.11, adv = 0.42, start = c + text.length * adv / 2;
      [...text].forEach((ch, i) => FONT[ch] && FONT[ch].forEach((row, j) => [...row].forEach((bit, k) => {
        if (bit !== '1') return;
        const u = start - i * adv - k * px, yy = y + 3.18 - (j + 1) * px;
        east.panel(u - px, u, yy, yy + px, 0.09, C.letter);
      })));
      // cantilevered canopy: thick at the wall, sharp at the lip
      const A = east.at(u0 - 0.5, y + 3.35, 0), B = east.at(u1 + 0.5, y + 3.35, 0), Cc = east.at(u1 + 0.9, y + 3.75, 3.6), D = east.at(u0 - 0.9, y + 3.75, 3.6);
      const A2 = east.at(u0 - 0.5, y + 4.35, 0), B2 = east.at(u1 + 0.5, y + 4.35, 0), C2 = east.at(u1 + 0.9, y + 3.95, 3.6), D2 = east.at(u0 - 0.9, y + 3.95, 3.6);
      kit.quad(A, B, Cc, D, C.soffit, 0, V(0, -1, 0));
      kit.quad(A2, B2, C2, D2, C.stone, 0, V(0, 1, 0));
      kit.quad(D, Cc, C2, D2, C.pier, 0, east.n);
      kit.quad(A, D, D2, A2, C.stone, 0, east.along.clone().negate());
      kit.quad(B, Cc, C2, B2, C.stone, 0, east.along);
      for (const du of [-1.8, 1.8]) kit.quad(east.at(c + du - 0.7, y + 3.3, 0.5), east.at(c + du + 0.7, y + 3.3, 0.5),
        east.at(c + du + 0.7, y + 3.4, 1.3), east.at(c + du - 0.7, y + 3.4, 1.3), 0xffe2a8, SURF.lamp, V(0, -1, 0));
    }

    // ---------- brick planters, shrubs, hoop racks ----------
    const shrubGeo = new THREE.IcosahedronGeometry(1, 0);
    const gy = (u, o) => ground(...east.xz(u, o));
    function planter(u0, u1, depth, h) {
      const n = Math.ceil((u1 - u0) / 4), w = (u1 - u0) / n;
      for (let i = 0; i < n; i++) {
        const a = u0 + i * w, g = gy(a + w / 2, depth), t = g + h;
        east.panel(a, a + w, g - 0.5, t, depth, C.brick, SURF.brick);
        kit.quad(east.at(a, t, depth - 0.25), east.at(a + w, t, depth - 0.25), east.at(a + w, t, depth), east.at(a, t, depth), C.lintel, 0, V(0, 1, 0));
        kit.quad(east.at(a, t - 0.06, 0.3), east.at(a + w, t - 0.06, 0.3), east.at(a + w, t - 0.06, depth - 0.25), east.at(a, t - 0.06, depth - 0.25), C.soil, 0, V(0, 1, 0));
      }
      for (const [u, s] of [[u0, -1], [u1, 1]]) {
        const g = gy(u, depth);
        kit.quad(east.at(u, g - 0.5, 0), east.at(u, g - 0.5, depth), east.at(u, g + h, depth), east.at(u, g + h, 0), C.brick, SURF.brick, east.along.clone().multiplyScalar(s));
      }
      for (let u = u0 + 0.6; u < u1 - 0.5; u += 0.9 + rnd() * 0.8) {
        const s = 0.3 + rnd() * 0.3, o = 0.6 + rnd() * (depth - 1.2), col = C.shrub[(rnd() * C.shrub.length) | 0];
        for (const [du, up, k] of [[0, 0.45, 1], [s * 0.8, 0.95, 0.65]]) {
          const p = east.at(u + du, gy(u, depth) + h + s * up, o);
          kit.add(shrubGeo, col, 0, new THREE.Matrix4().makeRotationY(rnd() * 6).scale(V(s * k * 1.25, s * k, s * k * 1.25)).setPosition(p));
        }
      }
      colliders.push({ r: [east.xz(u0, 0), east.xz(u1, 0), east.xz(u1, depth), east.xz(u0, depth)], top: gy((u0 + u1) / 2, depth) + h });
    }
    const ec = (EB + 0.5) * bw;
    planter(2.5, ec - 4.9, 1.9, 0.75);
    planter(ec + 6.2, 58, 2.2, 0.85);
    planter(60, 81, 1.9, 0.6);
    for (let i = 0; i < 15; i++) {                       // steel hoops along the lawn side, south of the door
      const u = ec + 8 + i * 1.5, o = 5.4, g = gy(u, o);
      const p = [[-0.45, 0], [-0.45, 0.55], [-0.22, 0.82], [0.22, 0.82], [0.45, 0.55], [0.45, 0]]
        .map(([du, h]) => { const q = east.at(u, g + h, o + du); return [q.x, q.y, q.z]; });
      for (let k = 0; k < p.length - 1; k++) kit.beam(p[k], p[k + 1], 0.06, 0x9a9a9c);
    }
    shrubGeo.dispose();

    // ---------- other elevations ----------
    function strips(i, { louvres = false, wall = C.cream } = {}) {
      const f = frame(kit, r[i], r[(i + 1) % r.length]);
      f.panel(0, f.L, base, y + bd.h, 0, wall, SURF.brick);
      for (const s of [1.1, 4.7, 8.3, 11.7]) {
        if (f.L < 3) break;
        f.panel(0.7, f.L - 0.7, y + s, y + s + 1.9, 0.04, P.glass, SURF.glass);
        for (let u = 0.7; u <= f.L - 0.69; u += (f.L - 1.4) / Math.max(1, Math.round((f.L - 1.4) / 1.5)))
          f.slab(u - 0.04, u + 0.04, y + s, y + s + 1.9, 0.02, 0.09, C.alu);
        f.slab(0.6, f.L - 0.6, y + s - 0.16, y + s, 0, 0.14, C.pier);
        if (louvres) for (const [dy, out] of [[2.05, 0.6], [1.6, 0.45]])
          f.slab(0.6, f.L - 0.6, y + s + dy, y + s + dy + 0.07, out - 0.22, out, C.alu);
      }
      f.slab(0, f.L, y + 14.1, top, -0.1, 0.25, C.fascia);
    }
    for (const i of [5, 7, 9]) strips(i, { louvres: true });
    for (const i of [2, 3, 6, 8]) strips(i, { wall: C.stone });
    strips(4, { wall: C.stone });

    // North end: Arts West stands against it; only the strip above its low wing shows.
    const north = frame(kit, r[0], r[1]);
    north.panel(0, north.L, y + 12.5, y + bd.h, 0, C.cream, SURF.brick);

    // ---------- roof ----------
    kit.flat(r, y + 14.45, P.lead);
    for (const [x, z, w, d] of [[-76, -60, 9, 6], [-72, -30, 6, 12], [-80, -10, 7, 5]]) kit.box(x, y + 14.4, z, w, 1.5, d, P.concrete, { rot: 0.09 });

    return { colliders };
  },
};
