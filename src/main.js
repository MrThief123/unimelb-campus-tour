import * as THREE from 'three';
import { U, createShadows } from './shading.js';
import { loadData, buildBuildings, buildGround, loadLandmarks, createCollision } from './world.js';
import { createTrees, createLeaves } from './nature.js';
import { buildStairs } from './stairs.js';
import { buildRoads } from './roads.js';
import { buildFurniture } from './furniture.js';
import { createSky, setTime } from './sky.js';
import { createPlayer } from './player.js';
import { createPlaces, createMap, createLookEditor, createControls, store } from './ui.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const phone = matchMedia('(pointer: coarse)').matches;
const status = (pct, text) => { $('#bar i').style.width = pct + '%'; if (text) $('#status').textContent = text; };
const fail = (e) => { console.error(e); $('#status').textContent = 'Could not start: ' + (e.message || e); $('#bar').hidden = true; $('#loading').hidden = false; };
const nextFrame = () => new Promise((r) => setTimeout(r, 0));

async function boot() {
  const slow = setTimeout(() => ($('#slow').hidden = false), 12000);
  const canvas = $('#view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('snap') });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('#lost').hidden = false; });
  status(10, 'Fetching the map…');
  const world = await loadData();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.3, 6000);
  status(35, 'Raising the sandstone…'); await nextFrame();
  const only = params.has('lm') ? params.get('lm').split(',') : null;
  const landmarks = await loadLandmarks(scene, world, only);
  buildBuildings(scene, world, landmarks.replaced);
  buildStairs(scene, world);
  buildFurniture(scene, world);
  status(60, 'Laying the cobbles…'); await nextFrame();
  buildGround(scene, world, renderer, phone);
  buildRoads(scene, world, landmarks.clear);
  status(80, 'Turning the leaves…'); await nextFrame();
  const collision = createCollision([...world.buildings.filter((b) => !landmarks.replaced.has(b.id)).map((b) => ({ r: b.r, top: b.y + b.h })), ...landmarks.colliders]);
  const trees = createTrees(scene, world, landmarks.clear, phone ? 70 : 120);
  const leaves = createLeaves(scene, world, phone);
  createSky(scene);
  let hour = store.get('hour', 16.6); setTime(hour);
  const shadows = createShadows(renderer, phone ? 2048 : 4096, phone ? 70 : 115);
  const places = createPlaces(world), map = createMap(world);

  const P = { x: 24, z: 8, yaw: Math.PI, speed: 0, riding: false };          // South Lawn, facing north
  let cam = { yaw: 0, pitch: 0.1, dist: 5 };
  let mode = 'title', free = null, t = 0;
  let player;
  const look = createLookEditor((l) => player.dress(l));
  player = createPlayer(look); scene.add(player.root);

  const quality = () => store.get('quality', 'auto');
  let autoScale = 1;
  function resize() {
    const q = quality(), w = innerWidth || 1280, h = innerHeight || 720;
    const maxPx = { low: 1.0e6, medium: 2.3e6, high: 3.7e6, auto: (phone ? 2e6 : 3.7e6) * autoScale }[q];
    const dpr = Math.min(q === 'low' && !phone ? 1 : 2, devicePixelRatio, Math.sqrt(maxPx / (w * h)));
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w < h ? 75 : 55; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // ---------- landmarks tour on the title screen ----------
  const spot = (id) => { const b = world.byId.get(id); const x = b.r.reduce((s, p) => s + p[0], 0) / b.r.length, z = b.r.reduce((s, p) => s + p[1], 0) / b.r.length; return { x, z, y: b.y, h: b.h }; };
  const NAMES = [['Old Quadrangle', 'r15584008'], ['Old Arts', 'w22952361'], ['Wilson Hall', 'w22979217'], ['Baillieu Library', 'w22871257'], ['Arts West', 'w22871271'], ['Glyn Davis Building', 'w301866004'], ['Potter Museum', 'w23024027'], ['Union House', 'w22952317'], ['Redmond Barry', 'w23023971'], ['John Medley', 'w448595287'], ['Old Engineering', 'w23766470'], ['University House', 'w22952184']];
  const tour = NAMES.filter(([, id]) => world.byId.has(id)).map(([name, id]) => ({ name, ...spot(id) }));

  // ---------- UI ----------
  const show = (id, on) => ($(id).hidden = !on);
  function setMode(m) {
    mode = m;
    show('#title', m === 'title'); show('#hud', m === 'play'); show('#custom', m === 'custom'); show('#settings', m === 'settings'); show('#mapwrap', m === 'map');
    if (m !== 'play') document.exitPointerLock?.();
    if (m === 'map') map.full(P.x, P.z, P.yaw, [...tour, { name: 'South Lawn', x: 0, z: 0 }]);
  }
  let back = 'title';
  const bike = () => { if (mode !== 'play') return; P.riding = !P.riding; player.setBike(P.riding); $('#bikebtn').textContent = P.riding ? 'Walk' : 'Bike'; };
  const controls = createControls(canvas, {
    bike, playing: () => mode === 'play',
    map: () => { if (mode === 'play') setMode('map'); else if (mode === 'map') setMode('play'); },
    escape: () => { if (mode === 'map' || mode === 'custom' || mode === 'settings') setMode(mode === 'map' ? 'play' : back); },
  });
  $('#play').onclick = () => setMode('play');
  $('#customise').onclick = () => { back = 'title'; setMode('custom'); };
  $('#options').onclick = () => { back = 'title'; setMode('settings'); };
  $('#menubtn').onclick = () => { back = 'play'; setMode('settings'); };
  $('#mapbtn').onclick = () => setMode('map');
  $('#bikebtn').onclick = bike;
  $('#mapwrap').onclick = () => setMode('play');
  document.querySelectorAll('.done').forEach((b) => (b.onclick = () => setMode(back)));
  $('#totitle').onclick = () => setMode('title');
  const clock = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
  $('#hour').value = hour; $('#clock').textContent = clock(hour);
  $('#hour').oninput = (e) => { hour = +e.target.value; setTime(hour); store.set('hour', hour); $('#clock').textContent = clock(hour); };
  $('#quality').value = quality(); $('#quality').onchange = (e) => { store.set('quality', e.target.value); autoScale = 1; resize(); };
  $('#sens').value = store.get('sens', 1); $('#sens').oninput = (e) => store.set('sens', +e.target.value);

  // ---------- simulation ----------
  const focus = new THREE.Vector3(), target = new THREE.Vector3();
  let banner = null, bannerAt = 0, placeClock = 0;
  function update(dt) {
    t += dt; U.uTime.value = t;
    const inp = controls.read();
    if (mode === 'play') {
      cam.yaw -= inp.dyaw; cam.pitch = Math.min(1.2, Math.max(-0.45, cam.pitch + inp.dpitch)); cam.dist = Math.min(14, Math.max(2.5, cam.dist + inp.zoom));
      const mag = Math.hypot(inp.x, inp.y);
      const want = mag * (P.riding ? (inp.run ? 11 : 6.5) : inp.run ? 6 : 2.2);
      P.speed += (want - P.speed) * Math.min(1, dt * (P.riding ? 1.8 : 9));
      if (mag > 0.05) {
        const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = -fz, rz = fx;
        const dir = Math.atan2(fx * inp.y + rx * inp.x, fz * inp.y + rz * inp.x);
        const d = Math.atan2(Math.sin(dir - P.yaw), Math.cos(dir - P.yaw));
        P.yaw += d * Math.min(1, dt * (P.riding ? 3.5 : 12));
      }
      const before = { x: P.x, z: P.z };
      const steps = Math.ceil(P.speed * dt / 0.25) || 1;
      for (let i = 0; i < steps; i++) {
        P.x += Math.sin(P.yaw) * P.speed * dt / steps; P.z += Math.cos(P.yaw) * P.speed * dt / steps;
        collision.resolve(P, P.riding ? 0.55 : 0.35);
      }
      const [x0, z0, x1, z1] = world.bounds;
      P.x = Math.min(x1 - 2, Math.max(x0 + 2, P.x)); P.z = Math.min(z1 - 2, Math.max(z0 + 2, P.z));
      player.animate(Math.hypot(P.x - before.x, P.z - before.z), P.speed, P.riding, t);
    } else player.animate(0, 0, P.riding, t);
    const gy = world.ground(P.x, P.z);
    player.root.position.set(P.x, gy, P.z); player.root.rotation.y = P.yaw;

    if (free) { camera.position.fromArray(free.eye); camera.lookAt(...free.look); focus.fromArray(free.look); }
    else if (mode === 'title') {
      const i = Math.floor(t / 9) % tour.length, s = tour[i], a = t * 0.09 + i * 2.1, R = 75 + s.h;
      const x = s.x + Math.sin(a) * R, z = s.z + Math.cos(a) * R;
      camera.position.set(x, Math.max(s.y + s.h + 16, world.ground(x, z) + 18), z); camera.lookAt(s.x, s.y + s.h * 0.4, s.z);
      focus.set(s.x, s.y, s.z); $('#touring').textContent = s.name;
    } else if (mode === 'custom') {
      const a = P.yaw + 0.25;
      camera.position.set(P.x + Math.sin(a) * 3.1, gy + 1.5, P.z + Math.cos(a) * 3.1); camera.lookAt(P.x, gy + 0.95, P.z);
      focus.set(P.x, gy, P.z);
    } else {
      const dist = cam.dist + (P.riding ? 1.8 : 0) + Math.max(0, P.speed - 3) * 0.12;
      target.set(P.x, gy + 1.55, P.z);
      const cp = Math.cos(cam.pitch), dx = Math.sin(cam.yaw) * cp, dy = Math.sin(cam.pitch), dz = Math.cos(cam.yaw) * cp;
      let d = 0.6;
      for (; d < dist; d += 0.25) {
        const x = target.x + dx * d, z = target.z + dz * d, y = target.y + dy * d;
        if (collision.solidTop(x, z) > y || world.ground(x, z) + 0.2 > y) break;
      }
      d = Math.max(0.8, d - 0.3);
      camera.position.set(target.x + dx * d, Math.max(target.y + dy * d, world.ground(target.x + dx * d, target.z + dz * d) + 0.3), target.z + dz * d);
      camera.lookAt(target.x, target.y - 0.1, target.z);
      focus.set(P.x, gy, P.z);
    }
    trees.update(focus); leaves.update(focus, t);

    placeClock += dt;
    if (mode === 'play' && placeClock > 0.25) {
      placeClock = 0;
      const n = places.at(P.x, P.z);
      if (n && n !== banner) { banner = n; bannerAt = t; $('#place').textContent = n; $('#place').classList.add('on'); }
      if (t - bannerAt > 3.5) $('#place').classList.remove('on');
      map.draw(P.x, P.z, cam.yaw, P.yaw);
    }
  }
  const shadowFocus = new THREE.Vector3();
  function render() {
    // lay the shadow map a little ahead of the camera
    camera.getWorldDirection(shadowFocus).setY(0).multiplyScalar(mode === 'play' ? 50 : 0).add(mode === 'play' ? camera.position : focus);
    shadowFocus.y = focus.y;
    shadows.render(scene, shadowFocus);
    renderer.render(scene, camera);
  }
  let prev = performance.now(), acc = 0, frames = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(Math.max((now - prev) / 1000, 0), 0.05); prev = now;   // the first rAF stamp can predate prev
    update(dt); render();
    acc += dt; frames++;
    if (quality() === 'auto' && acc > 2) {
      const ms = (acc / frames) * 1000; acc = 0; frames = 0;
      if (ms > 19 && autoScale > 0.35) { autoScale *= 0.8; resize(); } else if (ms < 17 && autoScale < 1) { autoScale = Math.min(1, autoScale * 1.1); resize(); }
    }
  }

  // ---------- debug handles ----------
  const sim = window.sim = {
    landmarks: landmarks.report, world, player: P,
    teleport(x, z, yaw = P.yaw) { P.x = x; P.z = z; P.yaw = yaw; cam.yaw = yaw + Math.PI; free = null; setMode('play'); },
    setCamera(eye, lookAt) { free = { eye, look: lookAt }; },
    setTime(h) { hour = h; setTime(h); },
    setMode,
    frame(n = 1) { for (let i = 0; i < n; i++) update(1 / 60); render(); },
    bench(n = 60) {
      const gl = renderer.getContext(), px = new Uint8Array(4);
      render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const t0 = performance.now(); for (let i = 0; i < n; i++) render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const ms = (performance.now() - t0) / n;
      renderer.info.autoReset = false; renderer.info.reset(); render();
      const out = { ms: +ms.toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, glError: gl.getError() };
      renderer.info.autoReset = true; return out;
    },
  };
  clearTimeout(slow);
  update(1 / 60); render();
  status(100);
  $('#loading').hidden = true;
  setMode('title');
  sim.ready = true;
  if (!params.has('snap')) requestAnimationFrame(loop);
}
boot().catch(fail);
