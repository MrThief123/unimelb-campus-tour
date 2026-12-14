// Static build into dist/: bundled, minified, content-hashed. Usage: node tools/build.mjs
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, rmSync, mkdirSync, readdirSync } from 'node:fs';
process.chdir(new URL('..', import.meta.url).pathname);
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist/data', { recursive: true });
const hashed = {};
for (const f of ['world.json', 'height.bin']) {
  const buf = readFileSync('data/' + f), [name, ext] = f.split('.');
  hashed['data/' + f] = `data/${name}.${createHash('sha256').update(buf).digest('hex').slice(0, 10)}.${ext}`;
  writeFileSync('dist/' + hashed['data/' + f], buf);
}
const out = await build({
  entryPoints: ['src/main.js'], bundle: true, splitting: false, format: 'esm', minify: true, write: false, metafile: true,
  alias: { three: './vendor/three.module.js' }, legalComments: 'inline', target: 'es2022',
});
let js = out.outputFiles[0].text;
for (const [from, to] of Object.entries(hashed)) {
  if (!js.includes(from)) throw new Error(`build: ${from} not referenced`);
  js = js.replaceAll(from, to);
}
const inputs = Object.keys(out.metafile.inputs);
if (inputs.some((p) => /(^|\/)(labs|tools|node_modules)\//.test(p))) throw new Error('build: dev-only code reached the bundle');
const landmarks = readdirSync('src/landmarks').filter((f) => f !== 'index.js');
for (const f of landmarks) if (!inputs.includes('src/landmarks/' + f)) throw new Error('build: landmark missing from bundle: ' + f);
const jsName = `app.${createHash('sha256').update(js).digest('hex').slice(0, 10)}.js`;
writeFileSync('dist/' + jsName, js);
const html = readFileSync('index.html', 'utf8').replace(/<script type="importmap">.*?<\/script>\n/s, '').replace('src/main.js', jsName);
writeFileSync('dist/index.html', html);
writeFileSync('dist/.nojekyll', '');
writeFileSync('dist/THREE-LICENSE.txt', readFileSync('node_modules/three/LICENSE'));
console.log(`dist/ ready: ${jsName} (${(js.length / 1024).toFixed(0)} KB), ${landmarks.length} landmark files, ${Object.values(hashed).join(', ')}`);
