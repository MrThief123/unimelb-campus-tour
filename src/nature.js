// Autumn trees (two LOD tiers, instanced), leaves on the ground near the player, and leaves in the air.
import * as THREE from 'three';
import { shaderMaterial, casts } from './shading.js';
import { Kit, insideRing } from './kit.js';

const rng = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
function prototype(kind, detail) {
  const r = rng(kind * 977 + 13), kit = new Kit(), BARK = 0x5a4031;
  const gum = kind === 4, H = gum ? 13 : 11, crown = gum ? 3.6 : 4.8;
  kit.cylinder(0, -0.3, 0, 0.34, H * 0.45, gum ? 0xb6a38c : BARK, { seg: detail ? 7 : 4, rTop: 0.22, open: true });
  const clumps = detail ? 17 : 4, centres = [];
  for (let i = 0; i < clumps; i++) {
    const a = i * 2.39996, t = (i + 0.5) / clumps;
    const y = H * 0.48 + t * H * 0.46 + (r() - 0.5), rad = crown * Math.sqrt(1 - Math.pow(t * 1.6 - 0.65, 2) * 0.8) * (0.35 + r() * 0.5);
    centres.push([Math.cos(a) * rad, y, Math.sin(a) * rad]);
  }
  if (detail) for (let i = 0; i < clumps; i += 3) kit.beam([0, H * 0.34 + r() * 1.5, 0], centres[i], 0.13, BARK);
  for (const [x, y, z] of centres) {
    const size = detail ? 1.35 + r() * 0.75 : 2.9;
    const g = new THREE.IcosahedronGeometry(size, detail ? 1 : 0);
    const p = g.attributes.position, n = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      n.set([v.x, v.y * 0.8 + 0.25, v.z], i * 3);                  // smooth, slightly up-biased normals
      const j = 0.82 + 0.36 * Math.abs(Math.sin(v.x * 7.1 + v.y * 11.3 + v.z * 5.7));
      p.setXYZ(i, p.getX(i) * j + x, p.getY(i) * j * 0.82 + y, p.getZ(i) * j + z);
    }
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    const shade = 0.82 + 0.3 * ((y - H * 0.45) / (H * 0.55)) + (r() - 0.5) * 0.12, c = Math.min(shade, 1);
    kit.add(g, new THREE.Color(c, c, c), 7);
  }
  return kit.build();
}

const treeMat = shaderMaterial(/* glsl */`
  attribute vec3 color; attribute float surf; varying vec3 vW, vN, vC; varying float vLeaf;
  void main(){
    mat4 m = modelMatrix * instanceMatrix;
    vLeaf = step(6.5, surf); vec3 tint = vec3(1.0);
    #ifdef USE_INSTANCING_COLOR
    tint = instanceColor;
    #endif
    vC = color * mix(vec3(1.0), tint, vLeaf);
    vec4 wp = m * vec4(position,1.0);
    wp.xz += vLeaf * 0.07 * vec2(sin(uTime*1.3 + wp.x*0.3 + wp.y), cos(uTime*1.1 + wp.z*0.3));
    vW = wp.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * wp;
  }`.replace('attribute vec3 color;', 'uniform float uTime; attribute vec3 color;'),
/* glsl */`
  varying vec3 vW, vN, vC; varying float vLeaf;
  void main(){
    vec3 n = normalize(vN); vec3 view = normalize(cameraPosition - vW);
    vec3 a = vC;
    if (vLeaf > 0.5) {
      float d = noise(vec2(vW.x + vW.z*0.7, vW.y - vW.z*0.4)*3.2);
      if (d > 0.56 && abs(dot(n, view)) < 0.55) discard;          // ragged leaf edges
      a *= 0.78 + 0.45*noise(vec2(vW.x - vW.z*0.5, vW.y + vW.x*0.3)*1.7);
    }
    vec3 col = twoTone(a, n, mix(shadowAt(vW, n), 1.0, 0.25*vLeaf));
    // warm glow through the crown when backlit
    col += vLeaf * a * uSunTint * 0.35 * pow(max(dot(-view, uSunDir), 0.0), 3.0);
    gl_FragColor = vec4(tone(applyFog(col, vW)), 1.0);
  }`, {}, { side: THREE.DoubleSide });

// plane (gold), elm (amber), oak (burnt orange), maple (deep red), gum (muted evergreen)
const TINTS = [[0xe0ab35, 0xd69a2b, 0xc9a23c], [0xd98427, 0xc8741f, 0xe09a2e], [0xbd5a1e, 0xaa4a1b, 0xc96a22], [0x9c2f20, 0xb23a22, 0x842820], [0x78794a, 0x6c7348, 0x858050]];

