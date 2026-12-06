import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { unzipSync, strFromU8 } from 'fflate';

export const MULBERRY = {
  version: '3.6.1',
  url: 'https://github.com/mulberrysymbols/mulberry-symbols/releases/download/v3.6.1/mulberry-symbols.zip',
  sha256: '9da3f23a17bd71aec3c94eae9a3367e977e7b65d3d7feeaadb3f4690182aa05b',
  size: 52347398,
};

const SKIP_CATEGORIES = new Set(['Country Maps']);
const UNSAFE = /<script|<foreignobject|<image|javascript:|href\s*=\s*["']\s*(https?:|\/\/|data:)/i;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, 'node_modules/.cache/bridgeaac-mulberry');
const zipPath = path.join(cacheDir, `mulberry-symbols-${MULBERRY.version}.zip`);
const outDir = path.join(root, 'public/mulberry');
const stampPath = path.join(outDir, '.version');
const indexPath = path.join(root, 'src/data/mulberry/index.json');
const searchPath = path.join(root, 'src/data/mulberry/search.json');

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const matches = (buf) => buf.length === MULBERRY.size && sha256(buf) === MULBERRY.sha256;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

async function loadZip() {
  try {
    const cached = fs.readFileSync(zipPath);
    if (matches(cached)) return cached;
  } catch {}
  const res = await fetch(MULBERRY.url);
  if (!res.ok) throw new Error(`Couldn't download Mulberry Symbols: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (!matches(buf)) throw new Error('Mulberry Symbols download does not match its pinned checksum.');
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(zipPath, buf);
  return buf;
}

export async function ensureMulberry({ writeIndex = false } = {}) {
  let stamp = '';
  try {
    stamp = fs.readFileSync(stampPath, 'utf8').trim();
  } catch {}
  if (stamp === MULBERRY.version && !writeIndex) return { skipped: true };

  const files = unzipSync(new Uint8Array(await loadZip()));
  const csvEntry = Object.keys(files).find((n) => n.endsWith('symbol-info.csv'));
  if (!csvEntry) throw new Error('symbol-info.csv is missing from the Mulberry release.');
  const svgByName = new Map();
  for (const [name, data] of Object.entries(files)) {
    const m = /(?:^|\/)EN-symbols\/([A-Za-z0-9_,.-]+)\.svg$/.exec(name);
    if (m) svgByName.set(m[1], data);
  }

  const index = [];
  const search = [];
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  for (const r of parseCsv(strFromU8(files[csvEntry]))) {
    const name = r['symbol-en'];
    const svg = svgByName.get(name);
    if (!svg || r.rated === '1' || SKIP_CATEGORIES.has(r['category-en'])) continue;
    if (UNSAFE.test(strFromU8(svg))) continue;
    fs.writeFileSync(path.join(outDir, `${name}.svg`), svg);
    index.push([name, r.grammar, r['symbol-fr'] ?? '']);
    search.push([r['category-en'], r.tags]);
  }
  fs.copyFileSync(path.join(root, 'src/data/mulberry/LICENSE.txt'), path.join(outDir, 'LICENSE.txt'));
  fs.writeFileSync(stampPath, MULBERRY.version + '\n');
  if (writeIndex) {
    fs.writeFileSync(indexPath, JSON.stringify({ version: MULBERRY.version, symbols: index }) + '\n');
    fs.writeFileSync(searchPath, JSON.stringify({ version: MULBERRY.version, symbols: search }) + '\n');
  }
  return { skipped: false, count: index.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await ensureMulberry({ writeIndex: process.argv.includes('--index') });
  console.log(result.skipped ? `Mulberry Symbols ${MULBERRY.version} already in public/mulberry.` : `Wrote ${result.count} Mulberry Symbols to public/mulberry.`);
}
