// Arts West (ARM + Architectus, 2016): a dark glass box wrapped in thousands of wavy horizontal steel fins that
// draw giant collection objects, over a ground-level arcade of smooth tan arches. North = tall block,
// south = low wing against the Baillieu with a tilted dark roof block behind it.
import { SURF } from '../kit.js';
import * as THREE from 'three';

const C = {
  fin: 0xc4c5c4, finHi: 0xeeeee8, finDim: 0x8e9196, figure: 0x4a4e58, frame: 0x2b2d33, mirror: 0x3a3f48,
  arch: 0xe6b77a, archShade: 0xcf9c62, ceil: 0x6e5438, roof: 0x77767a, plant: 0xa4a29e, solar: 0x2e3850, rail: 0xd9d6cc,
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), DOWN = V(0, -1, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const normal = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [dz / L, -dx / L]; };

/** Offset a ring (or open polyline) by d[edge] metres along each edge's outward normal (negative = inward). */
function offset(pts, d, closed = true) {
  const n = pts.length, dist = typeof d === 'function' ? d : () => d;
  return pts.map((p, i) => {
    const pe = closed || i > 0 ? (i - 1 + n) % n : null, ne = closed || i < n - 1 ? i : null;
    const n1 = pe === null ? null : normal(pts[pe], p), n2 = ne === null ? null : normal(p, pts[(i + 1) % n]);
    if (!n1) return [p[0] + n2[0] * dist(ne), p[1] + n2[1] * dist(ne)];
    if (!n2) return [p[0] + n1[0] * dist(pe), p[1] + n1[1] * dist(pe)];
    const d1 = dist(pe), d2 = dist(ne), c = n1[0] * n2[0] + n1[1] * n2[1];
    if (c > 0.995) return [p[0] + n1[0] * (d1 + d2) / 2, p[1] + n1[1] * (d1 + d2) / 2];
    const a = (d1 - d2 * c) / (1 - c * c), b = (d2 - d1 * c) / (1 - c * c);
    return [p[0] + n1[0] * a + n2[0] * b, p[1] + n1[1] * a + n2[1] * b];
  });
}

/** Round the corners of a polyline. Returns { pts, tag } where tag[i] is the source edge of segment i. */
function fillet(pts, radius, closed) {
  const out = [], tag = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], end = !closed && (i === 0 || i === n - 1);
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const turn = end ? 0 : Math.acos(clamp(((p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])) / (l1 * l2), -1, 1));
    if (turn < 0.35) { out.push(p); tag.push(i); continue; }
    const t = Math.min(radius, l1 * 0.45, l2 * 0.45);
    const s = [p[0] + (a[0] - p[0]) / l1 * t, p[1] + (a[1] - p[1]) / l1 * t];
    const e = [p[0] + (b[0] - p[0]) / l2 * t, p[1] + (b[1] - p[1]) / l2 * t];
    for (let k = 0; k <= 4; k++) {
      const q = k / 4, m = 1 - q;
      out.push([m * m * s[0] + 2 * m * q * p[0] + q * q * e[0], m * m * s[1] + 2 * m * q * p[1] + q * q * e[1]]);
      tag.push(k < 2 ? (i - 1 + n) % n : i);
    }
  }
  return { pts: out, tag };
}

/** Walk a polyline by arc length. */
function pathOf(pts, closed) {
  const segs = [], n = pts.length, vn = offset(pts, 1, closed).map((q, i) => {
    const x = q[0] - pts[i][0], z = q[1] - pts[i][1], l = Math.hypot(x, z) || 1; return [x / l, z / l];
  });
  let L = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > 1e-4) { segs.push({ i, a, b, s0: L, l }); L += l; }
  }
  const at = (s) => {
    let g = segs.find((q) => s <= q.s0 + q.l + 1e-6) || segs[segs.length - 1];
    const t = clamp((s - g.s0) / g.l, 0, 1), na = vn[g.i], nb = vn[(g.i + 1) % n], fn = normal(g.a, g.b);
    // smooth normals only where the fillet has made the bend gentle
    const pick = (v) => (v[0] * fn[0] + v[1] * fn[1] > 0.9 ? v : fn);
    const p = pick(na), q = pick(nb), nx = p[0] + (q[0] - p[0]) * t, nz = p[1] + (q[1] - p[1]) * t, l = Math.hypot(nx, nz);
    return { x: g.a[0] + (g.b[0] - g.a[0]) * t, z: g.a[1] + (g.b[1] - g.a[1]) * t, nx: nx / l, nz: nz / l, seg: g.i, s };
  };
  return { L, at, segs };
}

