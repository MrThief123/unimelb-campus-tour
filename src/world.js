// Terrain, ordinary buildings, landmarks registry and collision.
import * as THREE from 'three';
import { U, worldMaterial, shaderMaterial, casts } from './shading.js';
import { Kit, area, insideRing, obb, SURF } from './kit.js';
import { PALETTE as P } from './palette.js';
import { applyPatches, planStairs } from './levels.js';
import { drivable, asphalted } from './roads.js';

export async function loadData() {
  const [world, hbuf] = await Promise.all([
    fetch('data/world.json').then((r) => { if (!r.ok) throw new Error('world.json ' + r.status); return r.json(); }),
    fetch('data/height.bin').then((r) => { if (!r.ok) throw new Error('height.bin ' + r.status); return r.arrayBuffer(); }),
  ]);
  const h = new Float32Array(hbuf), n = world.core.nx * world.core.nz;
  const sampler = (m, a) => (x, z) => {
    const fx = Math.min(Math.max((x - m.x0) / m.step, 0), m.nx - 1.001), fz = Math.min(Math.max((z - m.z0) / m.step, 0), m.nz - 1.001);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * m.nx + i;
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + m.nx] * (1 - u) + a[k + m.nx + 1] * u) * v;
  };
  const core = sampler(world.core, h.subarray(0, n)), outer = sampler(world.outer, h.subarray(n));
  const [x0, z0, x1, z1] = world.bounds;
  world.ground = (x, z) => (x >= x0 && x <= x1 && z >= z0 && z <= z1 ? core(x, z) : outer(x, z));
  world.heights = h;
  world.byId = new Map(world.buildings.map((b) => [b.id, b]));
  return world;
}

