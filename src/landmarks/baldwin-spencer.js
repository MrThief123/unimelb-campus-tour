// Baldwin Spencer Building (113), the 1888 School of Biology (Reed, Henderson and Smart), from Street View: rough tan
// sandstone on a bluestone plinth, a round stair turret with a stone cone at the south-west corner of the east wing,
// a gabled entrance with a pointed door in the angle of the two wings, slate roofs; a tan brick west wing with an iron
// fire stair, and the brick and painted-render backs on Tin Alley.
// Laid out in a local frame: u runs east along the Tin Alley face, v runs south, (0,0) = north-west corner.
import * as THREE from 'three';
import { SURF } from '../kit.js';

const O = [136.79, -259.04], ANG = Math.atan2(7.19, 48.82), C = Math.cos(ANG), S = Math.sin(ANG), ROT = -ANG;
const W = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];

const STONE = 0xa99273, STONE2 = 0x9b8569, TRIM = 0xc9b391, BLUE = 0x56555c, SLATE = 0x4d4a57, SLATE_D = 0x3b3944,
  BRICK = 0xab7f52, TAN = 0xb78a58, CREAM = 0xd9d0ba, FRAME = 0x5a3428, PANE = 0x262d36, IRON = 0x232125, DOORBLUE = 0x2a5ca8;