// ---------- the pictures in the fins ----------
// [x, z, v, horizontal radius, vertical radius] in world x/z and metres above ground
const FIGURES = [
  // standing bronze on the east face
  [-45.3, -118, 21.8, 1.9, 1.7], [-45.6, -118, 16.6, 3.3, 3.6], [-45.6, -122, 18.2, 2.6, 1.0], [-45.6, -114, 16.4, 1.2, 2.8],
  [-45.9, -116.3, 10.8, 1.1, 3.6], [-45.9, -119.9, 10.8, 1.1, 3.6], [-45.6, -112.5, 20.2, 1.4, 1.3],
  // Greek vase on the north face
  [-60.5, -131, 13.2, 4.6, 4.6], [-60.5, -131, 19, 1.7, 3.0], [-60.5, -131, 22.3, 3.0, 0.8], [-60.5, -131, 8.2, 2.4, 1.0],
  [-65.2, -131, 18.5, 1.0, 2.6], [-55.8, -131, 18.5, 1.0, 2.6],
  // head on the north-west lobe
  [-82, -139, 17, 4.0, 4.2], [-82, -139, 11.5, 1.8, 2.2],
];
const WAVES = [[-45.5, -120, 17, 12], [-52, -130.5, 14, 11], [-82, -138, 16, 10]];

function paint(x, z, v) {
  let inner = 9;
  for (const [fx, fz, fv, rh, rv] of FIGURES) {
    const h = Math.hypot(x - fx, z - fz) / rh, w = (v - fv) / rv;
    inner = Math.min(inner, h * h + w * w);
  }
  if (inner < 0.62) return C.figure;
  if (inner < 1.1) return C.finDim;
  if (inner < 2.0) return C.finHi;
  return C.fin;
}
function wave(x, z, v, s) {
  let e = 0.08;
  for (const [wx, wz, wv, rad] of WAVES) e += 0.62 * Math.exp(-(((x - wx) ** 2 + (z - wz) ** 2) + (v - wv) ** 2 * 0.7) / (rad * rad * 0.6));
  return Math.min(e, 0.6) * Math.sin(s * 0.72 + 1.8 * Math.sin(v * 0.21 + s * 0.07));
}