// ---------- ordinary buildings ----------
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pick = (list, h) => list[h % list.length];
function styleOf(b) {
  const h = hash(b.id), uni = b.kind === 'university' || b.ref || /college|library|school|centre|building/i.test(b.name || '');
  if (b.id === 'w22952317') return { wall: P.creamBrick, detail: true, roof: P.lead, fh: 3.9, bay: 3.2 };
  if (uni) return { wall: pick([P.sandstone, P.redBrick, P.creamBrick, P.brownBrick, P.render, P.concrete, P.redBrick], h),
    roof: pick([P.slate, P.lead, P.concrete], h >> 4), detail: true, fh: 3.6, bay: pick([2.6, 3.0, 3.4], h >> 7) };
  return { wall: pick([P.redBrick, P.brownBrick, P.render, P.creamBrick, 0xb8856a, 0xc9b9a2], h),
    roof: pick([P.terracotta, P.slate, 0x8d8780, P.terracotta], h >> 4), fh: 3.1, bay: pick([2.4, 2.8], h >> 7) };
}
/** A ledge standing `out` metres proud of the wall a->b between heights lo and hi (front, top and underside). */
function band(kit, v, n, ax, az, bx, bz, lo, hi, out, color) {
  const ox = n.x * out, oz = n.z * out, up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0);
  kit.quad(v(ax + ox, lo, az + oz), v(bx + ox, lo, bz + oz), v(bx + ox, hi, bz + oz), v(ax + ox, hi, az + oz), color, SURF.stone, n);
  kit.quad(v(ax, hi, az), v(bx, hi, bz), v(bx + ox, hi, bz + oz), v(ax + ox, hi, az + oz), color, 0, up);
  kit.quad(v(ax, lo, az), v(bx, lo, bz), v(bx + ox, lo, bz + oz), v(ax + ox, lo, az + oz), color, 0, down);
}
/** One front door, on the longest wall that opens onto clear ground. */
function entrance(kit, b, world) {
  const r = b.r, sign = area(r) > 0 ? 1 : -1;
  const edges = r.map(([ax, az], i) => { const [bx, bz] = r[(i + 1) % r.length]; return { ax, az, bx, bz, L: Math.hypot(bx - ax, bz - az) }; })
    .filter((e) => e.L > 5).sort((p, q) => q.L - p.L);
  for (const e of edges) {
    const ux = (e.bx - e.ax) / e.L, uz = (e.bz - e.az) / e.L, nx = uz * sign, nz = -ux * sign;
    const x = (e.ax + e.bx) / 2, z = (e.az + e.bz) / 2;
    if (world.buildings.some((o) => o !== b && insideRing(x + nx * 2.5, z + nz * 2.5, o.r))) continue;
    const g = world.ground(x + nx, z + nz), rot = Math.atan2(-uz, ux), at = (u, o) => [x + ux * u + nx * o, z + uz * u + nz * o];
    const box = (u, o, y, w, h, d, c) => { const [px, pz] = at(u, o); kit.box(px, y, pz, w, h, d, c, { rot }); };
    box(0, 0.06, g - 0.2, 2.2, 3.0, 0.12, 0x3b302c);                                   // doorway
    box(0, 0.13, g, 0.08, 2.8, 0.04, P.timber);
    for (const s of [-1, 1]) box(s * 1.3, 0.18, g - 0.2, 0.34, 3.3, 0.36, P.sandstoneLight);   // jambs
    box(0, 0.28, g + 3.1, 3.3, 0.38, 0.56, P.sandstoneLight);                            // hood
    box(0, 0.6, g - 0.3, 3.4, 0.36, 1.1, P.bluestone);                                   // landing step
    return;
  }
}
function addBuilding(kit, b, world) {
  const st = styleOf(b), y0 = b.y0 - 0.6, H = b.h, top = b.y + H, r = b.r;
  const box = obb(r), rectish = Math.abs(area(r)) / (box.length * box.width) > 0.86;
  const pitched = b.roof !== 'flat' && rectish && H < 13 && box.width < 16 && !b.holes;
  const rise = pitched ? Math.min(box.width * 0.28, 3.6) : 0;
  const wallTop = pitched ? top - rise * 0.6 : top;
  for (const [ring, flip] of [[r, 1], ...(b.holes || []).map((h) => [h, -1])]) {
    const sign = (area(ring) > 0 ? 1 : -1) * flip;
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], L = Math.hypot(bx - ax, bz - az);
      const n = new THREE.Vector3((bz - az) * sign, 0, -(bx - ax) * sign).normalize();
      const v = (x, y, z) => new THREE.Vector3(x, y, z), vb = y0 - b.y, vt = wallTop - b.y;
      kit.quad(v(ax, y0, az), v(bx, y0, bz), v(bx, wallTop, bz), v(ax, wallTop, az), st.wall, 10, n,
        [[0, vb, L, vt], [L, vb, L, vt], [L, vt, L, vt], [0, vt, L, vt]], [st.fh, st.bay]);
      if (st.detail && L > 2.5) {   // stone base, floor ledges and cornice
        band(kit, v, n, ax, az, bx, bz, y0, b.y + 0.9, 0.12, P.bluestone);
        for (let y = b.y + st.fh * 2; y < wallTop - 2.5; y += st.fh * 2) band(kit, v, n, ax, az, bx, bz, y - 0.11, y + 0.11, 0.1, P.sandstoneLight);
        band(kit, v, n, ax, az, bx, bz, wallTop - 0.4, wallTop - 0.05, 0.28, P.sandstoneLight);
      }
      if (!pitched && H > 6) {   // parapet
        const up = 0.55;
        kit.quad(v(ax, wallTop, az), v(bx, wallTop, bz), v(bx, wallTop + up, bz), v(ax, wallTop + up, az), st.wall, 0, n);
      }
    }
  }
  if (st.detail && b.h > 4) entrance(kit, b, world);
  if (pitched) {
    kit.roof(box.cx, wallTop, box.cz, box.length, box.width, rise, st.roof,
      { rot: box.rot, hip: hash(b.id) % 3 ? box.width / 2 : 0, gableColor: st.wall, gableSurf: SURF.plain });
    kit.flat(r, wallTop - 0.02, st.roof);
  } else {
    kit.flat(r, wallTop, st.roof, { holes: b.holes || [] });
    if (Math.abs(area(r)) > 500) {   // rooftop plant
      const h = hash(b.id + 'p');
      for (let i = 0; i < 3; i++) {
        const x = box.cx + ((h >> (i * 3)) % 9 - 4) * 1.2, z = box.cz + ((h >> (i * 3 + 2)) % 9 - 4) * 1.2;
        if (insideRing(x, z, r)) kit.box(x, wallTop, z, 3, 1.3, 2.2, P.concrete, { rot: box.rot });
      }
    }
  }
}
export function buildBuildings(scene, world, skip) {
  const chunks = new Map();
  for (const b of world.buildings) {
    if (skip.has(b.id)) continue;
    const k = Math.floor(b.r[0][0] / 250) + ',' + Math.floor(b.r[0][1] / 250);
    if (!chunks.has(k)) chunks.set(k, new Kit());
    addBuilding(chunks.get(k), b, world);
  }
  for (const kit of chunks.values()) scene.add(casts(new THREE.Mesh(kit.build(), worldMaterial)));
}

