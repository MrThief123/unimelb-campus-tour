// Headless snapshot + check tool. Starts its own server and Chrome, so parallel users never collide.
// Usage:
//   node tools/snap.mjs --out DIR [--lm slug,slug] [--time 16.6] [--size 1280x800] [--bench] \
//        --shot name:ex,ey,ez:lx,ly,lz [--shot ...]      eye and look-at in world metres (+x east, +z south, y up)
//        --walk name:x,z,yaw                              third-person view (yaw: 0 faces south, PI faces north)
//        --mode name:title|play|custom|settings|map
import puppeteer from 'puppeteer-core';
import { mkdir } from 'node:fs/promises';
import { serve } from './serve.mjs';

const args = process.argv.slice(2), opt = { shots: [], out: 'labs/shots', size: '1280x800' };
for (let i = 0; i < args.length; i++) {
  const k = args[i].replace(/^--/, '');
  if (['shot', 'walk', 'mode'].includes(k)) opt.shots.push([k, args[++i]]);
  else if (k === 'bench' || k === 'phone') opt[k] = true;
  else opt[k] = args[++i];
}
const [width, height] = opt.size.split('x').map(Number);
await mkdir(opt.out, { recursive: true });
const server = await serve(0);
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
let failed = false;
try {
  const page = await browser.newPage();
  await page.setViewport({ width, height, isMobile: !!opt.phone, hasTouch: !!opt.phone });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warn') { console.log(`[${m.type()}]`, m.text()); if (m.type() === 'error') failed = true; } });
  page.on('pageerror', (e) => { console.log('[pageerror]', e.message); failed = true; });
  const q = new URLSearchParams({ snap: '1' }); if (opt.lm !== undefined) q.set('lm', opt.lm);
  await page.goto(`http://127.0.0.1:${server.address().port}/?${q}`);
  await page.waitForFunction('window.sim && window.sim.ready', { timeout: 120000 });
  console.log('landmarks:', JSON.stringify(await page.evaluate(() => window.sim.landmarks)));
  if (opt.time) await page.evaluate((h) => window.sim.setTime(h), +opt.time);
  for (const [kind, spec] of opt.shots) {
    const [name, a, b] = spec.split(':');
    await page.evaluate((kind, a, b) => {
      const s = window.sim, n = (v) => v.split(',').map(Number);
      if (kind === 'shot') { s.setMode('play'); document.querySelector('#hud').hidden = true; s.setCamera(n(a), n(b)); }
      else if (kind === 'walk') { const [x, z, yaw] = n(a); s.teleport(x, z, yaw); }
      else { s.teleport(s.player.x, s.player.z); s.setMode(a); }
      s.frame(20);
    }, kind, a, b);
    await page.screenshot({ path: `${opt.out}/${name}.png` });
    console.log('saved', `${opt.out}/${name}.png`);
    if (opt.bench) console.log(name, 'bench', JSON.stringify(await page.evaluate(() => window.sim.bench())));
  }
  const err = await page.evaluate(() => document.querySelector('canvas#view').getContext('webgl2').getError());
  console.log('glError', err); if (err) failed = true;
} finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);
