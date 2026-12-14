// One look for everything: two-tone sun + hue-keeping shade + one shadow map + fog to the horizon colour.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;               // colours are authored as they should appear

function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4);
  let s = 12345; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.length; i++) d[i] = rnd() * 256;
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export const U = {
  uSunDir: { value: new THREE.Vector3(-0.6, 0.3, -0.7).normalize() },
  uSunTint: { value: new THREE.Color() }, uShadeMul: { value: new THREE.Color() }, uBounce: { value: new THREE.Color() },
  uSkyTop: { value: new THREE.Color() }, uSkyMid: { value: new THREE.Color() },
  uHorizon: { value: new THREE.Color() }, uHorizonSun: { value: new THREE.Color() },
  uFog: { value: new THREE.Vector4(0.00035, 0.00012, 1 / 35, 0.92) },
  uNight: { value: 0 }, uTime: { value: 0 }, uNoise: { value: noiseTexture() },
  uShadowMap: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uShadowTexel: { value: 1 / 2048 },
};

export const GLSL = /* glsl */`
uniform vec3 uSunDir, uSunTint, uShadeMul, uBounce, uSkyTop, uSkyMid, uHorizon, uHorizonSun;
uniform vec4 uFog; uniform float uNight, uTime, uShadowTexel; uniform sampler2D uNoise, uShadowMap; uniform mat4 uShadowMat;
float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
float noise(vec2 p){ return texture2D(uNoise, p/256.0).r; }
float shadowAt(vec3 wp, vec3 n){
  vec4 sc = uShadowMat * vec4(wp + n*0.25, 1.0); vec3 p = sc.xyz/sc.w;
  vec2 e = abs(p.xy - 0.5)*2.0; float rim = smoothstep(0.8, 1.0, max(e.x, e.y));
  if (rim >= 1.0 || p.z > 1.0) return 1.0;
  // bilinear-weighted 3x3 filter: no stair steps on long, low-sun shadows
  vec2 t = p.xy/uShadowTexel - 0.5, f = fract(t), base = (floor(t) + 0.5)*uShadowTexel;
  float s = 0.0;
  for (int i=-1;i<=2;i++) for (int j=-1;j<=2;j++) {
    float w = (i == -1 ? 1.0 - f.x : i == 2 ? f.x : 1.0) * (j == -1 ? 1.0 - f.y : j == 2 ? f.y : 1.0);
    s += w*step(p.z - 0.0008, texture2D(uShadowMap, base + vec2(float(i),float(j))*uShadowTexel).r);
  }
  return mix(s/9.0, 1.0, rim);
}
vec3 twoTone(vec3 albedo, vec3 n, float shadow){
  float ndl = dot(n, uSunDir);
  float lit = smoothstep(-0.02, 0.14, ndl) * shadow;
  float wall = 1.0 - abs(n.y);
  vec3 sun = albedo * uSunTint;
  vec3 form = albedo * mix(uShadeMul, vec3(0.84,0.76,0.72)*(1.0-0.7*uNight), 0.45) + albedo*uBounce*wall;
  vec3 cast_ = albedo * uShadeMul + albedo*uBounce*wall*0.5;
  vec3 shade = ndl < 0.0 ? form : cast_;
  float cap = 0.72 * luma(sun) / max(luma(shade), 1e-4);
  shade *= mix(min(1.0, cap), 1.0, uNight);
  sun *= mix(1.0, mix(0.86, 1.05, clamp(ndl,0.0,1.0)), wall);
  return mix(shade, sun, lit);
}
vec3 horizonColor(vec3 dir){
  float s = pow(max(dot(normalize(dir.xz + 1e-5), normalize(uSunDir.xz + 1e-5)), 0.0), 3.0);
  return mix(uHorizon, uHorizonSun, s);
}
vec3 applyFog(vec3 col, vec3 wp){
  vec3 v = wp - cameraPosition; float d = length(v);
  float fd = 1.0 - exp(-uFog.x*d);
  float k = uFog.z, cy = max(cameraPosition.y, -10.0), py = max(wp.y, -10.0), dy = py - cy;
  float h = abs(dy) > 0.01 ? (exp(-k*cy) - exp(-k*py))/(k*dy)*d : exp(-k*cy)*d;
  float fh = 1.0 - exp(-uFog.y*h);
  float f = min(1.0 - (1.0-fd)*(1.0-fh), uFog.w);
  col = mix(col, vec3(dot(col, vec3(0.299,0.587,0.114))), 0.15*f);
  return mix(col, horizonColor(v/d), f);
}
vec3 tone(vec3 c){ vec3 o = max(c - 0.8, 0.0); return min(c, 0.8) + 0.2*(1.0 - exp(-o/0.2)); }
`;

