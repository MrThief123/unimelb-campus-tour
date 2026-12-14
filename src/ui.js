// Title, HUD, place names, minimap, settings, look editor, touch controls.
import { LOOKS, defaultLook } from './player.js';
import { insideRing } from './kit.js';

const $ = (s) => document.querySelector(s);
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('elm.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('elm.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const clean = (n) => n.replace(/\s*\(.*?\)/g, '').replace(/\s*\/\s*Building.*$/i, '').trim();
const FIXED = { w22952317: 'Union House (closed)', w23766867: "Gatekeeper's Cottage", w23023971: 'Redmond Barry Building' };

export function createPlaces(world) {
  const items = [];
  for (const b of world.buildings) if (b.name || FIXED[b.id]) items.push({ name: FIXED[b.id] || clean(b.name), r: b.r, pad: 7, size: 0 });
  for (const a of world.areas) if (a.name) items.push({ name: clean(a.name), r: a.r, pad: 0, size: 1 });
  for (const it of items) {
    const xs = it.r.map((p) => p[0]), zs = it.r.map((p) => p[1]);
    it.box = [Math.min(...xs) - it.pad, Math.min(...zs) - it.pad, Math.max(...xs) + it.pad, Math.max(...zs) + it.pad];
    it.area = (it.box[2] - it.box[0]) * (it.box[3] - it.box[1]);
  }
  items.sort((a, b) => a.area - b.area);
  const dist = (x, z, r) => { let d = 1e9; for (let i = 0; i < r.length; i++) { const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], dx = bx - ax, dz = bz - az; const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * u, z - az - dz * u)); } return d; };
  return {
    at(x, z) {
      let best = null, bd = 1e9;
      for (const it of items) {
        if (x < it.box[0] || x > it.box[2] || z < it.box[1] || z > it.box[3]) continue;
        if (insideRing(x, z, it.r)) return it.name;
        if (it.pad) { const d = dist(x, z, it.r); if (d < it.pad && d < bd) { bd = d; best = it.name; } }
      }
      return best;
    },
  };
}

export function createMap(world) {
  const [x0, z0, x1, z1] = world.bounds, S = 1.6;
  const c = Object.assign(document.createElement('canvas'), { width: (x1 - x0) * S, height: (z1 - z0) * S }), g = c.getContext('2d');
  g.setTransform(S, 0, 0, S, -x0 * S, -z0 * S);
  g.fillStyle = '#3a2a22'; g.fillRect(x0, z0, x1 - x0, z1 - z0);
  const poly = (r, f) => { g.fillStyle = f; g.beginPath(); r.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.fill(); };
  for (const a of world.areas) poly(a.r, a.k === 'water' ? '#4c6670' : a.k === 'paving' ? '#8a7560' : a.k === 'parking' ? '#4f423a' : '#6a5a2c');
  g.strokeStyle = '#a58c6c'; g.lineCap = 'round';
  for (const r of world.roads) { g.lineWidth = Math.max(r.w * 0.8, 1.6); g.beginPath(); r.p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); }
  for (const b of world.buildings) poly(b.r, b.name ? '#d9bd8c' : '#99775a');
  const mini = $('#minimap'), m = mini.getContext('2d'), full = $('#fullmap'), f = full.getContext('2d');
  const arrow = (ctx, x, y, a, s) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#fff3da'; ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, s * 0.8); ctx.lineTo(0, s * 0.4); ctx.lineTo(-s * 0.7, s * 0.8); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); };
  return {
    draw(x, z, camYaw, heading) {
      const w = mini.width;
      m.save(); m.clearRect(0, 0, w, w); m.beginPath(); m.arc(w / 2, w / 2, w / 2, 0, 7); m.clip();
      m.fillStyle = '#3a2a22'; m.fillRect(0, 0, w, w);
      m.translate(w / 2, w / 2); m.rotate(camYaw); m.scale(1.3, 1.3);
      m.drawImage(c, -(x - x0) * S, -(z - z0) * S); m.restore();
      arrow(m, w / 2, w / 2, camYaw - heading + Math.PI, 11);
    },
    full(x, z, heading, names) {
      const scale = Math.min((innerWidth - 24) / c.width, (innerHeight - 80) / c.height);
      full.width = c.width * scale; full.height = c.height * scale;
      f.drawImage(c, 0, 0, full.width, full.height);
      f.font = `${Math.max(11, full.width / 55)}px Palatino, Georgia, serif`; f.textAlign = 'center'; f.lineWidth = 3; f.strokeStyle = '#2a1a12'; f.fillStyle = '#fff3da';
      for (const n of names) { const px = (n.x - x0) * S * scale, py = (n.z - z0) * S * scale; f.strokeText(n.name, px, py); f.fillText(n.name, px, py); }
      arrow(f, (x - x0) * S * scale, (z - z0) * S * scale, Math.PI - heading, 9);
    },
  };
}

