// Every mapped stairway, drawn as treads that follow world.ground (so a level patch gives it its real rise).
import * as THREE from 'three';
import { worldMaterial, casts } from './shading.js';
import { Kit, SURF } from './kit.js';
import { PALETTE as P } from './palette.js';

export function buildStairs(scene, world) {
  const chunks = new Map();
  for (const s of world.steps || []) {
    const key = Math.floor(s.p[0][0] / 250) + ',' + Math.floor(s.p[0][1] / 250);
    if (!chunks.has(key)) chunks.set(key, new Kit());
    const kit = chunks.get(key);
    const lens = s.p.slice(1).map((q, i) => Math.hypot(q[0] - s.p[i][0], q[1] - s.p[i][1]));
    const total = lens.reduce((a, c) => a + c, 0);
    if (total < 0.3) continue;
    const count = Math.max(2, Math.min(s.n || Math.round(total / 0.34), Math.ceil(total / 0.26)));
    lens.forEach((L, i) => {
      if (L < 0.2) return;
      const [ax, az] = s.p[i], [bx, bz] = s.p[i + 1], ux = (bx - ax) / L, uz = (bz - az) / L;
      const rot = Math.atan2(-uz, ux), n = Math.max(1, Math.round((count * L) / total)), d = L / n, hw = s.w / 2;
      const up = world.ground(bx, bz) >= world.ground(ax, az);
      for (let j = 0; j < n; j++) {
        const m = (j + 0.5) * d, x = ax + ux * m, z = az + uz * m;
        const top = world.ground(x, z) + 0.06;
        const low = Math.min(world.ground(x - ux * d, z - uz * d), world.ground(x + ux * d, z + uz * d), top) - 0.2;
        kit.box(x, low, z, d + 0.01, top - low, s.w, j % 2 ? 0x9c8f82 : 0xa89a8b, { rot, surf: SURF.stone });
        const e = up ? -d / 2 + 0.035 : d / 2 - 0.035;           // pale nosing on the downhill edge
        kit.box(x + ux * e, top - 0.03, z + uz * e, 0.07, 0.045, s.w, P.sandstoneLight, { rot });
      }
      if (s.rail || count >= 8) for (const side of [-1, 1]) {
        const off = side * (hw - 0.06), posts = Math.max(1, Math.round(L / 1.6));
        const at = (t) => { const x = ax + ux * L * t - uz * off, z = az + uz * L * t + ux * off; return [x, world.ground(x, z), z]; };
        for (let k = 0; k <= posts; k++) { const [x, y, z] = at(k / posts); kit.box(x, y - 0.05, z, 0.05, 1.0, 0.05, P.iron, { rot }); }
        for (let k = 0; k < posts; k++) { const a = at(k / posts), b = at((k + 1) / posts); kit.beam([a[0], a[1] + 0.95, a[2]], [b[0], b[1] + 0.95, b[2]], 0.055, P.iron); }
      }
    });
  }
  for (const kit of chunks.values()) if (kit.triangles) scene.add(casts(new THREE.Mesh(kit.build(), worldMaterial)));
}
