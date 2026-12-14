// Parkville station (Metro Tunnel): street level only. The glazed gable canopy of the Grattan Street East entrance,
// the two Royal Parade entrances, lift pavilions, the skylight / seat boxes and service buildings, signs, and the
// rebuilt north side of Grattan Street (paving, planting strips, forecourt garden, lamps).
// Checked in Google Street View (Nov 2025 car imagery and Jul 2024 photospheres). The Royal Parade West entrance,
// the two western lift kiosks and the exact sizes are inferred. No underground level.
import { SURF, obb } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

const PLINTH = 0x96928b, PAVE = 0xb7b0a5, STEEL = 0xd9dcdc, FRAME = 0x4b4f53, PANE = 0x8ea4ae, ROOFGLASS = 0xb6c6cd;
const DARK = 0x35363a, BLUE = 0x1d63b0, WHITE = 0xf0eee8, BLACK = 0x1c1c1e, STONE = 0xc8c2b6, BRONZE = 0x4d443c;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const HW = 2.9;                                                // half width of the canopy walls
const ROOF = [[3.45, 3.65], [1.9, 5.3], [0.75, 6.45], [0, 6.75]];   // [s, height] from eave to ridge

// bike lane and road centre lines along Grattan Street (from the mapped ways)
const CYCLE = [[-197, 111], [-121.2, 120.5], [-99.3, 126], [-51.8, 132.4], [17.4, 140.4]];
const ROAD = [[-198.3, 118.4], [-153.7, 123.6], [-122.2, 128], [-98.9, 132.6], [-47.3, 139.5], [-13.5, 142.7], [29, 148.5]];
const along = (line) => (x) => {
  let i = 1; while (i < line.length - 1 && x > line[i][0]) i++;
  const [ax, az] = line[i - 1], [bx, bz] = line[i];
  return az + (bz - az) * (x - ax) / (bx - ax);
};
const cycleZ = along(CYCLE), roadZ = along(ROAD);

const RP_EAST = ['w1289755898', 'w1289755896', 'w1289755897'], RP_WEST = 'w1289755899';
const KIOSKS = ['w1289755891', 'w1289755900'];
const SKYLIGHTS = ['w1289755883', 'w1289755884', 'w1289755885', 'w1289755886', 'w1289755887', 'w1289755888'];
const SERVICE = 'w1275553780', SHELTER = 'w1275558326';
// the two mapped glazed canopies, as centre lines from the entrance end
const CANOPY_EAST = { id: 'w1304053295', a: [-46.9, 128.1], b: [-99.25, 121] };     // Grattan Street East (ref 1)
const CANOPY_WEST = { id: 'w1304053318', a: [-319.65, 107.6], b: [-296.4, 110.8] };  // Grattan Street West (ref 4)
const LIFT_CAMPUS = 'w1453794767';

