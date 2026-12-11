import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'scripts', 'near');
const outDir = resolve(root, 'site', 'resources', 'near', 'data');
const pagePath = resolve(root, 'site', 'resources', 'near', 'index.html');

const [placeFile, zctaFile, relFile] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const check = process.argv.includes('--check');
if (!placeFile || !zctaFile || !relFile) {
  console.error('usage: node scripts/near-data.mjs <Gaz_place_national.txt> <Gaz_zcta_national.txt> <tab20_zcta520_place20_natl.txt> [--check]');
  process.exit(1);
}

const tsv = (name) =>
  readFileSync(resolve(src, name), 'utf8')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => l.split('\t'));

const ZIP3 = [
  [5, 5, 'NY'], [6, 7, 'PR'], [8, 8, 'VI'], [9, 9, 'PR'], [10, 27, 'MA'], [28, 29, 'RI'], [30, 38, 'NH'],
  [39, 49, 'ME'], [50, 54, 'VT'], [55, 55, 'MA'], [56, 59, 'VT'], [60, 69, 'CT'], [70, 89, 'NJ'],
  [100, 149, 'NY'], [150, 196, 'PA'], [197, 199, 'DE'], [200, 200, 'DC'], [201, 201, 'VA'], [202, 205, 'DC'],
  [206, 219, 'MD'], [220, 246, 'VA'], [247, 268, 'WV'], [270, 289, 'NC'], [290, 299, 'SC'], [300, 319, 'GA'],
  [320, 349, 'FL'], [350, 369, 'AL'], [370, 385, 'TN'], [386, 397, 'MS'], [398, 399, 'GA'], [400, 427, 'KY'],
  [430, 459, 'OH'], [460, 479, 'IN'], [480, 499, 'MI'], [500, 528, 'IA'], [530, 549, 'WI'], [550, 567, 'MN'],
  [569, 569, 'DC'], [570, 577, 'SD'], [580, 588, 'ND'], [590, 599, 'MT'], [600, 629, 'IL'], [630, 658, 'MO'],
  [660, 679, 'KS'], [680, 693, 'NE'], [700, 714, 'LA'], [716, 729, 'AR'], [730, 732, 'OK'], [733, 733, 'TX'],
  [734, 749, 'OK'], [750, 799, 'TX'], [800, 816, 'CO'], [820, 831, 'WY'], [832, 838, 'ID'], [840, 847, 'UT'],
  [850, 865, 'AZ'], [870, 884, 'NM'], [885, 885, 'TX'], [889, 898, 'NV'], [900, 961, 'CA'], [967, 968, 'HI'],
  [969, 969, 'GU'], [970, 979, 'OR'], [980, 994, 'WA'], [995, 999, 'AK'],
];

function zipState(zip) {
  const n = Number(zip);
  if (n === 96799) return 'AS';
  if (n >= 96950 && n <= 96952) return 'MP';
  const p = Math.floor(n / 100);
  for (const [a, b, st] of ZIP3) if (p >= a && p <= b) return st;
  return null;
}

const states = tsv('states.tsv').map(([abbr, name, program, url, phone]) => ({ abbr, name, program, url, phone: phone || '' }));
const stateIndex = new Map(states.map((s, i) => [s.abbr, i]));

const suffix =
  /\s+(city and borough|(?:consolidated|unified|metropolitan|metro) government|city|town|village|CDP|borough|municipality|urban county|comunidad|zona urbana|corporation|plantation|township)$/;
const clean = (name) => name.trim().replace(/\s+\(balance\)$/, '').replace(suffix, '').replace(/^Urban (?=Honolulu$)/, '');
const alias = (raw, name) => {
  if (!/government|\(balance\)/.test(raw) && !raw.endsWith('County')) return null;
  const first = name.split(/[-/,]/)[0].trim();
  return first && first !== name && !/County$/.test(first) ? first : null;
};

const round = (x) => Math.round(Number(x) * 100) / 100;

const lines = readFileSync(placeFile, 'utf8').split('\n').slice(1).filter(Boolean);
const byKey = new Map();
const geoidKey = new Map();
for (const line of lines) {
  const c = line.split('|');
  const si = stateIndex.get(c[0]);
  if (si === undefined) continue;
  const name = clean(c[4]);
  const land = Number(c[7]);
  geoidKey.set(c[1], `${name.toLowerCase()}|${si}`);
  for (const n of [name, alias(c[4], name)]) {
    if (!n) continue;
    const key = `${n.toLowerCase()}|${si}`;
    const prev = byKey.get(key);
    if (!prev || land > prev.land) byKey.set(key, { name: n, si, lat: round(c[11]), lon: round(c[12]), land });
  }
}
for (const [name, abbr, lat, lon] of tsv('extra-places.tsv')) {
  const si = stateIndex.get(abbr);
  byKey.set(`${name.toLowerCase()}|${si}`, { name, si, lat: round(lat), lon: round(lon), land: 1e9 });
}
const places = [...byKey.values()].sort((a, b) => b.land - a.land);
const placeAt = new Map();
places.forEach((p, i) => placeAt.set(p, i));