// ---------- ground ----------
/** Eight running lanes just inside a track's outer edge (ring has positive area). */
function laneLines(g, r) {
  const n = r.length, inward = (i, j) => { const dx = r[j][0] - r[i][0], dz = r[j][1] - r[i][1], L = Math.hypot(dx, dz) || 1; return [-dz / L, dx / L]; };
  const offs = r.map((p, i) => {   // mitred inward offset per vertex
    const [ax, az] = inward((i + n - 1) % n, i), [bx, bz] = inward(i, (i + 1) % n), k = 1 / Math.max(0.4, 1 + ax * bx + az * bz);
    return [(ax + bx) * k, (az + bz) * k];
  });
  const ringAt = (d) => { g.beginPath(); r.forEach(([x, z], i) => (i ? g.lineTo : g.moveTo).call(g, x + offs[i][0] * d, z + offs[i][1] * d)); g.closePath(); };
  g.lineJoin = 'round';
  ringAt(5.3); g.strokeStyle = '#a4573b'; g.lineWidth = 10.2; g.stroke();
  g.strokeStyle = '#e4d8c4'; g.lineWidth = 0.28;
  for (let lane = 0; lane <= 8; lane++) { ringAt(0.4 + lane * 1.22); g.stroke(); }
}
function paintGround(world, scale) {
  const [x0, z0, x1, z1] = world.bounds, W = Math.round((x1 - x0) * scale), H = Math.round((z1 - z0) * scale);
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = make(W, H), g = c.getContext('2d'), m = make(W >> 1, H >> 1), mg = m.getContext('2d');
  g.setTransform(scale, 0, 0, scale, -x0 * scale, -z0 * scale);
  mg.setTransform(scale / 2, 0, 0, scale / 2, -x0 * scale / 2, -z0 * scale / 2);
  mg.fillStyle = '#000'; mg.fillRect(x0, z0, x1 - x0, z1 - z0);
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  g.fillStyle = '#a3917a'; g.fillRect(x0, z0, x1 - x0, z1 - z0);
  const poly = (ctx, r) => { ctx.beginPath(); r.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z))); ctx.closePath(); ctx.fill(); };
  // mask: red = cobbles/pavers, green = grass
  const COL = { grass: [hex(P.lawn), '#0f0'], garden: [hex(P.garden), '#0f0'], wood: ['#76653a', '#0a0'], pitch: ['#848a42', '#0f0'],
    track: ['#a4573b', '#000'], water: [hex(P.water), '#000'], paving: [hex(P.paving), '#f00'], parking: ['#7c7270', '#000'] };
  for (const a of world.areas) { const [col, mask] = COL[a.k]; g.fillStyle = col; poly(g, a.r); mg.fillStyle = mask; poly(mg, a.r); }
  for (const a of world.areas) if (a.k === 'track' && a.r.length > 12) laneLines(g, a.r);
  const road = (ctx, p, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); p.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z))); ctx.stroke(); };
  const major = /primary|secondary|tertiary|residential|unclassified/;
  for (const r of world.roads) if (major.test(r.k)) { road(g, r.p, r.w + 5, '#b7a489'); road(mg, r.p, r.w + 5, '#f00'); }
  // asphalt goes on as geometry (roads.js); cobbled and paved lanes keep their setts here
  for (const r of world.roads) if (drivable(r)) {
    const tar = asphalted(r);
    road(g, r.p, r.w, tar ? '#615c59' : '#827974'); road(mg, r.p, r.w, tar ? '#000' : '#f00');
  }
  for (const r of world.roads) if (!major.test(r.k) && r.k !== 'service') {
    const col = r.k === 'cycleway' ? '#8f6a5c' : r.k === 'steps' ? '#998a7c' : r.s === 'gravel' || r.s === 'unpaved' ? '#b59a72' : hex(P.paving);
    road(g, r.p, r.w, col); road(mg, r.p, r.w, '#f00');
  }
  // fallen leaves pooled under every tree
  let s = 99; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const leaf = ['#c9822f', '#b4521f', '#d9a63a', '#8f3a22', '#a9702c'];
  for (const [x, z] of world.trees) for (let i = 0; i < 70; i++) {
    const a = rnd() * 7, d = Math.sqrt(rnd()) * 6.5;
    g.fillStyle = leaf[(rnd() * 5) | 0]; g.globalAlpha = 0.75 * (1 - d / 8);
    g.fillRect(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.35 + rnd() * 0.45, 0.3 + rnd() * 0.35);
  }
  g.globalAlpha = 1;
  return [c, m];
}