export default {
  id: 'parkville-station', name: 'Parkville Station',
  replaces: [CANOPY_EAST.id, CANOPY_WEST.id, LIFT_CAMPUS, ...SKYLIGHTS, ...RP_EAST, RP_WEST, ...KIOSKS, SERVICE, SHELTER],
  build({ kit, ground, b }) {
    const colliders = [], clear = [];
    let seed = 91; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const beam = (p, q, t, c) => kit.beam([p.x, p.y, p.z], [q.x, q.y, q.z], t, c);
    const up = V(0, 1, 0);
    const quad2 = (a, b2, c, d, col, surf = 0, n = null) => {      // seen from both sides
      const m = n || b2.clone().sub(a).cross(d.clone().sub(a)).normalize();
      kit.quad(a, b2, c, d, col, surf, m); kit.quad(a, b2, c, d, col, surf, m.clone().negate());
    };

    // 3 x 5 pixel lettering; place(u) gives [x, z] u metres to the reader's right of the middle
    const FONT = { P: '111101111100100', A: '010101111101101', R: '110101110101101', K: '101101110101101', V: '101101101101010', I: '111010010010111',
      L: '100100100100111', E: '111100110100111', S: '011100010001110', T: '111010010010010', O: '010101101101010', N: '101111111111101', C: '011100100100011', U: '101101101101111' };
    const letters = (str, place, yb, px, col, n) => {
      let u = -((str.length * 4 - 1) * px) / 2;
      for (const ch of str) {
        const bits = FONT[ch];
        if (bits) for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (bits[r * 3 + c] === '1') {
          const [ax, az] = place(u + c * px), [bx, bz] = place(u + (c + 1) * px), y = yb + (4 - r) * px;
          kit.quad(V(ax, y, az), V(bx, y, bz), V(bx, y + px, bz), V(ax, y + px, az), col, 0, n);
        }
        u += 4 * px;
      }
    };

    // =================== the two Grattan Street entrances: long glazed gables ===================
    const canopy = ({ a: A, b: B }) => {
    const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]), UX = (B[0] - A[0]) / LEN, UZ = (B[1] - A[1]) / LEN;
    const SX = -Math.abs(UZ) * Math.sign(UX || 1) * Math.sign(UZ || 1), SZ = Math.abs(UX);   // unit towards the street (south)
    const F = (a, s) => [A[0] + UX * a + SX * s, A[1] + UZ * a + SZ * s];
    const P3 = (a, s, y) => { const [x, z] = F(a, s); return V(x, y, z); };
    const g = (a) => ground(...F(a, 0));
    const side = V(SX, 0, SZ), back = V(-SX, 0, -SZ), east = V(-UX, 0, -UZ), west = V(UX, 0, UZ);   // east = out of the entrance
    const ROT = Math.atan2(-UZ, UX);
    const HANDED = UX < 0 ? 1 : -1;                              // +1 when +s is on the left of someone walking in
    const BAYS = Math.max(4, Math.round(LEN / 3.9)), BAY = LEN / BAYS;
    for (let i = 0; i < BAYS; i++) {
      const a0 = i * BAY, a1 = a0 + BAY, am = (a0 + a1) / 2, y0 = g(a0), y1 = g(a1), ym = (y0 + y1) / 2;
      for (const k of [1, -1]) {
        const n = k > 0 ? side : back, s = k * HW;
        const band = (lo, hi, off, col, surf) => kit.quad(P3(a0, k * off, y0 + lo), P3(a1, k * off, y1 + lo), P3(a1, k * off, y1 + hi), P3(a0, k * off, y0 + hi), col, surf, n);
        band(-0.5, 1.05, HW + 0.08, PLINTH, SURF.stone);
        kit.quad(P3(a0, k * (HW + 0.1), y0 + 1.05), P3(a1, k * (HW + 0.1), y1 + 1.05), P3(a1, k * (HW - 0.15), y1 + 1.05), P3(a0, k * (HW - 0.15), y0 + 1.05), STONE, 0, up);
        band(1.05, 3.5, HW, PANE, SURF.glass);
        kit.quad(P3(a0, k * (HW - 0.2), y0), P3(a1, k * (HW - 0.2), y1), P3(a1, k * (HW - 0.2), y1 + 3.5), P3(a0, k * (HW - 0.2), y0 + 3.5), 0x6f7a80, 0, n.clone().negate());
        for (const a of [a0, am]) { const y = a === a0 ? y0 : ym; beam(P3(a, k * (HW + 0.05), y + 1.05), P3(a, k * (HW + 0.05), y + 3.5), 0.07, FRAME); }
        // the V struts of the steel frame
        beam(P3(a0 + 0.1, k * (HW + 0.09), y0 + 3.4), P3(am, k * (HW + 0.09), ym + 1.1), 0.17, STEEL);
        beam(P3(am, k * (HW + 0.09), ym + 1.1), P3(a1 - 0.1, k * (HW + 0.09), y1 + 3.4), 0.17, STEEL);
        beam(P3(a0, k * (HW + 0.15), y0 + 3.58), P3(a1, k * (HW + 0.15), y1 + 3.58), 0.24, FRAME);
        // glazed roof, rounded towards the ridge
        for (let j = 0; j < ROOF.length - 1; j++) {
          const [sa, ha] = ROOF[j], [sb, hb] = ROOF[j + 1];
          const nn = V(SX * k * (hb - ha), sa - sb, SZ * k * (hb - ha));
          kit.quad(P3(a0, k * sa, y0 + ha), P3(a1, k * sa, y1 + ha), P3(a1, k * sb, y1 + hb), P3(a0, k * sb, y0 + hb), ROOFGLASS, SURF.glass, nn);
          kit.quad(P3(a0, k * sa, y0 + ha - 0.04), P3(a1, k * sa, y1 + ha - 0.04), P3(a1, k * sb, y1 + hb - 0.04), P3(a0, k * sb, y0 + hb - 0.04), 0x8b969c, 0, nn.clone().negate());
          // glazing ribs: flat strips just proud of the panes
          for (const [a, y, w] of [[a0, y0, 0.14], [am, ym, 0.07]])
            kit.quad(P3(a, k * sa, y + ha + 0.04), P3(a + w, k * sa, y + ha + 0.04), P3(a + w, k * sb, y + hb + 0.04), P3(a, k * sb, y + hb + 0.04), STEEL, 0, nn);
          if (j === 0) kit.quad(P3(a0, k * sb, y0 + hb + 0.04), P3(a1, k * sb, y1 + hb + 0.04), P3(a1, k * (sb - 0.08), y1 + hb + 0.11), P3(a0, k * (sb - 0.08), y0 + hb + 0.11), STEEL, 0, nn);
        }
      }
      beam(P3(a0, 0, y0 + 6.8), P3(a1, 0, y1 + 6.8), 0.3, FRAME);
      kit.quad(P3(a0, -HW, y0 + 0.05), P3(a1, -HW, y1 + 0.05), P3(a1, HW, y1 + 0.05), P3(a0, HW, y0 + 0.05), 0x6d6a67, 0, up);
    }
    // ends: white gable frames; the west one is glazed to the ground
    const profile = [...ROOF, ...ROOF.slice(0, -1).reverse().map(([s, h]) => [-s, h])];
    for (const [a, out] of [[0, east], [LEN, west]]) {
      const y = g(a), o = a ? LEN + 0.05 : -0.05;
      for (let j = 0; j < profile.length - 1; j++) {
        const [sa, ha] = profile[j], [sb, hb] = profile[j + 1], crown = ha > 5 && hb > 5;
        beam(P3(o, sa, y + ha), P3(o, sb, y + hb), 0.36, WHITE);
        beam(P3(a ? LEN + 0.12 : -0.3, sa, y + ha + 0.24), P3(a ? LEN + 0.12 : -0.3, sb, y + hb + 0.24), crown ? 0.42 : 0.2, crown ? BLACK : FRAME);
      }
      const gl = a ? LEN : 0.45;                                  // glazed gable, set back at the entrance
      for (let j = 0; j < profile.length - 1; j++) {
        const [sa, ha] = profile[j], [sb, hb] = profile[j + 1];
        kit.quad(P3(gl, sa, y + 3.65), P3(gl, sb, y + 3.65), P3(gl, sb, y + hb), P3(gl, sa, y + ha), PANE, SURF.glass, out);
      }
      for (const k of [-1, 1]) {
        beam(P3(o, k * 2.1, y + 3.65), P3(o, 0, y + 6.2), 0.14, STEEL);
        beam(P3(o, k * HW, y - 0.3), P3(o, k * HW, y + 3.7), 0.26, FRAME);
      }
      if (a) {
        kit.quad(P3(LEN, -HW, y - 0.4), P3(LEN, HW, y - 0.4), P3(LEN, HW, y + 1.05), P3(LEN, -HW, y + 1.05), PLINTH, SURF.stone, out);
        quad2(P3(LEN, -HW, y + 1.05), P3(LEN, HW, y + 1.05), P3(LEN, HW, y + 3.65), P3(LEN, -HW, y + 3.65), PANE, SURF.glass, out);
        for (let s = -2; s <= 2; s += 1) beam(P3(LEN + 0.04, s, y + 1.05), P3(LEN + 0.04, s, y + 3.65), 0.07, FRAME);
      }
    }
    // ---------- entrance: sign band, escalators going in, stair between ----------
    const ye = g(0);
    const panel = (a, s0, s1, lo, hi, col, surf = 0) => kit.quad(P3(a, s0, ye + lo), P3(a, s1, ye + lo), P3(a, s1, ye + hi), P3(a, s0, ye + hi), col, surf, east);
    panel(-0.12, -2.9, 2.9, 2.88, 3.62, BLUE, SURF.plain);
    panel(-0.12, -2.9, 2.9, 2.62, 2.88, WHITE);
    panel(-0.12, -2.9, 2.9, 2.28, 2.62, BLACK);
    quad2(P3(0.02, -2.9, ye + 2.28), P3(0.02, 2.9, ye + 2.28), P3(0.02, 2.9, ye + 3.62), P3(0.02, -2.9, ye + 3.62), DARK);
    const text = (str, a, sc, yb, px, col) => letters(str, (u) => F(a, sc - HANDED * u), yb, px, col, east);
    text('PARKVILLE STATION', -0.15, -0.2, ye + 3.08, 0.07, WHITE);
    text('CONCOURSE', -0.15, 0.3, ye + 2.37, 0.036, 0xe8d8a0);
    for (let j = 0; j < 8; j++) {                                // train roundel on the blue band
      const t = (j / 8) * Math.PI * 2, u = ((j + 1) / 8) * Math.PI * 2, r = 0.24;
      kit.tri(P3(-0.15, HANDED * 2.55, ye + 3.25), P3(-0.15, HANDED * 2.55 + Math.cos(t) * r, ye + 3.25 + Math.sin(t) * r), P3(-0.15, HANDED * 2.55 + Math.cos(u) * r, ye + 3.25 + Math.sin(u) * r), WHITE, 0, east);
    }
    for (const s of [-2.45, -1.15, 1.15, 2.45]) {                 // escalator balustrades and their black handrails
      beam(P3(0.9, s, g(0.9) + 1.0), P3(2.1, s, g(2.1) + 1.05), 0.16, BLACK);
      beam(P3(2.1, s, g(2.1) + 1.05), P3(9, s, g(9) + 0.35), 0.16, BLACK);
      beam(P3(0.9, s, g(0.9) + 0.4), P3(0.9, s, g(0.9) + 1.0), 0.2, BLACK);
      quad2(P3(0.9, s, ye), P3(9, s, g(9)), P3(9, s, g(9) + 0.3), P3(0.9, s, ye + 0.92), 0x9aa0a4, SURF.plain, side);
    }
    for (const k of [-1, 1]) for (let a = 1.6; a < 8.5; a += 0.55)   // step treads
      kit.quad(P3(a, k * 1.25, g(a) + 0.09), P3(a + 0.45, k * 1.25, g(a) + 0.09), P3(a + 0.45, k * 2.35, g(a) + 0.09), P3(a, k * 2.35, g(a) + 0.09), 0x3b3c40, 0, up);
    for (let a = 2; a < 8.5; a += 0.6) kit.quad(P3(a, -0.95, g(a) + 0.09), P3(a + 0.3, -0.95, g(a) + 0.09), P3(a + 0.3, 0.95, g(a) + 0.09), P3(a, 0.95, g(a) + 0.09), 0x8f8a83, 0, up);
    beam(P3(1.4, 0, ye + 1.0), P3(8, 0, g(8) + 0.9), 0.07, STEEL);
    for (const a of [1.4, 4.7, 8]) beam(P3(a, 0, g(a)), P3(a, 0, g(a) + 0.95), 0.07, STEEL);
    const ring = (a0, a1, s0, s1) => [F(a0, s0), F(a1, s0), F(a1, s1), F(a0, s1)];
    colliders.push({ r: ring(0, LEN, HW - 0.25, HW + 0.2), top: ye + 6 }, { r: ring(0, LEN, -HW - 0.2, -HW + 0.25), top: ye + 6 },
      { r: ring(3.6, 4, -HW, HW), top: ye + 5 }, { r: ring(LEN - 0.3, LEN + 0.2, -HW, HW), top: g(LEN) + 5 });
    clear.push(ring(-4, LEN + 2, -5, 4.5));
    // help-point pillar and the blue wayfinding totem in front of the mouth
    { const [x, z] = F(-2.0, -1.3); kit.box(x, ground(x, z) - 0.1, z, 0.45, 2.4, 1.0, 0xc4c6c4, { rot: ROT });
      colliders.push({ r: ring(-2.25, -1.75, -1.8, -0.8), top: ground(x, z) + 2.4 }); }
    { const s = -4.0, a = -0.9, y = ground(...F(a, s)); const [x, z] = F(a, s);
      kit.box(x, y - 0.1, z, 0.3, 4.3, 0.8, 0x2f5f74, { rot: ROT });
      kit.box(x, y + 4.2, z, 0.34, 0.95, 0.86, BLUE, { rot: ROT, surf: SURF.lamp });
      kit.quad(P3(a - 0.19, s + 0.24, y + 4.45), P3(a - 0.19, s - 0.24, y + 4.45), P3(a - 0.19, s - 0.24, y + 4.93), P3(a - 0.19, s + 0.24, y + 4.93), WHITE, 0, east);
      for (let h = 1.2; h < 3.4; h += 0.42) kit.quad(P3(a - 0.16, s + 0.28, y + h), P3(a - 0.16, s - 0.28, y + h), P3(a - 0.16, s - 0.28, y + h + 0.1), P3(a - 0.16, s + 0.28, y + h + 0.1), 0xd7e4e6, 0, east);
      colliders.push({ r: ring(a - 0.2, a + 0.2, s - 0.45, s + 0.45), top: y + 5 }); }
    for (const s of [-2.6, 2.6]) for (const a of [-1.6, -3.0]) { const [x, z] = F(a, s); kit.cylinder(x, ground(x, z), z, 0.06, 1.0, STEEL, { seg: 6 }); }
    };
    canopy(CANOPY_EAST);
    canopy(CANOPY_WEST);

    // =================== street-level pavilions ===================
    /** Glass box with a thin angular flat roof. `quadRing` = [nw, ne, se, sw]; `open` leaves the south end walk-in. */
    const pavilion = ([nw, ne, se, sw], { open = true, h = 3.5, tilt = 0.7, over = 1.0, roofCol = WHITE, sign = true } = {}) => {
      const pt = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      const floor = Math.max(...[nw, ne, se, sw].map((p) => ground(...p)));
      const eave = floor + h;
      const wall = (p, q) => {
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 2.2));
        const nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L;
        for (let i = 0; i < n; i++) {
          const u = pt(p, q, i / n), v = pt(p, q, (i + 1) / n);
          const yu = ground(...u), yv = ground(...v);
          quad2(V(u[0], yu - 0.4, u[1]), V(v[0], yv - 0.4, v[1]), V(v[0], floor + 0.8, v[1]), V(u[0], floor + 0.8, u[1]), PLINTH, SURF.stone, V(nx, 0, nz));
          quad2(V(u[0], floor + 0.8, u[1]), V(v[0], floor + 0.8, v[1]), V(v[0], eave, v[1]), V(u[0], eave, u[1]), PANE, SURF.glass, V(nx, 0, nz));
          kit.beam([u[0] + nx * 0.05, yu, u[1] + nz * 0.05], [u[0] + nx * 0.05, eave, u[1] + nz * 0.05], 0.14, FRAME);
        }
        kit.beam([p[0], floor + 2.6, p[1]], [q[0], floor + 2.6, q[1]], 0.09, FRAME);
        kit.beam([p[0], eave, p[1]], [q[0], eave, q[1]], 0.2, FRAME);
      };
      wall(nw, ne); wall(ne, se); wall(sw, nw);
      // roof: overhanging, rising towards the south, with a pointed prow
      const mid = [(nw[0] + ne[0] + se[0] + sw[0]) / 4, (nw[1] + ne[1] + se[1] + sw[1]) / 4];
      const grow = (p, m) => { const dx = p[0] - mid[0], dz = p[1] - mid[1], l = Math.hypot(dx, dz); return [p[0] + dx / l * m, p[1] + dz / l * m]; };
      const roof = [grow(nw, over), grow(ne, over), grow(se, over * 1.5), grow(pt(sw, se, 0.6), over * 2), grow(sw, over)];
      const rise = [0.2, 0.2, tilt, tilt + 0.25, tilt];
      const top = roof.map((p, i) => V(p[0], eave + rise[i] + 0.35, p[1])), bot = roof.map((p, i) => V(p[0], eave + rise[i], p[1]));
      for (let i = 1; i < roof.length - 1; i++) { kit.tri(top[0], top[i], top[i + 1], 0xd4d5d2, 0, up); kit.tri(bot[0], bot[i], bot[i + 1], 0x6e6f72, 0, V(0, -1, 0)); }
      for (let i = 0; i < roof.length; i++) {
        const j = (i + 1) % roof.length, n = V(roof[i][0] + roof[j][0] - 2 * mid[0], 0, roof[i][1] + roof[j][1] - 2 * mid[1]).normalize();
        kit.quad(bot[i], bot[j], top[j], top[i], roofCol, 0, n);
      }
      for (const p of [nw, ne, se, sw]) kit.beam([p[0], eave, p[1]], [p[0], eave + tilt + 0.05, p[1]], 0.14, FRAME);
      clear.push(roof);
      if (!open) { wall(se, sw); colliders.push({ r: [nw, ne, se, sw], top: eave + 2 }); return; }
      // walk-in end: blue escalator hall inside
      const y = floor, ml = pt(nw, sw, 0.55), mr = pt(ne, se, 0.55);
      quad2(V(ml[0], y - 0.2, ml[1]), V(mr[0], y - 0.2, mr[1]), V(mr[0], y + 2.5, mr[1]), V(ml[0], y + 2.5, ml[1]), 0x24579a);
      for (const t of [0.18, 0.42, 0.58, 0.82]) {
        const p = pt(sw, se, t), q = pt(ml, mr, t);
        kit.beam([p[0], y + 1.0, p[1]], [q[0], y + 0.75, q[1]], 0.15, BLACK);
        kit.beam([p[0], y, p[1]], [p[0], y + 1.0, p[1]], 0.18, BLACK);
      }
      if (sign) {
        const p = pt(sw, se, 0.05), q = pt(sw, se, 0.95), n = V(q[1] - p[1], 0, -(q[0] - p[0])).normalize().negate();
        if (n.z < 0) n.negate();
        const at = (r, yy, off) => V(r[0] + n.x * off, yy, r[1] + n.z * off);
        quad2(at(p, y + 2.55, 0.08), at(q, y + 2.55, 0.08), at(q, y + 3.15, 0.08), at(p, y + 3.15, 0.08), BLUE, 0, n);
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
        // reading left to right for someone facing the sign
        letters('PARKVILLE', (u) => [mx + n.z * u + n.x * 0.12, mz - n.x * u + n.z * 0.12], y + 2.65, 0.085, WHITE, n);
      }
      for (const [p, q] of [[nw, sw], [ne, se]]) {
        const d = [mid[0] - p[0], mid[1] - p[1]], k = 0.3 / Math.hypot(...d);
        colliders.push({ r: [p, q, [q[0] + d[0] * k, q[1] + d[1] * k], [p[0] + d[0] * k, p[1] + d[1] * k]], top: eave + 2 });
      }
      colliders.push({ r: [nw, ne, mr, ml], top: eave + 2 });
    };
    pavilion([[-198.4, 65.3], [-190, 66.1], [-192, 87.6], [-200.4, 86.9]], { h: 3.7, tilt: 1.0, over: 1.1 });   // Royal Parade East
    pavilion([[-253.75, 52.3], [-247.9, 52.6], [-249.9, 75.6], [-255.7, 75.0]], { h: 3.5, tilt: 0.8, over: 0.9 });   // Royal Parade West
    for (const id of KIOSKS) {                                                        // corner lifts
      const bd = b(id), o = obb(bd.r), y = ground(o.cx, o.cz);
      const c = Math.cos(o.rot), s = Math.sin(o.rot), at = (u, v) => [o.cx + u * c + v * s, o.cz - u * s + v * c];
      let q = [at(-2.1, -2.1), at(2.1, -2.1), at(2.1, 2.1), at(-2.1, 2.1)];
      pavilion(q, { open: false, h: 3.6, tilt: 0.55, over: 1.3, roofCol: 0x55585c, sign: false });
      kit.box(o.cx, y + 3.6, o.cz, 2.2, 1.1, 2.2, FRAME, { rot: o.rot });
    }

    /** A rectangular box building with a flat coping, standing on an oriented frame. */
    const block = (cx, cz, w, h, d, col, rot, surf = 0, cap = 0x6b6d70) => {
      const y = ground(cx, cz);
      kit.box(cx, y - 1, cz, w, h + 1, d, col, { rot, surf });
      kit.box(cx, y + h, cz, w + 0.25, 0.18, d + 0.25, cap, { rot });
      const c = Math.cos(rot), s = Math.sin(rot), at = (u, v) => [cx + u * c + v * s, cz - u * s + v * c];
      const r = [at(-w / 2, -d / 2), at(w / 2, -d / 2), at(w / 2, d / 2), at(-w / 2, d / 2)];
      colliders.push({ r, top: y + h + 0.2 }); clear.push(r);
      return { y, at };
    };
    /** The dark framed lift tower with a glazed front to the south. */
    const liftTower = (cx, cz, w, h, d, rot) => {
      const { y, at } = block(cx, cz, w, h, d, STONE, rot, SURF.stone, BRONZE);
      const face = (u0, u1, lo, hi, col, surf, off) => { const p = at(u0, d / 2 + off), q = at(u1, d / 2 + off), n = V(Math.sin(rot), 0, Math.cos(rot));
        kit.quad(V(p[0], y + lo, p[1]), V(q[0], y + lo, q[1]), V(q[0], y + hi, q[1]), V(p[0], y + hi, p[1]), col, surf, n); };
      face(-w / 2 + 0.25, w / 2 - 0.25, 0, h - 0.35, BRONZE, 0, 0.03);
      face(-w / 2 + 0.55, -0.1, 0.1, h - 0.7, PANE, SURF.glass, 0.06);
      face(0.1, w / 2 - 0.55, 0.1, h - 0.7, PANE, SURF.glass, 0.06);
      face(-w / 2 + 0.55, w / 2 - 0.55, 2.5, 2.9, BLUE, 0, 0.09);
      const p = at(0, d / 2 + 0.6);
      kit.box(p[0], y + 3.1, p[1], w * 0.8, 0.14, 1.2, BRONZE, { rot });
    };
    liftTower(-106.05, 109.4, 4.1, 5.2, 6.9, -0.14);                             // campus lift in front of the Medical Building
    liftTower(-186.8, 94.1, 6.6, 5.6, 4.3, 0.1);                                 // lift beside the Royal Parade East entrance
    { const o = obb(b('w1289755896').r);                                          // louvred vent/plant enclosure behind it
      const { y, at } = block(o.cx, o.cz, o.length, 3.0, o.width, 0xa9aba9, o.rot);
      for (let u = -o.length / 2 + 0.6; u < o.length / 2; u += 0.9) for (const v of [-o.width / 2 - 0.04, o.width / 2 + 0.04]) {
        const [x, z] = at(u, v); kit.box(x, y + 0.3, z, 0.12, 2.4, 0.06, FRAME, { rot: o.rot });
      } }

    // ---------- skylight boxes in the footpath, pale stone with a glass top and a timber seat ----------
    for (const id of SKYLIGHTS) {
      const o = obb(b(id).r), c = Math.cos(o.rot), s = Math.sin(o.rot), at = (u, v) => [o.cx + u * c + v * s, o.cz - u * s + v * c];
      const y = Math.max(ground(...at(-o.length / 2, 0)), ground(...at(o.length / 2, 0)));
      kit.box(o.cx, y - 0.5, o.cz, o.length, 1.2, o.width, STONE, { rot: o.rot, surf: SURF.stone });
      kit.box(o.cx, y + 0.7, o.cz, o.length + 0.12, 0.09, o.width + 0.12, 0xd8d3c8, { rot: o.rot });
      kit.box(o.cx, y + 0.76, o.cz, o.length - 1.0, 0.06, o.width - 0.8, ROOFGLASS, { rot: o.rot, surf: SURF.glass });
      for (const u of [-o.length / 6, o.length / 6]) { const [x, z] = at(u, 0); kit.box(x, y + 0.77, z, 0.07, 0.09, o.width - 0.8, FRAME, { rot: o.rot }); }
      const [x, z] = at(0, o.width / 2 + 0.16);
      kit.box(x, y + 0.42, z, o.length * 0.55, 0.07, 0.42, 0x9b6a42, { rot: o.rot });
      const r = [at(-o.length / 2, -o.width / 2), at(o.length / 2, -o.width / 2), at(o.length / 2, o.width / 2 + 0.3), at(-o.length / 2, o.width / 2 + 0.3)];
      colliders.push({ r, top: y + 0.85 }); clear.push(r);
    }

    // ---------- the long service pavilion with rounded ends (metal frame, woven brass panels, blue-grey doors) ----------
    {
      const bd = b(SERVICE), r = bd.r, y = bd.y;
      kit.prism(r, bd.y0 - 0.6, y + 3.7, 0x8f9296, { capColor: 0x77797d });
      kit.prism(r, y + 3.7, y + 3.95, 0xb8babc, { cap: false });
      const o = obb(r), c = Math.cos(o.rot), s = Math.sin(o.rot), at = (u, v) => [o.cx + u * c + v * s, o.cz - u * s + v * c];
      for (const k of [-1, 1]) for (let i = 0, u = -o.length / 2 + 1.5; u < o.length / 2 - 1.2; u += 1.3, i++) {
        const [x, z] = at(u, k * (o.width / 2 + 0.01)), door = i === 3 || i === 4;
        kit.box(x, y + (door ? 0 : 0.35), z, door ? 1.15 : 0.85, door ? 2.7 : 3.0, 0.08, door ? 0x66768a : 0xa99362, { rot: o.rot, surf: door ? 0 : SURF.stone });
      }
      colliders.push({ r, top: y + 4 }); clear.push(r);
    }
    // ---------- low white garden pavilion north of the forecourt ----------
    {
      const o = obb(b(SHELTER).r), { y, at } = block(o.cx, o.cz, o.length, 2.8, o.width - 1, 0xdedbd2, o.rot, 0, 0xc4c5c2);
      for (let u = -o.length / 2 + 1.4; u < o.length / 2 - 1; u += 2.6) {
        for (const k of [-1, 1]) { const [x, z] = at(u, k * ((o.width - 1) / 2 + 0.03)); kit.box(x, y, z, 1.6, 2.3, 0.06, 0x9a9f9c, { rot: o.rot }); }
      }
      const [x, z] = at(0, 0); kit.box(x, y + 2.95, z, o.length + 1, 0.16, o.width + 0.4, WHITE, { rot: o.rot });
    }

    // =================== rebuilt Grattan Street ===================
    /** Flat strip following the ground between z0(x) and z1(x). */
    const drape = (x0, x1, z0, z1, col, lift = 0.05, surf = 0) => {
      const nx = Math.ceil((x1 - x0) / 3);
      for (let i = 0; i < nx; i++) {
        const xa = x0 + (x1 - x0) * i / nx, xb = x0 + (x1 - x0) * (i + 1) / nx;
        const nz = Math.max(1, Math.ceil((z1(xa) - z0(xa)) / 2.5));
        for (let j = 0; j < nz; j++) {
          const v = (x, t) => { const z = z0(x) + (z1(x) - z0(x)) * t; return V(x, ground(x, z) + lift, z); };
          kit.quad(v(xa, j / nz), v(xb, j / nz), v(xb, (j + 1) / nz), v(xa, (j + 1) / nz), col, surf, up);
        }
      }
    };
    const north = (x) => (x < -120 ? 104 + (x + 175) * 0.04 : x < -43 ? 106 + (x + 120) * 0.19 : 120.6 + (x + 43) * 0.13);
    drape(-176, -104, north, (x) => cycleZ(x) - 1.0, PAVE, 0.05);
    drape(-104, -43, (x) => cycleZ(x) - 10, (x) => cycleZ(x) - 1.0, PAVE, 0.05);
    drape(-43, 3, north, (x) => cycleZ(x) - 1.0, PAVE, 0.05);
    // bluestone kerb and a planted strip between bike lane and road, both sides
    const blade = (x, y, z, h, w, col) => {
      for (let i = 0; i < 4; i++) {
        const t = rnd() * 6.3, lean = 0.2 + rnd() * 0.35, dx = Math.cos(t), dz = Math.sin(t);
        const p = V(x - dz * w, y, z + dx * w), q = V(x + dz * w, y, z - dx * w), tip = V(x + dx * lean, y + h * (0.6 + rnd() * 0.5), z + dz * lean);
        const n = V(dx * 0.4, 0.9, dz * 0.4).normalize();
        kit.tri(p, q, tip, col, 0, n); kit.tri(q, p, tip.clone().setY(tip.y - 0.01), col, 0, n);
      }
    };
    const GREENS = [0x6f7a3c, 0x87863c, 0xa59a44, 0x5d6b38, 0xc7a23a, 0x8f9a6a];
    const strip = (x0, x1, z0, z1, every, skip) => {
      for (let x = x0; x < x1; x += 3) {
        const xb = Math.min(x + 3, x1);
        if (skip.some(([a, c]) => x < c && xb > a)) continue;
        drape(x, xb, z0, z1, 0x6b5340, 0.07);
        for (let u = x + 0.3; u < xb; u += every) {
          const z = z0(u) + (z1(u) - z0(u)) * (0.2 + rnd() * 0.6);
          blade(u, ground(u, z) + 0.06, z, 0.45, 0.07, GREENS[(rnd() * 4) | 0]);
        }
      }
    };
    const GAPS = [[-128, -112], [-39, -22]];
    strip(-170, 0, (x) => cycleZ(x) + 0.95, (x) => Math.max(cycleZ(x) + 1.45, roadZ(x) - 5.15), 0.75, GAPS);
    strip(-104, -42, (x) => roadZ(x) + 5.2, (x) => roadZ(x) + 6.3, 0.9, [[-52, -42]]);
    for (let x = -170; x < 0; x += 3) {
      if (GAPS.some(([a, c]) => x < c && x + 3 > a)) continue;
      const a = roadZ(x) - 5.02, c = roadZ(x + 3) - 5.02;
      kit.beam([x, ground(x, a) + 0.06, a], [x + 3, ground(x + 3, c) + 0.06, c], 0.22, 0x55565c);
    }
    // young street trees in steel guards
    const sapling = (x, z, col) => {
      const y = ground(x, z);
      kit.cylinder(x, y, z, 0.05, 2.3, 0x5a4031, { seg: 5 });
      for (let i = 0; i < 3; i++) { const t = i * 2.3; kit.cone(x + Math.cos(t) * 0.3, y + 1.9 + i * 0.4, z + Math.sin(t) * 0.3, 0.6, 1.1, col, { seg: 5 }); }
      for (const [dx, dz] of [[0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]) kit.box(x + dx, y, z + dz, 0.05, 1.3, 0.05, 0x8d9296);
      kit.beam([x - 0.35, y + 1.3, z - 0.35], [x + 0.35, y + 1.3, z - 0.35], 0.04, 0x8d9296);
      kit.beam([x - 0.35, y + 1.3, z + 0.35], [x + 0.35, y + 1.3, z + 0.35], 0.04, 0x8d9296);
    };
    for (let x = -165, i = 0; x < -42; x += 13, i++) sapling(x, (cycleZ(x) + 1.2), [0xc98a2c, 0xb4521f, 0xd5a535][i % 3]);
    // double-arm street lamps on the median
    for (const x of [-138, -80, -20]) {
      const z = roadZ(x) - 5.35, y = ground(x, z);
      kit.cylinder(x, y, z, 0.13, 8.6, 0x9ca0a3, { seg: 6, rTop: 0.08 });
      for (const k of [-1, 1]) {
        kit.beam([x, y + 8.1, z], [x, y + 8.9, z + k * 1.0], 0.09, 0x9ca0a3);
        kit.beam([x, y + 8.9, z + k * 1.0], [x, y + 9.0, z + k * 2.1], 0.09, 0x9ca0a3);
        kit.box(x, y + 8.88, z + k * 2.3, 0.3, 0.14, 0.55, 0xd9dcda, { surf: SURF.lamp });
      }
    }

    // ---------- forecourt: meadow planting with bluestone edging, islands with seats, bollards ----------
    const bed = (ringPts, count, trees = []) => {
      const [nw, ne, se, sw] = ringPts;
      const pt = (u, v) => [
        (nw[0] * (1 - u) + ne[0] * u) * (1 - v) + (sw[0] * (1 - u) + se[0] * u) * v,
        (nw[1] * (1 - u) + ne[1] * u) * (1 - v) + (sw[1] * (1 - u) + se[1] * u) * v];
      const nu = Math.max(1, Math.ceil(Math.hypot(ne[0] - nw[0], ne[1] - nw[1]) / 3)), nv = Math.max(1, Math.ceil(Math.hypot(sw[0] - nw[0], sw[1] - nw[1]) / 3));
      const v3 = (p, lift) => V(p[0], ground(...p) + lift, p[1]);
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++)
        kit.quad(v3(pt(i / nu, j / nv), 0.1), v3(pt((i + 1) / nu, j / nv), 0.1), v3(pt((i + 1) / nu, (j + 1) / nv), 0.1), v3(pt(i / nu, (j + 1) / nv), 0.1), 0x8a6a48, 0, up);
      const edge = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3);
        for (let i = 0; i < n; i++) { const a = [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n], c = [p[0] + (q[0] - p[0]) * (i + 1) / n, p[1] + (q[1] - p[1]) * (i + 1) / n];
          kit.beam([a[0], ground(...a) + 0.11, a[1]], [c[0], ground(...c) + 0.11, c[1]], 0.26, 0x6a6b70); } };
      edge(nw, ne); edge(ne, se); edge(se, sw); edge(sw, nw);
      for (let i = 0; i < count; i++) {
        const p = pt(0.04 + rnd() * 0.92, 0.05 + rnd() * 0.9);
        blade(p[0], ground(...p) + 0.08, p[1], 0.35 + rnd() * 0.5, 0.11, GREENS[(rnd() * GREENS.length) | 0]);
        if (i % 4 === 0) {                                          // yellow flower heads
          const x = p[0] + 0.2, z = p[1] + 0.15, y = ground(...p) + 0.36, tip = V(x, y + 0.22, z);
          const c = [V(x - 0.13, y, z - 0.08), V(x + 0.13, y, z - 0.08), V(x, y, z + 0.14)];
          for (let e = 0; e < 3; e++) kit.tri(c[e], c[(e + 1) % 3], tip, 0xe0b32e, 0, V((c[e].x + c[(e + 1) % 3].x) / 2 - x, 0.4, (c[e].z + c[(e + 1) % 3].z) / 2 - z));
        }
      }
      for (const [u, v, col] of trees) sapling(...pt(u, v), col);
      clear.push([nw, ne, se, sw]);
    };
    bed([[-42, 109], [-16, 111.5], [-17, 126], [-42, 121.5]], 236, [[0.2, 0.3, 0xd5a535], [0.7, 0.6, 0xc98a2c]]);
    bed([[-35, 128.2], [-28, 129.1], [-28.4, 132.4], [-35.4, 131.5]], 40, [[0.5, 0.5, 0xc98a2c]]);
    bed([[-3.5, 131.4], [2.5, 132.3], [2, 135.8], [-4, 134.9]], 36, [[0.5, 0.5, 0xd5a535]]);
    const seat = (x, z, rot) => {
      const y = ground(x, z), c = Math.cos(rot), s = Math.sin(rot);
      kit.box(x, y + 0.42, z, 2.2, 0.08, 0.55, 0x9ba0a3, { rot });
      for (const k of [-0.85, 0.85]) kit.box(x + c * k, y, z - s * k, 0.1, 0.44, 0.45, DARK, { rot });
    };
    seat(-38.5, 127.6, -0.14); seat(-25, 130.6, -0.14); seat(5.5, 135.6, -0.14);
    for (let x = -47.5; x < -40; x += 1.7) { const z = cycleZ(x) - 1.3; kit.cylinder(x, ground(x, z), z, 0.1, 0.85, 0xa7abad, { seg: 6 }); }
    for (let x = -112; x < -104; x += 1.7) { const z = cycleZ(x) - 1.3; kit.cylinder(x, ground(x, z), z, 0.1, 0.85, 0xa7abad, { seg: 6 }); }

    return { colliders, clear };
  },
};
