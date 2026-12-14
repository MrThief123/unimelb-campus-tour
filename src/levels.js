// Cut-and-fill on top of the smoothed terrain. The elevation source flattens real terraces and sunken courts, so a
// landmark module can restate the ground inside a polygon: export `terrain({ world, ground, b })` returning patches.
import { insideRing } from './kit.js';

/** Make world.ground honour patches [{ring: [[x,z]...], y: number | (x,z) => number}]. Later patches win. */
export function applyPatches(world, patches) {
  const list = patches.map((p) => {
    const xs = p.ring.map((q) => q[0]), zs = p.ring.map((q) => q[1]);
    return { ...p, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
  });
  const base = world.ground;
  world.patches = list;
  world.baseGround = base;
  world.ground = (x, z) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i], [x0, z0, x1, z1] = p.box;
      if (x < x0 || x > x1 || z < z0 || z > z1 || !insideRing(x, z, p.ring)) continue;
      return typeof p.y === 'function' ? p.y(x, z) : p.y;
    }
    return base(x, z);
  };
}

/** A walkable ramp under a stair flight: from p0 at height y0 to p1 at height y1, `width` metres wide. */
export function flight(p0, p1, width, y0, y1) {
  const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz);
  const nx = (-dz / L) * (width / 2), nz = (dx / L) * (width / 2);
  return {
    ring: [[p0[0] + nx, p0[1] + nz], [p1[0] + nx, p1[1] + nz], [p1[0] - nx, p1[1] - nz], [p0[0] - nx, p0[1] - nz]],
    y: (x, z) => y0 + (y1 - y0) * Math.min(1, Math.max(0, ((x - p0[0]) * dx + (z - p0[1]) * dz) / (L * L))),
  };
}