export function buildGround(scene, world, renderer, phone) {
  const [x0, z0, x1, z1] = world.bounds;
  const scale = Math.min(phone ? 1.35 : 2.7, renderer.capabilities.maxTextureSize / Math.max(x1 - x0, z1 - z0));
  const [canvas, mask] = paintGround(world, scale);
  const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.flipY = false; t.anisotropy = 8; return t; };
  const mat = shaderMaterial(/* glsl */`
    varying vec3 vW, vN; varying vec2 vUv;
    void main(){ vW = position; vN = normal; vUv = uv; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.0); }`,
  /* glsl */`
    uniform sampler2D uMap, uMask; varying vec3 vW, vN; varying vec2 vUv;
    void main(){
      vec3 a = texture2D(uMap, vUv).rgb; vec3 m = texture2D(uMask, vUv).rgb; vec2 p = vW.xz;
      float near = 1.0 - smoothstep(0.05, 0.3, max(fwidth(p.x), fwidth(p.y)));
      a *= 0.90 + 0.20*noise(p*0.06); a *= 0.94 + 0.12*noise(p*0.5);
      // grass: warm patches and blades
      a = mix(a, a*vec3(1.22,1.02,0.72), m.g*smoothstep(0.45,0.75,noise(p*0.11+17.0)));
      a *= 1.0 + m.g*near*(noise(p*vec2(7.0,3.0))-0.5)*0.35;
      // cobbles
      float row = floor(p.y/0.28); vec2 q = vec2(p.x/0.42 + 0.5*mod(row,2.0) + noise(vec2(row,0.5))*0.3, p.y/0.28);
      vec2 f = fract(q); float gap = 1.0 - step(0.09,f.x)*step(0.13,f.y);
      a *= 1.0 + m.r*near*((noise(floor(q)*3.1+0.5)-0.5)*0.28 - gap*0.20);
      vec3 n = normalize(vN);
      vec3 col = twoTone(a, n, shadowAt(vW, n));
      gl_FragColor = vec4(tone(applyFog(col, vW)), 1.0);
    }`, { uMap: { value: tex(canvas) }, uMask: { value: tex(mask) } });

  const terrain = (m, offset, keep, uvOf, material) => {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j < m.nz; j++) for (let i = 0; i < m.nx; i++) {
      let x = m.x0 + i * m.step, z = m.z0 + j * m.step;
      if (uvOf) { x = Math.min(x, x1); z = Math.min(z, z1); }
      pos.push(x, uvOf ? world.ground(x, z) : world.heights[offset + j * m.nx + i] - 0.6, z); uv.push(...(uvOf ? uvOf(x, z) : [0, 0]));
    }
    for (let j = 0; j < m.nz - 1; j++) for (let i = 0; i < m.nx - 1; i++) {
      const a = j * m.nx + i, b = a + 1, c = a + m.nx, d = c + 1;
      const cx = m.x0 + i * m.step, cz = m.z0 + j * m.step;
      if (!keep(cx, cz, m.step)) continue;
      const cut = uvOf && (world.patches || []).some(({ box, fine }) => fine !== false && cx - 4 < box[2] && cx + m.step + 4 > box[0] && cz - 4 < box[3] && cz + m.step + 4 > box[1]);
      if (!cut) { idx.push(a, c, b, b, c, d); continue; }
      const N = 10, first = pos.length / 3;
      for (let v = 0; v <= N; v++) for (let u = 0; u <= N; u++) {
        const x = Math.min(cx + (u / N) * m.step, x1), z = Math.min(cz + (v / N) * m.step, z1);
        pos.push(x, world.ground(x, z), z); uv.push(...uvOf(x, z));
      }
      for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
        const p = first + v * (N + 1) + u;
        idx.push(p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, material));
  };
  terrain(world.core, 0, () => true, (x, z) => [(x - x0) / (x1 - x0), (z - z0) / (z1 - z0)], mat);
  const far = shaderMaterial(/* glsl */`varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.0); }`,
    /* glsl */`varying vec3 vW; void main(){
      vec3 a = mix(vec3(0.55,0.45,0.36), vec3(0.62,0.40,0.24), smoothstep(0.45,0.7,noise(vW.xz*0.025)));
      a *= 0.85 + 0.3*noise(vW.xz*0.09);
      gl_FragColor = vec4(tone(applyFog(twoTone(a, vec3(0.0,1.0,0.0), 1.0), vW)), 1.0); }`);
  terrain(world.outer, world.core.nx * world.core.nz, (x, z, s) => !(x > x0 && x + s < x1 && z > z0 && z + s < z1), null, far);

  // Melbourne's city centre on the southern horizon (impression only)
  const kit = new Kit(); let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) {
    const x = -300 + rnd() * 1300, z = 1300 + rnd() * 900, h = 30 + rnd() * rnd() * 220;
    kit.box(x, world.ground(x, z) - 5, z, 25 + rnd() * 25, h, 25 + rnd() * 25, [0x8f8890, 0x9d9088, 0x7f8592][i % 3], { surf: SURF.curtain });
  }
  scene.add(new THREE.Mesh(kit.build(), worldMaterial));
}