export function createLookEditor(onChange) {
  const look = { ...defaultLook(), ...store.get('look', {}) };
  const box = $('#looks');
  for (const [key, list] of Object.entries(LOOKS)) {
    const row = document.createElement('div'); row.className = 'row';
    row.innerHTML = `<span>${key[0].toUpperCase() + key.slice(1)}</span>`;
    list.forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'swatch'; b.style.background = '#' + c.toString(16).padStart(6, '0');
      b.setAttribute('aria-label', `${key} ${i + 1}`); b.setAttribute('aria-pressed', look[key] === i);
      b.onclick = () => { look[key] = i; [...row.querySelectorAll('button')].forEach((q, j) => q.setAttribute('aria-pressed', i === j)); store.set('look', look); onChange(look); };
      row.appendChild(b);
    });
    box.appendChild(row);
  }
  return look;
}

export function createControls(canvas, actions) {
  const keys = new Set(), input = { x: 0, y: 0, run: false, dyaw: 0, dpitch: 0, zoom: 0 };
  const sens = () => store.get('sens', 1) * 0.0026;
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    keys.add(e.code);
    if (e.code === 'KeyB') actions.bike(); if (e.code === 'KeyM') actions.map(); if (e.code === 'Escape') actions.escape();
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  const stick = $('#stick'), knob = $('#knob');
  let sid = null, sx = 0, sy = 0, tx = 0, ty = 0;
  const looks = new Map();
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch' && sid === null && e.clientX < innerWidth * 0.45) {
      sid = e.pointerId; sx = e.clientX; sy = e.clientY; stick.style.cssText = `display:block;left:${sx}px;top:${sy}px`;
    } else {
      looks.set(e.pointerId, [e.clientX, e.clientY]);
      if (e.pointerType === 'mouse' && canvas.requestPointerLock && actions.playing()) canvas.requestPointerLock()?.catch?.(() => {});
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (document.pointerLockElement === canvas) { input.dyaw += e.movementX * sens(); input.dpitch += e.movementY * sens(); return; }
    if (e.pointerId === sid) {
      tx = (e.clientX - sx) / 55; ty = (e.clientY - sy) / 55; const L = Math.hypot(tx, ty);
      knob.style.transform = `translate(${(tx / Math.max(L, 1)) * 40}px,${(ty / Math.max(L, 1)) * 40}px)`;
    } else if (looks.has(e.pointerId)) {
      const [px, py] = looks.get(e.pointerId); input.dyaw += (e.clientX - px) * sens() * 2; input.dpitch += (e.clientY - py) * sens() * 2;
      looks.set(e.pointerId, [e.clientX, e.clientY]);
    }
  });
  const up = (e) => { if (e.pointerId === sid) { sid = null; tx = ty = 0; stick.style.display = 'none'; knob.style.transform = ''; } looks.delete(e.pointerId); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { input.zoom += e.deltaY * 0.004; e.preventDefault(); }, { passive: false });
  return {
    read() {
      const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
      let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
      let run = keys.has('ShiftLeft') || keys.has('ShiftRight');
      if (sid !== null) { x = tx; y = -ty; run = Math.hypot(tx, ty) > 1.35; }
      const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
      const out = { x, y, run, dyaw: input.dyaw, dpitch: input.dpitch, zoom: input.zoom };
      input.dyaw = input.dpitch = input.zoom = 0;
      return out;
    },
  };
}
