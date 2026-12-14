// Boot check: builds dist/, starts it in headless Chrome, fails on any console error, GL error or missing landmark.
// Usage: node tools/check.mjs
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
process.chdir(new URL('..', import.meta.url).pathname);
execFileSync('node', ['tools/build.mjs'], { stdio: 'inherit' });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  const p = path.normalize(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  try { const body = await readFile(path.join('dist', p)); res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems = [];
try {
  const page = await browser.newPage();
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/?snap=1`);
  await page.waitForFunction('window.sim && window.sim.ready', { timeout: 120000 });
  const r = await page.evaluate(() => { window.sim.teleport(24, 8, Math.PI); window.sim.frame(30); return { lm: window.sim.landmarks, bench: window.sim.bench() }; });
  for (const l of r.lm) if (!l.ok) problems.push(`landmark ${l.slug}: ${l.error}`);
  console.log(`${r.lm.filter((l) => l.ok).length}/${r.lm.length} landmarks, spawn view ${JSON.stringify(r.bench)}`);
  if (r.bench.glError) problems.push('glError ' + r.bench.glError);
} finally { await browser.close(); server.close(); }
if (problems.length) { console.error('CHECK FAILED\n' + problems.join('\n')); process.exit(1); }
console.log('check passed');
