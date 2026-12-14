// Plays the live game (real animation loop) with keyboard and touch input and checks that things move.
import puppeteer from 'puppeteer-core';
import { serve } from './serve.mjs';
const server = await serve(0);
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems = [], wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  for (const phone of [false, true]) {
    const page = await browser.newPage();
    await page.setViewport(phone ? { width: 390, height: 800, isMobile: true, hasTouch: true } : { width: 1280, height: 800 });
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
    const t0 = Date.now();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction('window.sim && window.sim.ready', { timeout: 120000 });
    console.log(phone ? 'PHONE' : 'DESKTOP', 'ready in', Date.now() - t0, 'ms');
    const pos = () => page.evaluate(() => ({ x: +window.sim.player.x.toFixed(1), z: +window.sim.player.z.toFixed(1), riding: window.sim.player.riding }));
    const shown = (id) => page.evaluate((id) => !document.querySelector(id).hidden, id);
    await (phone ? page.tap('#play') : page.click('#play'));
    const a = await pos();
    if (phone) {
      const touch = await page.touchscreen.touchStart(80, 600); await touch.move(80, 540); await wait(2000); await touch.end();
    } else { await page.keyboard.down('KeyW'); await wait(2000); await page.keyboard.up('KeyW'); }
    const b = await pos();
    await (phone ? page.tap('#bikebtn') : page.keyboard.press('KeyB'));
    if (phone) { const touch = await page.touchscreen.touchStart(80, 600); await touch.move(80, 540); await wait(2000); await touch.end(); }
    else { await page.keyboard.down('KeyW'); await wait(2000); await page.keyboard.up('KeyW'); }
    const c = await pos();
    await (phone ? page.tap('#mapbtn') : page.keyboard.press('KeyM'));
    const mapOpen = await shown('#mapwrap');
    console.log('walked', Math.hypot(b.x - a.x, b.z - a.z).toFixed(1), 'm; rode', Math.hypot(c.x - b.x, c.z - b.z).toFixed(1), 'm; riding', c.riding, '; map', mapOpen);
    if (Math.hypot(b.x - a.x, b.z - a.z) < 1 || Math.hypot(c.x - b.x, c.z - b.z) < 2 || !c.riding || !mapOpen) problems.push('input check failed' + (phone ? ' (phone)' : ''));
    await page.close();
  }
} finally { await browser.close(); server.close(); }
console.log(problems.length ? 'FAILED\n' + problems.join('\n') : 'playtest passed');
process.exit(problems.length ? 1 : 0);
