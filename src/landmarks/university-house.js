// University House, Professors' Walk: the 1884 red-brick professorial house (Reed, Henderson & Smart) with its
// iron entrance canopy and creeper, wrapped by the flat-roofed single-storey club extensions of 1959-69.
import { area, SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import * as THREE from 'three';

const BRICK = 0xa4492f, BRICK_D = 0x873a28, DRESS = 0xd4b27c, STONE = 0xdcc9a2, SLATE = 0x625c66;
const FRAME = 0x6e2a28, IRON = 0x7c2e2a, PANE = 0x3f3a40, BLIND = 0xd9d0bb;
const IVY = [0x9a3b22, 0xa8461f, 0x8f3a22, 0xb4581f, 0x93361f, 0xa8482a, 0x7d6a2c];

export default {
  id: 'university-house', name: 'University House',
  replaces: ['w22952184'],
  build({ kit, ground, b }) {
    const bd = b('w22952184'), r = bd.r;
    const base = bd.y0 - 0.6, G = 1.0;                 // G = forecourt level at the front door
    const EAVE = G + 9, EXT = G + 4.2;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const at = (u, y, o = 0) => V(p0[0] + ux * u + nx * o, y, p0[1] + uz * u + nz * o);
      const n = V(nx, 0, nz), rot = Math.atan2(-uz, ux);
      return {
        L, at, n, rot, p: (u, o = 0) => { const q = at(u, 0, o); return [q.x, q.z]; },
        box(u0, u1, y0, y1, o0, o1, c, surf = 0) {
          const q = at((u0 + u1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, u1 - u0, y1 - y0, o1 - o0, c, { rot, surf });
        },
        bar(u0, y0, u1, y1, o, t, c) { kit.beam(at(u0, y0, o).toArray(), at(u1, y1, o).toArray(), t, c); },
      };
    };
    const RISE = { round: (w) => w / 2, tudor: (w) => w * 0.3, flat: () => 0 };
    // wall with sash windows: maroon frames, cream-brick arch heads, stone sills
    const wall = (f, y0, y1, wins, color = BRICK) => {
      kit.wall(f.p(0), f.p(f.L), y0, y1, color, { surf: SURF.brick, trim: BRICK_D, depth: 0.28, glass: PANE,
        openings: wins.map((w) => ({ u: w.u, w: w.w, sill: w.y - y0, h: w.h, arch: w.arch || 'flat' })) });
      for (const w of wins) {
        const arch = w.arch || 'flat', rise = Math.min(RISE[arch](w.w), w.h * 0.7), top = w.y + w.h, spring = top - rise, m = w.u + w.w / 2;
        if (!w.door) {
          f.bar(w.u + 0.05, w.y, w.u + 0.05, spring, -0.22, 0.09, FRAME);
          f.bar(w.u + w.w - 0.05, w.y, w.u + w.w - 0.05, spring, -0.22, 0.09, FRAME);
          f.bar(w.u, w.y + w.h * 0.48, w.u + w.w, w.y + w.h * 0.48, -0.22, 0.09, FRAME);
          if (w.w > 1.6) for (const k of [1, 2]) f.bar(w.u + w.w * k / 3, w.y, w.u + w.w * k / 3, top - 0.05, -0.22, 0.08, FRAME);
          else f.bar(m, w.y, m, top - 0.02, -0.23, 0.05, FRAME);
          f.box(w.u - 0.1, w.u + w.w + 0.1, w.y - 0.16, w.y, -0.05, 0.12, STONE);
          if (w.blind) f.box(w.u + 0.1, w.u + w.w - 0.1, w.y + w.h * 0.5, spring - 0.02, -0.27, -0.25, BLIND);
        }
        if (arch === 'flat') { f.box(w.u - 0.1, w.u + w.w + 0.1, top, top + 0.2, -0.04, 0.05, DRESS); continue; }
        const N = 8, pt = (i) => {
          const x = -1 + 2 * i / N, k = arch === 'round' ? Math.sqrt(Math.max(0, 1 - x * x)) : Math.pow(Math.max(0, 1 - x * x), 0.35) * 0.82 + 0.18 * (1 - Math.abs(x));
          return [m + x * (w.w / 2 + 0.1), spring + rise * k + 0.11];
        };
        for (let i = 0; i < N; i++) { const a = pt(i), c = pt(i + 1); f.bar(a[0], a[1], c[0], c[1], 0.01, 0.2, DRESS); }
      }
    };
    const band = (f, y, h = 0.18, c = DRESS, o = 0.07, u0 = 0, u1 = f.L) => f.box(u0, u1, y, y + h, -0.03, o, c);
    // creeper: a scatter of small leaf cards just proud of a wall
    const ivy = (f, u0, u1, y0, y1, n, o = 0.07) => {
      for (let i = 0; i < n * 1.6; i++) {
        const u = u0 + (u1 - u0) * (rnd() + rnd()) / 2, y = y0 + (y1 - y0) * rnd(), s = 0.11 + rnd() * 0.14, d = o + rnd() * 0.09;
        const c = IVY[(rnd() * IVY.length) | 0];
        const t = rnd() * Math.PI, cs = Math.cos(t) * s, sn = Math.sin(t) * s;   // random leaf angle
        kit.quad(f.at(u - cs, y - sn, d), f.at(u + sn * 0.7, y - cs * 0.7, d + 0.03), f.at(u + cs, y + sn, d), f.at(u - sn * 0.7, y + cs * 0.7, d + 0.03), c, 0, f.n);
      }
    };

    // ------------------------------------------------------------ the two-storey house
    const HNE = [-1.9, -260], J = [-13.0, -244.9], HW = [-19.4, -245.7], HNW = [-18.1, -261.6];
    const East = face(HNE, r[7]), South = face(r[7], r[8]), Step = face(r[8], J), SW = face(J, HW), West = face(HW, HNW), North = face(HNW, HNE);
    // south front, u = 0 at the east corner: gable bay u 0..5.6, then the middle bay
    wall(South, base, EAVE, [
      { u: 0.95, w: 1.15, y: G + 1.0, h: 2.55, arch: 'tudor' }, { u: 3.05, w: 1.15, y: G + 1.0, h: 2.55, arch: 'tudor' },
      { u: 1.0, w: 1.1, y: G + 5.2, h: 3.25, arch: 'round', blind: true }, { u: 3.0, w: 1.1, y: G + 5.2, h: 3.25, arch: 'round', blind: true },
      { u: 6.0, w: 1.05, y: G + 0.9, h: 2.8, arch: 'round' }, { u: 8.0, w: 1.05, y: G + 0.9, h: 2.8, arch: 'round' },
      { u: 6.95, w: 1.15, y: G + 5.0, h: 2.9, arch: 'tudor' },
    ]);
    band(South, G + 4.35, 0.2); band(South, G + 0.75, 0.16, STONE);
    band(South, G + 7.0, 0.12, DRESS, 0.035, 0, 0.9); band(South, G + 7.0, 0.12, DRESS, 0.035, 4.3, 6.8); band(South, G + 7.0, 0.12, DRESS, 0.035, 8.3);
    wall(East, base, EAVE, [3, 7.5, 12, 15].flatMap((u) => [{ u, w: 1.1, y: G + 5.1, h: 2.8, arch: 'tudor' }]));
    wall(Step, base, EAVE, []);
    wall(SW, base, EAVE, [{ u: 1.0, w: 1.15, y: G + 5.1, h: 3.1, arch: 'round' }, { u: 3.9, w: 1.0, y: G + 5.2, h: 2.6, arch: 'tudor' }]);
    wall(West, base, EAVE, [2.5, 13].map((u) => ({ u, w: 1.1, y: G + 5.1, h: 2.8, arch: 'tudor' })));
    wall(North, base, EAVE, [2, 5.5, 9, 12.5].map((u) => ({ u, w: 1.1, y: G + 5.1, h: 2.8, arch: 'tudor' })));
    for (const f of [East, South, Step, SW, West, North]) {
      if (f !== South) band(f, G + 4.35, 0.2);
      band(f, EAVE - 0.35, 0.35, STONE, 0.16);
    }
    // main slate hip roof (ridge east-west) and the front gable's roof (ridge north-south)
    const HR = Math.atan2(-0.098, 0.995);
    kit.roof(-10.4, EAVE, -253.6, 15.9, 14.4, 4.2, SLATE, { rot: HR, hip: 5.5, overhang: 0.35 });
    kit.flat([HNE, r[7], r[8], J, HW, HNW], EAVE - 0.03, SLATE);
    const gW = 5.6, apex = EAVE + 4.1;
    {
      const c = South.p(gW / 2, -5.2);
      kit.roof(c[0], EAVE, c[1], 9.6, gW, apex - EAVE - 0.35, SLATE, { rot: South.rot + Math.PI / 2, gableColor: BRICK, gableSurf: SURF.brick, overhang: 0.15 });
      // front gable with stone coping, kneelers and the little arched vent
      kit.tri(South.at(0, EAVE, 0.02), South.at(gW, EAVE, 0.02), South.at(gW / 2, apex, 0.02), BRICK, SURF.brick, South.n);
      kit.tri(South.at(0, EAVE, -0.3), South.at(gW, EAVE, -0.3), South.at(gW / 2, apex, -0.3), BRICK, SURF.brick, South.n);
      South.bar(-0.1, EAVE + 0.05, gW / 2, apex + 0.12, -0.12, 0.34, STONE);
      South.bar(gW + 0.1, EAVE + 0.05, gW / 2, apex + 0.12, -0.12, 0.34, STONE);
      South.box(-0.15, 0.45, EAVE - 0.05, EAVE + 0.45, -0.3, 0.16, STONE);
      South.box(gW - 0.45, gW + 0.15, EAVE - 0.05, EAVE + 0.45, -0.3, 0.16, STONE);
      South.box(gW / 2 - 0.14, gW / 2 + 0.14, apex + 0.1, apex + 0.6, -0.28, 0.02, STONE);
      band(South, EAVE - 0.05, 0.2, DRESS, 0.09, 0, gW);
      band(South, EAVE + 1.7, 0.14, DRESS, 0.07, gW / 2 - 1.55, gW / 2 + 1.55);
      South.box(gW / 2 - 0.22, gW / 2 + 0.22, EAVE + 2.0, EAVE + 2.75, -0.01, 0.07, 0x3a2420);
      for (let k = 0; k < 4; k++) South.box(gW / 2 - 0.2, gW / 2 + 0.2, EAVE + 2.08 + k * 0.18, EAVE + 2.13 + k * 0.18, 0.07, 0.1, IRON);
      South.bar(gW / 2 - 0.34, EAVE + 2.7, gW / 2, EAVE + 3.02, 0.06, 0.15, DRESS);
      South.bar(gW / 2 + 0.34, EAVE + 2.7, gW / 2, EAVE + 3.02, 0.06, 0.15, DRESS);
    }
    // chimneys
    for (const [x, z, top] of [[-17.6, -248.6, 14.2], [-13.6, -251.2, 14.6], [-3.2, -250.8, 13.8], [-8.5, -258.6, 13.4]]) {
      kit.box(x, EAVE - 0.5, z, 0.95, top - EAVE + 0.5, 0.95, BRICK, { rot: HR, surf: SURF.brick });
      kit.box(x, G + top - 1.55, z, 1.15, 0.16, 1.15, DRESS, { rot: HR });
      kit.box(x, top, z, 1.2, 0.3, 1.2, STONE, { rot: HR });
      for (const dx of [-0.22, 0.22]) kit.cylinder(x + dx, top + 0.3, z, 0.14, 0.4, P.terracotta, { seg: 6 });
    }
    // canted bay with a pointed slate cap on the west side
    {
      const pts = [[-19.2, -249.4], [-21, -250.6], [-21, -253.4], [-19.2, -254.6]];
      for (let i = 0; i < 3; i++) {
        const f = face(pts[i], pts[i + 1]);
        wall(f, base, EAVE - 0.6, [{ u: f.L / 2 - 0.45, w: 0.9, y: G + 5.0, h: 2.5, arch: 'tudor' }]);
        band(f, EAVE - 0.85, 0.25, STONE, 0.14);
      }
      kit.cone(-19.1, EAVE - 0.6, -252, 3.2, 3.4, SLATE, { seg: 8, surf: SURF.slate });
    }

    // ------------------------------------------------------------ entrance bay, creeper-covered gable and iron canopy
    const F = face(r[9], r[10]), Fe = face(r[8], r[9]), Fw = face(r[10], r[11]);   // F: u = 0 at the east end
    const BT = G + 5.2, dm = F.L / 2;
    wall(F, base, BT, [{ u: dm - 1.15, w: 2.3, y: G + 0.5, h: 3.1, arch: 'tudor', door: true }]);
    wall(Fe, base, BT, []); wall(Fw, base, BT, []);
    // timber-and-glass doors and the name board in the arch
    for (const u of [dm - 1.13, dm - 0.57, dm, dm + 0.57, dm + 1.13]) F.bar(u, G + 0.5, u, G + 2.8, -0.2, 0.09, FRAME);
    for (const y of [G + 0.6, G + 1.5, G + 2.15, G + 2.8]) F.bar(dm - 1.15, y, dm + 1.15, y, -0.2, 0.09, FRAME);
    F.box(dm - 0.95, dm + 0.95, G + 2.9, G + 3.3, -0.24, -0.18, STONE);
    for (let k = 0; k < 15; k++) if (k !== 10) F.box(dm - 0.82 + k * 0.11, dm - 0.82 + k * 0.11 + 0.065, G + 3.02, G + 3.17, -0.18, -0.16, 0x4a3a30);
    for (const u of [dm - 1.6, dm + 1.6]) { F.box(u - 0.05, u + 0.05, G + 2.0, G + 2.7, 0, 0.08, P.iron); F.box(u - 0.12, u + 0.12, G + 2.7, G + 3.0, 0.02, 0.24, 0xffd590, SURF.lamp); }
    // steep pyramid over the entry, swallowed by creeper
    {
      const tip = F.at(dm, G + 10.3, -2.2);
      const c = [F.at(-0.15, BT, 0.15), F.at(F.L + 0.15, BT, 0.15), F.at(F.L + 0.15, BT, -5.0), F.at(-0.15, BT, -5.0)];
      for (let i = 0; i < 4; i++) {
        const a = c[i], d = c[(i + 1) % 4];
        const n = d.clone().sub(a).cross(tip.clone().sub(a)); const mid = a.clone().add(d).multiplyScalar(0.5);
        if (n.dot(mid.sub(F.at(dm, BT, -2.4))) < 0) n.negate();
        n.normalize();
        kit.tri(a, d, tip, 0x8f3a22, 0, n);
        for (let k = 0; k < 230; k++) {
          let s = rnd(), t = rnd(); if (s + t > 1) { s = 1 - s; t = 1 - t; }
          const q = a.clone().addScaledVector(d.clone().sub(a), s).addScaledVector(tip.clone().sub(a), t).addScaledVector(n, 0.06 + rnd() * 0.12);
          const e = d.clone().sub(a).normalize(), up = n.clone().cross(e).normalize(), z = 0.12 + rnd() * 0.14;
          const th = rnd() * Math.PI, d1 = e.clone().multiplyScalar(Math.cos(th)).addScaledVector(up, Math.sin(th)), d2 = n.clone().cross(d1);
          kit.quad(q.clone().addScaledVector(d1, -z), q.clone().addScaledVector(d2, -z * 0.7), q.clone().addScaledVector(d1, z), q.clone().addScaledVector(d2, z * 0.7), IVY[(rnd() * IVY.length) | 0], 0, n);
        }
      }
    }
    ivy(F, 0, F.L, BT - 1.2, BT + 0.1, 110); ivy(F, 0, 0.8, G + 0.2, BT, 50); ivy(F, F.L - 0.8, F.L, G + 0.2, BT, 50);
    ivy(Fw, 0, Fw.L, G, BT, 90); ivy(Fe, 0, Fe.L, G + 2, BT, 40);
    // creeper on the house front
    ivy(South, 0.0, 0.9, G + 0.2, G + 8.6, 110); ivy(South, 0.2, 5.4, G + 4.0, G + 4.9, 90); ivy(South, 4.3, 6.8, G + 4.6, G + 7.8, 90);
    ivy(South, 8.4, South.L, G + 4.4, G + 8.2, 70); ivy(South, 4.4, 5.8, G + 0.3, G + 4, 60);

    // iron canopy: a barrel hood on two posts, with scrolled fretwork on the front arch
    const OUT = 3.4, HW2 = 1.9, SP = G + 3.3, AP = G + 4.55;
    const arc = (i, N, drop = 0) => { const t = Math.PI * i / N; return [dm - HW2 * Math.cos(t), SP - drop + (AP - SP) * Math.sin(t)]; };
    for (let i = 0; i < 12; i++) {
      const [u0, y0] = arc(i, 12), [u1, y1] = arc(i + 1, 12), up = V(0, 1, 0);
      kit.quad(F.at(u0, y0 + 0.08, 0.05), F.at(u1, y1 + 0.08, 0.05), F.at(u1, y1 + 0.08, OUT), F.at(u0, y0 + 0.08, OUT), IRON, 0, up);
      for (const o of [OUT, OUT * 0.5]) F.bar(u0, y0, u1, y1, o, 0.1, IRON);
      const [a0, b0] = arc(i, 12, 0.42), [a1, b1] = arc(i + 1, 12, 0.42);
      F.bar(a0, b0, a1, b1, OUT, 0.06, IRON);
      F.bar(u0, y0, a1, b1, OUT, 0.045, IRON); F.bar(a0, b0, u1, y1, OUT, 0.045, IRON);
    }
    const posts = [];
    for (const u of [dm - HW2, dm + HW2]) {
      const [x, z] = F.p(u, OUT), gy = ground(x, z);
      kit.cylinder(x, gy - 0.3, z, 0.17, 0.9, IRON, { seg: 8 });
      kit.cylinder(x, gy + 0.6, z, 0.09, SP - gy - 0.6, IRON, { seg: 8 });
      kit.cylinder(x, SP - 0.1, z, 0.15, 0.2, IRON, { seg: 8 });
      kit.cylinder(x, SP + 0.1, z, 0.07, 1.55, IRON, { seg: 6 });
      kit.box(x, SP + 1.65, z, 0.22, 0.14, 0.22, IRON, { rot: F.rot });
      kit.cone(x, SP + 1.79, z, 0.1, 0.45, IRON, { seg: 4 });
      for (const o of [0.05]) F.bar(u, SP - 0.05, u, SP + 0.05, o, 0.14, IRON);
      F.bar(u, SP, u, SP, 0.1, 0.01, IRON); kit.beam(F.at(u, SP, 0.05).toArray(), F.at(u, SP, OUT).toArray(), 0.1, IRON);
      posts.push({ r: [[x - 0.18, z - 0.18], [x + 0.18, z - 0.18], [x + 0.18, z + 0.18], [x - 0.18, z + 0.18]], top: SP });
    }
    // bluestone steps up to the door (kept inside the canopy)
    for (let i = 0; i < 3; i++) F.box(dm - 1.6, dm + 1.6, base, G + 0.5 - i * 0.16, -0.05, 0.6 + i * 0.45, i % 2 ? 0x6a676b : P.bluestone, SURF.stone);

    // ------------------------------------------------------------ single-storey club extensions
    const sign = area(r) > 0 ? 1 : -1;
    const extWall = (p0, p1) => {
      const f = sign > 0 ? face(p0, p1) : face(p1, p0), n = Math.floor((f.L - 0.5) / 3), wins = [];
      const g0 = ground(...f.p(0, 0.4)), g1 = ground(...f.p(f.L, 0.4)), gy = (g0 + g1) / 2;
      for (let k = 0; k < n; k++) wins.push({ u: (f.L - n * 3) / 2 + k * 3 + 0.55, w: 1.9, y: gy + 0.85, h: 2.2 });
      wall(f, base, EXT, wins);
      f.box(0, f.L, EXT, EXT + 0.25, -0.35, 0.1, STONE);
      kit.quad(f.at(0, base, 0.06), f.at(f.L, base, 0.06), f.at(f.L, g1 + 0.3, 0.06), f.at(0, g0 + 0.3, 0.06), P.bluestone, SURF.stone, f.n);   // plinth follows the slope
      return f;
    };
    for (let i = 0; i < r.length; i++) {
      if (i >= 7 && i <= 10) continue;              // house front and entry bay
      const p0 = i === 11 ? HW : r[i], p1 = r[(i + 1) % r.length];
      const f = extWall(p0, p1);
      if (i === 3) { ivy(f, 17, 25, G, G + 3.6, 160); ivy(f, 0, 2, G + 1, EXT, 40); }
    }
    kit.flat(r, EXT - 0.05, 0x8f8a83);
    // rooftop ducts, plant and the terrace rail of the east wing
    for (const [x, z, w, d, h] of [[8, -253, 9, 0.8, 0.6], [2, -258, 0.9, 7, 0.6], [14, -254, 2.4, 2, 1.1], [19, -250, 3, 1.6, 0.8], [6, -265, 4, 1.4, 0.7]])
      kit.box(x, EXT, z, w, h, d, 0x9b9c9d, { rot: HR });
    const rail = face(r[2], r[3]);
    for (let u = 0.5; u < rail.L; u += 1.6) rail.box(u, u + 0.06, EXT + 0.25, EXT + 1.2, -0.3, -0.24, 0xcfd0d0);
    for (const y of [EXT + 0.75, EXT + 1.17]) rail.box(0.5, rail.L - 0.3, y, y + 0.05, -0.3, -0.24, 0xcfd0d0);

    // ------------------------------------------------------------ front garden: clipped box hedge and planting
    for (let u = 0.4; u < South.L - 0.3; u += 0.62) {
      const [x, z] = South.p(u, 2.9);
      kit.box(x, ground(x, z) - 0.05, z, 0.55, 0.42, 0.45, 0x55602e, { rot: South.rot });
    }
    for (let i = 0; i < 46; i++) {
      const [x, z] = South.p(0.3 + rnd() * (South.L - 0.8), 0.45 + rnd() * 2), h = 0.35 + rnd() * 0.75;
      kit.cone(x, ground(x, z) - 0.05, z, 0.28 + rnd() * 0.3, h, [0x6c7a3a, 0x7a7436, 0x8d8a55, 0x9a4a2a, 0x576b44][i % 5], { seg: 6 });
    }

    return { colliders: [{ r, top: EAVE }, ...posts] };
  },
};
