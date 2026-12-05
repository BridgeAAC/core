import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import fs from 'node:fs';
import path from 'node:path';

const traverse = _traverse.default || _traverse;
const keys = new Set();
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk('src').filter((f) => /\.(ts|tsx)$/.test(f) && !f.includes('/locales/'));

const CONTENT = {
  'src/engine/speech.ts': { NEURAL_OFFLINE_MODELS: ['description'] },
  'src/ui/ToolsModal.tsx': {
    DEFAULT_REWARD: [],
    DEFAULT_PLANNER_TASKS: ['title', 'period'],
    MOODS: ['label', 'spoken', 'tip', 'copingSpeech'],
    MOOD_TRIGGERS: [],
    SENTENCE_CHALLENGES: ['prompt', 'target', 'distractors'],
    EMOTION_SCENARIOS: ['situation', 'explanation'],
    DEFAULT_ABOUT_ME: ['communicationStyle', 'likes', 'dislikes', 'allergies', 'calmingStrategies', 'contacts'],
  },
};

for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const ast = parse(src, { sourceType: 'module', plugins: ['typescript', 'jsx'] });
  const content = CONTENT[f];
  traverse(ast, {
    CallExpression(p) {
      if (p.node.callee.type === 'Identifier' && p.node.callee.name === 't') {
        const a = p.node.arguments[0];
        if (a?.type === 'StringLiteral') keys.add(a.value);
      }
    },
    VariableDeclarator(p) {
      if (f === path.join('src', 'i18n.ts') && p.node.id.name === 'UI_TRANSLATIONS') {
        const en = p.node.init.properties.find((prop) => prop.key?.name === 'en');
        for (const prop of en?.value.properties ?? []) if (prop.value.type === 'StringLiteral') keys.add(prop.value.value);
        return;
      }
      if (!content || !(p.node.id.name in content)) return;
      const fields = content[p.node.id.name];
      const init = p.node.init;
      const addStr = (n) => n?.type === 'StringLiteral' && n.value && keys.add(n.value);
      if (init.type === 'StringLiteral') addStr(init);
      if (init.type === 'ArrayExpression' && !fields.length) init.elements.forEach(addStr);
      const objs = init.type === 'ArrayExpression' ? init.elements : [init];
      for (const o of objs) {
        if (o?.type !== 'ObjectExpression') continue;
        for (const prop of o.properties) {
          const k = prop.key?.name;
          if (!fields.includes(k)) continue;
          if (prop.value.type === 'ArrayExpression') {
            const words = prop.value.elements.map((e) => e.value);
            if (k === 'target') keys.add(words.join(' '));
            else words.forEach((w) => keys.add(w));
          } else addStr(prop.value);
        }
      }
    },
  });
}

const list = [...keys].filter((k) => /\p{L}/u.test(k)).sort();
const localeDir = path.join('src', 'locales');
if (process.argv.includes('--json')) console.log(JSON.stringify(list, null, 1));
else if (process.argv.includes('--write')) {
  const out = Object.fromEntries(list.map((k) => [k, k]));
  fs.writeFileSync(path.join(localeDir, 'en.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(`Wrote ${list.length} strings to src/locales/en.json`);
} else {
  console.log(`${list.length} strings`);
  const files = fs.readdirSync(localeDir).filter((n) => n.endsWith('.json') && n !== 'en.json').sort();
  for (const name of files) {
    const dict = JSON.parse(fs.readFileSync(path.join(localeDir, name), 'utf8'));
    const done = list.filter((k) => typeof dict[k] === 'string' && dict[k] !== '').length;
    console.log(`${name.replace(/\.json$/, '')}: ${Math.floor((done / list.length) * 100)}% (${list.length - done} missing)`);
  }
}
