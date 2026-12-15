// Mechanical Engineering (Building 169, OSM w23766412): a tall tan brick slab with
// pale concrete pilasters at about 7 m centres, wide steel windows, a double-height ground storey, a roller door and a
// timber-slatted bay on the yard side, and blank brick ends.
// Sources: Google Street View 2017-2018 (the yard looking east, the east forecourt, Grattan Street). The north end is
// mostly hidden by the workshops and is inferred.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const BRICK = 0xbe8f5c, BRICK_D = 0xa57a50, CONC = 0xc3baa8, CONC_D = 0x8d8477, STEEL = 0xd8d6cc, PANE = 0x55636c;
const SHUTTER = 0x9a7a5c, SHUTTER_D = 0x80634a, TIMBER = 0x9a6438;

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default {
  id: 'mechanical-eng', name: 'Mechanical Engineering',
  replaces: ['w23766412'],
  build({ kit, b, ground }) {
    const bd = b('w23766412'), r = bd.r, y0 = bd.y0 - 0.6;
    const L1 = 4.6, FH = 4.2, TOP = L1 + FH * 4, PARAPET = TOP + 1.4;      // floor lines and roof

    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L;
      const nx = uz, nz = -ux, rot = Math.atan2(-uz, ux), n = V(nx, 0, nz);
      const at = (u, y, o = 0) => V(p0[0] + ux * u + nx * o, y, p0[1] + uz * u + nz * o);
      const f = {
        L, p0, p1, at, n,
        g: (u) => ground(p0[0] + ux * u + nx * 0.4, p0[1] + uz * u + nz * 0.4),
        panel(u0, u1, ya, yb, o, c, surf = 0) { kit.quad(at(u0, ya, o), at(u1, ya, o), at(u1, yb, o), at(u0, yb, o), c, surf, n); },
        box(u0, u1, ya, yb, o0, o1, c, surf = 0) {
          const q = at((u0 + u1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, ya, q.z, u1 - u0, yb - ya, o1 - o0, c, { rot, surf });
        },
        // a wide steel window: pane, frame, mullions, a transom, concrete sill
        window(u0, u1, ya, yb, panes = 4) {
          f.panel(u0, u1, ya, yb, 0.04, PANE, SURF.glass);
          for (let i = 0; i <= panes; i++) { const u = u0 + (u1 - u0) * i / panes; f.panel(u - 0.045, u + 0.045, ya, yb, 0.09, STEEL); }
          for (const t of [0, 0.64, 1]) { const y = ya + (yb - ya) * t; f.panel(u0, u1, y - 0.045, y + 0.045, 0.08, STEEL); }
          f.box(u0 - 0.1, u1 + 0.1, ya - 0.18, ya - 0.04, 0, 0.16, CONC);
        },
      };
      return f;
    };
    const west = face(r[0], r[1]), north = face(r[1], r[2]), east = face(r[2], r[3]), south = face(r[3], r[0]);
    const bay = west.L / 6;

    // brick shell; the north end is set in a little so it never fights the workshops' south wall
    for (const f of [west, east, south]) f.panel(0, f.L, y0, PARAPET, 0, BRICK, SURF.brick);
    north.panel(0, north.L, y0, PARAPET, -0.06, BRICK, SURF.brick);

    const pilasters = (f, from = 0) => {
      for (let i = 0; i <= 6; i++) {
        const u = Math.min(f.L - 0.3, Math.max(0.3, f.L * i / 6));
        if (u < from) continue;
        f.box(u - 0.3, u + 0.3, f.g(u) - 0.6, PARAPET + 0.25, -0.05, 0.48, CONC);
      }
    };
    const rows = (f, i, from = 0) => {
      for (let k = from; k < 4; k++) {
        const ya = L1 + FH * k + 1.15;
        f.window(i * bay + 0.85, (i + 1) * bay - 0.85, ya, ya + 2.25);
      }
    };
    const lower = (f, i) => {
      const u0 = i * bay + 0.85, u1 = (i + 1) * bay - 0.85, g = f.g(i * bay + bay / 2);
      f.window(u0, u1, g + 0.85, g + 3.35);
      f.window(u0, u1, g + 3.75, L1 + 0.55);
    };

    // yard side: bays 3 to 5 stand clear of Infrastructure Engineering, which covers the southern half
    for (let i = 3; i < 6; i++) {
      if (i !== 4) { lower(west, i); rows(west, i); continue; }
      const u0 = i * bay + 1.0, u1 = (i + 1) * bay - 1.6, g = west.g(i * bay + bay / 2);
      const n = 18, h = 4.1;
      for (let k = 0; k < n; k++) west.panel(u0, u1, g - 0.2 + h * k / n, g - 0.2 + h * (k + 1) / n, k % 2 ? 0.05 : 0.08, k % 2 ? SHUTTER_D : SHUTTER);
      west.box(u0 - 0.15, u1 + 0.15, g + h - 0.2, g + h + 0.12, 0, 0.2, CONC);
      // timber-slatted balcony bay above the door
      west.window(u0, u1, L1 + 1.0, L1 + 2.9, 2);
      west.box(u0 - 0.2, u1 + 0.2, L1 - 0.25, L1, 0, 0.45, CONC);
      for (let u = u0; u <= u1; u += 0.24) west.box(u - 0.05, u + 0.05, L1, L1 + 1.05, 0.34, 0.44, TIMBER);
      west.box(u0 - 0.1, u1 + 0.1, L1 + 1.05, L1 + 1.14, 0.32, 0.46, TIMBER);
      rows(west, i, 1);
    }
    // the south bays only show above block D's roof
    for (let i = 0; i < 3; i++) rows(west, i, 3);
    pilasters(west, 20.6);

    for (let i = 0; i < 6; i++) { lower(east, i); rows(east, i); }
    pilasters(east);

    // blank ends with a concrete frame line; a column of small stair windows high on the north one
    for (const f of [north, south]) {
      f.box(0, 0.5, f === north ? TOP - 8 : y0, PARAPET + 0.2, -0.1, 0.12, CONC);
      f.box(f.L - 0.5, f.L, f === north ? TOP - 8 : y0, PARAPET + 0.2, -0.1, 0.12, CONC);
    }
    for (let k = 2; k < 4; k++) north.window(north.L / 2 - 1.1, north.L / 2 + 1.1, L1 + FH * k + 1.15, L1 + FH * k + 2.7, 2);

    // coping, roof and the plant penthouse at the south end
    for (const f of [west, north, east, south]) f.box(0, f.L, PARAPET, PARAPET + 0.3, -0.25, 0.14, CONC);
    kit.flat(r, PARAPET - 0.1, CONC_D);
    const pent = [[175.9, 134], [189.6, 135.9], [188.2, 146.6], [174.4, 144.8]];
    kit.prism(pent, PARAPET - 0.1, bd.y + bd.h + 0.9, BRICK_D, { surf: SURF.brick, capColor: CONC_D, capSurf: 0 });
    kit.box(184, PARAPET - 0.1, 118, 6, 1.6, 8, CONC, { rot: -0.134 });

    return {};
  },
};
