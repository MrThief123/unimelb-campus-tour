// Painted sky and the time-of-day table (Parkville, mid April).
import * as THREE from 'three';
import { U, shaderMaterial } from './shading.js';

//        hour   skyTop    skyMid    horizon   horizonSun sunTint              shadeMul              bounce               night fog
const KEYS = [
  [0, 0x0b1230, 0x18224a, 0x2c3560, 0x2c3560, [0.34, 0.40, 0.62], [0.30, 0.35, 0.55], [0.02, 0.02, 0.03], 1.0, 1.0],
  [5.8, 0x162048, 0x34406e, 0x6a5d7e, 0x8c6270, [0.36, 0.38, 0.55], [0.32, 0.36, 0.55], [0.03, 0.02, 0.02], 0.9, 1.3],
  [7.0, 0x5272a6, 0x93a0bc, 0xe0b59a, 0xffbd7c, [1.10, 0.80, 0.58], [0.50, 0.50, 0.66], [0.12, 0.07, 0.04], 0.15, 1.7],
  [9.5, 0x5d8cc4, 0x97b8d6, 0xd9d3c6, 0xf0dcc0, [1.10, 1.00, 0.88], [0.56, 0.60, 0.74], [0.11, 0.08, 0.05], 0, 1.1],
  [12.5, 0x4f86c6, 0x8fb6da, 0xd2d8d6, 0xe8e2d2, [1.10, 1.04, 0.95], [0.56, 0.62, 0.77], [0.10, 0.08, 0.05], 0, 0.8],
  [15.2, 0x5482ba, 0x9fb6ca, 0xe3cfb4, 0xffd79c, [1.18, 1.00, 0.78], [0.58, 0.55, 0.64], [0.14, 0.09, 0.05], 0, 1.0],
  [16.6, 0x5a78ac, 0xb2adb4, 0xeec194, 0xffbc68, [1.28, 0.93, 0.62], [0.62, 0.52, 0.55], [0.18, 0.10, 0.05], 0, 1.25],
  [17.6, 0x47598e, 0x9a82a0, 0xe89c76, 0xff8a48, [1.20, 0.70, 0.46], [0.55, 0.45, 0.55], [0.14, 0.07, 0.04], 0.2, 1.35],
  [18.6, 0x1c2854, 0x424a7a, 0x7c647e, 0xb06660, [0.45, 0.40, 0.55], [0.36, 0.38, 0.58], [0.04, 0.03, 0.03], 0.85, 1.2],
  [24, 0x0b1230, 0x18224a, 0x2c3560, 0x2c3560, [0.34, 0.40, 0.62], [0.30, 0.35, 0.55], [0.02, 0.02, 0.03], 1.0, 1.0],
];
const LAT = -37.8 * Math.PI / 180, DEC = 11.3 * Math.PI / 180;
const a = new THREE.Color(), b = new THREE.Color();

export function setTime(hour) {
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= hour) i++;
  const k0 = KEYS[i], k1 = KEYS[i + 1], t = Math.min(Math.max((hour - k0[0]) / (k1[0] - k0[0]), 0), 1);
  ['uSkyTop', 'uSkyMid', 'uHorizon', 'uHorizonSun'].forEach((n, j) => U[n].value.copy(a.set(k0[j + 1])).lerp(b.set(k1[j + 1]), t));
  ['uSunTint', 'uShadeMul', 'uBounce'].forEach((n, j) => U[n].value.setRGB(...k0[5 + j].map((v, c) => v + (k1[5 + j][c] - v) * t)));
  U.uNight.value = k0[8] + (k1[8] - k0[8]) * t;
  const f = k0[9] + (k1[9] - k0[9]) * t;
  U.uFog.value.set(0.00032 * f, 0.00018 * f, 1 / 35, 0.92);
  const H = (hour - 12.33) * 15 * Math.PI / 180;
  const east = -Math.cos(DEC) * Math.sin(H);
  const north = Math.cos(LAT) * Math.sin(DEC) - Math.sin(LAT) * Math.cos(DEC) * Math.cos(H);
  let up = Math.sin(LAT) * Math.sin(DEC) + Math.cos(LAT) * Math.cos(DEC) * Math.cos(H);
  if (up < -0.05) U.uSunDir.value.set(-0.4, 0.75, -0.5).normalize();             // moon
  else U.uSunDir.value.set(east, Math.max(up, 0.09), -north).normalize();
}

export function createSky(scene) {
  const mat = shaderMaterial(/* glsl */`
    varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.0); gl_Position = p.xyww; }`,
  /* glsl */`
    varying vec3 vDir;
    void main(){
      vec3 d = normalize(vDir); float h = clamp(d.y, 0.0, 1.0);
      vec3 sky = h < 0.18 ? mix(horizonColor(d), uSkyMid, smoothstep(0.0,0.18,h)) : mix(uSkyMid, uSkyTop, smoothstep(0.18,0.75,h));
      float c = max(dot(d, uSunDir), 0.0);
      vec3 sunc = mix(uHorizonSun, vec3(1.0,0.92,0.75), 0.4) * (1.0 - 0.6*uNight);
      sky += sunc * (0.16*pow(c,8.0) + 0.30*pow(c,80.0));
      sky += sunc * smoothstep(0.9993,0.9996,c) * 1.6;
      // streaked evening cloud
      vec2 q = d.xz / (d.y + 0.16);
      vec2 p = vec2(q.x*0.8 + q.y*0.3, q.y*2.2 - q.x*0.4)*5.0 + vec2(uTime*0.012, 0.0);
      float n = noise(p)*0.55 + noise(p*2.7+31.0)*0.3 + noise(p*7.3+7.0)*0.15;
      float cl = smoothstep(0.50,0.74,n) * smoothstep(0.02,0.18,d.y);
      vec3 cc = mix(uSkyMid*1.05 + 0.08, uHorizonSun*1.12, 0.35 + 0.6*pow(c,2.0));
      sky = mix(sky, cc*(1.0-0.65*uNight), cl*0.75);
      sky += uNight * step(0.985, noise(d.xz/(d.y+0.3)*220.0)) * smoothstep(0.1,0.5,d.y) * 0.7;
      gl_FragColor = vec4(tone(sky), 1.0);
    }`, {}, { side: THREE.BackSide, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat);
  sky.frustumCulled = false; sky.renderOrder = 10; scene.add(sky);
}
