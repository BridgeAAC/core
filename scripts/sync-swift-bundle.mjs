import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const distDir = path.resolve('dist');
const targetDir = path.resolve('Sources/BridgeAAC/Resources/WebBundle');

if (!fs.existsSync(distDir)) {
  console.error('[sync-swift-bundle] dist/ does not exist. Run `npm run build` first.');
  process.exit(1);
}

fs.rmSync(targetDir, { recursive: true, force: true });
fs.mkdirSync(targetDir, { recursive: true });
const webOnly = new Set(['about', 'images', 'og-image.jpg', '404.html', '.well-known', 'CNAME', 'robots.txt', 'sitemap.xml', '_headers', '_redirects', 'privacy', 'samples', 'try', 'districts.html']);
fs.cpSync(distDir, targetDir, {
  recursive: true,
  filter: (src) => !webOnly.has(path.relative(distDir, src).split(path.sep)[0]),
});

const indexPath = path.join(targetDir, 'index.html');
const html = fs.readFileSync(indexPath, 'utf8');
const stripped = html
  .replace(/<div id="intro"[\s\S]*?<\/div>\s*<style>[\s\S]*?<\/style>/, '')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
if (stripped.includes('id="intro"')) {
  console.error('[sync-swift-bundle] Could not remove the website intro from index.html.');
  process.exit(1);
}
fs.writeFileSync(indexPath, stripped);

const engineFiles = ['ort-wasm-simd.wasm', 'piper_phonemize.wasm', 'piper_phonemize.data'];
const manifest = new Map(
  fs.readFileSync(path.resolve('voices-server/files.tsv'), 'utf8')
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => line.split('\t'))
    .map(([sha, size, rel, url]) => [rel, { sha, size: Number(size), url }]),
);
const cacheDir = path.resolve('node_modules/.cache/bridgeaac-piper-engine');
const engineDir = path.join(targetDir, 'piper-engine');
fs.mkdirSync(cacheDir, { recursive: true });
fs.mkdirSync(engineDir, { recursive: true });

function matches(data, entry) {
  return data.length === entry.size && crypto.createHash('sha256').update(data).digest('hex') === entry.sha;
}

function verified(file, entry) {
  if (!fs.existsSync(file)) return false;
  return matches(fs.readFileSync(file), entry);
}

for (const name of engineFiles) {
  const entry = manifest.get(name);
  if (!entry) {
    console.error(`[sync-swift-bundle] ${name} is missing from voices-server/files.tsv.`);
    process.exit(1);
  }
  const cached = path.join(cacheDir, name);
  const local = name.startsWith('ort-') ? path.resolve('node_modules/onnxruntime-web/dist', name) : null;
  if (!verified(cached, entry) && local && verified(local, entry)) fs.copyFileSync(local, cached);
  if (!verified(cached, entry)) {
    if (!entry.url.startsWith('https://')) {
      console.error(`[sync-swift-bundle] Refusing non-https source for ${name}.`);
      process.exit(1);
    }
    const res = await fetch(entry.url);
    if (!res.ok) {
      console.error(`[sync-swift-bundle] Couldn't download ${name}: HTTP ${res.status}.`);
      process.exit(1);
    }
    const data = Buffer.from(await res.arrayBuffer());
    if (!matches(data, entry)) {
      console.error(`[sync-swift-bundle] ${name} from ${entry.url} doesn't match its pinned checksum.`);
      process.exit(1);
    }
    fs.writeFileSync(cached, data);
  }
  if (!verified(cached, entry)) {
    console.error(`[sync-swift-bundle] ${name} doesn't match its pinned checksum.`);
    process.exit(1);
  }
  fs.copyFileSync(cached, path.join(engineDir, name));
}

const icon512 = path.resolve('public/icon-512.png');
const appIcon = path.resolve('AppIcon.png');
if (!fs.existsSync(appIcon) && fs.existsSync(icon512)) {
  fs.copyFileSync(icon512, appIcon);
}

console.log(`[sync-swift-bundle] Synced dist/ -> ${targetDir}`);
