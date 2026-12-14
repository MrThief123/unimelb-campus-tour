// Grainger Museum (John Gawler, 1935 and 1938): a D-shaped, single-storey building in textured red-brown brick.
// Flat west front to Royal Parade (faceted entrance pavilion with the cream arch hood and incised name, two wings
// with terracotta hip roofs), and a semicircular flat-roofed gallery behind, enclosing a segmental courtyard.
import { area, SURF } from '../kit.js';
import * as THREE from 'three';

const BRICK = 0x794033, BRICK_D = 0x59291f, BRICK_L = 0x8c4b38, CREAM = 0xe6ddc4, CONC = 0xbfb3a0;
const TILE = 0x9d4a30, MEMBRANE = 0x8b584c, DOOR = 0x97a08c, TRIM = 0x4e8a6c, FRAME = 0xd8d8c4;
const PANE = 0x42403c, BLOCK = 0xa9b4a6, LETTER = 0x2b1c17, LEAD = 0x55534e, PAVER = 0xbe9c78;

// stroke font in a unit box, x to the reader's right
const GLYPHS = {
  G: [[1, .82, .72, 1, .28, 1, 0, .72, 0, .28, .28, 0, .72, 0, 1, .22, 1, .48, .55, .48]],
  R: [[0, 0, 0, 1, .72, 1, 1, .78, .72, .52, 0, .52], [.45, .52, 1, 0]],
  A: [[0, 0, .5, 1, 1, 0], [.2, .34, .8, .34]],
  I: [[.5, 0, .5, 1]],
  N: [[0, 0, 0, 1, 1, 0, 1, 1]],
  E: [[1, 1, 0, 1, 0, 0, 1, 0], [0, .52, .72, .52]],
  M: [[0, 0, .08, 1, .5, .3, .92, 1, 1, 0]],
  U: [[0, 1, 0, .28, .28, 0, .72, 0, 1, .28, 1, 1]],
  S: [[1, .82, .72, 1, .25, 1, 0, .78, .22, .56, .78, .45, 1, .22, .75, 0, .25, 0, 0, .18]],
};

