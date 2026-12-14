// Helpers shared by the University Square builders (university-square, fbe, the-spot, business-school).
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** A frame on the wall p0->p1 (ring order, so `out` points outward). u along the wall, y world height, o = proud. */
export function face(kit, p0, p1) {
  const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const n = V(uz, 0, -ux), rot = Math.atan2(-uz, ux);
  const xz = (u, o = 0) => [p0[0] + ux * u + uz * o, p0[1] + uz * u - ux * o];
  const at = (u, y, o = 0) => { const [x, z] = xz(u, o); return V(x, y, z); };
  return {
    L, n, rot, at, xz,
    /** Flat rectangle facing out. */
    panel(u0, u1, y0, y1, color, o = 0.04, surf = SURF.plain) { kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), color, surf, n); },
    /** Box from u0..u1, y0..y1, spanning `o0`..`o1` in front of the wall. */
    block(u0, u1, y0, y1, o0, o1, color, surf = SURF.plain) {
      const [x, z] = xz((u0 + u1) / 2, (o0 + o1) / 2);
      kit.box(x, y0, z, u1 - u0, y1 - y0, o1 - o0, color, { rot, surf });
    },
    beam(a, b, t, color) { kit.beam(at(...a).toArray(), at(...b).toArray(), t, color); },
    wall(u0, u1, y0, y1, color, o = 0, opts = {}) { kit.wall(xz(u0, o), xz(u1, o), y0, y1, color, opts); },
  };
}

/** Lay a flat polygon over the terrain, `lift` above it, in pieces no longer than `step` metres. */
export function drape(kit, ground, ring, color, { lift = 0.05, step = 3.5, surf = SURF.plain } = {}) {
  const pts = ring.map(([x, z]) => new THREE.Vector2(x, z)), up = V(0, 1, 0);
  const put = (a, b, c, depth) => {
    const d = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], m = Math.max(...d);
    if (m > step && depth < 9) {
      const i = d.indexOf(m), [p, q, r] = i === 0 ? [a, b, c] : i === 1 ? [b, c, a] : [c, a, b];
      const h = p.clone().add(q).multiplyScalar(0.5);
      put(p, h, r, depth + 1); put(h, q, r, depth + 1);
      return;
    }
    kit.tri(...[a, b, c].map((p) => V(p.x, ground(p.x, p.y) + lift, p.y)), color, surf, up);
  };
  for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) put(...t.map((i) => pts[i]), 0);
}

/**
 * Two-storey Victorian terraces with iron verandahs along the edge p0->p1: the front wall stands `inset` behind the
 * edge and the verandah fills the space, so nothing reaches past the mapped footprint.
 */
export function terraces(kit, p0, p1, y, base, { houses, inset = 1.5, colors = [0xd9c79d, 0x9c4b32], h = 8.2 }) {
  const f = face(kit, p0, p1), w = f.L / houses, IRON = 0x3a3436, LACE = 0x57494a, TRIM = P.white;
  for (let k = 0; k < houses; k++) {
    const u0 = k * w, color = colors[k % colors.length], top = y + h + (k % 2) * 0.35;
    const openings = [];
    for (const [sill, hh, arch] of [[y - base + 0.25, 2.9, 'round'], [y - base + 4.35, 2.6, 'flat']]) {
      openings.push({ u: 0.55, w: 1.05, sill, h: hh, arch }, { u: w - 2.6, w: 2.05, sill: sill + 0.55, h: hh - 0.75, arch: 'flat' });
    }
    f.wall(u0, u0 + w, base, top, color, -inset, { openings, depth: 0.22, trim: TRIM, surf: SURF.brick, mullion: TRIM });
    f.block(u0, u0 + w, top - 0.45, top - 0.15, -inset - 0.1, -inset + 0.3, TRIM);                 // cornice
    f.block(u0 + w / 2 - 0.8, u0 + w / 2 + 0.8, top, top + 0.55, -inset - 0.2, -inset + 0.05, color);   // parapet centrepiece
    f.block(u0 + 0.1, u0 + 0.7, top - 0.2, top + 1.4, -inset - 1.3, -inset - 0.7, 0x8a5b41, SURF.brick);  // chimney
    f.block(u0 - 0.13, u0 + 0.13, base, top + 0.3, -inset, 0, color, SURF.brick);                  // party wall fin
    f.block(u0, u0 + w, y + 3.65, y + 3.83, -inset, 0, 0x6d6566);                                  // verandah floor
    f.panel(u0, u0 + w, top - 1.55, top - 0.75, 0x6a5a58, -0.02);                                  // verandah roof fascia
    f.block(u0, u0 + w, top - 0.78, top - 0.66, -inset, 0.05, 0x55525a);
    for (const u of [u0 + 0.22, u0 + w / 2, u0 + w - 0.22]) f.block(u - 0.05, u + 0.05, y - 0.1, top - 0.75, -0.14, -0.04, IRON);
    for (const yy of [y + 3.2, y + 4.75]) f.block(u0 + 0.2, u0 + w - 0.2, yy, yy + 0.07, -0.12, -0.06, IRON);
    for (let u = u0 + 0.5; u < u0 + w - 0.4; u += 0.32) f.panel(u, u + 0.06, y + 3.83, y + 4.75, LACE, -0.09);   // balustrade
    for (const [a, b] of [[u0 + 0.22, u0 + w / 2], [u0 + w / 2, u0 + w - 0.22]]) for (const yy of [y + 3.2, top - 1.55]) {
      for (const [p, q] of [[a, a + 0.8], [b, b - 0.8]]) kit.tri(f.at(p, yy - 0.6, -0.09), f.at(p, yy, -0.09), f.at(q, yy, -0.09), LACE, SURF.plain, f.n);
    }
  }
  f.block(f.L - 0.13, f.L + 0.13, base, y + h + 0.3, -inset, 0, colors[0], SURF.brick);
}
