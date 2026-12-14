// node tools/info.mjs <id> [...]   footprint, heights, ground and neighbours in local metres
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url), w = JSON.parse(readFileSync(new URL('data/world.json', root)));
const mid = (b) => [b.r.reduce((s, p) => s + p[0], 0) / b.r.length, b.r.reduce((s, p) => s + p[1], 0) / b.r.length];
for (const id of process.argv.slice(2)) {
  const b = w.buildings.find((q) => q.id === id);
  const a = b || w.areas.find((q) => q.name === id);
  if (!a) { console.log(id, 'not found'); continue; }
  const [cx, cz] = mid(a);
  console.log(JSON.stringify({ ...a, centre: [+cx.toFixed(1), +cz.toFixed(1)] }));
  console.log('edges (i, from, length, outward-facing):');
  a.r.forEach((p, i) => { const q = a.r[(i + 1) % a.r.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
    const nx = dz / L, nz = -dx / L, dir = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 'E' : 'W') : (nz > 0 ? 'S' : 'N');
    console.log(' ', i, JSON.stringify(p), L.toFixed(1) + 'm', dir); });
  console.log('neighbours within 40 m:', w.buildings.filter((q) => q !== a && Math.hypot(mid(q)[0] - cx, mid(q)[1] - cz) < 70).map((q) => `${q.id} ${q.name || ''} h${q.h} @${mid(q).map(Math.round)}`).join('; '));
}
