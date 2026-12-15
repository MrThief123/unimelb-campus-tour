// Carriageways as real geometry, so they stay crisp underfoot: asphalt with its grain, raised bluestone kerbs, lane
// markings and pedestrian crossings. Cobbled and paved lanes are left to the painted ground, which draws their setts.
import * as THREE from 'three';
import { shaderMaterial } from './shading.js';
import { insideRing } from './kit.js';

export const MAJOR = /primary|secondary|tertiary|residential|unclassified|living_street/;
export const SETTS = /sett|cobble|paving_stones|pebble|gravel|compacted|grass/;
export const drivable = (r) => MAJOR.test(r.k) || r.k === 'service';
export const asphalted = (r) => drivable(r) && !SETTS.test(r.s);

const ASPHALT = 0x57524f, LANE = 0x69625e, LINE = 0xded9cb, KERB = 0xa29d96, KERB_FACE = 0x6f6b68, GUTTER = 0x7d7874;
const STEP = 2, CHUNK = 250;

/** Points every STEP metres along a polyline, each with its unit normal and distance from the start. */
function resample(p) {
  const out = [];
  let run = 0;
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az);
    if (L < 0.05) continue;
    const n = Math.max(1, Math.ceil(L / STEP)), dx = (bx - ax) / L, dz = (bz - az) / L;
    for (let k = out.length ? 1 : 0; k <= n; k++) out.push({ x: ax + dx * L * (k / n), z: az + dz * L * (k / n), nx: -dz, nz: dx, s: run + L * (k / n) });
    const joint = out[out.length - n - 1];
    if (joint && i > 1) { const x = joint.nx - dz, z = joint.nz + dx, l = Math.hypot(x, z) || 1; joint.nx = x / l; joint.nz = z / l; }
    run += L;
  }
  return out;
}