export default {
  id: 'baldwin-spencer', name: 'Baldwin Spencer Building',
  replaces: ['r17943810', 'w1271079175'],
  terrain({ world }) {
    for (const s of world.steps || []) if (s.id === 726574039) s.mode = 'omit';     // drawn here, up to the real door
    return [];
  },
  build({ kit, ground, b }) {
    const bd = b('r17943810'), Y = bd.y, base = bd.y0 - 0.8;
    const P3 = (u, v, y) => { const [x, z] = W(u, v); return new THREE.Vector3(x, y, z); };
    const box = (u0, u1, v0, v1, y0, y1, col, surf = 0) => {
      const [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2);
      kit.box(x, y0, z, u1 - u0, y1 - y0, v1 - v0, col, { rot: ROT, surf });
    };
    const beam = (a, c, t, col) => kit.beam(P3(...a).toArray(), P3(...c).toArray(), t, col);
    const floor = ground(...W(24, 24)) + 0.85;                        // ground-floor level at the entrance

    /**
     * A wall between two local points (outward to the right of travel, as round the footprint), top at y1, with windows
     * { at: distance along, w, sill, h: heights above `floor`, arch }. Each gets a recess, hood mould and sill.
     */
    const facade = (a, c, y1, color, wins = [], { surf = SURF.stone, hood = TRIM, plinth = true, y0 = base } = {}) => {
      const p0 = W(...a), p1 = W(...c), L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const tu = (c[0] - a[0]) / L, tv = (c[1] - a[1]) / L, nu = tv, nv = -tu;
      const at = (s, out, y) => [a[0] + tu * s + nu * out, a[1] + tv * s + nv * out, y];
      const openings = wins.map((q) => ({ u: q.at - q.w / 2, w: q.w, sill: floor + q.sill - y0, h: q.h, arch: q.arch || 'flat' }));
      kit.wall(p0, p1, y0, y1, color, { openings, depth: 0.32, glass: PANE, trim: hood, surf, mullion: FRAME });
      for (const q of wins) {
        const l = q.at - q.w / 2 - 0.12, r = q.at + q.w / 2 + 0.12, top = floor + q.sill + q.h;
        beam(at(l, 0.05, floor + q.sill - 0.07), at(r, 0.05, floor + q.sill - 0.07), 0.16, hood);
        if (q.arch === 'pointed') {
          const k = top - q.w * 0.75;
          beam(at(l, 0.07, k), at(q.at, 0.07, top + 0.14), 0.15, hood);
          beam(at(q.at, 0.07, top + 0.14), at(r, 0.07, k), 0.15, hood);
        } else if (q.h > 1.5) {
          beam(at(l, 0.07, top + 0.1), at(r, 0.07, top + 0.1), 0.15, hood);
          for (const s of [l, r]) beam(at(s, 0.07, top + 0.1), at(s, 0.07, top - 0.3), 0.12, hood);
        }
      }
      if (plinth) {                                                  // bluestone base standing proud, with a weathering
        const y = floor + 0.65;
        kit.quad(P3(...at(0, 0.14, y0)), P3(...at(L, 0.14, y0)), P3(...at(L, 0.14, y)), P3(...at(0, 0.14, y)), BLUE, SURF.stone, new THREE.Vector3(nu * C - nv * S, 0, nu * S + nv * C));
        beam(at(0, 0.1, y + 0.04), at(L, 0.1, y + 0.04), 0.14, TRIM);
      }
    };
    /** String course, cornice and coped parapet along a stone wall whose top is y1. */
    const mouldings = (a, c, y1) => {
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), nu = (c[1] - a[1]) / L, nv = -(c[0] - a[0]) / L;
      const at = (s, out, y) => [a[0] + ((c[0] - a[0]) * s) / L + nu * out, a[1] + ((c[1] - a[1]) * s) / L + nv * out, y];
      beam(at(0, 0.06, floor + 4.55), at(L, 0.06, floor + 4.55), 0.22, TRIM);
      beam(at(0, 0.1, y1 - 0.75), at(L, 0.1, y1 - 0.75), 0.26, TRIM);
      beam(at(0, 0, y1 + 0.02), at(L, 0, y1 + 0.02), 0.3, TRIM);
    };
    const buttress = (u, v, du, dv, top = floor + 7.2) => {          // two weathered stages against the wall
      for (const [d, y0, y1] of [[0.55, base, floor + 3.6], [0.34, floor + 3.6, top]]) {
        const cu = u + du * d / 2, cv = v + dv * d / 2, w = du ? d : 0.55, h = dv ? d : 0.55;
        box(cu - w / 2, cu + w / 2, cv - h / 2, cv + h / 2, y0, y1, STONE2, SURF.stone);
        box(cu - w / 2 - 0.04, cu + w / 2 + 0.04, cv - h / 2 - 0.04, cv + h / 2 + 0.04, y1, y1 + 0.16, TRIM);
      }
    };
    /** Gable standing on a wall face: centre (u,v), along (tu,tv), half width, from y to y+rise, with coping and finial. */
    const gable = (u, v, tu, tv, hw, y, rise, win = true) => {
      const nu = tv, nv = -tu, at = (s, out, h) => [u + tu * s + nu * out, v + tv * s + nv * out, h];
      const n = new THREE.Vector3(nu * C - nv * S, 0, nu * S + nv * C);
      for (const [out, face] of [[0.06, n], [-0.34, n.clone().negate()]])
        kit.tri(P3(...at(-hw, out, y)), P3(...at(hw, out, y)), P3(...at(0, out, y + rise)), STONE, SURF.stone, face);
      for (const s of [-1, 1]) {
        beam(at(s * (hw + 0.1), -0.1, y - 0.05), at(0, -0.1, y + rise + 0.08), 0.34, TRIM);
        box(...[at(s * hw, -0.1, 0)].flatMap(([pu, pv]) => [pu - 0.28, pu + 0.28, pv - 0.28, pv + 0.28]), y - 0.5, y + 0.45, TRIM, SURF.stone);
      }
      beam(at(0, -0.1, y + rise), at(0, -0.1, y + rise + 0.85), 0.14, TRIM);
      beam(at(-0.22, -0.1, y + rise + 0.55), at(0.22, -0.1, y + rise + 0.55), 0.1, TRIM);
      if (win) {                                                     // little trefoil light
        for (let i = 0; i < 6; i++) {
          const p = (i / 6) * Math.PI * 2, q = ((i + 1) / 6) * Math.PI * 2, r = 0.34, cy = y + rise * 0.36;
          kit.tri(P3(...at(0, 0.09, cy)), P3(...at(Math.cos(p) * r, 0.09, cy + Math.sin(p) * r)), P3(...at(Math.cos(q) * r, 0.09, cy + Math.sin(q) * r)), PANE, SURF.glass, n);
          beam(at(Math.cos(p) * r, 0.1, cy + Math.sin(p) * r), at(Math.cos(q) * r, 0.1, cy + Math.sin(q) * r), 0.09, TRIM);
        }
      }
    };
    const roof = (u0, u1, v0, v1, y, rise, along, { hip = 0, gableColor = STONE, color = SLATE, overhang = 0.15 } = {}) => {
      const [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2);
      kit.roof(x, y, z, along === 'u' ? u1 - u0 : v1 - v0, along === 'u' ? v1 - v0 : u1 - u0, rise, color,
        { rot: along === 'u' ? ROT : ROT - Math.PI / 2, hip, overhang, gableColor });
    };
    const flat = (u0, u1, v0, v1, y, color = 0x77736f) => kit.flat([W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)], y, color);
    const tallWin = (at, w = 1.25) => ({ at, w, sill: 1.15, h: 2.95, arch: 'flat' });
    const upper = (at, w = 0.72) => [-0.55, 0.55].map((d) => ({ at: at + d * (w / 0.72), w, sill: 5.5, h: 2.5, arch: 'pointed' }));
    const single = (at, w = 1.1) => ({ at, w, sill: 5.5, h: 2.5, arch: 'pointed' });
    const E = floor + 9.3;                                           // parapet of the stone ranges

    // ---------------- stone: south face of the north range, with the entrance ----------------
    const DOOR_U = 24.2;
    {
      const a = [28.8, 22.2], c = [9.5, 22.2];                       // travelling west, the face looks south
      const s = (u) => a[0] - u;
      const wins = [];
      for (const u of [11.6, 14.6, 17.6]) wins.push(tallWin(s(u), 1.7), ...upper(s(u), 0.82));
      wins.push({ at: s(DOOR_U), w: 2.3, sill: 0.02, h: 4.0, arch: 'pointed' }, { at: s(DOOR_U), w: 1.7, sill: 5.0, h: 3.0, arch: 'pointed' }, tallWin(s(27.3), 0.9), single(s(27.3), 0.9));
      facade(a, c, E, STONE, wins, { plinth: false });
      // the plinth breaks for the doorway
      for (const [u0, u1] of [[9.5, DOOR_U - 1.45], [DOOR_U + 1.45, 28.8]]) {
        box(u0, u1, 22.2, 22.34, base, floor + 0.65, BLUE, SURF.stone);
        beam([u0, 22.32, floor + 0.69], [u1, 22.32, floor + 0.69], 0.14, TRIM);
      }
      mouldings(a, c, E);
      for (const u of [9.9, 13.1, 16.1, 19.4]) buttress(u, 22.2, 0, 1);
      // entrance bay: jamb buttresses, moulded arch, glazed doors with the blue band, gable above
      for (const d of [-1.95, 1.95]) buttress(DOOR_U + d, 22.2, 0, 1, floor + 9.5);
      for (const [r, out, col, t] of [[1.42, 0.14, TRIM, 0.3], [1.7, 0.08, STONE2, 0.22]]) {
        const sp = floor + 4.0 - 1.84;
        for (const k of [-1, 1]) {
          beam([DOOR_U + k * r, 22.2 + out, floor], [DOOR_U + k * r, 22.2 + out, sp], t, col);
          beam([DOOR_U + k * r, 22.2 + out, sp], [DOOR_U + k * r * 0.55, 22.2 + out, sp + r * 1.12], t, col);
          beam([DOOR_U + k * r * 0.55, 22.2 + out, sp + r * 1.12], [DOOR_U, 22.2 + out, sp + r * 1.5], t, col);
        }
      }
      box(DOOR_U - 1.12, DOOR_U + 1.12, 21.9, 21.98, floor + 2.25, floor + 2.42, IRON);
      box(DOOR_U - 1.08, DOOR_U + 1.08, 21.94, 22.02, floor + 1.02, floor + 1.34, DOORBLUE);
      for (const d of [-1.1, 0, 1.1]) box(DOOR_U + d - 0.05, DOOR_U + d + 0.05, 21.92, 22.0, floor, floor + 2.3, IRON);
      gable(DOOR_U, 22.2, -1, 0, 2.5, E, 3.6);
    }
    // ---------------- stone: the east wing's west front, turret and south front ----------------
    const RET = [[28.8, 22.2], [28.8, 26.3]], JOG = [[28.8, 26.3], [31.7, 26.3]], WEST = [[31.7, 26.3], [31.7, 35.0]];
    facade([28.8, 26.3], [28.8, 22.2], E, STONE, [tallWin(2.1, 1.0), single(2.1, 1.0)]);
    facade([31.7, 26.3], [28.8, 26.3], E, STONE, [tallWin(1.5, 0.9), single(1.5, 0.9)]);
    facade([31.7, 35.0], [31.7, 26.3], E, STONE, [tallWin(2.2), ...upper(2.2), tallWin(5.6), ...upper(5.6)]);
    mouldings([28.8, 26.3], [28.8, 22.2], E); mouldings([31.7, 26.3], [28.8, 26.3], E); mouldings([31.7, 35], [31.7, 26.3], E);
    buttress(31.7, 30.3, -1, 0);
    {
      const a = [47.2, 35.0], c = [31.9, 35.0], wins = [];
      for (const u of [2.4, 7.65, 12.9]) wins.push(tallWin(u, 1.6), ...upper(u, 0.82));
      facade(a, c, E, STONE, wins);
      mouldings(a, c, E);
      for (const u of [32.6, 36.9, 42.2, 46.6]) buttress(u, 35.0, 0, 1);
      gable(39.55, 35.0, -1, 0, 3.0, E, 3.9);
    }
    // round stair turret
    {
      const [x, z] = W(31.1, 33.9), r = 1.75, top = E + 1.5;
      kit.cylinder(x, base, z, r + 0.16, floor + 0.65 - base, BLUE, { seg: 10, surf: SURF.stone, open: true });
      kit.cylinder(x, floor + 0.6, z, r, top - floor - 0.6, STONE, { seg: 10, surf: SURF.stone, open: true });
      for (const [y, t] of [[floor + 0.65, 0.16], [floor + 4.45, 0.22], [E - 0.85, 0.24], [top - 0.3, 0.3]])
        kit.cylinder(x, y, z, r + 0.13, t, TRIM, { seg: 10 });
      kit.cone(x, top, z, r + 0.2, 2.7, STONE2, { seg: 10, surf: SURF.stone });
      kit.cylinder(x, top + 2.5, z, 0.14, 0.6, TRIM, { seg: 6 });
      for (const [a, y] of [[2.6, 2.0], [3.6, 5.6], [4.3, 2.4], [2.2, 7.4], [3.6, 9.6]]) {   // slit lights
        const px = x + Math.sin(a) * (r + 0.01), pz = z - Math.cos(a) * (r + 0.01);
        kit.box(px, floor + y, pz, 0.32, 1.25, 0.1, PANE, { rot: -a, surf: SURF.glass });
        kit.box(px, floor + y + 1.25, pz, 0.52, 0.16, 0.2, TRIM, { rot: -a });
      }
      const [dx, dz] = W(33.1, 35.2);
      kit.cylinder(dx, base, dz, 0.07, E - base - 0.5, 0x5a3a36, { seg: 5 });                  // downpipe
    }
    // inner faces of the stone ranges above the lower roofs behind and beside them
    const inner = (a, c, y0, y1, color = STONE, surf = SURF.stone) => kit.wall(W(...a), W(...c), y0, y1, color, { surf });
    inner([9.5, 10], [28.8, 10], floor + 6.0, E);
    inner([31.7, 8.4], [47.2, 8.4], floor + 6.0, E);
    inner([47.2, 8.4], [47.2, 35.0], floor + 5.0, E);
    inner([31.7, 10], [31.7, 8.4], floor + 6.0, E);
    inner([9.5, 22.2], [9.5, 10], floor + 8.0, E);
    // slate roofs behind the parapets
    flat(9.5, 31.7, 10, 22.2, E - 0.3, SLATE_D);
    flat(28.8, 31.7, 22.2, 26.3, E - 0.3, SLATE_D);
    flat(31.7, 47.2, 8.4, 35, E - 0.3, SLATE_D);
    roof(9.7, 34, 10.3, 21.9, E - 0.3, 4.2, 'u', { gableColor: STONE });
    roof(32.1, 46.8, 8.6, 34.7, E - 0.3, 4.4, 'v');
    // dormer vents on the two big slopes
    for (const v of [13, 17.5, 22, 26.5, 31]) for (const [u, s] of [[35.2, -1], [43.7, 1]]) {
      box(u - 0.35, u + 0.35, v - 0.4, v + 0.4, E + 1.1, E + 2.1, SLATE_D);
      beam([u + s * 0.4, v - 0.45, E + 2.1], [u + s * 0.4, v, E + 2.55], 0.14, TRIM);
      beam([u + s * 0.4, v, E + 2.55], [u + s * 0.4, v + 0.45, E + 2.1], 0.14, TRIM);
    }
    for (const u of [13, 17, 21]) box(u - 0.35, u + 0.35, 19.0, 19.7, E + 0.6, E + 1.6, SLATE_D);
    for (const [u, v] of [[20, 16], [39.5, 9.6], [30, 16]]) {        // chimneys
      box(u - 0.55, u + 0.55, v - 0.45, v + 0.45, E, E + 5.2, BRICK, SURF.brick);
      box(u - 0.65, u + 0.65, v - 0.55, v + 0.55, E + 5.2, E + 5.45, TRIM);
    }

    // ---------------- east side: low stone lean-to under a pale roof, and the small square annex ----------------
    const EL = floor + 5.6;
    const eastWins = (L) => { const out = []; for (let s = 2; s < L - 1; s += 3.3) out.push(tallWin(s, 1.2)); return out; };
    facade([52.2, 35.0], [47.2, 35.0], EL, STONE, [tallWin(2.5, 1.6)]);
    facade([52.2, 34.1], [52.2, 35.0], EL, STONE);
    facade([55.0, 34.1], [52.2, 34.1], EL, STONE, [tallWin(1.4, 0.9)]);
    facade([55.0, 29.8], [55.0, 34.1], EL, STONE, [tallWin(2.15)]);
    facade([51.9, 29.8], [55.0, 29.8], EL, STONE);
    facade([51.9, 8.4], [51.9, 29.8], EL, STONE, eastWins(21.4));
    roof(50.0, 55.2, 29.6, 34.3, EL, 1.6, 'u', { hip: 2.3, color: 0x8f9791 });
    flat(47.2, 52.2, 29.6, 35, EL - 0.05);
    kit.quad(P3(47.2, 8.4, EL + 1.3), P3(52.1, 8.4, EL), P3(52.1, 29.8, EL), P3(47.2, 29.8, EL + 1.3), 0xd5cfc0);
    for (const v of [8.4, 29.8]) kit.tri(P3(47.2, v, EL), P3(52.1, v, EL), P3(47.2, v, EL + 1.3), STONE, SURF.stone);

    // ---------------- west wing: tan brick, three storeys ----------------
    const WW = floor + 9.0;
    const brickWins = (L, step = 2.9, w = 1.25) => {
      const n = Math.max(1, Math.floor((L - 0.6) / step)), m = (L - n * step) / 2, out = [];
      for (let i = 0; i < n; i++) for (const sill of [0.7, 3.8, 6.6]) out.push({ at: m + step * (i + 0.5), w, sill, h: 1.7 });
      return out;
    };
    const brick = { surf: SURF.brick, hood: 0x8a5f42, plinth: false };
    facade([0, 36.0], [0, 0], WW, BRICK, brickWins(36, 3.3), brick);
    facade([9.4, 36.0], [0, 36.0], WW, BRICK, brickWins(9.4, 2.9, 0.9), brick);
    facade([11.7, 35.4], [9.4, 36.0], WW, BRICK, [], brick);
    facade([11.7, 31.3], [11.7, 35.4], WW, BRICK, [], brick);
    facade([9.5, 31.3], [11.7, 31.3], WW, BRICK, [], brick);
    facade([9.5, 22.2], [9.5, 31.3], WW, BRICK, brickWins(9.1, 3.0, 1.1), brick);
    inner([9.5, 0], [9.5, 22.2], floor + 6.0, WW, BRICK, SURF.brick);
    flat(0, 9.5, 0, 31.3, WW - 0.25); flat(0, 11.7, 31.3, 36, WW - 0.25);
    for (const [a, c] of [[[0, 0], [0, 36]], [[0, 36], [9.4, 36]], [[9.5, 31.3], [9.5, 0]], [[9.5, 0], [0, 0]]])
      beam([a[0], a[1], WW + 0.06], [c[0], c[1], WW + 0.06], 0.3, 0x8a5f42);
    roof(0.8, 8.8, 1, 30, WW - 0.25, 1.5, 'v', { hip: 4, color: 0x6c6a72 });

    // black iron fire stair on the wing's courtyard face
    {
      const u0 = 9.62, u1 = 10.8, levels = [floor + 6.2, floor + 3.1, ground(...W(10.2, 29.8))], ends = [23.4, 29.4];
      for (let k = 0; k < 2; k++) {
        const hi = levels[k], lo = levels[k + 1], v0 = ends[k % 2], v1 = ends[(k + 1) % 2], dir = Math.sign(v1 - v0);
        box(u0, u1 + 0.1, v0 - 0.55, v0 + 0.55, hi - 0.08, hi, IRON);
        for (const u of [u0 + 0.05, u1]) {
          beam([u, v0 + dir * 0.5, hi], [u, v1 - dir * 0.5, lo], 0.12, IRON);
          beam([u, v0 + dir * 0.5, hi + 1], [u, v1 - dir * 0.5, lo + 1], 0.06, IRON);
        }
        for (let i = 0; i < 13; i++) {
          const t = (i + 0.5) / 13, v = v0 + dir * 0.5 + (v1 - v0 - dir) * t;
          box(u0, u1, v - 0.14, v + 0.14, hi + (lo - hi) * t - 0.04, hi + (lo - hi) * t, 0x3b383c);
          if (i % 3 === 1) beam([u1, v, hi + (lo - hi) * t], [u1, v, hi + (lo - hi) * t + 1], 0.05, IRON);
        }
      }
      for (const v of [23, 29.8]) beam([u1, v, ground(...W(u1, v)) - 0.1], [u1, v, floor + 7.2], 0.1, IRON);
    }

    // ---------------- Tin Alley: tan brick with arched ground-floor windows, then painted brick ----------------
    const N = floor + 6.2, NL = floor + 3.6;
    {
      const wins = [];
      for (const s of [2.2, 5.8, 9.4]) wins.push({ at: s, w: 2.6, sill: -0.2, h: 2.4, arch: 'tudor' });
      for (const s of [2.4, 4.8, 8, 10.6]) wins.push({ at: s, w: 0.85, sill: 3.1, h: 2.1 });
      // travelling east, the face looks north
      facade([9.5, 0], [21, 0], N + 0.5, TAN, wins, { surf: SURF.brick, hood: FRAME, plinth: false });
      facade([0, 0], [9.5, 0], WW, BRICK, brickWins(9.5, 2.9, 1.0), brick);
      const cream = { surf: SURF.plain, hood: 0xb9ae96, plinth: false };
      const cw = [];
      for (let s = 2.2; s < 15; s += 3.1) cw.push({ at: s, w: 1.1, sill: -0.2, h: 2.2 }, { at: s, w: 1.1, sill: 3.2, h: 2.1 });
      facade([21, 0], [37, 0], N, CREAM, cw, cream);
      const lw = [];
      for (let s = 2; s < 11; s += 2.4) lw.push({ at: s, w: 1.0, sill: 0.2, h: 2.2 });
      facade([37, 0], [49.3, 0], NL, CREAM, lw, cream);
      facade([49.3, 0], [49.3, 8.4], NL, CREAM, [{ at: 4.2, w: 1.0, sill: 0.2, h: 2.2 }], cream);
      facade([49.3, 8.4], [51.9, 8.4], NL, CREAM, [], cream);
      inner([37, 0], [37, 8.4], floor + 3.4, N, CREAM, SURF.plain);
      flat(9.5, 21, 0, 10, N - 0.05); flat(21, 37, 0, 10, N - 0.05); flat(37, 47.2, 8, 8.4, N - 0.05);
      roof(21.1, 36.8, 0.2, 9.8, N, 2.2, 'u', { hip: 3, gableColor: CREAM });
      roof(37.2, 49.2, 0.2, 8.2, NL, 2.0, 'u', { hip: 4 });
      flat(37, 52, 0, 8.4, NL - 0.05);
      inner([37, 8.4], [47.2, 8.4], floor + 3.4, floor + 6.0);
    }

    // ---------------- entrance steps and the area railing along the east wing ----------------
    const foot = ground(...W(DOOR_U, 24.6)), n = Math.max(4, Math.round((floor - foot) / 0.16)), rise = (floor - foot) / n;
    for (let i = 0; i < n; i++) {
      const top = floor - rise * i, spread = 1.55 + i * 0.07;
      box(DOOR_U - spread, DOOR_U + spread, 22.2 + (i ? 0.55 + (i - 1) * 0.3 : 0), 22.75 + i * 0.3, base, top, i % 2 ? 0x57565d : 0x62616a, SURF.stone);
    }
    for (const d of [-1.45, 1.45]) {
      beam([DOOR_U + d, 22.4, floor + 0.95], [DOOR_U + d, 22.75 + n * 0.3, foot + 0.95], 0.06, IRON);
      for (const [v, y] of [[22.5, floor], [22.75 + n * 0.3 - 0.1, foot]]) beam([DOOR_U + d, v, y - 0.2], [DOOR_U + d, v, y + 0.95], 0.06, IRON);
    }
    const rail = [[27.4, 24.0], [27.4, 27.2], [30.2, 27.2], [30.2, 32.2]];
    for (let i = 1; i < rail.length; i++) {
      const a = rail[i - 1], c = rail[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]), k = Math.round(L / 0.22);
      for (const h of [0.95, 0.18]) beam([...a, ground(...W(...a)) + h], [...c, ground(...W(...c)) + h], 0.05, IRON);
      for (let j = 0; j <= k; j++) {
        const u = a[0] + ((c[0] - a[0]) * j) / k, v = a[1] + ((c[1] - a[1]) * j) / k, y = ground(...W(u, v));
        beam([u, v, y - 0.05], [u, v, y + 1.05], j % 8 ? 0.028 : 0.07, IRON);
      }
    }
    // blue door plate on the south front, and the two wall signs
    box(36.6, 37.3, 35.62, 35.68, floor + 0.7, floor + 1.9, 0x24409a);
    box(36.65, 37.25, 35.66, 35.7, floor + 1.55, floor + 1.75, 0xe8e6e0);

    const ring = (pts) => pts.map((p) => W(...p));
    const [tx, tz] = W(31.1, 33.9);
    return {
      colliders: [
        bd.r,
        Array.from({ length: 8 }, (_, i) => [tx + Math.cos(i * Math.PI / 4) * 1.95, tz + Math.sin(i * Math.PI / 4) * 1.95]),
        ring([[DOOR_U - 1.8, 22.0], [DOOR_U + 1.8, 22.0], [DOOR_U + 1.8, 22.8 + n * 0.3], [DOOR_U - 1.8, 22.8 + n * 0.3]]),
        ring([[9.4, 22.8], [11, 22.8], [11, 30], [9.4, 30]]),
        ring([[27.3, 23.9], [30.4, 27.1], [30.4, 32.3], [28.6, 27.3], [27.3, 27.3]]),
      ],
      clear: [bd.r, ring([[19, 22], [31.5, 22], [31.5, 37], [19, 37]])],
    };
  },
};
