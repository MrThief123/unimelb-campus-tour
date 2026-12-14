// Melbourne Law School, Law Building 106 (OSM w22818860), 185 Pelham Street, opened 2002.
// A ten-level tower of taupe stone panels over a recessed dark-granite and glass base: ribbon windows and the
// university crest on the east (Leicester Street end) face, a glazed slot above them, and framed glass with
// horizontal sunshades along Pelham Street. OSM's footprint is kept; its height is not.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const C = {
  panel: 0xa39a8a, panelDark: 0x8e867a, joint: 0x797266, granite: 0x46434a, graniteDark: 0x34323a,
  frame: 0x3a383c, fin: 0xbdb9b0, curtain: 0x8f9296, glass: 0x3c4650, white: 0xe8e4da, silver: 0xc4c6c6,
  plant: 0x6c6862, blue: 0x1f3f7a, paving: 0x8e8a86,
};
const H = 43.5;          // parapet, above the datum
const BASE = 8.4;        // underside of the upper floors
const INSET = 1.7;       // how far the ground floor sits back

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = v3(0, 1, 0), DOWN = v3(0, -1, 0);

export default {
  id: 'law-building', name: 'Melbourne Law School',
  replaces: ['w22818860'],
  build({ kit, ground, b }) {
    const bd = b('w22818860'), r = bd.r;
    const Y = -11;                                     // ground at the middle of the Pelham Street front
    const low = bd.y0 - 0.6;

    // A wall plane on p0->p1, outward normal (dz,-dx). pt(u, h, out): u metres from p0, h above Y.
    const face = (p0, p1) => {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L;
      const n = v3(uz, 0, -ux), a = v3(ux, 0, uz);
      const xz = (u, out = 0) => [p0[0] + ux * u + uz * out, p0[1] + uz * u - ux * out];
      const pt = (u, h, out = 0) => { const [x, z] = xz(u, out); return v3(x, Y + h, z); };
      const quad = (u0, u1, h0, h1, out, col, surf = 0) => kit.quad(pt(u0, h0, out), pt(u1, h0, out), pt(u1, h1, out), pt(u0, h1, out), col, surf, n);
      // a solid ledge / pier standing between out0 and out1
      const slab = (u0, u1, h0, h1, out0, out1, col, surf = 0) => {
        quad(u0, u1, h0, h1, out1, col, surf);
        kit.quad(pt(u0, h1, out0), pt(u1, h1, out0), pt(u1, h1, out1), pt(u0, h1, out1), col, surf, UP);
        kit.quad(pt(u0, h0, out0), pt(u1, h0, out0), pt(u1, h0, out1), pt(u0, h0, out1), col, surf, DOWN);
        kit.quad(pt(u0, h0, out0), pt(u0, h0, out1), pt(u0, h1, out1), pt(u0, h1, out0), col, surf, a.clone().negate());
        kit.quad(pt(u1, h0, out0), pt(u1, h0, out1), pt(u1, h1, out1), pt(u1, h1, out0), col, surf, a);
      };
      return { L, n, a, p0, p1, xz, pt, quad, slab };
    };
    // A block of lettering: small pale bars in words.
    const words = (f, u, h, text, size, col, out = 0.06) => {
      let x = u;
      for (const ch of text) {
        if (ch !== ' ') f.quad(x, x + size * 0.56, h, h + size, out, col);
        x += size * (ch === ' ' ? 0.55 : 0.74);
      }
    };
    // Ribbon-window wall: `cols` = [[u0,u1,rows]] in metres; rows count floors from the bottom.
    const punched = (f, cols, extra = []) => {
      const openings = [...extra];
      for (const [u0, u1, n = 10] of cols)
        for (let k = 0; k < n; k++) openings.push({ u: u0, w: u1 - u0, sill: 1.2 + k * 3.3, h: 1.75 });
      kit.wall(f.xz(0), f.xz(f.L), Y + BASE, Y + H, C.panel, { openings, depth: 0.22, glass: C.glass, trim: C.frame, surf: SURF.plain });
      for (const [u0, u1, n = 10] of cols) {
        const m = Math.max(1, Math.round((u1 - u0) / 1.4));
        for (let k = 0; k < n; k++) {
          const s = BASE + 1.2 + k * 3.3;
          for (let i = 1; i < m; i++) f.quad(u0 + (u1 - u0) * i / m - 0.04, u0 + (u1 - u0) * i / m + 0.04, s, s + 1.75, -0.18, C.silver);
          f.slab(u0 - 0.05, u1 + 0.05, s - 0.1, s, 0, 0.09, C.silver);
        }
      }
      for (let h = BASE + 0.75; h < H - 1; h += 3.3) f.quad(0, f.L, h, h + 0.05, 0.025, C.joint);
      f.slab(-0.08, f.L + 0.08, H - 0.35, H, -0.1, 0.14, C.panelDark);
    };

    // ---------------- east face (the Leicester Street end) ----------------
    const east = face([23.75, 390.5], [19.4, 429.65]);
    const W = east.L, fs = (f) => (1 - f) * W;          // f = fraction from the south corner, as seen in photos
    {
      const colsE = [[fs(0.27), fs(0.125)], [fs(0.46), fs(0.31)], [fs(0.73), fs(0.57), 5]];
      const slot = { u: fs(0.73), w: fs(0.57) - fs(0.73), sill: 26.6 - BASE, h: H - 26.6 - 0.5 };
      punched(east, colsE, [slot]);
      // the glazed slot: a finer grid and a small hood at its head
      for (let h = 26.6 + 1.65; h < H - 1; h += 1.65) east.quad(slot.u, slot.u + slot.w, h, h + 0.08, -0.17, C.silver);
      for (let i = 1; i < 4; i++) east.quad(slot.u + slot.w * i / 4 - 0.05, slot.u + slot.w * i / 4 + 0.05, 26.6, H - 0.55, -0.17, C.silver);
      east.slab(slot.u - 0.3, slot.u + slot.w + 0.3, H - 1.9, H - 1.65, 0, 0.6, C.silver);
      for (const f of [0.065, 0.29, 0.515, 0.8]) east.quad(fs(f) - 0.025, fs(f) + 0.025, BASE, H - 0.35, 0.03, C.joint);
      // crest and name, high on the north end
      const cu = fs(0.885);
      const shield = [[-1.15, 41.3], [1.15, 41.3], [1.15, 39.4], [0.7, 38.4], [0, 37.9], [-0.7, 38.4], [-1.15, 39.4]];
      for (let i = 1; i < shield.length - 1; i++)
        kit.tri(...[shield[0], shield[i], shield[i + 1]].map(([u, h]) => east.pt(cu + u, h, 0.07)), C.silver, 0, east.n);
      east.quad(cu - 0.18, cu + 0.18, 38.9, 40.9, 0.1, C.frame);
      for (const s of [-1, 1]) kit.tri(east.pt(cu, 40.2, 0.1), east.pt(cu + s * 0.9, 41, 0.1), east.pt(cu + s * 0.6, 39.6, 0.1), C.frame, 0, east.n);
      east.quad(cu - 1.35, cu + 1.35, 37.55, 37.8, 0.07, C.silver);
      words(east, cu - 2.45, 36.75, 'THE UNIVERSITY OF', 0.4, C.white);
      words(east, cu - 2.6, 35.8, 'MELBOURNE', 0.75, C.white);
    }

    // ---------------- Pelham Street (north) front: three framed glass bays with sunshades ----------------
    const north = [[r[7], r[8]], [r[9], r[10]], [r[11], r[12]]].map(([p, q]) => face(p, q));
    north.forEach((f, idx) => {
      const L = f.L, pier = 1.25, top = idx === 1 ? H - 1.6 : H;
      for (const [u0, u1] of [[0, pier], [L - pier, L]]) f.slab(u0, u1, BASE, top, -0.45, 0.55, C.panel);
      f.slab(pier, L - pier, top - 2.1, top, -0.45, 0.55, C.panel);
      f.slab(pier, L - pier, BASE, BASE + 0.8, -0.45, 0.55, C.panel);
      f.quad(pier, L - pier, BASE + 0.8, top - 2.1, -0.3, C.curtain, SURF.curtain);
      for (let h = BASE + 2.45; h < top - 2.2; h += 1.65) {
        const floor = Math.round((h - BASE - 2.45) / 1.65) % 2 === 1;
        if (floor) f.slab(pier, L - pier, h, h + 0.28, -0.3, -0.05, C.frame);   // spandrel
        else f.slab(pier, L - pier, h, h + 0.09, -0.05, 0.45, C.fin);           // sunshade blade
      }
      const bays = Math.round((L - 2 * pier) / 3.4);
      for (let i = 1; i < bays; i++) { const u = pier + (L - 2 * pier) * i / bays; f.slab(u - 0.05, u + 0.05, BASE + 0.8, top - 2.1, -0.3, 0.02, C.silver); }
      for (let h = BASE + 4; h < top - 2; h += 3.3) for (const [u0, u1] of [[0, pier], [L - pier, L]]) f.quad(u0, u1, h, h + 0.05, 0.575, C.joint);
    });
    // the returns where the front steps, and the remaining faces
    for (const i of [8, 10, 13]) {
      const f = face(r[i], r[(i + 1) % r.length]);
      f.quad(0, f.L, BASE, H, 0, C.panel);
    }
    const bays = (L, w, gap) => {
      const n = Math.max(1, Math.floor((L - gap) / (w + gap))), pad = (L - n * w - (n - 1) * gap) / 2;
      return Array.from({ length: n }, (_, i) => [pad + i * (w + gap), pad + i * (w + gap) + w]);
    };
    for (const [p, q] of [[r[0], r[1]], [r[1], r[2]], [r[2], r[3]]]) { const f = face(p, q); punched(f, bays(f.L, 4.2, 1.6)); }
    for (let i = 3; i < 7; i++) { const f = face(r[i], r[i + 1]); punched(f, bays(f.L, 3.6, 1.2)); }   // the bowed west end

    // ---------------- roof ----------------
    const outline = r;
    kit.flat(outline, Y + H - 0.6, C.plant);
    kit.flat(outline, Y + BASE, C.panelDark, { down: true });
    const roofBox = (x0, z0, x1, z1, h0, h1, col) => kit.prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], Y + h0, Y + h1, col);
    roofBox(-32, 395, -4, 417, H - 0.6, H + 3.4, C.plant);
    roofBox(0, 397, 13, 415, H - 0.6, H + 2.2, C.panelDark);
    // window-cleaning crane
    kit.box(10, Y + H + 2.2, 400, 1.6, 1.2, 1.6, C.frame);
    kit.beam([10, Y + H + 3.2, 400], [22.6, Y + H + 2.6, 396], 0.28, C.frame);
    kit.beam([10, Y + H + 4.6, 400], [18, Y + H + 2.9, 397.5], 0.14, C.frame);
    kit.beam([10, Y + H + 2.4, 400], [10, Y + H + 4.6, 400], 0.3, C.frame);

    // ---------------- ground floor: glass set back behind granite piers ----------------
    const inner = outline.map((p, i) => {
      const q = outline[(i + outline.length - 1) % outline.length], s = outline[(i + 1) % outline.length];
      const nrm = (a, c) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / L, -(c[0] - a[0]) / L]; };
      const n0 = nrm(q, p), n1 = nrm(p, s), k = INSET / Math.max(0.5, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
      return [p[0] - (n0[0] + n1[0]) * k, p[1] - (n0[1] + n1[1]) * k];
    });
    const colliders = [inner];
    for (let i = 0; i < inner.length; i++) {
      const p = inner[i], q = inner[(i + 1) % inner.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 3.2) { kit.prism([p, q], low, Y + BASE, C.graniteDark, { cap: false }); continue; }
      const f = face(p, q), n = Math.max(1, Math.round(f.L / 3.2));
      f.quad(0, f.L, low - Y, BASE, 0, C.graniteDark);
      for (let k = 0; k < n; k++) {
        const u0 = f.L * k / n + 0.12, u1 = f.L * (k + 1) / n - 0.12;
        const [x, z] = f.xz((u0 + u1) / 2, 0.3), g = ground(x, z) - Y;
        f.quad(u0, u1, g + 0.25, BASE - 1.1, 0.04, C.glass, SURF.glass);
        f.quad((u0 + u1) / 2 - 0.04, (u0 + u1) / 2 + 0.04, g + 0.25, BASE - 1.1, 0.07, C.silver);
      }
      f.slab(0, f.L, 4.6, 4.95, 0, 0.12, C.frame);
      f.slab(0, f.L, BASE - 1.1, BASE - 0.9, 0, 0.1, C.silver);
    }
    // polished granite piers on the building line
    const pier = (f, u, w = 0.9, out = -0.45) => {
      const [x, z] = f.xz(u, out), g = ground(x, z) - Y;
      f.slab(u - w / 2, u + w / 2, g - 1, BASE, out - 0.45, out + 0.45, C.granite);
      for (let h = g + 1.35; h < BASE - 0.5; h += 1.35) f.quad(u - w / 2, u + w / 2, h, h + 0.035, out + 0.47, C.joint);
      colliders.push([f.xz(u - w / 2, out - 0.45), f.xz(u + w / 2, out - 0.45), f.xz(u + w / 2, out + 0.45), f.xz(u - w / 2, out + 0.45)]);
    };
    for (const u of [1.0, 9, 17, 25, 33, W - 1]) pier(east, Math.min(u, W - 1));
    for (const u of [0.7, 8.5, north[0].L - 0.7]) pier(north[0], u);
    for (const u of [0.7, 7.5, north[2].L - 0.7]) pier(north[2], u);
    for (const u of [1.0, 8.2, 29.5]) pier(north[1], u);

    // ---------------- main entrance, 185 Pelham Street ----------------
    {
      const f = north[1];
      const g = Math.max(ground(...f.xz(18.5, 0.6)), ground(...f.xz(14, 0.6)), ground(...f.xz(23, 0.6))) - Y;
      // two broad granite piers flank a tall glass vestibule; the left one carries the lettering
      pier(f, 13.2, 2.9, -0.1);
      pier(f, 24, 1.2, -0.1);
      words(f, 11.95, g + 2.55, 'MELBOURNE LAW', 0.2, C.white, 0.41);
      words(f, 12.55, g + 2.2, 'SCHOOL', 0.26, C.white, 0.41);
      words(f, 12.3, g + 1.9, 'MAIN ENTRANCE', 0.11, C.white, 0.41);
      words(f, 12.1, g + 1.2, 'UNIVERSITY HOUSE', 0.13, C.white, 0.41);
      const [u0, u1] = [14.9, 23.1], front = -0.25, top = g + 5.2;
      f.quad(u0, u1, g, top, front, C.glass, SURF.glass);
      for (const u of [u0, u1]) kit.quad(f.pt(u, g, -INSET), f.pt(u, g, front), f.pt(u, top, front), f.pt(u, top, -INSET), C.glass, SURF.glass, u === u0 ? f.a.clone().negate() : f.a);
      for (let i = 0; i <= 6; i++) { const u = u0 + (u1 - u0) * i / 6; f.slab(u - 0.04, u + 0.04, g, top, front - 0.03, front + 0.05, C.silver); }
      f.slab(u0, u1, g + 2.75, g + 2.87, front - 0.03, front + 0.07, C.silver);
      f.slab(17.6, 20.4, g + 0.02, g + 2.75, front - 0.05, front + 0.03, C.frame);
      f.quad(17.75, 18.95, g + 0.1, g + 2.65, front + 0.05, C.glass, SURF.lamp);
      f.quad(19.05, 20.25, g + 0.1, g + 2.65, front + 0.05, C.glass, SURF.lamp);
      f.slab(u0 - 0.3, u1 + 0.3, top, top + 0.3, -INSET, 0.55, C.silver);       // canopy
      f.quad(15.6, 17.1, g + 1.25, g + 2.25, front + 0.06, C.white);
      colliders.push([f.xz(u0, -INSET - 0.2), f.xz(u1, -INSET - 0.2), f.xz(u1, front), f.xz(u0, front)]);
      // blue wayfinding totem
      const [tx, tz] = f.xz(26.2, 1.1), tg = ground(tx, tz);
      const rot = Math.atan2(-f.a.z, f.a.x);
      kit.box(tx, tg, tz, 0.8, 2.6, 0.22, C.blue, { rot });
      kit.box(tx, tg + 1.9, tz, 0.55, 0.12, 0.26, C.white, { rot });
      colliders.push([f.xz(25.8, 0.98), f.xz(26.6, 0.98), f.xz(26.6, 1.22), f.xz(25.8, 1.22)]);
    }
    // ---------------- paving under the overhang and along the front ----------------
    for (const f of [...north, east]) {
      const n = Math.ceil(f.L / 3);
      for (let k = 0; k < n; k++) {
        const cell = (u, out) => { const [x, z] = f.xz(u, out); return v3(x, ground(x, z) + 0.05, z); };
        const u0 = f.L * k / n, u1 = f.L * (k + 1) / n;
        for (const [o0, o1] of [[-INSET - 0.2, 0.1], [0.1, 1.8]])
          kit.quad(cell(u0, o0), cell(u1, o0), cell(u1, o1), cell(u0, o1), (k + (o0 < 0 ? 0 : 1)) % 2 ? C.paving : 0x848084, 0, UP);
      }
    }
    return { colliders };
  },
};