export default {
  id: 'arts-west', name: 'Arts West',
  replaces: ['w22871271'],
  build({ kit, b }) {
    const bd = b('w22871271'), r = bd.r, y = bd.y, base = bd.y0 - 0.6;
    const ROOF = 25.4, CEIL = 5.75, WING = 13.2;
    const colliders = [];
    const tower = r.slice(0, 14);                          // edge 13 closes the block (its south face)
    const wing = [r[13], r[14], r[15], r[16], r[0]];
    const SOUTH = 13, arcadeEdge = (i) => i >= 3 && i <= 12;

    const wallQuad = (a, c, y0, y1, col, surf) => {
      const n = normal(a, c);
      kit.quad(V(a[0], y0, a[1]), V(c[0], y0, c[1]), V(c[0], y1, c[1]), V(a[0], y1, a[1]), col, surf, V(n[0], 0, n[1]));
    };
    const P3 = (p, o, yy) => V(p.x + p.nx * o, yy, p.z + p.nz * o);

    // ---------- arcade: tan inverted arches, mirrored spandrels ----------
    const SPRING = 2.5, CROWN = 4.55, BAND = 0.72;
    function arcade(pts) {
      const path = pathOf(pts, false), nb = Math.max(1, Math.round(path.L / 4.9)), bw = path.L / nb, N = 12;
      const hw = bw / 2 - 0.5;                             // half opening
      for (let k = 0; k < nb; k++) {
        const c = (k + 0.5) * bw;
        const curve = (half, crown) => {
          const out = [[-half, -0.5]];
          for (let i = 0; i <= N; i++) { const a = Math.PI * (1 - i / N); out.push([half * Math.cos(a), SPRING + (crown - SPRING) * Math.pow(Math.sin(a), 0.85)]); }
          out.push([half, -0.5]);
          return out.map(([du, v]) => ({ p: path.at(clamp(c + du, 0, path.L)), v }));
        };
        const inner = curve(hw, CROWN), outer = curve(bw / 2, CROWN + BAND);
        const foot = (q) => (q.v < 0 ? base : y + q.v);
        for (let i = 0; i < inner.length - 1; i++) {
          const a = inner[i], d = inner[i + 1], A = outer[i], D = outer[i + 1];
          const n = V(a.p.nx + d.p.nx, 0, a.p.nz + d.p.nz).normalize();
          kit.quad(P3(a.p, 0, foot(a)), P3(d.p, 0, foot(d)), P3(D.p, 0, foot(D)), P3(A.p, 0, foot(A)), C.arch, SURF.plain, n);
          kit.quad(P3(a.p, -1.3, foot(a)), P3(d.p, -1.3, foot(d)), P3(D.p, -1.3, foot(D)), P3(A.p, -1.3, foot(A)), C.archShade, SURF.plain, n.clone().negate());
          // soffit, facing into the opening
          const mid = path.at(c), inward = V(mid.x, y + SPRING - 0.5, mid.z).sub(V((a.p.x + d.p.x) / 2, (foot(a) + foot(d)) / 2, (a.p.z + d.p.z) / 2));
          inward.addScaledVector(n, -inward.dot(n));
          kit.quad(P3(a.p, 0, foot(a)), P3(d.p, 0, foot(d)), P3(d.p, -1.3, foot(d)), P3(a.p, -1.3, foot(a)), C.archShade, SURF.plain, inward);
          if (D.p.s - A.p.s > 0.01 || A.p.s - D.p.s > 0.01) kit.quad(P3(A.p, -0.08, foot(A)), P3(D.p, -0.08, foot(D)),
            P3(D.p, -0.08, y + CEIL), P3(A.p, -0.08, y + CEIL), C.mirror, SURF.glass, n);
        }
      }
      for (let k = 0; k <= nb; k++) {                      // piers can be walked between
        const p = path.at(k * bw), tx = -p.nz, tz = p.nx, h = k === 0 || k === nb ? 0.3 : 0.45;
        const q = (u, o) => [p.x + tx * u + p.nx * o, p.z + tz * u + p.nz * o];
        colliders.push({ r: [q(-h, -1.2), q(h, -1.2), q(h, 0), q(-h, 0)], top: y + CEIL });
      }
      // scallop height used by the fins
      return (s) => {
        const t = clamp(((s % bw) / bw) * 2 - 1, -1, 1);
        return SPRING + (CROWN + BAND - SPRING) * Math.sqrt(Math.max(0, 1 - t * t)) + 0.22;
      };
    }
    const towerArc = r.slice(3, 14), wingArc = r.slice(13, 16);
    const scallopT = arcade(towerArc), scallopW = arcade(wingArc);
    const arcT = pathOf(towerArc, false), arcW = pathOf(wingArc, false);
    /** arc length on an arcade run nearest to (x,z) */
    const nearestS = (path, x, z) => {
      let best = 1e9, s = 0;
      for (const g of path.segs) {
        const dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1], t = clamp(((x - g.a[0]) * dx + (z - g.a[1]) * dz) / (g.l * g.l), 0, 1);
        const d = Math.hypot(x - g.a[0] - dx * t, z - g.a[1] - dz * t);
        if (d < best) { best = d; s = g.s0 + t * g.l; }
      }
      return s;
    };

    // ---------- ground floor behind the arcade ----------
    // full footprint pulled back 2.3 m on the arcade sides
    const groundRing = offset(r, (i) => ((i >= 3 && i <= 14) ? -2.3 : 0));
    for (let i = 0; i < r.length; i++) {
      if (i === 15) continue;                              // shared with the Baillieu
      const a = groundRing[i], c = groundRing[(i + 1) % r.length];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = normal(a, c);
      if (i >= 3 && i <= 14) {
        wallQuad(a, c, base, y + CEIL, C.frame, SURF.plain);
        const m = Math.max(1, Math.round(L / 1.7));
        for (let k = 0; k < m; k++) {
          const q = (t) => [a[0] + (c[0] - a[0]) * t + n[0] * 0.04, a[1] + (c[1] - a[1]) * t + n[1] * 0.04];
          wallQuad(q((k + 0.05) / m), q((k + 0.95) / m), y + 0.05, y + 2.75, C.frame, SURF.glass);
          wallQuad(q((k + 0.05) / m), q((k + 0.95) / m), y + 2.9, y + 4.6, C.frame, SURF.glass);
          if (k % 3 === 1) wallQuad(q((k + 0.2) / m), q((k + 0.8) / m), y + 2.76, y + 2.89, 0xffd79a, SURF.lamp);
        }
      } else wallQuad(a, c, base, y + CEIL, C.frame, SURF.curtain);
    }
    colliders.unshift({ r: groundRing, top: y + 27 });
    // arcade ceiling
    const inner = offset(r, (i) => ((i >= 3 && i <= 14) ? -0.08 : 0));
    for (let i = 3; i <= 14; i++) {
      const j = i + 1, q = (p) => V(p[0], y + CEIL, p[1]);
      kit.quad(q(inner[i]), q(inner[j]), q(groundRing[j]), q(groundRing[i]), C.ceil, SURF.plain, DOWN);
    }

    // ---------- inner glass skins and roofs ----------
    const skinT = fillet(tower, 3.0, true);
    const skinTin = offset(skinT.pts, -0.45);
    for (let i = 0; i < skinTin.length; i++) {
      const from = skinT.tag[i] === SOUTH ? WING - 0.3 : CEIL;
      wallQuad(skinTin[i], skinTin[(i + 1) % skinTin.length], y + from, y + ROOF, C.frame, SURF.curtain);
    }
    kit.flat(skinTin, y + ROOF, C.roof);
    const skinW = fillet(wing.slice(0, 3), 1.0, false);
    const skinWin = offset(skinW.pts, -0.45, false);
    for (let i = 0; i < skinWin.length - 1; i++) wallQuad(skinWin[i], skinWin[i + 1], y + CEIL, y + WING, C.frame, SURF.curtain);
    const west = offset([r[16], r[0]], -0.45, false);
    wallQuad(west[0], west[1], y + CEIL, y + WING, C.frame, SURF.curtain);
    kit.flat([...skinWin, west[1], west[0]], y + WING, C.roof);
    // the short stretch of south wall that sticks out past the Baillieu
    {
      const a = r[15], c = r[16], L = Math.hypot(c[0] - a[0], c[1] - a[1]), t = 38.88 / L;
      wallQuad([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], c, base, y + WING, C.frame, SURF.curtain);
    }

    // ---------- fins ----------
    const corner = [-45.4, -129.8];                        // balcony cut into the north-east corner
    function fins(path, { step, levels, scallop = () => null, from = () => 0, balcony = false }) {
      const samples = [];
      for (let s = 0; s < path.L - 0.05;) {
        const p = path.at(s); samples.push(p);
        s = Math.min(path.L, s + step(p.seg));
      }
      samples.push(path.at(path.L));
      const height = (p, v) => {
        let yy = v + wave(p.x, p.z, v, p.s);
        const sc = scallop(p);
        if (sc !== null && v < 8) yy = v + wave(p.x, p.z, v, p.s) * clamp((v - 4) / 3, 0, 1) + Math.max(0, sc - 3.85) * clamp((8 - v) / 4.15, 0, 1);
        return yy;
      };
      for (const v of levels) for (let i = 0; i < samples.length - 1; i++) {
        const a = samples[i], c = samples[i + 1], mx = (a.x + c.x) / 2, mz = (a.z + c.z) / 2;
        if (v < from(a.seg)) continue;
        const ya = height(a, v), yc = height(c, v);
        if (balcony) {
          const d = Math.hypot(mx - corner[0], mz - corner[1]) / 5.2, w = ((ya + yc) / 2 - 7.9) / 1.9;
          if (d * d + w * w < 1) continue;
        }
        const col = paint(mx, mz, v);
        // depth swells smoothly along each fin (per end point, so neighbouring pieces stay joined)
        const deepA = 0.33 + 0.08 * Math.sin(a.s * 0.45 + v * 0.7), deepC = 0.33 + 0.08 * Math.sin(c.s * 0.45 + v * 0.7);
        const n = V((a.nx + c.nx) * 0.34, 0.74, (a.nz + c.nz) * 0.34);
        kit.quad(P3(a, -0.06, y + ya + 0.17), P3(c, -0.06, y + yc + 0.17), P3(c, deepC, y + yc - 0.15), P3(a, deepA, y + ya - 0.15), col, SURF.plain, n);
      }
    }
    const range = (a, c, d) => { const o = []; for (let v = a; v <= c + 1e-6; v += d) o.push(v); return o; };
    const towerPath = pathOf(skinT.pts, true);
    const tagOf = (seg) => skinT.tag[seg];
    fins(towerPath, {
      step: (seg) => (arcadeEdge(tagOf(seg)) ? 0.98 : tagOf(seg) === SOUTH ? 2.3 : 1.7),
      levels: range(3.85, 26.95, 0.55),
      from: (seg) => (tagOf(seg) === SOUTH ? WING + 0.3 : 0),
      scallop: (p) => (arcadeEdge(tagOf(p.seg)) ? scallopT(nearestS(arcT, p.x, p.z)) : null),
      balcony: true,
    });
    const wingPath = pathOf(skinW.pts, false);
    fins(wingPath, {
      step: () => 1.05, levels: [...range(3.85, 7.0, 0.52), ...range(9.55, WING + 0.2, 0.52)],
      scallop: (p) => scallopW(nearestS(arcW, p.x, p.z)),
    });
    fins(pathOf([r[16], r[0]], false), { step: () => 2.4, levels: range(5.9, WING, 0.55) });
    // the recessed window band of the low wing
    for (let i = 0; i < skinWin.length - 1; i++) {
      const a = skinWin[i], c = skinWin[i + 1], n = normal(a, c), L = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.max(1, Math.round(L / 1.4));
      const q = (t) => [a[0] + (c[0] - a[0]) * t + n[0] * 0.05, a[1] + (c[1] - a[1]) * t + n[1] * 0.05];
      for (let k = 0; k < m; k++) wallQuad(q((k + 0.05) / m), q((k + 0.95) / m), y + 7.45, y + 9.25, C.frame, SURF.glass);
    }

    // ---------- steel uprights and the open screen above the roof ----------
    function uprights(path, every, y0, y1, o, w, col) {
      const n = Math.round(path.L / every);
      for (let k = 0; k < n; k++) {
        const p = path.at((k + 0.5) * path.L / n), tx = -p.nz * w / 2, tz = p.nx * w / 2;
        const lo = typeof y0 === 'function' ? y0(p) : y0;
        const q = (sx, yy) => V(p.x + p.nx * o + tx * sx, yy, p.z + p.nz * o + tz * sx);
        kit.quad(q(-1, y + lo), q(1, y + lo), q(1, y + y1), q(-1, y + y1), col, SURF.plain, V(p.nx, 0, p.nz));
      }
    }
    uprights(towerPath, 3.0, (p) => (tagOf(p.seg) === SOUTH ? WING : CEIL), ROOF, -0.14, 0.14, C.frame);
    uprights(towerPath, 1.5, ROOF - 0.2, 27.3, 0.04, 0.16, C.frame);
    uprights(wingPath, 2.4, CEIL, WING + 0.4, -0.14, 0.12, C.frame);

    // ---------- curved balcony lip at the north-east corner ----------
    {
      let s0 = 0, best = 1e9;
      for (let s = 0; s < towerPath.L; s += 0.5) {
        const p = towerPath.at(s), d = Math.hypot(p.x - corner[0], p.z - corner[1]);
        if (d < best) { best = d; s0 = s; }
      }
      const N = 14, half = 5.6;
      const pts = Array.from({ length: N + 1 }, (_, i) => {
        const t = (i / N) * 2 - 1, p = towerPath.at(s0 + t * half);
        return { p, v: 7.9 - 2.0 * Math.pow(1 - t * t, 0.6) };
      });
      for (let i = 0; i < N; i++) {
        const a = pts[i], c = pts[i + 1], n = V(a.p.nx + c.p.nx, 0, a.p.nz + c.p.nz).normalize();
        kit.quad(P3(a.p, 0.55, y + a.v - 0.3), P3(c.p, 0.55, y + c.v - 0.3), P3(c.p, 0.55, y + c.v + 0.25), P3(a.p, 0.55, y + a.v + 0.25), C.fin, SURF.plain, n);
        kit.quad(P3(a.p, -0.45, y + a.v + 0.25), P3(c.p, -0.45, y + c.v + 0.25), P3(c.p, 0.55, y + c.v + 0.25), P3(a.p, 0.55, y + a.v + 0.25), C.finDim, SURF.plain, UP);
        kit.quad(P3(a.p, -0.1, y + a.v - 0.6), P3(c.p, -0.1, y + c.v - 0.6), P3(c.p, 0.55, y + c.v - 0.3), P3(a.p, 0.55, y + a.v - 0.3), C.finDim, SURF.plain, DOWN);
        const rail = (q) => { const v = P3(q.p, 0.2, y + q.v + 1.15); return [v.x, v.y, v.z]; };
        if (i > 1 && i < N - 2) kit.beam(rail(a), rail(c), 0.09, C.rail);
      }
    }

    // ---------- roof plant ----------
    for (const [x, z, w, h, d] of [[-78, -122, 12, 1.6, 9], [-63, -119, 9, 2.0, 7], [-55, -113, 4, 3.0, 4], [-72, -130, 7, 1.2, 4]])
      kit.box(x, y + ROOF, z, w, h, d, C.plant, { rot: -0.09 });

    // ---------- tilted dark roof behind the low wing ----------
    {
      const south = (x) => -78.97 + 0.0888 * (x + 52.95) - 0.25, north = (x) => -105.1 + 0.132 * (x + 46.6) - 0.3;
      const xa = -62, xb = -73, xc = -91, h0 = y + WING, h1 = y + 21.5;
      const p = (x, z, h) => V(x, h, z);
      kit.quad(p(xa, north(xa), h0 + 0.6), p(xa, south(xa), h0 + 0.6), p(xb, south(xb), h1), p(xb, north(xb), h1), C.solar, SURF.slate, V(0.65, 0.76, 0));
      for (let k = 0; k <= 6; k++) {                       // panel joints running up the slope
        const za = north(xa) + (south(xa) - north(xa)) * k / 6, zb = north(xb) + (south(xb) - north(xb)) * k / 6;
        kit.beam([xa, h0 + 0.68, za], [xb, h1 + 0.08, zb], 0.14, C.finDim);
      }
      kit.quad(p(xb, north(xb), h1), p(xb, south(xb), h1), p(xc, south(xc), h1), p(xc, north(xc), h1), C.roof, SURF.plain, UP);
      kit.quad(p(xa, north(xa), h0), p(xa, south(xa), h0), p(xa, south(xa), h0 + 0.6), p(xa, north(xa), h0 + 0.6), C.frame, SURF.plain, V(1, 0, 0));
      wallQuad([xc, north(xc)], [xc, south(xc)], h0, h1, C.frame, SURF.curtain);
      for (const [edge, n] of [[south, V(0, 0, 1)], [north, V(0, 0, -1)]]) {
        kit.quad(p(xa, edge(xa), h0), p(xb, edge(xb), h0), p(xb, edge(xb), h1), p(xa, edge(xa), h0 + 0.6), C.frame, SURF.plain, n);
        kit.quad(p(xb, edge(xb), h0), p(xc, edge(xc), h0), p(xc, edge(xc), h1), p(xb, edge(xb), h1), C.frame, SURF.curtain, n);
      }
      kit.box(-84, h1, -95, 7, 1.4, 10, C.plant, { rot: -0.09 });
    }

    return { colliders };
  },
};
