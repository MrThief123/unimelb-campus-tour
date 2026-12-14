// Geometry kit. Everything added to one Kit merges into ONE BufferGeometry drawn with worldMaterial (1 draw call).
// Units are metres, +x east, +z south, y up. Colours are hex numbers. `surf` picks the surface pattern (see shading.js).
// Footprint rings are [[x,z],...] with positive shoelace area: walking the ring, the OUTWARD normal of edge (dx,dz) is (dz,-dx).
import * as THREE from 'three';

export const SURF = { plain: 0, glass: 1, stone: 2, brick: 3, slate: 4, lamp: 5, curtain: 6 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Color();

export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.f = []; this.t = []; }

  _v(v, n, color, surf, fac, sty) {
    _c.set(color);
    this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(_c.r, _c.g, _c.b); this.s.push(surf);
    this.f.push(...(fac || [0, 0, 0, 0])); this.t.push(...(sty || [0, 0]));
  }
  /** Triangle facing `n` (winding is fixed for you). a,b,c are THREE.Vector3. */
  tri(a, b, c, color, surf = 0, n = null, facs = null, sty = null) {
    const g = _a.subVectors(b, a).cross(_b.subVectors(c, a));
    if (g.lengthSq() < 1e-10) return;
    const nn = (n ? n.clone() : g.clone()).normalize();
    let pts = [a, b, c], f = facs || [null, null, null];
    if (g.dot(nn) < 0) { pts = [a, c, b]; f = [f[0], f[2], f[1]]; }
    for (let i = 0; i < 3; i++) this._v(pts[i], nn, color, surf, f[i], sty);
  }
  /** Quad a-b-c-d in order round the edge. */
  quad(a, b, c, d, color, surf = 0, n = null, facs = null, sty = null) {
    this.tri(a, b, c, color, surf, n, facs && [facs[0], facs[1], facs[2]], sty);
    this.tri(a, c, d, color, surf, n, facs && [facs[0], facs[2], facs[3]], sty);
  }
  /** Flat polygon (with optional holes) at height y, facing up. */
  flat(ring, y, color, { surf = 0, holes = [], down = false } = {}) {
    const v2 = (r) => r.map(([x, z]) => new THREE.Vector2(x, z));
    const all = [ring, ...holes].flat();
    const n = V(0, down ? -1 : 1, 0);
    for (const t of THREE.ShapeUtils.triangulateShape(v2(ring), holes.map(v2))) {
      const [a, b, c] = t.map((i) => V(all[i][0], y, all[i][1]));
      this.tri(a, b, c, color, surf, n);
    }
  }
  /** Extruded polygon: walls from y0 to y1, with a cap unless cap:false. */
  prism(ring, y0, y1, color, { surf = 0, cap = true, capColor = color, capSurf = surf, holes = [] } = {}) {
    for (const [r, flip] of [[ring, 1], ...holes.map((h) => [h, -1])]) {
      const outer = area(r) > 0 ? 1 : -1;
      for (let i = 0; i < r.length; i++) {
        const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length];
        const n = V(bz - az, 0, -(bx - ax)).multiplyScalar(outer * flip).normalize();
        this.quad(V(ax, y0, az), V(bx, y0, bz), V(bx, y1, bz), V(ax, y1, az), color, surf, n);
      }
    }
    if (cap) this.flat(ring, y1, capColor, { surf: capSurf, holes });
  }
  /** Any THREE geometry, optionally transformed by a Matrix4. */
  add(geometry, color, surf = 0, matrix = null) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, nn = g.attributes.normal, v = V(0, 0, 0), n = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) this._v(v.fromBufferAttribute(p, i), n.fromBufferAttribute(nn, i), color, surf);
    g.dispose();
  }
  /** Box centred on (cx,cz), standing on y0. rot = radians about y (three.js convention: +x turns toward -z). */
  box(cx, y0, cz, w, h, d, color, { rot = 0, surf = 0 } = {}) {
    this.add(new THREE.BoxGeometry(w, h, d), color, surf,
      new THREE.Matrix4().makeRotationY(rot).setPosition(cx, y0 + h / 2, cz));
  }
  cylinder(cx, y0, cz, r, h, color, { seg = 12, rTop = r, surf = 0, open = false, rot = 0 } = {}) {
    this.add(new THREE.CylinderGeometry(rTop, r, h, seg, 1, open), color, surf,
      new THREE.Matrix4().makeRotationY(rot).setPosition(cx, y0 + h / 2, cz));
  }
  cone(cx, y0, cz, r, h, color, { seg = 8, surf = 0, rot = 0 } = {}) { this.cylinder(cx, y0, cz, r, h, color, { seg, rTop: 0.001, surf, rot }); }
  dome(cx, y0, cz, r, color, { seg = 12, surf = 0, squash = 1 } = {}) {
    this.add(new THREE.SphereGeometry(r, seg, 6, 0, Math.PI * 2, 0, Math.PI / 2), color, surf,
      new THREE.Matrix4().makeScale(1, squash, 1).setPosition(cx, y0, cz));
  }
  /** Straight bar between two 3D points ([x,y,z]) with square section t. */
  beam(p0, p1, t, color, { surf = 0 } = {}) {
    const a = V(...p0), b = V(...p1), d = b.clone().sub(a), L = d.length();
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    m.setPosition(a.add(b).multiplyScalar(0.5));
    this.add(new THREE.BoxGeometry(t, L, t), color, surf, m);
  }
  /**
   * Pitched roof over an oriented rectangle. (cx,cz) centre, ridge runs along local x (length), `rot` as in box().
   * hip = 0 gives gable ends (filled with gableColor), hip = width/2 gives a full hip roof.
   */
  roof(cx, y, cz, length, width, rise, color, { rot = 0, hip = 0, overhang = 0.4, gableColor = color, gableSurf = 2, surf = 4 } = {}) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = (x, yy, z) => V(cx + x * c + z * s, yy, cz - x * s + z * c);
    const hl = length / 2, hw = width / 2, ol = hl + (hip ? overhang : 0), ow = hw + overhang;
    const rl = Math.max(hl - hip, 0), eave = y - overhang * rise / hw;
    const A = P(-ol, eave, -ow), B = P(ol, eave, -ow), C = P(ol, eave, ow), D = P(-ol, eave, ow);
    const R0 = P(-rl, y + rise, 0), R1 = P(rl, y + rise, 0);
    const nA = P(0, hw, -rise).sub(P(0, 0, 0)), nB = P(0, hw, rise).sub(P(0, 0, 0));
    this.quad(A, B, R1, R0, color, surf, nA);
    this.quad(D, C, R1, R0, color, surf, nB);
    for (const [sx, R] of [[-1, R0], [1, R1]]) {
      const e0 = P(sx * ol, eave, -ow), e1 = P(sx * ol, eave, ow);
      const nx = P(sx, 0.6, 0).sub(P(0, 0, 0));
      if (hip) this.tri(e0, e1, R, color, surf, nx);
      else this.tri(P(sx * hl, y, -hw), P(sx * hl, y, hw), P(sx * hl, y + rise, 0), gableColor, gableSurf, P(sx, 0, 0).sub(P(0, 0, 0)));
    }
  }
  /**
   * Wall face on the line p0->p1 ([x,z]), outward normal (dz,-dx), from y0 to y1, with real recessed openings.
   * openings: [{u, w, sill, h, arch}] u = distance from p0 to the opening's LEFT side, sill = height above y0,
   *   h = total height including the arch, arch: 'flat' | 'round' | 'pointed' | 'tudor'.
   * depth = recess depth. glass = pane colour, or null for an open arch (use with back:true for arcades/cloisters,
   * which also draws the inner face `depth` behind). trim = colour of the reveals.
   */
  wall(p0, p1, y0, y1, color, { openings = [], depth = 0.35, glass = 0x4a4446, trim = color, surf = 2, back = false, mullion = null } = {}) {
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), H = y1 - y0;
    if (L < 0.05) return;
    const ux = dx / L, uz = dz / L, n = V(uz, 0, -ux);
    const at = (u, v, off = 0) => V(p0[0] + ux * u - n.x * off, y0 + v, p0[1] + uz * u - n.z * off);
    const outline = [[0, 0], [L, 0], [L, H], [0, H]].map(([a, b]) => new THREE.Vector2(a, b));
    const holes = openings.map((o) => archPath(o, L, H)).filter(Boolean);
    const all = [outline, ...holes].flat();
    for (const t of THREE.ShapeUtils.triangulateShape(outline, holes)) {
      const [a, b, c] = t.map((i) => all[i]);
      this.tri(at(a.x, a.y), at(b.x, b.y), at(c.x, c.y), color, surf, n);
      if (back) this.tri(at(a.x, a.y, depth), at(b.x, b.y, depth), at(c.x, c.y, depth), color, surf, n.clone().negate());
    }
    for (const h of holes) {
      const cu = h.reduce((s, q) => s + q.x, 0) / h.length, cv = h.reduce((s, q) => s + q.y, 0) / h.length;
      for (let i = 0; i < h.length; i++) {
        const a = h[i], b = h[(i + 1) % h.length];
        const inU = cu - (a.x + b.x) / 2, inV = cv - (a.y + b.y) / 2;
        this.quad(at(a.x, a.y), at(b.x, b.y), at(b.x, b.y, depth), at(a.x, a.y, depth), trim, 0,
          V(ux * inU, inV, uz * inU));
      }
      if (glass !== null) {
        for (const t of THREE.ShapeUtils.triangulateShape(h, [])) {
          const [a, b, c] = t.map((i) => h[i]);
          this.tri(at(a.x, a.y, depth), at(b.x, b.y, depth), at(c.x, c.y, depth), glass, 1, n);
        }
        if (mullion !== null) {
          const us = h.map((q) => q.x), vs = h.map((q) => q.y), mu = (Math.min(...us) + Math.max(...us)) / 2;
          const a = at(mu, Math.min(...vs), depth - 0.06), b = at(mu, Math.max(...vs), depth - 0.06);
          this.beam([a.x, a.y, a.z], [b.x, b.y, b.z], 0.09, mullion);
          const tv = Math.min(...vs) + (Math.max(...vs) - Math.min(...vs)) * 0.62;
          const c = at(Math.min(...us), tv, depth - 0.06), d = at(Math.max(...us), tv, depth - 0.06);
          this.beam([c.x, c.y, c.z], [d.x, d.y, d.z], 0.09, mullion);
        }
      }
    }
  }
  get triangles() { return this.p.length / 9; }
  build() {
    const g = new THREE.BufferGeometry();
    const a = (arr, n) => new THREE.Float32BufferAttribute(arr, n);
    g.setAttribute('position', a(this.p, 3)); g.setAttribute('normal', a(this.n, 3)); g.setAttribute('color', a(this.c, 3));
    g.setAttribute('surf', a(this.s, 1)); g.setAttribute('fac', a(this.f, 4)); g.setAttribute('sty', a(this.t, 2));
    g.computeBoundingSphere();
    return g;
  }
}