export function shaderMaterial(vertexShader, fragmentShader, uniforms = {}, opts = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...uniforms }, vertexShader, fragmentShader: GLSL + fragmentShader, ...opts,
  });
}

const VERT = /* glsl */`
attribute vec3 color; attribute float surf; attribute vec4 fac; attribute vec2 sty;
varying vec3 vW, vN, vC; varying float vSurf; varying vec4 vFac; varying vec2 vSty;
void main(){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  #endif
  vec4 wp = m * vec4(position,1.0);
  vW = wp.xyz; vN = mat3(m) * normal; vC = color; vSurf = surf; vFac = fac; vSty = sty;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

// Surface codes (attribute `surf`): 0 plain, 1 glass, 2 ashlar stone, 3 brick, 4 slate/tile roof, 5 lamp,
// 6 curtain wall, 10 generic building facade with procedural windows.
const FRAG = /* glsl */`
varying vec3 vW, vN, vC; varying float vSurf; varying vec4 vFac; varying vec2 vSty;
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  vec3 a = vC; vec3 emit = vec3(0.0); float glass = 0.0;
  int s = int(vSurf + 0.5);
  float u = abs(n.x) > abs(n.z) ? vW.z : vW.x;
  float fw = max(fwidth(u), fwidth(vW.y));
  float detail = 1.0 - smoothstep(0.08, 0.35, fw);        // fade fine pattern before it shimmers
  if (s == 2 || s == 3) {
    vec2 size = s == 2 ? vec2(0.95, 0.42) : vec2(0.46, 0.17);
    float row = floor(vW.y/size.y); vec2 p = vec2(u/size.x + 0.5*mod(row,2.0), vW.y/size.y);
    float id = noise(floor(p)*7.31 + 0.5);
    a *= 1.0 + (id - 0.5)*(s == 2 ? 0.20 : 0.26)*detail;
    vec2 f = fract(p)*size; a *= 1.0 - 0.14*detail*(1.0 - step(0.025, min(f.x, f.y)));
    a *= 0.94 + 0.12*noise(vec2(u, vW.y)*0.35);
  } else if (s == 4) {
    float row = vW.y/0.28; a *= 1.0 + (noise(vec2(floor(u/0.35), floor(row))*3.7+0.5) - 0.5)*0.22*detail;
    a *= 1.0 - 0.16*detail*step(0.82, fract(row));
  } else if (s == 0) {
    a *= 0.95 + 0.10*noise(vec2(u, vW.y)*0.5);
  } else if (s == 1) {
    glass = 1.0;
  } else if (s == 5) {
    emit = a * (0.15 + 1.4*uNight);
  } else if (s == 6) {
    vec2 p = vec2(u/1.5, vW.y/3.6); vec2 f = fract(p);
    glass = step(0.05, f.x)*step(0.07, f.y);
    if (glass > 0.5) emit = vec3(1.0,0.72,0.38)*uNight*step(0.68, noise(floor(p)*5.1+0.5));
  } else if (s == 10) {
    float fu = vFac.x, v = vFac.y, len = vFac.z, H = vFac.w, fh = vSty.x, bw = vSty.y;
    float nb = floor((len - 0.8)/bw);
    a *= 0.95 + 0.10*noise(vec2(u, vW.y)*0.4);
    if (nb >= 1.0 && v > 0.0 && v < H - 0.7) {
      float x = (fu - (len - nb*bw)*0.5)/bw, y = v/fh; vec2 f = vec2(fract(x), fract(y));
      if (x > 0.0 && x < nb && floor(y)*fh + fh*0.82 < H - 0.5) {
        float win = step(0.24, f.x)*step(f.x, 0.76)*step(0.30, f.y)*step(f.y, 0.82);
        float trim = step(0.18, f.x)*step(f.x, 0.82)*step(0.24, f.y)*step(f.y, 0.87) - win;
        a = mix(a, a*1.22 + 0.04, trim*detail);
        float soft = 1.0 - smoothstep(0.3, 1.2, fw);
        glass = win*soft; a = mix(a, a*0.78, (1.0-soft)*0.6);
        if (win > 0.5) emit = vec3(1.0,0.72,0.38)*uNight*step(0.62, noise(vec2(floor(x), floor(y))*5.3 + floor(len*3.0)+0.5))*soft;
      }
    }
    a *= v < 0.7 ? 0.74 : 1.0;                              // base course
    a *= v > H - 0.45 ? 1.12 : 1.0;                         // eave line
  }
  float sh = shadowAt(vW, n);
  vec3 col = twoTone(a, n, sh);
  if (glass > 0.0) {
    vec3 r = reflect(normalize(vW - cameraPosition), n);
    vec3 refl = mix(horizonColor(r), uSkyTop, clamp(r.y*1.6, 0.0, 1.0));
    vec3 gc = mix(vec3(0.17,0.16,0.17)*(uSunTint*0.6+0.3), refl, 0.32) + (s==1 ? vec3(0.0) : vec3(0.0));
    col = mix(col, gc, glass);
    if (s == 1) emit = vec3(1.0,0.70,0.36)*uNight*step(0.55, noise(floor(vec2(u/1.3, vW.y/2.6))*4.7+0.5));
  }
  col = tone(applyFog(col, vW) + emit);
  gl_FragColor = vec4(col, 1.0);
}`;

export const worldMaterial = shaderMaterial(VERT, FRAG, {}, { side: THREE.DoubleSide });

// ---------- shadow map ----------
export function createShadows(renderer, size = 2048, half = 150) {
  const rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size) });
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 900);
  cam.layers.set(1);
  const depthMat = new THREE.ShaderMaterial({
    vertexShader: `void main(){ vec4 p = vec4(position,1.0);
      #ifdef USE_INSTANCING
      p = instanceMatrix * p;
      #endif
      gl_Position = projectionMatrix * modelViewMatrix * p; }`,
    fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }', side: THREE.DoubleSide, colorWrite: false,
  });
  U.uShadowTexel.value = 1 / size;
  return {
    render(scene, focus) {
      const texel = (2 * half) / size, d = U.uSunDir.value;
      // snap in light space so shadows don't shimmer
      const right = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(right);
      const sr = Math.round(focus.dot(right) / texel) * texel, su = Math.round(focus.dot(up) / texel) * texel;
      const f = right.clone().multiplyScalar(sr).addScaledVector(up, su).addScaledVector(d, focus.dot(d));
      cam.position.copy(f).addScaledVector(d, 400); cam.lookAt(f); cam.updateMatrixWorld();
      U.uShadowMap.value = null;
      scene.overrideMaterial = depthMat;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
      renderer.setRenderTarget(null); scene.overrideMaterial = null;
      U.uShadowMap.value = rt.depthTexture;
      U.uShadowMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    },
  };
}
export const casts = (mesh) => { mesh.layers.enable(1); return mesh; };
