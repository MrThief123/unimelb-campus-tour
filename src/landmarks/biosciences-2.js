// BioSciences 2 (Building 122), the 1920s Botany School: two storeys of red brick under Boston ivy, stone-framed
// multi-pane windows, gabled wing ends with a great arched window each, a stone Tudor doorway on the east forecourt,
// terracotta hips behind a coped parapet, a later brick lab block on the north with a glasshouse, and the west court
// with its broad flagstone steps. Seen in 2013 photospheres on Google Maps; plan from OpenStreetMap and aerial view.
import * as THREE from 'three';
import { SURF } from '../kit.js';
import { PALETTE as P } from '../palette.js';
import { flight } from '../levels.js';

const BRICK = 0x974a35, BRICK2 = 0x8a4533, STONE = 0xcbb996, STONE2 = 0xb3a283, FRAME = 0xe6e1d3, PANE = 0x6d737a;
const TILE = 0xa2513a, PIPE = 0x8c3428, BASALT = 0x5f5a57, FLAG = 0xa89c8a, MULCH = 0x6a4736, METAL = 0xb9bbb8, TEAL = 0x3f8078;
const IVY = [0x9e2f24, 0xb4472a, 0x7d2a22, 0xc2682c, 0x8a3a26];
const FL = 2.45;                        // ground-floor level (the east forecourt)
const TOP = FL + 8.7;                   // parapet coping of the old building
const DOOR_Z = -207;
// the west court: steps rise eastward from the garden path to a lawn terrace
const TERRACE = 1.35, COURT = [[-53.8, -240.5], [-43.5, -238.9], [-44.8, -229.6], [-53.8, -231.0]];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