const zipPlace = new Map();
for (const line of readFileSync(relFile, 'utf8').split('\n').slice(1)) {
  const c = line.split('|');
  const zip = c[1];
  if (!zip || !c[9]) continue;
  const part = Number(c[16]);
  const prev = zipPlace.get(zip);
  if (!prev || part > prev.part) zipPlace.set(zip, { geoid: c[9], part });
}
const placeGrid = new Map();
for (const p of places) {
  const k = `${Math.floor(p.lat * 4)}|${Math.floor(p.lon * 4)}`;
  if (!placeGrid.has(k)) placeGrid.set(k, []);
  placeGrid.get(k).push(p);
}
const closePlace = (lat, lon, si) => {
  let best = null;
  let bd = 0.15 ** 2;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++)
      for (const p of placeGrid.get(`${Math.floor(lat * 4) + dy}|${Math.floor(lon * 4) + dx}`) || []) {
        if (p.si !== si) continue;
        const d = (p.lat - lat) ** 2 + ((p.lon - lon) * Math.cos((lat * Math.PI) / 180)) ** 2;
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
  return best;
};
const zipPlaceIndex = (zip, lat, lon, si) => {
  const hit = zipPlace.get(zip);
  const key = hit && geoidKey.get(hit.geoid);
  const p = (key && byKey.get(key)) || closePlace(lat, lon, si);
  return p ? placeAt.get(p) : -1;
};

const findPlace = (name, abbr) => {
  const si = stateIndex.get(abbr);
  return places.find((p) => p.si === si && p.name.toLowerCase() === name.toLowerCase());
};

const clinics = tsv('clinics.tsv').map(([city, abbr, name, url, phone]) => {
  const p = findPlace(city, abbr);
  if (!p) throw new Error(`no place for clinic city ${city}, ${abbr}`);
  return { city, st: abbr, name, url, phone: phone || '', lat: p.lat, lon: p.lon };
});

mkdirSync(outDir, { recursive: true });
const hundredths = (x) => Math.round(x * 100);
writeFileSync(resolve(outDir, 'places.tsv'), places.map((p) => `${p.name}\t${p.si}\t${hundredths(p.lat)}\t${hundredths(p.lon)}`).join('\n') + '\n');
writeFileSync(resolve(outDir, 'help.json'), JSON.stringify({ states, clinics }));

const zips = readFileSync(zctaFile, 'utf8').split('\n').slice(1).filter(Boolean).map((l) => l.split('|'));
const buckets = Array.from({ length: 10 }, () => ({}));
let unknown = 0;
for (const c of zips) {
  const zip = c[0].trim();
  const st = zipState(zip);
  const si = stateIndex.get(st);
  if (si === undefined) {
    unknown++;
    continue;
  }
  buckets[Number(zip[0])][zip] = [round(c[6]), round(c[7]), si, zipPlaceIndex(zip, Number(c[6]), Number(c[7]), si)];
}
buckets.forEach((b, d) => writeFileSync(resolve(outDir, `zips-${d}.json`), JSON.stringify(b)));

if (check) {
  const grid = new Map();
  for (const p of places) {
    const k = `${Math.floor(p.lat)}|${Math.floor(p.lon)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(p);
  }
  const nearest = (lat, lon) => {
    let best = null;
    let bd = Infinity;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        for (const p of grid.get(`${Math.floor(lat) + dy}|${Math.floor(lon) + dx}`) || []) {
          const d = (p.lat - lat) ** 2 + (p.lon - lon) ** 2;
          if (d < bd) {
            bd = d;
            best = p;
          }
        }
    return best;
  };
  const off = new Map();
  let total = 0;
  for (const c of zips) {
    const zip = c[0].trim();
    const st = zipState(zip);
    const p = nearest(Number(c[6]), Number(c[7]));
    if (!p) continue;
    total++;
    const near = states[p.si].abbr;
    if (near !== st) {
      const k = `${zip.slice(0, 3)} table=${st} nearest=${near}`;
      off.set(k, (off.get(k) || 0) + 1);
    }
  }
  const sorted = [...off.entries()].sort((a, b) => b[1] - a[1]);
  console.log(`zip check: ${sorted.reduce((n, [, v]) => n + v, 0)} of ${total} differ from nearest place`);
  for (const [k, v] of sorted.slice(0, 25)) console.log(`  ${v}\t${k}`);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const byState = new Map();
for (const c of clinics) {
  if (!byState.has(c.st)) byState.set(c.st, []);
  byState.get(c.st).push(c);
}
const seen = new Set();
const blocks = states
  .filter((s) => byState.has(s.abbr))
  .map((s) => {
    const items = byState
      .get(s.abbr)
      .filter((c) => {
        const k = `${c.st}|${c.url}|${c.city}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .sort((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name))
      .map((c) => {
        const phone = c.phone ? ` · <a href="tel:+1${c.phone.replace(/\D/g, '')}">${esc(c.phone)}</a>` : '';
        return `        <li><span class="near-city">${esc(c.city)}</span> <a href="${esc(c.url)}" rel="noopener">${esc(c.name)}</a>${phone}</li>`;
      })
      .join('\n');
    return `      <h3 id="clinics-${s.abbr.toLowerCase()}">${esc(s.name)}</h3>\n      <ul class="near-list">\n${items}\n      </ul>`;
  })
  .join('\n');

const page = readFileSync(pagePath, 'utf8');
const start = '<!-- near:clinics -->';
const end = '<!-- /near:clinics -->';
const a = page.indexOf(start);
const b = page.indexOf(end);
if (a < 0 || b < 0) throw new Error('clinic markers missing in near/index.html');
writeFileSync(pagePath, page.slice(0, a + start.length) + '\n' + blocks + '\n      ' + page.slice(b));

console.log(`${places.length} places, ${zips.length - unknown} ZIP codes (${unknown} skipped), ${clinics.length} clinics in ${byState.size} states`);