export function createTrees(scene, world, cleared, nearR = 120) {
  const r = rng(4242);
  const list = world.trees.filter(([x, z]) => !cleared.some((ring) => insideRing(x, z, ring))).map(([x, z]) => {
    const q = r(), kind = q < 0.28 ? 0 : q < 0.5 ? 1 : q < 0.73 ? 2 : q < 0.86 ? 3 : 4;
    const s = 0.62 + r() * 0.55, col = new THREE.Color(TINTS[kind][(r() * 3) | 0]).multiplyScalar(0.92 + r() * 0.18);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, world.ground(x, z), z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 7), new THREE.Vector3(s, s * (0.9 + r() * 0.2), s));
    return { x, z, kind, m, col };
  });
  const tiers = [0, 1, 2, 3, 4].map((kind) => [true, false].map((detail) => {
    const n = list.filter((t) => t.kind === kind).length;
    const mesh = new THREE.InstancedMesh(prototype(kind, detail), treeMat, Math.max(n, 1));
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(n, 1) * 3), 3);
    mesh.frustumCulled = false; scene.add(casts(mesh)); return mesh;
  }));
  let last = null;
  return {
    list,
    update(focus) {
      if (last && Math.hypot(focus.x - last.x, focus.z - last.z) < 18) return;
      last = { x: focus.x, z: focus.z };
      const count = tiers.map(() => [0, 0]);
      for (const t of list) {
        const lod = Math.hypot(t.x - focus.x, t.z - focus.z) < nearR ? 0 : 1, i = count[t.kind][lod]++;
        tiers[t.kind][lod].setMatrixAt(i, t.m); tiers[t.kind][lod].setColorAt(i, t.col);
      }
      tiers.forEach((pair, k) => pair.forEach((mesh, lod) => { mesh.count = count[k][lod]; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }));
    },
  };
}

export function createLeaves(scene, world, phone) {
  const N = phone ? 900 : 2400, F = phone ? 70 : 160, R = 22;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.09, 0, 0, 0, 0, 0.06, 0.09, 0, 0, -0.09, 0, 0, 0.09, 0, 0, 0, 0, -0.06], 3));
  const mat = shaderMaterial(/* glsl */`
    varying vec3 vW, vC;
    void main(){ vec4 wp = modelMatrix*instanceMatrix*vec4(position,1.0); vW = wp.xyz; vC = instanceColor; gl_Position = projectionMatrix*viewMatrix*wp; }`,
  /* glsl */`
    varying vec3 vW, vC;
    void main(){ vec3 n = vec3(0.0,1.0,0.0); vec3 col = twoTone(vC, n, shadowAt(vW,n)); gl_FragColor = vec4(tone(applyFog(col, vW)),1.0); }`,
  {}, { side: THREE.DoubleSide });
  const make = (n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; scene.add(m); return m; };
  const ground = make(N), air = make(F), r = rng(31), col = new THREE.Color(), tints = [0xd99a32, 0xc4671f, 0xa23a22, 0xe0b344, 0x8c5a2a];
  const seeds = Array.from({ length: N + F }, () => ({ x: r() * 2 * R, z: r() * 2 * R, a: r() * 7, s: 0.7 + r() * 0.8, y: r() * 9, v: 0.5 + r() * 0.7 }));
  seeds.forEach((q, i) => { const m = i < N ? ground : air; m.setColorAt(i < N ? i : i - N, col.set(tints[(r() * 5) | 0])); });
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const wrap = (v, c) => c - R + ((((v - c + R) % (2 * R)) + 2 * R) % (2 * R));
  let last = null;
  return {
    update(focus, t) {
      if (!last || Math.hypot(focus.x - last.x, focus.z - last.z) > 4) {
        last = { x: focus.x, z: focus.z };
        for (let i = 0; i < N; i++) {
          const q = seeds[i], x = wrap(q.x, focus.x), z = wrap(q.z, focus.z);
          M.compose(P.set(x, world.ground(x, z) + 0.02, z), Q.setFromEuler(E.set(0, q.a, 0)), S.setScalar(q.s)); ground.setMatrixAt(i, M);
        }
        ground.instanceMatrix.needsUpdate = true;
      }
      for (let i = 0; i < F; i++) {
        const q = seeds[N + i], x = wrap(q.x + Math.sin(t * q.v + q.a) * 1.4 + t * 0.6, focus.x), z = wrap(q.z + Math.cos(t * 0.7 + q.a) * 1.1, focus.z);
        const y = world.ground(x, z) + (((q.y - t * q.v) % 9) + 9) % 9;
        M.compose(P.set(x, y, z), Q.setFromEuler(E.set(t * 2 * q.v + q.a, q.a + t, t * q.v)), S.setScalar(q.s * 0.65)); air.setMatrixAt(i, M);
      }
      air.instanceMatrix.needsUpdate = true;
    },
  };
}
