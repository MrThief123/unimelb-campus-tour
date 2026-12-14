// The student and their bicycle: procedural figure, distance-driven step phase.
import * as THREE from 'three';
import { worldMaterial, casts } from './shading.js';
import { Kit } from './kit.js';

export const LOOKS = {
  skin: [0xf0c9a4, 0xd9a47a, 0xb97e55, 0x8a5a3b, 0x5e3b28],
  hair: [0x2a1c14, 0x6a4024, 0xb47a3a, 0x8e2f1c, 0xd8c29a, 0x1a1a1e],
  coat: [0x7a2a22, 0x2f4a3c, 0x26344f, 0xc7781f, 0x6b4a32, 0x44404a],
  scarf: [0xd9a227, 0x10245c, 0xb23a22, 0xe8dcc0, 0x3f6b52],
};
export const defaultLook = () => ({ skin: 1, hair: 0, coat: 0, scarf: 0 });

function part(fn) { const k = new Kit(); fn(k); return casts(new THREE.Mesh(k.build(), worldMaterial)); }
export function createPlayer(look) {
  const root = new THREE.Group(), body = new THREE.Group(), rider = new THREE.Group();
  root.add(body); body.add(rider);
  let limbs = {};
  const bike = new THREE.Group(); const wheels = []; const cranks = new THREE.Group();
  for (const z of [0.55, -0.55]) {
    const w = part((k) => {
      k.add(new THREE.TorusGeometry(0.33, 0.028, 6, 22), 0x231f20, 0, new THREE.Matrix4().makeRotationY(Math.PI / 2));
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; k.beam([0, Math.sin(a) * 0.32, Math.cos(a) * 0.32], [0, -Math.sin(a) * 0.32, -Math.cos(a) * 0.32], 0.012, 0x9a938c); }
    });
    w.position.set(0, 0.36, z); bike.add(w); wheels.push(w);
  }
  bike.add(part((k) => {
    const C = 0x8c2b20, t = 0.045;
    for (const [a, b] of [[[0, .36, -.55], [0, .38, -.05]], [[0, .38, -.05], [0, .86, -.2]], [[0, .36, -.55], [0, .82, -.19]], [[0, .82, -.19], [0, .88, .36]], [[0, .38, -.05], [0, .84, .38]], [[0, .36, .55], [0, 1.02, .34]]]) k.beam(a, b, t, C);
    k.box(0, 0.86, -0.22, 0.12, 0.06, 0.3, 0x3a2418); k.beam([-.26, 1.03, .34], [.26, 1.03, .34], 0.035, 0x231f20);
    k.box(0, 0.93, 0.52, 0.3, 0.2, 0.26, 0x9a7440);
  }));
  cranks.position.set(0, 0.38, -0.05);
  cranks.add(part((k) => { k.beam([0.1, 0.17, 0], [0.1, -0.17, 0], 0.03, 0x555055); k.box(0.16, 0.15, 0, 0.12, 0.03, 0.09, 0x231f20); k.box(0.16, -0.18, 0, 0.12, 0.03, 0.09, 0x231f20); }));
  bike.add(cranks); bike.visible = false; body.add(bike);

  function dress(l) {
    rider.clear();
    const skin = LOOKS.skin[l.skin], hair = LOOKS.hair[l.hair], coat = LOOKS.coat[l.coat], scarf = LOOKS.scarf[l.scarf];
    const torso = new THREE.Group(); torso.position.y = 0.86; rider.add(torso);
    torso.add(part((k) => {
      k.cylinder(0, -0.04, 0, 0.2, 0.62, coat, { seg: 10, rTop: 0.17 });
      k.cylinder(0, 0.54, 0, 0.11, 0.1, scarf, { seg: 10 }); k.box(0.07, 0.24, 0.17, 0.09, 0.34, 0.04, scarf);
      k.box(0, 0.12, -0.21, 0.27, 0.36, 0.14, 0x5a3b26);
      k.add(new THREE.SphereGeometry(0.145, 12, 9), skin, 0, new THREE.Matrix4().makeTranslation(0, 0.76, 0));
      k.add(new THREE.SphereGeometry(0.158, 12, 7, 0, 7, 0, Math.PI * 0.55), hair, 0, new THREE.Matrix4().makeRotationX(-0.45).setPosition(0, 0.775, -0.01));
      for (const x of [-0.05, 0.05]) k.box(x, 0.755, 0.138, 0.025, 0.025, 0.015, 0x231a16);
    }));
    const limb = (x, y, len, r, c, end, parent) => {
      const upper = new THREE.Group(); upper.position.set(x, y, 0); parent.add(upper);
      upper.add(part((k) => k.cylinder(0, -len, 0, r * 0.85, len, c, { seg: 7, rTop: r })));
      const lower = new THREE.Group(); lower.position.y = -len; upper.add(lower);
      lower.add(part((k) => { k.cylinder(0, -len, 0, r * 0.7, len, c, { seg: 7, rTop: r * 0.85 }); end(k, len); }));
      return { upper, lower };
    };
    const shoe = (k, len) => k.box(0, -len - 0.04, 0.05, 0.13, 0.09, 0.24, 0x2c1d14);
    const hand = (k, len) => k.box(0, -len - 0.08, 0, 0.07, 0.09, 0.07, skin);
    limbs = {
      torso, legL: limb(-0.1, 0.86, 0.41, 0.09, 0x3c3540, shoe, rider), legR: limb(0.1, 0.86, 0.41, 0.09, 0x3c3540, shoe, rider),
      armL: limb(-0.24, 0.5, 0.29, 0.065, coat, hand, torso), armR: limb(0.24, 0.5, 0.29, 0.065, coat, hand, torso),
    };
  }
  dress(look);
  let phase = 0;
  return {
    root, dress,
    setBike(on) { bike.visible = on; },
    /** dist = metres moved this frame, speed = m/s, riding flag. */
    animate(dist, speed, riding, t) {
      const L = limbs; if (!L.torso) return;
      if (riding) {
        phase += dist * 2.2;
        wheels.forEach((w) => (w.rotation.x += dist / 0.33)); cranks.rotation.x = phase;
        rider.position.set(0, 0.1, -0.18); L.torso.rotation.x = 0.45;
        [L.legL, L.legR].forEach((leg, i) => { const p = phase + i * Math.PI; leg.upper.rotation.x = -1.0 - 0.38 * Math.cos(p); leg.lower.rotation.x = 1.15 + 0.45 * Math.sin(p); });
        [L.armL, L.armR].forEach((arm) => { arm.upper.rotation.x = -1.25; arm.lower.rotation.x = -0.3; });
        return;
      }
      const run = Math.min(Math.max((speed - 2.2) / 3, 0), 1), moving = Math.min(speed / 1.2, 1);
      phase += dist * (Math.PI / (0.75 + run * 0.55));
      const amp = (0.55 + run * 0.35) * moving;
      rider.position.set(0, Math.abs(Math.cos(phase)) * 0.045 * moving * (1 + run), 0);
      L.torso.rotation.x = 0.05 + run * 0.22; L.torso.scale.y = 1 + (1 - moving) * Math.sin(t * 1.8) * 0.006;
      [[L.legL, L.armR, 0], [L.legR, L.armL, Math.PI]].forEach(([leg, arm, o]) => {
        const s = Math.sin(phase + o);
        leg.upper.rotation.x = -s * amp; leg.lower.rotation.x = Math.max(0, Math.cos(phase + o)) * amp * 1.4;
        arm.upper.rotation.x = -s * amp * 0.8; arm.lower.rotation.x = -(0.15 + run * 1.1) * moving;
      });
    },
  };
}