export function buildRoads(scene, world, clear = []) {
  const roads = world.roads.filter(drivable);
  const grid = new Map(), cell = 16, key = (x, z) => Math.floor(x / cell) * 4096 + Math.floor(z / cell);
  roads.forEach((r, id) => {
    for (let i = 1; i < r.p.length; i++) {
      const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], pad = r.w / 2 + 1;
      for (let gx = Math.floor((Math.min(ax, bx) - pad) / cell); gx <= Math.floor((Math.max(ax, bx) + pad) / cell); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - pad) / cell); gz <= Math.floor((Math.max(az, bz) + pad) / cell); gz++) {
          const k = gx * 4096 + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push({ ax, az, bx, bz, hw: r.w / 2, id });
        }
    }
  });
  /** Is (x,z) on some other carriageway? Kerbs and lines stop there, which opens up the junctions. */
  const onOther = (x, z, self, margin = 0.25) => (grid.get(key(x, z)) || []).some((s) => {
    if (s.id === self) return false;
    const dx = s.bx - s.ax, dz = s.bz - s.az, u = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - s.ax - dx * u, z - s.az - dz * u) < s.hw - margin;
  });
  // ground that a landmark has taken over keeps its own kerbs and markings
  const boxes = clear.map((r) => [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1])), r]);
  const owned = (x, z) => boxes.some(([x0, z0, x1, z1, r]) => x >= x0 && x <= x1 && z >= z0 && z <= z1 && insideRing(x, z, r));

  const chunks = new Map(), tint = new THREE.Color();
  const quad = (pts, color) => {          // four [x,y,z] corners in order
    const k = Math.floor(pts[0][0] / CHUNK) * 4096 + Math.floor(pts[0][2] / CHUNK);
    let c = chunks.get(k); if (!c) chunks.set(k, (c = { p: [], c: [] }));
    tint.set(color);
    for (const i of [0, 1, 2, 0, 2, 3]) { c.p.push(...pts[i]); c.c.push(tint.r, tint.g, tint.b); }
  };
  const at = (q, off, up) => { const x = q.x + q.nx * off, z = q.z + q.nz * off; return [x, world.ground(x, z) + up, z]; };
  const strip = (a, b, o0, o1, up, color) => quad([at(a, o0, up), at(b, o0, up), at(b, o1, up), at(a, o1, up)], color);
  const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: a.nx, nz: a.nz, s: a.s + (b.s - a.s) * t });

  roads.forEach((r, id) => {
    const q = resample(r.p), hw = r.w / 2, major = MAJOR.test(r.k), paved = asphalted(r);
    // lane lines: [offset, dash length, gap]
    const lines = !major ? [] : /primary|secondary/.test(r.k)
      ? (r.w >= 12 ? [[-hw / 2, 3, 6], [0, 0, 0], [hw / 2, 3, 6]] : [[0, 0, 0]])
      : r.w >= 8 ? [[0, 0, 0]] : [[0, 3, 5]];
    for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i], m = mix(a, b, 0.5);
      if (paved) {
        const n = Math.max(1, Math.ceil(r.w / 2.4)), up = major ? 0.032 : 0.022;
        for (let j = 0; j < n; j++) strip(a, b, -hw + (r.w * j) / n, -hw + (r.w * (j + 1)) / n, up, major ? ASPHALT : LANE);
      }
      for (const side of [-1, 1]) {
        const ex = m.x + m.nx * side * hw, ez = m.z + m.nz * side * hw;
        if (onOther(ex, ez, id) || owned(ex, ez)) continue;
        const inner = side * (hw - 0.04), outer = side * (hw + 0.24), h = major ? 0.12 : 0.07;
        strip(a, b, inner, outer, h, KERB);
        quad([at(a, inner, 0.01), at(b, inner, 0.01), at(b, inner, h), at(a, inner, h)], KERB_FACE);
        quad([at(a, outer, 0.01), at(b, outer, 0.01), at(b, outer, h), at(a, outer, h)], KERB_FACE);
        if (paved) strip(a, b, side * (hw - 0.34), inner, major ? 0.038 : 0.028, GUTTER);
      }
      if (!paved) continue;
      for (const [off, dash, gap] of lines) {
        const x = m.x + m.nx * off, z = m.z + m.nz * off;
        if (onOther(x, z, id, -1) || owned(x, z)) continue;
        if (!dash) { strip(a, b, off - 0.07, off + 0.07, 0.048, LINE); continue; }
        const period = dash + gap, L = b.s - a.s;
        for (let s = Math.floor(a.s / period) * period; s < b.s; s += period) {
          const t0 = Math.max(0, (s - a.s) / L), t1 = Math.min(1, (s + dash - a.s) / L);
          if (t1 > t0) strip(mix(a, b, t0), mix(a, b, t1), off - 0.06, off + 0.06, 0.048, LINE);
        }
      }
    }
  });

  // crossings: where a footpath meets a street, two broken white lines across the carriageway
  const done = [];
  const walks = world.roads.filter((r) => /footway|pedestrian|cycleway|path/.test(r.k));
  const hit = (a, b, c, d) => {
    const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], den = rx * sz - rz * sx;
    if (Math.abs(den) < 1e-6) return null;
    const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / den;
    return t > 0 && t < 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + rz * t] : null;
  };
  roads.forEach((r, id) => {
    if (!MAJOR.test(r.k) || !asphalted(r)) return;
    const hw = r.w / 2;
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1], b = r.p[i];
      for (const w of walks) for (let j = 1; j < w.p.length; j++) {
        const c = hit(a, b, w.p[j - 1], w.p[j]);
        if (!c || owned(...c) || done.some((d) => Math.hypot(d[0] - c[0], d[1] - c[1]) < 22) || onOther(c[0], c[1], id, 0)) continue;
        done.push(c);
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
        for (const along of [-1.5, 1.5]) for (let o = -hw + 0.5; o < hw - 0.9; o += 1) {
          const q = (u, v) => { const x = c[0] + dx * (along + u) - dz * v, z = c[1] + dz * (along + u) + dx * v; return [x, world.ground(x, z) + 0.052, z]; };
          quad([q(-0.08, o), q(0.08, o), q(0.08, o + 0.6), q(-0.08, o + 0.6)], LINE);
        }
      }
    }
  });

  const material = shaderMaterial(/* glsl */`
    attribute vec3 color; varying vec3 vW, vC;
    void main(){ vW = position; vC = color; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.0); }`,
  /* glsl */`
    varying vec3 vW, vC;
    void main(){
      vec2 p = vW.xz;
      float near = 1.0 - smoothstep(0.03, 0.2, max(fwidth(p.x), fwidth(p.y)));
      vec3 a = vC * (0.92 + 0.16*noise(p*0.35)) * (1.0 + near*(noise(p*23.0) - 0.5)*0.30);
      vec3 n = vec3(0.0, 1.0, 0.0);
      vec3 col = twoTone(a, n, shadowAt(vW, n));
      gl_FragColor = vec4(tone(applyFog(col, vW)), 1.0);
    }`, {}, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });

  for (const c of chunks.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c.c, 3));
    g.computeBoundingSphere();
    scene.add(new THREE.Mesh(g, material));
  }
}