export default {
  id: 'grainger-museum', name: 'Grainger Museum',
  replaces: ['r18892045'],
  build({ kit, ground, b }) {
    const bd = b('r18892045'), r = bd.r;
    const base = bd.y0 - 0.6, G = 0.8;                    // G = floor level at the front door
    const EAVE = G + 3.65, GAL = G + 3.95, TOP = G + 6.05, COURT = 1.08;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, nx = uz, nz = -ux;
      const at = (u, y, o = 0) => V(p0[0] + ux * u + nx * o, y, p0[1] + uz * u + nz * o);
      const rot = Math.atan2(-uz, ux);
      return {
        L, at, rot, n: V(nx, 0, nz), p: (u, o = 0) => { const q = at(u, 0, o); return [q.x, q.z]; },
        box(u0, u1, y0, y1, o0, o1, c, surf = 0) {
          const q = at((u0 + u1) / 2, 0, (o0 + o1) / 2);
          kit.box(q.x, y0, q.z, u1 - u0, y1 - y0, o1 - o0, c, { rot, surf });
        },
        bar(u0, y0, u1, y1, o, t, c) { kit.beam(at(u0, y0, o).toArray(), at(u1, y1, o).toArray(), t, c); },
        quad(u0, u1, y0, y1, o, c, surf = 0) { kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), c, surf, this.n); },
      };
    };
    const wall = (f, y0, y1, openings = [], o = {}) => kit.wall(f.p(0), f.p(f.L), y0, y1, o.color ?? BRICK,
      { openings, surf: SURF.brick, trim: o.trim ?? BRICK_D, depth: o.depth ?? 0.16, glass: null });
    // horizontal dressings shared by every outside wall: dark base course and a soldier course
    const courses = (f, soldier, u0 = 0, u1 = f.L) => {
      f.box(u0, u1, base, ground(...f.p((u0 + u1) / 2, 0.2)) + 0.3, -0.04, 0.04, BRICK_D, SURF.brick);
      for (let u = u0 + 0.04; u < u1 - 0.1; u += 0.2) f.quad(u, Math.min(u + 0.1, u1), soldier, soldier + 0.24, 0.032, u % 0.4 < 0.2 ? BRICK_D : BRICK_L);
    };

    // ------------------------------------------------------------ west front: wings and entrance pavilion
    const Front = face(r[10], r[11]);                      // u = 0 at the south end, increasing north
    const dm = Front.L / 2;
    const sub = (u0, o0, u1, o1) => face(Front.p(u0, o0), Front.p(u1, o1));

    const casement = (f, u, w, sill, h) => {               // cream-framed triple casement, recessed
      const d = -0.13;
      f.quad(u, u + w, sill, sill + h, d, PANE, SURF.glass);
      for (let i = 0; i <= 3; i++) f.bar(u + w * i / 3, sill, u + w * i / 3, sill + h, d + 0.03, i % 3 ? 0.07 : 0.1, FRAME);
      for (const y of [sill, sill + h, sill + h * 0.7]) f.bar(u, y, u + w, y, d + 0.04, 0.08, FRAME);
      f.box(u - 0.08, u + w + 0.08, sill - 0.12, sill - 0.02, -0.02, 0.09, BRICK_D);
    };
    for (const [u0, u1] of [[0, dm - 3.2], [dm + 3.2, Front.L]]) {
      const f = sub(u0, 0, u1, 0), n = 3, w = 1.85, gap = (f.L - n * w) / (n + 1);
      const wins = [0, 1, 2].map((i) => gap + i * (w + gap));
      wall(f, base, EAVE, wins.map((u) => ({ u, w, sill: G + 1.85 - base, h: 1.2 })));
      for (const u of wins) casement(f, u, w, G + 1.85, 1.2);
      courses(f, G + 3.2);
      f.box(-0.05, f.L + 0.05, EAVE, EAVE + 0.2, -0.1, 0.22, CREAM);
      const c = Front.p((u0 + u1) / 2, -2.25);
      kit.roof(c[0], EAVE + 0.2, c[1], u1 - u0 + 0.1, 4.5, 1.3, TILE, { rot: Front.rot, hip: 1.9, overhang: 0.3 });
    }

    // pavilion outline in (u, o): splayed sides, flat centre with the door
    const HF = 1.95, HS = 3.3, PO = 1.7;
    const oct = [[dm - HS, -4.2], [dm - HS, PO - (HS - HF)], [dm - HF, PO], [dm + HF, PO], [dm + HS, PO - (HS - HF)], [dm + HS, -4.2], [dm + 1.8, -5.4], [dm - 1.8, -5.4]];
    const octW = oct.map(([u, o]) => Front.p(u, o));
    const sides = oct.map((p, i) => face(octW[i], octW[(i + 1) % oct.length]));
    const [Ss, SL, C, SR, Sn] = sides;

    // the two splayed faces: leadlight window below, blind brick panel above
    for (const f of [SL, SR]) {
      const m = f.L / 2;
      wall(f, base, TOP, [{ u: m - 0.45, w: 0.9, sill: G + 2.1 - base, h: 1.2 }, { u: m - 0.42, w: 0.84, sill: G + 4.0 - base, h: 0.8 }]);
      f.quad(m - 0.45, m + 0.45, G + 2.1, G + 3.3, -0.14, 0x8d948c, SURF.glass);
      for (let k = 0; k <= 4; k++) {                       // wavy lead cames
        const u = m - 0.45 + 0.9 * k / 4;
        if (k === 0 || k === 4) f.bar(u, G + 2.1, u, G + 3.3, -0.1, 0.07, TRIM);
        else for (let j = 0; j < 4; j++) f.bar(u + (j % 2 ? 0.07 : -0.07), G + 2.1 + j * 0.3, u + (j % 2 ? -0.07 : 0.07), G + 2.4 + j * 0.3, -0.11, 0.025, LEAD);
      }
      for (const y of [G + 2.1, G + 3.3]) f.bar(m - 0.45, y, m + 0.45, y, -0.1, 0.07, TRIM);
      f.quad(m - 0.42, m + 0.42, G + 4.0, G + 4.8, -0.09, BRICK_L, SURF.brick);
      for (const u of [m - 0.52, m + 0.46]) for (let y = G + 3.95; y < G + 4.8; y += 0.22) f.quad(u, u + 0.06, y, y + 0.1, 0.012, BRICK_D);
      f.box(m - 0.55, m + 0.55, G + 3.86, G + 3.98, -0.02, 0.05, BRICK_D);
      f.box(m - 0.16, m + 0.16, G + 1.62, G + 1.88, -0.02, 0.03, 0x9a5530);   // terracotta vent
    }
    for (const f of [Ss, Sn, sides[5], sides[6], sides[7]]) wall(f, base, TOP);
    // entrance: three stepped brick arches, the doors at the back
    const SP = G + 2.35;                                   // springing
    const archWall = (half, o) => {                        // one brick order: a plane at depth o with a round opening
      const f = sub(dm - HF, o, dm + HF, o);
      wall(f, base, o === PO ? TOP : G + 4.2, [{ u: HF - half, w: half * 2, sill: G - base, h: SP + half - G, arch: 'round' }],
        { depth: 0.3, trim: o === PO ? BRICK : BRICK_D });
      return f;
    };
    archWall(1.45, PO); archWall(1.18, PO - 0.3); const Back = archWall(0.93, PO - 0.6);
    {
      const d = -0.28, m = HF;
      Back.quad(m - 0.93, m + 0.93, G, G + 2.2, d, DOOR);
      for (const s of [-1, 1]) {                           // raised green panel mouldings
        const a = m + s * 0.12, c = m + s * 0.8;
        for (const u of [a, c]) Back.bar(u, G + 0.25, u, G + 2.02, d + 0.02, 0.035, TRIM);
        for (const y of [G + 0.25, G + 2.02]) Back.bar(a, y, c, y, d + 0.02, 0.035, TRIM);
      }
      Back.bar(m, G, m, G + 2.2, d + 0.01, 0.02, LEAD);
      Back.box(m - 0.13, m - 0.08, G + 1.05, G + 1.12, d, d + 0.08, LEAD);
      Back.quad(m - 0.93, m + 0.93, G + 2.2, G + 2.36, d + 0.04, TRIM);
      const arc = (i, N, R) => [m - R * Math.cos(Math.PI * i / N), SP + R * Math.sin(Math.PI * i / N)];
      for (let i = 0; i < 12; i++) {                       // fanlight
        const [u0, y0] = arc(i, 12, 0.93), [u1, y1] = arc(i + 1, 12, 0.93);
        kit.tri(Back.at(m, SP, d), Back.at(u0, y0, d), Back.at(u1, y1, d), PANE, SURF.glass, Back.n);
        Back.bar(u0, y0, u1, y1, d + 0.03, 0.07, TRIM);
      }
      for (let k = -3; k <= 3; k++) { const x = k * 0.245; Back.bar(m + x, SP, m + x, SP + Math.sqrt(0.93 * 0.93 - x * x), d + 0.02, 0.025, LEAD); }
      for (const y of [0.28, 0.56]) { const x = Math.sqrt(0.93 * 0.93 - y * y); Back.bar(m - x, SP + y, m + x, SP + y, d + 0.02, 0.025, LEAD); }
      // voussoir ticks on the two inner orders
      for (const [R, o] of [[1.31, PO - 0.29], [1.06, PO - 0.59]]) {
        const f = sub(dm - HF, o, dm + HF, o);
        for (let i = 1; i < 26; i++) {
          const [u0, y0] = arc(i, 26, R - 0.11), [u1, y1] = arc(i, 26, R + 0.11);
          f.bar(u0, y0, u1, y1, 0, 0.03, i % 2 ? BRICK_D : BRICK_L);
        }
      }
    }
    // cream hood mould with its long moulded corbels
    {
      const m = HF, R0 = 1.48, R1 = 1.76, O = 0.14, N = 20;
      const pt = (i, R, o) => C.at(m - R * Math.cos(Math.PI * i / N), SP + R * Math.sin(Math.PI * i / N), o);
      for (let i = 0; i < N; i++) {
        kit.quad(pt(i, R0, O), pt(i + 1, R0, O), pt(i + 1, R1, O), pt(i, R1, O), CREAM, 0, C.n);
        const out = pt(i + 0.5, 1, 0).sub(C.at(m, SP, 0));
        kit.quad(pt(i, R1, 0), pt(i + 1, R1, 0), pt(i + 1, R1, O), pt(i, R1, O), CREAM, 0, out);
        kit.quad(pt(i, R0, 0), pt(i + 1, R0, 0), pt(i + 1, R0, O), pt(i, R0, O), CREAM, 0, out.clone().negate());
        C.bar(m - 1.66 * Math.cos(Math.PI * i / N), SP + 1.66 * Math.sin(Math.PI * i / N), m - 1.66 * Math.cos(Math.PI * (i + 1) / N), SP + 1.66 * Math.sin(Math.PI * (i + 1) / N), O, 0.07, CREAM);
      }
      for (const s of [-1, 1]) {
        const u = m + s * 1.62;
        C.box(u - 0.23, u + 0.23, SP - 0.14, SP + 0.02, -0.02, 0.2, CREAM);
        C.box(u - 0.15, u + 0.15, SP - 0.62, SP - 0.14, -0.02, 0.14, CREAM);
        C.box(u - 0.11, u + 0.11, SP - 0.92, SP - 0.62, -0.02, 0.09, CREAM);
        const q = C.at(u, SP - 1.04, 0.03);
        kit.cylinder(q.x, q.y, q.z, 0.01, 0.13, CREAM, { seg: 4, rTop: 0.1, rot: C.rot + Math.PI / 4 });
      }
    }
    // incised name
    const text = (word, yb, h, w, gap) => {
      const widths = [...word].map((c) => (c === 'I' ? w * 0.3 : c === 'M' ? w * 1.2 : w));
      let x = -(widths.reduce((s, q) => s + q, 0) + gap * (word.length - 1)) / 2;
      [...word].forEach((ch, i) => {
        for (const s of GLYPHS[ch]) for (let k = 0; k + 3 < s.length; k += 2) {
          // the reader's right is toward -u on this west face
          C.bar(HF - (x + s[k] * widths[i]), yb + s[k + 1] * h, HF - (x + s[k + 2] * widths[i]), yb + s[k + 3] * h, 0.012, 0.042, LETTER);
        }
        x += widths[i] + gap;
      });
    };
    text('GRAINGER', G + 4.74, 0.38, 0.23, 0.085);
    text('MUSEUM', G + 4.22, 0.36, 0.25, 0.09);
    C.box(HF - 1.6, HF - 1.48, G + 4.15, G + 4.27, 0, 0.07, 0xc8281c);        // red alarm lamp
    C.box(HF - 1.55, HF - 1.4, base, G + 1.35, 0.02, 0.14, 0x22201e);           // intercom post
    // parapet: soldier courses and brick-on-edge capping
    for (const f of sides) {
      courses(f, G + 5.3);
      f.box(-0.02, f.L + 0.02, G + 5.72, G + 5.8, -0.02, 0.04, BRICK_D);
      for (let u = 0.02; u < f.L - 0.08; u += 0.17) f.quad(u, u + 0.09, G + 5.82, TOP - 0.03, 0.022, BRICK_D);
      f.box(-0.03, f.L + 0.03, TOP, TOP + 0.09, -0.28, 0.05, BRICK_D);
    }
    for (const f of [Ss, SL, SR, Sn]) f.box(0, f.L, G + 3.45, G + 3.53, -0.02, 0.035, BRICK_L);
    kit.flat(octW, TOP - 0.25, MEMBRANE);

    // ------------------------------------------------------------ curved gallery, outer wall
    const galleryBay = (p0, p1, glaze = true, from = base) => {
      const f = face(p0, p1), ops = [];
      const n = glaze && f.L > 2.2 ? Math.max(1, Math.floor((f.L - 0.5) / 2.6)) : 0, w = Math.min(1.9, f.L - 1.1);
      for (let i = 0; i < n; i++) ops.push({ u: (i + 0.5) * f.L / n - w / 2, w, sill: G + 2.35 - from, h: 0.66 });
      wall(f, from, GAL, ops);
      for (const q of ops) {                               // glass-brick clerestory
        f.quad(q.u, q.u + w, G + 2.35, G + 3.01, -0.1, BLOCK);
        for (let k = 0; k <= Math.round(w / 0.22); k++) { const u = q.u + k * w / Math.round(w / 0.22); f.bar(u, G + 2.35, u, G + 3.01, -0.095, 0.022, 0x6f766c); }
        for (const y of [2.57, 2.79]) f.bar(q.u, G + y, q.u + w, G + y, -0.095, 0.022, 0x6f766c);
        f.box(q.u - 0.08, q.u + w + 0.08, G + 2.23, G + 2.33, -0.02, 0.07, BRICK_D);
      }
      if (from === base) courses(f, G + 3.3);
      f.box(-0.06, f.L + 0.06, GAL, GAL + 0.2, -0.3, 0.2, CONC);                 // concrete slab edge
    };
    for (let i = 5; i < 16; i++) if (i !== 10) galleryBay(r[i], r[i + 1]);
    for (const i of [21, 22, 23, 24]) galleryBay(r[i], r[(i + 1) % r.length]);
    const galleryRing = [...r.slice(5, 17), ...r.slice(21), r[0]];
    kit.flat(galleryRing, G + 3.72, MEMBRANE, { holes: bd.holes });

    // ------------------------------------------------------------ the two flat-roofed annexes with rooftop plant
    for (const [ids, cx, cz] of [[[0, 1, 2, 3, 4, 5], -149, -143], [[16, 17, 18, 19, 20, 21], -146.7, -167.5]]) {
      const ring = ids.map((i) => r[i]), H = G + 3.15;
      for (let i = 0; i < ring.length - 1; i++) {
        const f = face(ring[i], ring[i + 1]);
        const door = f.L > 5.4 && ids[0] === 0 && i === 1;
        wall(f, base, H, door ? [{ u: f.L / 2 - 0.8, w: 1.6, sill: COURT - base, h: 2.3 }] : []);
        if (door) {
          const m = f.L / 2;
          f.quad(m - 0.8, m + 0.8, COURT, COURT + 2.3, -0.12, PANE, SURF.glass);
          for (const u of [m - 0.76, m, m + 0.76]) f.bar(u, COURT, u, COURT + 2.3, -0.09, 0.08, FRAME);
          for (const y of [COURT + 0.1, COURT + 1.9, COURT + 2.26]) f.bar(m - 0.8, y, m + 0.8, y, -0.09, 0.08, FRAME);
        }
        courses(f, G + 2.6);
        f.box(-0.04, f.L + 0.04, H, H + 0.14, -0.25, 0.1, CONC);
      }
      galleryBay(ring[0], ring[ring.length - 1], false, H - 0.05);
      kit.flat(ring, H, 0x6f6a66);
      const rot = face(r[ids[1]], r[ids[2]]).rot;
      kit.box(cx, H, cz, 2.6, 0.55, 1.8, 0xb8b9b6, { rot });
      kit.box(cx + 0.5, H + 0.55, cz, 1.2, 0.35, 1.0, 0x8e918f, { rot });
      kit.cylinder(cx - 0.8, H + 0.55, cz + 0.2, 0.3, 0.3, 0xd0cfca, { seg: 8 });
    }

    // ------------------------------------------------------------ courtyard
    const hole = area(bd.holes[0]) > 0 ? [...bd.holes[0]].reverse() : bd.holes[0];
    for (let i = 0; i < hole.length; i++) {
      const f = face(hole[i], hole[(i + 1) % hole.length]);
      const ops = f.L > 2.4 ? [{ u: f.L / 2 - 0.9, w: 1.8, sill: COURT - base + 0.9, h: 1.6 }] : [];
      wall(f, base, GAL, ops);
      for (const q of ops) casement(f, q.u, q.w, COURT + 0.9, 1.6);
      f.box(-0.05, f.L + 0.05, GAL, GAL + 0.2, -0.3, 0.15, CONC);
    }
    kit.flat(bd.holes[0], COURT, PAVER);

    // ------------------------------------------------------------ roof: strong-room wells with skylights
    for (const tri of [[[-159.1, -169.4], [-154.2, -166.4], [-159.5, -163.4]], [[-161.8, -151.0], [-156.6, -146.6], [-161.6, -144.2]]]) {
      for (let i = 0; i < 3; i++) kit.beam([tri[i][0], G + 3.86, tri[i][1]], [tri[(i + 1) % 3][0], G + 3.86, tri[(i + 1) % 3][1]], 0.3, CONC);
      const x = (tri[0][0] + tri[1][0] + tri[2][0]) / 3 - 0.3, z = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
      kit.box(x, G + 3.72, z, 2.3, 0.45, 2.6, CONC, { rot: 0.1 });
      kit.box(x, G + 4.17, z, 1.9, 0.06, 2.2, PANE, { rot: 0.1, surf: SURF.glass });
    }

    // ------------------------------------------------------------ entrance steps, brick path, planting, lamp
    const up = V(0, 1, 0);
    const gq = (u0, u1, o0, o1, c, lift = 0.06, surf = 0) => {
      const q = [[u0, o0], [u1, o0], [u1, o1], [u0, o1]].map(([u, o]) => { const [x, z] = Front.p(u, o); return V(x, ground(x, z) + lift, z); });
      kit.quad(q[0], q[1], q[2], q[3], c, surf, up);
    };
    Front.box(dm - 1.5, dm + 1.5, base, G, PO - 0.95, PO + 0.55, PAVER, SURF.brick);     // threshold
    Front.box(dm - 0.95, dm + 0.95, G, G + 0.025, PO - 0.3, PO + 0.45, 0x2a2826);        // mat
    const gDoor = ground(...Front.p(dm, PO + 2)), steps = Math.max(1, Math.ceil((G - gDoor) / 0.14));
    for (let i = 1; i < steps; i++) Front.box(dm - 1.45, dm + 1.45, base, G - i * (G - gDoor) / steps, PO + 0.55 + (i - 1) * 0.42, PO + 0.55 + i * 0.42, PAVER, SURF.brick);
    let o = PO + 0.55 + (steps - 1) * 0.42;
    for (; o < 12; o += 1.2) {
      gq(dm - 1.05, dm + 1.05, o, o + 1.17, o % 2.4 < 1.2 ? PAVER : 0xb59270, 0.07, SURF.brick);
      if (o < 7) for (const s of [-1.1, 1.1]) {
        const a = Front.p(dm + s, o), c = Front.p(dm + s, o + 1.2);
        kit.beam([a[0], ground(...a) + 0.1, a[1]], [c[0], ground(...c) + 0.1, c[1]], 0.08, 0x7a4a32);
      }
    }
    for (let u = -0.5; u < Front.L + 0.4; u += 1.2) {      // cross path and mulched beds along the front
      const inDoor = Math.abs(u + 0.6 - dm) < 2.2;
      gq(u, u + 1.2, PO + 0.55, PO + 1.45, 0xae906f, 0.05, SURF.brick);
      if (!inDoor) gq(u, u + 1.2, 0, PO + 0.55, 0x4c382a, 0.045);
    }
    const bush = (x, z, rx, ry, c) => kit.add(new THREE.IcosahedronGeometry(1, 0), c, 0,
      new THREE.Matrix4().makeRotationY(rnd() * 6).scale(V(rx, ry, rx)).setPosition(x, ground(x, z) + ry * 0.7, z));
    const LEAVES = [0x4f6431, 0x5c7034, 0x445a2e, 0x6e7436, 0x8a5a2a];
    for (let i = 0; i < 90; i++) {
      const u = rnd() * Front.L;
      if (Math.abs(u - dm) < 2.6) continue;
      const near = Math.abs(u - dm) < 3.6, [x, z] = Front.p(u, (near ? PO : 0.25) + rnd() * 0.55);
      const rx = 0.3 + rnd() * 0.4;
      bush(x, z, rx, 0.25 + rnd() * 0.55, LEAVES[(rnd() * LEAVES.length) | 0]);
    }
    for (const s of [-2.15, 2.15]) { const [x, z] = Front.p(dm + s, PO + 0.25); kit.cone(x, ground(x, z), z, 0.36, 2.0, 0x46583a, { seg: 7 }); }
    // globe lamp beside the path
    const lp = Front.p(dm + 3.1, PO + 2.7), lg = ground(...lp);
    kit.cylinder(lp[0], lg - 0.2, lp[1], 0.07, 4.3, 0x4a352c, { seg: 8 });
    kit.add(new THREE.IcosahedronGeometry(0.3, 1), 0xf2ead2, SURF.lamp, new THREE.Matrix4().setPosition(lp[0], lg + 4.35, lp[1]));

    const lpr = [[lp[0] - 0.12, lp[1] - 0.12], [lp[0] + 0.12, lp[1] - 0.12], [lp[0] + 0.12, lp[1] + 0.12], [lp[0] - 0.12, lp[1] + 0.12]];
    return {
      colliders: [{ r, top: GAL }, { r: [oct[0], oct[1], oct[2], oct[3], oct[4], oct[5]].map(([u, oo]) => Front.p(u, oo)), top: TOP }, { r: lpr, top: lg + 4.6 }],
      clear: [r, [Front.p(dm - 2.5, 0), Front.p(dm + 2.5, 0), Front.p(dm + 2.5, 10), Front.p(dm - 2.5, 10)]],
    };
  },
};