// ---------- landmarks ----------
export async function loadLandmarks(scene, world, only = null) {
  const { LANDMARKS } = await import('./landmarks/index.js');
  const out = { replaced: new Set(), colliders: [], clear: [], report: [] };
  const mods = [], patches = [];
  const byId = (id) => { const x = world.byId.get(id); if (!x) throw new Error('no building ' + id); return x; };
  for (const slug of LANDMARKS) {   // load first: ground patches must be in place before anything is built on them
    if (only && !only.includes(slug)) continue;
    try {
      const lm = (await import(`./landmarks/${slug}.js`)).default;
      patches.push(...(lm.terrain?.({ world, ground: world.ground, b: byId }) || []));
      mods.push([slug, lm]);
    } catch (e) {
      console.error(`landmark ${slug} failed:`, e);
      out.report.push({ slug, ok: false, error: String(e) });
    }
  }
  applyPatches(world, patches);
  // then the mapped stairways: real level changes for them, before anything is built on the ground
  const stairs = (world.stairs = planStairs(world, new Set(mods.flatMap(([, lm]) => lm.replaces || []))));
  applyPatches(world, stairs.patches);
  out.colliders.push(...stairs.colliders);
  out.clear.push(...stairs.clear);
  for (const [slug, lm] of mods) {
    try {
      const kit = new Kit();
      const res = lm.build({ kit, world, ground: world.ground, b: byId }) || {};
      const tris = kit.triangles;
      if (tris) { const mesh = casts(new THREE.Mesh(kit.build(), worldMaterial)); mesh.name = 'lm:' + slug; scene.add(mesh); }
      for (const id of lm.replaces || []) out.replaced.add(id);
      const col = res.colliders ?? (lm.replaces || []).map((id) => world.byId.get(id)).filter(Boolean).map((b) => ({ r: b.r, top: b.y + b.h }));
      out.colliders.push(...col.map((c) => (Array.isArray(c) ? { r: c, top: 1e4 } : c)));
      out.clear.push(...(res.clear || []));
      out.report.push({ slug, ok: true, tris: Math.round(tris), name: lm.name });
    } catch (e) {
      console.error(`landmark ${slug} failed:`, e);
      out.report.push({ slug, ok: false, error: String(e) });
    }
  }
  return out;
}

// ---------- collision ----------
export function createCollision(rings) {
  const cell = 16, grid = new Map();
  for (const o of rings) {
    const xs = o.r.map((p) => p[0]), zs = o.r.map((p) => p[1]);
    for (let i = Math.floor((Math.min(...xs) - 1) / cell); i <= Math.floor((Math.max(...xs) + 1) / cell); i++)
      for (let j = Math.floor((Math.min(...zs) - 1) / cell); j <= Math.floor((Math.max(...zs) + 1) / cell); j++) {
        const k = i * 4096 + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o);
      }
  }
  const near = (x, z) => grid.get(Math.floor(x / cell) * 4096 + Math.floor(z / cell)) || [];
  return {
    /** Top of the solid containing (x,z), or -Infinity. */
    solidTop(x, z) { let t = -Infinity; for (const o of near(x, z)) if (insideRing(x, z, o.r)) t = Math.max(t, o.top); return t; },
    /** Push a circle of radius rad out of every wall. Mutates p {x,z}. */
    resolve(p, rad) {
      for (let pass = 0; pass < 2; pass++) for (const o of near(p.x, p.z)) {
        const r = o.r; let best = 1e9, bx = 0, bz = 0;
        for (let i = 0; i < r.length; i++) {
          const [ax, az] = r[i], [cx, cz] = r[(i + 1) % r.length], dx = cx - ax, dz = cz - az;
          const u = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1)));
          const qx = ax + dx * u, qz = az + dz * u, d = Math.hypot(p.x - qx, p.z - qz);
          if (d < best) { best = d; bx = qx; bz = qz; }
        }
        const inside = insideRing(p.x, p.z, r);
        if (inside || best < rad) {
          let nx = p.x - bx, nz = p.z - bz; const L = Math.hypot(nx, nz) || 1e-3; nx /= L; nz /= L;
          if (inside) { nx = -nx; nz = -nz; }
          p.x = bx + nx * rad; p.z = bz + nz * rad;
        }
      }
      return p;
    },
  };
}