function archPath({ u, w, sill, h, arch = 'flat' }, L, H) {
  const l = Math.max(u, 0.02), r = Math.min(u + w, L - 0.02), b = Math.max(sill, 0.02), t = Math.min(sill + h, H - 0.02);
  if (r - l < 0.1 || t - b < 0.1) return null;
  const hw = (r - l) / 2, cx = l + hw, V2 = (x, y) => new THREE.Vector2(x, y);
  const pts = [V2(l, b), V2(r, b)];
  const rise = arch === 'round' ? hw : arch === 'pointed' ? hw * 1.6 : arch === 'tudor' ? hw * 0.6 : 0;
  const spring = t - Math.min(rise, (t - b) * 0.7), k = (t - spring);
  if (arch === 'flat') { pts.push(V2(r, t), V2(l, t)); return pts; }
  const N = 6;
  for (let i = 0; i <= N * 2; i++) {
    const q = i / (N * 2), x = r - q * (r - l), e = Math.abs(x - cx) / hw;   // 1 at the jambs, 0 at the crown
    const y = arch === 'round' ? Math.sqrt(Math.max(0, 1 - e * e))
      : arch === 'pointed' ? Math.sqrt(Math.max(0, 4 - (1 + e) * (1 + e))) / Math.sqrt(3)
        : Math.pow(Math.max(0, 1 - e * e), 0.35) * 0.82 + 0.18 * (1 - e);
    pts.push(V2(x, spring + k * y));
  }
  return pts;
}

export function area(r) { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
export function insideRing(x, z, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[i], [bx, bz] = r[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
}
/** Smallest oriented rectangle around a ring: {cx, cz, length, width, rot} ready for kit.box / kit.roof. */
export function obb(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of ring) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!best || A < best.A) {
      const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
      best = { A, cx: cu * ux - cv * uz, cz: cu * uz + cv * ux, length: u1 - u0, width: v1 - v0, rot: Math.atan2(-uz, ux) };
    }
  }
  if (best.width > best.length) { [best.length, best.width] = [best.width, best.length]; best.rot += Math.PI / 2; }
  return best;
}