export default {
  id: 'biosciences-2', name: 'BioSciences 2 (Building 122)',
  replaces: ['w22881708'],

  terrain({ ground }) {
    return [
      { ring: COURT, y: TERRACE },
      flight([-56.6, -235.9], [-53.6, -235.9], 9.6, ground(-56.6, -235.9), TERRACE),
    ];
  },

  build({ kit, world, ground, b }) {
    const bd = b('w22881708'), r = bd.r, base = bd.y0 - 1.2;
    let seed = 1929;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const colliders = [r];

    /** Coordinates on a facade: u along p0->p1, y absolute, o metres outward. */
    const face = (i) => {
      const p0 = r[i], p1 = r[(i + 1) % r.length], dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz);
      const ux = dx / L, uz = dz / L, n = V(uz, 0, -ux), rot = Math.atan2(-uz, ux);
      const at = (u, y, o = 0) => V(p0[0] + ux * u + n.x * o, y, p0[1] + uz * u + n.z * o);
      const rect = (u0, u1, y0, y1, o, color, surf = 0) =>
        kit.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), color, surf, n);
      /** A block standing proud of the wall, from o0 to o1. */
      const slab = (u0, u1, y0, y1, o0, o1, color, surf = 0) => {
        const c = at((u0 + u1) / 2, (y0 + y1) / 2, (o0 + o1) / 2);
        kit.box(c.x, y0, c.z, u1 - u0, y1 - y0, o1 - o0, color, { rot, surf });
      };
      /** A sill or lintel: its face and the one weathered or shadowed side that shows. */
      const ledge = (u0, u1, y0, y1, o, color, top) => {
        rect(u0, u1, y0, y1, o, color);
        const y = top ? y1 : y0;
        kit.quad(at(u0, y, 0), at(u1, y, 0), at(u1, y, o), at(u0, y, o), color, 0, V(0, top ? 1 : -1, 0));
      };
      return { p0, p1, L, n, at, rect, slab, ledge, rot, gy: (u, o = 0.4) => { const q = at(u, 0, o); return ground(q.x, q.z); } };
    };

    /** White glazing bars and a stone surround around an opening cut by kit.wall (depth 0.22). */
    const dress = (f, u, w, y, h, { cols = 3, rows = 3, arched = false, surround = true } = {}) => {
      for (let k = 1; k < cols; k++) {
        const x = u + (w * k) / cols, t = k % 2 === 0 && cols > 3 ? 0.06 : 0.03;
        f.rect(x - t, x + t, y, y + h * (arched ? 0.82 : 1), -0.18, FRAME);
      }
      for (let k = 1; k < rows; k++) f.rect(u, u + w, y + (h * k) / rows - 0.025, y + (h * k) / rows + 0.025, -0.17, FRAME);
      f.rect(u, u + 0.07, y, y + h * (arched ? 0.7 : 1), -0.16, FRAME);
      f.rect(u + w - 0.07, u + w, y, y + h * (arched ? 0.7 : 1), -0.16, FRAME);
      if (!surround) return;
      f.ledge(u - 0.2, u + w + 0.2, y - 0.18, y, 0.13, STONE, true);                                  // sill
      if (arched) return;
      f.ledge(u - 0.2, u + w + 0.2, y + h, y + h + 0.26, 0.09, STONE, false);                         // lintel
      for (let q = 0, yy = y; yy < y + h - 0.1; q++, yy += 0.5) {                                // toothed jambs
        const ww = q % 2 ? 0.14 : 0.28;
        f.rect(u - ww, u, yy, Math.min(y + h, yy + 0.5), 0.035, STONE);
        f.rect(u + w, u + w + ww, yy, Math.min(y + h, yy + 0.5), 0.035, STONE);
      }
    };

    const coping = (f, u0, u1, y = TOP, c = STONE) => f.slab(u0, u1, y - 0.22, y, -0.35, 0.12, c);

    /** Ivy: clumps of leaf cards on a facade, kept off the openings. */
    const ivy = (f, holes, clumps, yTop = TOP - 0.5) => {
      for (let c = 0; c < clumps; c++) {
        const cu = rnd() * f.L, cy = FL - 0.8 + Math.pow(rnd(), 1.4) * (yTop - FL), rad = 0.5 + rnd() * 1.1;
        const col = IVY[Math.floor(rnd() * IVY.length)];
        for (let k = 0; k < 16 * rad; k++) {
          const u = cu + (rnd() - 0.5) * rad * 2, y = cy + (rnd() - 0.5) * rad * 2.6, s = 0.09 + rnd() * 0.1;
          if (u < 0.15 || u > f.L - 0.15 || y > yTop || y < f.gy(u) + 0.1) continue;
          if (holes.some(([a, bb, y0, y1]) => u + s > a - 0.3 && u - s < bb + 0.3 && y + s > y0 - 0.25 && y - s < y1 + 0.3)) continue;
          const o = 0.02 + rnd() * 0.05;
          kit.quad(f.at(u - s, y, o), f.at(u, y - s, o + 0.02), f.at(u + s, y, o), f.at(u, y + s, o + 0.02), col, 0, f.n);
        }
      }
    };

    const downpipe = (f, u) => {
      f.slab(u - 0.06, u + 0.06, f.gy(u) - 0.1, TOP - 0.7, 0.02, 0.15, PIPE);
      f.slab(u - 0.18, u + 0.18, TOP - 0.95, TOP - 0.6, 0.02, 0.24, PIPE);
    };

    // ---------- the 1920s ranges: every edge gets two floors of stone windows ----------
    const NORTH = new Set([0, 1, 2, 3, 4, 37]), GLASSHOUSE = new Set([32, 33, 34, 35, 36]);
    const GABLES = new Set([10, 18]), ENTRY = 14, IVIED = new Set([6, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21, 26, 29]);

    for (let i = 0; i < r.length; i++) {
      if (NORTH.has(i) || GLASSHOUSE.has(i)) continue;
      const f = face(i), holes = [], dressing = [];
      const add = (u, w, y, h, o = {}) => { holes.push([u, u + w, y, y + h]); dressing.push([u, w, y, h, o]); };
      const openings = [];
      if (GABLES.has(i)) {
        add(f.L / 2 - 2.1, 4.2, FL + 0.8, 2.6, { cols: 4, rows: 3 });
        add(f.L / 2 - 1.9, 3.8, FL + 4.9, 3.1, { cols: 4, rows: 4, arched: true });
      } else if (i === ENTRY) {
        // the doorway sits at z = DOOR_Z; paired windows either side and above
        const uDoor = (DOOR_Z - f.p0[1]) / (f.p1[1] - f.p0[1]) * f.L;
        openings.push({ u: uDoor - 0.95, w: 1.9, sill: FL - base, h: 3.0, arch: 'tudor' });
        holes.push([uDoor - 1.9, uDoor + 1.9, FL, FL + 4.4]);
        for (const [du, w] of [[-6.6, 2.2], [-3.8, 1.5], [2.3, 1.5], [4.4, 2.2]]) {
          const u = uDoor + du; if (u < 0.3 || u + w > f.L - 0.3) continue;
          add(u, w, FL + 0.9, 2.4, { cols: w > 2 ? 4 : 3, rows: 4 });
          add(u, w, FL + 5.0, 2.2, { cols: w > 2 ? 4 : 3, rows: 3 });
        }
        for (const du of [-1.45, 0.25]) add(uDoor + du, 1.2, FL + 5.0, 2.2, { cols: 2, rows: 3 });
      } else if (f.L >= 2.6) {
        const nb = Math.max(1, Math.floor((f.L - 0.8) / 2.7)), bay = f.L / nb;
        const w = Math.min(1.5, bay - 1.1);
        for (let k = 0; k < nb; k++) {
          const u = bay * (k + 0.5) - w / 2;
          add(u, w, FL + 0.95, 2.35, { cols: 2, rows: 4 });
          add(u, w, FL + 5.0, 2.3, { cols: 2, rows: 4 });
          // half-height basement lights where the ground falls away
          if (f.gy(u + w / 2) < FL - 1.7) add(u, w, FL - 1.3, 0.8, { cols: 3, rows: 1 });
        }
      }
      for (const [u, w, y, h, o] of dressing) openings.push({ u, w, sill: y - base, h, arch: o.arched ? 'tudor' : 'flat' });
      kit.wall(f.p0, f.p1, base, TOP - 0.2, BRICK, { openings, depth: 0.22, glass: PANE, trim: STONE2, surf: SURF.brick });
      for (const [u, w, y, h, o] of dressing) dress(f, u, w, y, h, o);
      coping(f, 0, f.L);
      if (f.L > 3) f.slab(0, f.L, TOP - 1.05, TOP - 0.9, -0.02, 0.07, STONE);
      // stone base course following the ground
      for (let u = 0, k = Math.max(1, Math.ceil(f.L / 3)), q = 0; q < k; q++) {
        const a = (f.L * q) / k, bb = (f.L * (q + 1)) / k;
        const top = (u) => Math.min(f.gy(u) + 0.55, FL + 0.6);
        if (i !== ENTRY) kit.quad(f.at(a, base, 0.04), f.at(bb, base, 0.04), f.at(bb, top(bb), 0.04), f.at(a, top(a), 0.04), STONE2, SURF.stone, f.n);
      }
      if (IVIED.has(i)) ivy(f, holes, Math.round(f.L * (GABLES.has(i) ? 1.0 : 0.6)));
      if (f.L > 7 && i !== ENTRY) downpipe(f, i % 2 ? 0.45 : f.L - 0.45);

      if (GABLES.has(i)) {
        // coped gable with a small louvred vent, carved stone panels and a stone frame to the great window
        const m = f.L / 2, peak = TOP + 2.3, eave = TOP - 0.2;
        const shape = [[0, eave], [f.L, eave], [f.L, TOP + 0.35], [f.L - 0.9, TOP + 0.35], [m + 0.45, peak], [m - 0.45, peak], [0.9, TOP + 0.35], [0, TOP + 0.35]];
        for (const [o, n] of [[0, f.n], [-0.35, f.n.clone().negate()]]) {
          const pts = shape.map(([u, y]) => new THREE.Vector2(u, y));
          for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) {
            const [a, bb, c] = t.map((k) => f.at(shape[k][0], shape[k][1], o));
            kit.tri(a, bb, c, BRICK, SURF.brick, n);
          }
        }
        for (let k = 2; k < shape.length; k++) {
          const a = shape[k], c = shape[(k + 1) % shape.length];
          const p = f.at(a[0], a[1] + 0.06, -0.14), q = f.at(c[0], c[1] + 0.06, -0.14);
          kit.beam([p.x, p.y, p.z], [q.x, q.y, q.z], 0.3, STONE);
        }
        f.slab(m - 0.4, m + 0.4, TOP + 0.3, TOP + 1.35, -0.02, 0.06, STONE);
        for (let k = 0; k < 4; k++) f.rect(m - 0.25, m + 0.25, TOP + 0.45 + k * 0.2, TOP + 0.55 + k * 0.2, 0.075, 0x4a423c);
        // great window: stone mullions, hood mould and spandrel panels
        f.slab(m - 2.15, m + 2.15, FL + 3.45, FL + 4.9, -0.02, 0.08, STONE);
        for (let k = 0; k < 4; k++) {
          const u = m - 1.9 + k * 0.97;
          f.rect(u + 0.12, u + 0.77, FL + 3.65, FL + 4.6, 0.09, STONE2);
          f.rect(u + 0.35, u + 0.54, FL + 3.9, FL + 4.4, 0.105, STONE);
        }
        for (const u of [m - 0.95, m, m + 0.95]) f.rect(u - 0.07, u + 0.07, FL + 4.9, FL + 7.3, -0.14, STONE);
        f.rect(m - 1.9, m + 1.9, FL + 6.35, FL + 6.5, -0.13, STONE);
        for (const s of [-1, 1]) f.slab(m + s * 2.03 - 0.13, m + s * 2.03 + 0.13, FL + 4.9, FL + 7.0, -0.02, 0.1, STONE);
        const hood = [[-2.15, 6.9], [-1.7, 7.7], [-0.8, 8.15], [0.8, 8.15], [1.7, 7.7], [2.15, 6.9]];
        for (let k = 0; k + 1 < hood.length; k++) {
          const p = f.at(m + hood[k][0], FL + hood[k][1], 0.05), q = f.at(m + hood[k + 1][0], FL + hood[k + 1][1], 0.05);
          kit.beam([p.x, p.y, p.z], [q.x, q.y, q.z], 0.24, STONE);
        }
      }

      if (i === ENTRY) {
        const u = (DOOR_Z - f.p0[1]) / (f.p1[1] - f.p0[1]) * f.L;
        // stone doorcase: jambs, spandrels round the Tudor arch, shields, cornice and stepped head
        for (const s of [-1, 1]) {
          f.slab(u + s * 1.28 - 0.33, u + s * 1.28 + 0.33, FL - 0.4, FL + 3.55, -0.05, 0.3, STONE, SURF.stone);
          f.slab(u + s * 1.75 - 0.16, u + s * 1.75 + 0.16, FL - 0.4, FL + 3.9, -0.02, 0.18, STONE2);
          const tri = [f.at(u + s * 0.95, FL + 2.3, 0.29), f.at(u + s * 0.95, FL + 3.05, 0.29), f.at(u + s * 0.15, FL + 3.05, 0.29)];
          kit.tri(...tri, STONE, SURF.stone, f.n);
          f.rect(u + s * 0.85 - 0.2, u + s * 0.85 + 0.2, FL + 3.65, FL + 4.15, 0.34, STONE2);    // shields
          const lamp = f.at(u + s * 1.75, FL + 2.3, 0.32); kit.box(lamp.x, lamp.y, lamp.z, 0.2, 0.3, 0.2, 0xf2dfae, { surf: SURF.lamp });
        }
        f.slab(u - 1.62, u + 1.62, FL + 3.02, FL + 4.3, -0.05, 0.3, STONE, SURF.stone);
        f.slab(u - 1.95, u + 1.95, FL + 4.3, FL + 4.55, -0.05, 0.42, STONE);
        f.slab(u - 1.0, u + 1.0, FL + 4.55, FL + 4.85, -0.02, 0.24, STONE2);
        // glazed timber doors, deep in the arch
        for (const s of [-1, 1]) f.rect(u + s * 0.45 - 0.3, u + s * 0.45 + 0.3, FL + 0.9, FL + 2.2, -0.2, 0x3d2f2b, SURF.glass);
        f.rect(u - 0.95, u + 0.95, FL, FL + 0.12, -0.18, 0x6b442b);
        f.rect(u - 0.06, u + 0.06, FL, FL + 2.9, -0.19, 0x7a3426);
        f.slab(u - 1.6, u + 1.6, f.gy(u, 0.6) - 0.3, FL, 0, 0.75, FLAG, SURF.stone);              // threshold step
        // stepped parapet over the centre
        for (const [w, y0, y1] of [[6.4, TOP - 0.2, TOP + 0.45], [2.6, TOP + 0.45, TOP + 1.05]]) {
          f.slab(u - w / 2, u + w / 2, y0, y1, -0.35, 0.03, BRICK, SURF.brick);
          f.slab(u - w / 2 - 0.1, u + w / 2 + 0.1, y1, y1 + 0.18, -0.4, 0.12, STONE);
        }
        f.slab(u - 0.5, u + 0.5, TOP - 0.05, TOP + 0.8, 0.0, 0.08, STONE);
        for (let k = 0.6; k < f.L - 0.6; k += 2.4) if (Math.abs(k - u) > 3.8) {
          f.slab(k - 0.35, k + 0.35, TOP, TOP + 0.45, -0.35, 0.03, BRICK, SURF.brick);
          f.slab(k - 0.42, k + 0.42, TOP + 0.45, TOP + 0.6, -0.4, 0.1, STONE);
        }
      }
    }

    // ---------- the north lab block: brick below, a white-framed glazed laboratory floor, plant on a flat roof ----------
    const NTOP = TOP - 0.5;
    for (const i of NORTH) {
      const f = face(i), openings = [], marks = [];
      const nb = f.L > 3 ? Math.max(1, Math.floor((f.L - 0.6) / 2.6)) : 0, bay = nb && f.L / nb;
      for (let k = 0; k < nb; k++) {
        const u = bay * (k + 0.5) - 0.65;
        for (const y of [FL - 1.7, FL + 1.3]) if (y > f.gy(u + 0.65) + 0.5) { openings.push({ u, w: 1.3, sill: y - base, h: 1.8 }); marks.push([u, 1.3, y, 1.8]); }
      }
      if (f.L > 2.6) { openings.push({ u: 0.4, w: f.L - 0.8, sill: FL + 4.9 - base, h: 2.1 }); marks.push([0.4, f.L - 0.8, FL + 4.9, 2.1]); }
      kit.wall(f.p0, f.p1, base, NTOP, BRICK2, { openings, depth: 0.16, glass: PANE, trim: FRAME, surf: SURF.brick });
      for (const [u, w, y, h] of marks) {
        const cols = Math.max(2, Math.round(w / 0.75));
        for (let k = 1; k < cols; k++) f.rect(u + (w * k) / cols - 0.03, u + (w * k) / cols + 0.03, y, y + h, -0.12, FRAME);
        f.rect(u, u + w, y + h * 0.66, y + h * 0.66 + 0.06, -0.11, FRAME);
        f.ledge(u - 0.1, u + w + 0.1, y - 0.14, y, 0.1, STONE2, true);
      }
      f.slab(0, f.L, FL + 4.3, FL + 4.75, -0.02, 0.06, STONE);
      f.slab(0, f.L, NTOP - 0.15, NTOP + 0.05, -0.3, 0.08, STONE2);
      if (f.L > 6) downpipe(f, f.L - 0.4);
    }

    // ---------- the glasshouse on the north-west: brick dwarf wall, white lights, teal roof ----------
    for (const i of GLASSHOUSE) {
      const f = face(i), eave = FL + 4.0;
      const openings = f.L > 1.4 ? [{ u: 0.25, w: f.L - 0.5, sill: FL + 1.1 - base, h: 2.6 }] : [];
      kit.wall(f.p0, f.p1, base, eave, BRICK2, { openings, depth: 0.1, glass: 0x7d9a9a, trim: FRAME, surf: SURF.brick });
      if (openings.length) for (let u = 0.25; u <= f.L - 0.2; u += (f.L - 0.5) / Math.max(1, Math.round((f.L - 0.5) / 0.8))) f.rect(u - 0.035, u + 0.035, FL + 1.1, FL + 3.7, -0.06, FRAME);
      f.slab(0, f.L, eave - 0.1, eave + 0.08, -0.2, 0.08, FRAME);
    }
    kit.roof(-63.7, FL + 4.0, -247.2, 6.9, 5.2, 1.5, TEAL, { rot: 0.16, overhang: 0.15, gableColor: FRAME, gableSurf: 0, surf: SURF.plain });

    // ---------- roofs ----------
    const outer = r.filter((_, i) => i < 33 || i > 35);                 // without the glasshouse bay
    kit.flat(outer, TOP - 0.85, 0x6c665f);
    const hip = (cx, cz, len, wid, rot = 0, rise = 2.2) => kit.roof(cx, TOP - 0.75, cz, len, wid, rise, TILE, { rot, hip: wid / 2, overhang: 0.1 });
    const S = 0.147;                                                     // the ranges sit ~8 degrees off the grid
    hip(-51.7, -193.9, 27, 9.6, S);                                      // south range
    hip(-47.2, -212.5, 29, 11.5, S + Math.PI / 2, 2.6);                  // spine behind the entrance
    hip(-39.5, -224.9, 13, 5.6, S, 1.4);                                 // north wing
    hip(-41.5, -243, 12, 7, S + Math.PI / 2, 1.6);                       // north-east range
    // turret on the spine
    const tx = -44.5, tz = DOOR_Z;
    kit.box(tx, TOP, tz, 1.3, 2.0, 1.3, STONE, { rot: S });
    kit.box(tx, TOP + 2.0, tz, 0.95, 0.8, 0.95, 0x4c4642, { rot: S });
    kit.cone(tx, TOP + 2.8, tz, 0.95, 1.7, 0x56646a, { seg: 8 });
    kit.cylinder(tx, TOP + 4.4, tz, 0.04, 0.8, P.iron, { seg: 4 });
    // chimneys
    for (const [x, z] of [[-55, -195], [-47, -221], [-43, -241]]) {
      kit.box(x, TOP - 0.8, z, 1.5, 2.9, 0.8, BRICK, { rot: S, surf: SURF.brick });
      kit.box(x, TOP + 2.1, z, 1.7, 0.2, 1.0, STONE2, { rot: S });
      for (const d of [-0.4, 0.4]) kit.cylinder(x + d, TOP + 2.3, z, 0.17, 0.5, TILE, { seg: 6 });
    }
    // rooftop plant and fume flues on the lab block and the south range
    for (let k = 0; k < 9; k++) {
      const x = -55 + (k % 5) * 3.4 + rnd(), z = -262 + Math.floor(k / 5) * 8 + rnd() * 2;
      if (x > -51 && x < -41 && z < -250) kit.box(x, TOP - 0.85, z, 1.6, 0.9 + rnd() * 0.7, 1.4, METAL, { rot: S });
    }
    for (const [x, z] of [[-55, -247], [-52.5, -247.4], [-50, -247], [-47, -259]]) {
      kit.cylinder(x, TOP - 0.85, z, 0.18, 3.0 + rnd(), METAL, { seg: 6 });
      kit.cylinder(x, TOP + 2.1, z, 0.21, 0.35, PIPE, { seg: 6 });
    }

    // ---------- east forecourt: lawn, mulched beds, the path to the door ----------
    const lawns = [
      [[-39.7, -220.9], [-31.9, -219.9], [-26, -219], [-27.5, -211], [-29, -201], [-29.5, -193.5], [-36, -192.6], [-43.5, -193.8], [-42.6, -199.6], [-39.9, -199.3], [-37.7, -215], [-40.6, -215.4]],
      [[-31, -228.2], [-23.5, -229.5], [-25.5, -220], [-31.6, -220.4]],
    ];
    const beds = [
      [[-39.6, -220.8], [-33, -220], [-32.6, -214], [-34.5, -209.5], [-37.8, -209], [-37.7, -215], [-40.4, -215.4]],
      [[-38, -205.2], [-34.5, -205], [-32.4, -200], [-32.6, -193.5], [-36, -192.8], [-43.3, -194], [-42.6, -199.5], [-39.8, -199.4]],
      [[-35.6, -192.6], [-31.6, -192.2], [-32, -184.8], [-36.8, -185.2]],
    ];
    const path = [[-38.4, -208.3], [-33, -208.6], [-29, -210], [-25.5, -213.5], [-22.5, -219], [-20.5, -216], [-23.5, -210], [-28, -206.5], [-33, -205.7], [-38.3, -205.7]];
    for (const q of lawns) world.areas.push({ k: 'grass', r: q });
    for (const q of beds) world.areas.push({ k: 'garden', r: q });
    world.areas.push({ k: 'paving', r: path });

    // ---------- planting ----------
    const tuft = (x, z, h, spread, color, n = 7) => {
      const g = ground(x, z);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rnd(), c = Math.cos(a), s = Math.sin(a), e = spread * (0.6 + rnd() * 0.6);
        kit.tri(V(x - s * 0.06, g, z + c * 0.06), V(x + s * 0.06, g, z - c * 0.06), V(x + c * e, g + h * (0.6 + rnd() * 0.6), z + s * e), color, 0, UP);
      }
    };
    const blob = (x, y, z, rad, color, sq = 0.75, Shape = THREE.IcosahedronGeometry) => {
      const g = new Shape(rad, 0);
      kit.add(g, color, 0, new THREE.Matrix4().makeRotationY(rnd() * 6).scale(V(1, sq, 1)).setPosition(x, y, z));
      g.dispose();
    };
    const shrub = (x, z, rad, color) => blob(x, ground(x, z) + rad * 0.45, z, rad, color);
    const rock = (x, z, rad) => blob(x, ground(x, z) + rad * 0.15, z, rad, 0x8d857c, 0.55);
    /** Slender pale-barked tree, thinly in yellow leaf (the birches and dawn redwoods of the forecourt). */
    const birch = (x, z, h, leaf) => {
      const g = ground(x, z);
      kit.cylinder(x, g - 0.1, z, 0.17, h * 0.8, 0xcfc6b6, { seg: 6, rTop: 0.06 });
      for (let k = 0; k < 26; k++) {
        const t = 0.4 + (k / 26) * 0.62, a = k * 2.4, d = (1.6 - t * 1.2) * (0.4 + rnd() * 0.7), y = g + h * t;
        const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
        blob(px, y, pz, 0.24 + rnd() * 0.3, leaf[k % leaf.length], 0.9, THREE.OctahedronGeometry);
        if (k % 4 === 0) kit.beam([x, y - 0.7, z], [px, y, pz], 0.05, 0xa89c8c);
      }
      colliders.push({ r: [[x - 0.2, z - 0.2], [x + 0.2, z - 0.2], [x + 0.2, z + 0.2], [x - 0.2, z + 0.2]], top: g + 2 });
    };
    birch(-33.6, -213.8, 12.5, [0xd8a834, 0xc7952c]);
    birch(-35.6, -217.6, 11, [0xc98a2c, 0xb8702a]);
    birch(-30.6, -217.2, 12, [0xd9b23e, 0xbf9a34]);
    birch(-33.8, -199.6, 13, [0xb8622a, 0xa8502a]);
    const greens = [0x5f7040, 0x7d8a4a, 0x47603c, 0x8a8c48], warm = [0xa8502a, 0x8f3226, 0xc99a35];
    for (const [x, z, rad, c] of [
      [-38.8, -218.5, 0.8, 0], [-37, -219.5, 0.6, 1], [-39.2, -212.5, 0.9, 2], [-38.6, -210.2, 0.55, 1], [-36.4, -216.3, 0.5, 3],
      [-39.4, -203.6, 0.7, 2], [-38.9, -201, 0.9, 0], [-41.2, -197.5, 1.0, 2], [-41, -195, 0.8, 1], [-38, -194.6, 0.9, 3], [-35.4, -195.2, 0.7, 0],
      [-33.4, -196.8, 0.5, 1], [-39.3, -215.8, 0.6, 0]]) shrub(x, z, rad, greens[c]);
    for (const [x, z, c] of [[-37.2, -212.4, 2], [-34, -221.2, 0], [-37.4, -196.6, 1], [-34.6, -203.2, 2], [-36.2, -201.6, 0]]) shrub(x, z, 0.5, warm[c]);
    for (let k = 0; k < 34; k++) {                                        // strappy edging along the door path
      const t = k / 34, x = -37.6 + t * 9, z = k % 2 ? -209.1 - Math.max(0, t - 0.6) * 3 : -205.0 - t * 0.6;
      tuft(x + rnd() * 0.4, z + (rnd() - 0.5) * 0.3, 0.55, 0.45, greens[k % 4]);
    }
    for (const [x, z, rad] of [[-30.6, -203.4, 0.75], [-31.4, -201.8, 0.5], [-29.9, -201.4, 0.6], [-35, -210.2, 0.4]]) rock(x, z, rad);
    // pruned multi-stemmed hedge in front of the south gable
    for (let z = -191.6; z < -185.4; z += 0.85) {
      const x = -32.9 + rnd() * 0.3, g = ground(x, z);
      for (let s = 0; s < 3; s++) kit.beam([x, g - 0.1, z], [x + (rnd() - 0.5) * 0.7, g + 1.7, z + (rnd() - 0.5) * 0.7], 0.05, 0x6a5444);
      blob(x, g + 1.95, z, 0.55, z % 1.7 < -0.85 ? 0x6d7a3e : 0xa57a32, 0.8);
      blob(x + 0.2, g + 1.45, z - 0.3, 0.4, 0x7d8a4a, 0.8);
    }
    colliders.push({ r: [[-33.2, -191.8], [-32.5, -191.8], [-32.5, -185.6], [-33.2, -185.6]], top: ground(-33, -189) + 2 });
    // blue building sign beside the path, and the map board by the north gable
    const board = (x, z, w, h, col) => {
      const g = ground(x, z);
      for (const d of [-w / 2, w / 2]) kit.box(x, g - 0.2, z + d, 0.09, 1.2 + h, 0.09, 0x74777a);
      kit.box(x, g + 0.95, z, 0.08, h, w, col);
      kit.box(x, g + 0.95 + h, z, 0.12, 0.22, w + 0.12, 0x2b5b9c);
      colliders.push({ r: [[x - 0.15, z - w / 2], [x + 0.15, z - w / 2], [x + 0.15, z + w / 2], [x - 0.15, z + w / 2]], top: g + 1.5 });
    };
    board(-30.4, -204.6, 0.8, 0.9, 0x39588f);
    board(-27, -224, 1.5, 1.2, 0xdfe2e0);

    // ---------- the west court ----------
    const tg = ground(-56.6, -235.9);
    const rise = (TERRACE - tg) / 4;
    for (let k = 0; k < 4; k++) {                                         // broad flagstone steps
      const x0 = -56.6 + k * 0.75, y = tg + rise * (k + 1);
      kit.box(x0 + 0.4, tg - 0.6, -235.8, 0.8, y - tg + 0.6 + 0.02, 9.2 - k * 0.15, k % 2 ? FLAG : 0x9a9082, { rot: 0.147, surf: SURF.stone });
    }
    const drape = (ring, y, color) => kit.flat(ring, y, color);
    drape([[-53.4, -239.9], [-45, -238.6], [-45.6, -230.2], [-53.4, -231.4]], TERRACE + 0.04, 0x77803e);
    drape([[-53.4, -236.3], [-44.3, -234.9], [-44.6, -232.8], [-53.4, -234.2]], TERRACE + 0.07, FLAG);
    // rubble basalt retaining wall holding the bed on the north side of the court
    for (let k = 0; k < 16; k++) {
      const x = -55.6 + k * 0.56, z = -239.35 + (x + 55) * 0.147, j = k % 2;
      blob(x, TERRACE - 0.05 + rnd() * 0.06, z + rnd() * 0.12, 0.36 + rnd() * 0.08, j ? BASALT : 0x514c4a, 0.85);
      blob(x + 0.28, TERRACE + 0.32, z + rnd() * 0.1, 0.24 + rnd() * 0.07, j ? 0x514c4a : BASALT, 0.85, THREE.OctahedronGeometry);
    }
    for (let k = 0; k < 7; k++) blob(-54 + k * 1.3, TERRACE + 0.65, -240 + k * 0.19, 0.45, greens[k % 4]);
    colliders.push({ r: [[-55.8, -240.6], [-47, -239.3], [-47, -238.3], [-55.8, -239.6]], top: TERRACE + 0.6 });
    // white double door at the back of the court, up three stone steps
    const bk = face(30), ud = Math.min(bk.L - 1.4, Math.max(1.4, bk.L * 0.45));
    for (let k = 0; k < 3; k++) bk.slab(ud - 1.6 + k * 0.1, ud + 1.6 - k * 0.1, TERRACE - 0.1, TERRACE + 0.14 * (k + 1), 0, 1.3 - k * 0.38, FLAG, SURF.stone);
    bk.slab(ud - 0.95, ud + 0.95, TERRACE + 0.42, TERRACE + 3.0, -0.02, 0.09, STONE);
    bk.rect(ud - 0.75, ud + 0.75, TERRACE + 0.42, TERRACE + 2.8, 0.1, FRAME);
    bk.rect(ud - 0.02, ud + 0.02, TERRACE + 0.42, TERRACE + 2.8, 0.11, 0x8a857c);
    for (const s of [-0.38, 0.38]) bk.rect(ud + s - 0.22, ud + s + 0.22, TERRACE + 1.6, TERRACE + 2.55, 0.11, PANE, SURF.glass);
    // timber bin at the foot of the steps
    kit.cylinder(-57.6, ground(-57.6, -231.8), -231.8, 0.36, 0.95, 0x9a7a54, { seg: 8 });

    // ---------- west and south sides: mulch, clipped shrubs, conifers, bollards ----------
    const conifer = (x, z, h, rad) => {
      const g = ground(x, z);
      kit.cylinder(x, g - 0.1, z, 0.12, 0.9, 0x5a4636, { seg: 5 });
      for (let k = 0; k < 4; k++) kit.cone(x, g + 0.5 + (k * h) / 5.2, z, rad * (1 - k * 0.17), h * 0.36, k % 2 ? 0x4d6b35 : 0x47603c, { seg: 7, rot: k });
    };
    conifer(-69.3, -200.2, 3.4, 0.9); conifer(-68, -194, 2.4, 0.7); conifer(-58, -243.2, 3.8, 1.0); conifer(-53.5, -227.4, 4.6, 1.2);
    for (const [x, z, rad] of [[-68.6, -197, 0.6], [-69.4, -191.3, 0.5], [-70.1, -188.6, 0.7], [-65, -186.6, 0.55], [-60, -185.8, 0.6], [-54, -185, 0.5],
      [-64.8, -212.8, 0.5], [-64.4, -220, 0.8], [-63.6, -225.6, 0.6], [-52, -211, 0.7], [-55, -212.9, 0.6]]) shrub(x, z, rad, greens[Math.floor(rnd() * 4)]);
    for (const [x, z] of [[-70.6, -187.4], [-62, -242.6]]) kit.cylinder(x, ground(x, z), z, 0.09, 0.95, 0x8d9092, { seg: 6 });
    // fern garden with rocks on the north-west
    for (const [x, z] of [[-55.5, -253], [-52.5, -255.5], [-54.6, -259.5], [-58.5, -255.5], [-51.5, -262]]) {
      for (let k = 0; k < 3; k++) tuft(x + rnd() - 0.5, z + rnd() - 0.5, 0.7, 0.9, greens[k], 9);
      rock(x + 1.1, z + 0.4, 0.45);
    }

    const clear = [[[-44, -231], [-22, -231], [-27, -183], [-44, -183]], COURT];
    return { colliders, clear };
  },
};
