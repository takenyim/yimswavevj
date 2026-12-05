// Read-only i18n audit: collect every key the UI can display, diff vs I18N_ZH.
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

const keys = new Map(); // key -> source
const add = (k, src) => { if (k && !keys.has(k)) keys.set(k, src); };

// 1. HTML attributes
for (const m of html.matchAll(/data-i18n(?:-title|-ph)?="([^"]+)"/g))
    add(m[1], 'html-attr');

// 2. JS: makeSlider('X' / makeToggle('X' / t('X' / setAttribute('data-i18n', 'X'
for (const m of html.matchAll(/make(?:Slider|Toggle)\(\s*'([^']+)'/g)) add(m[1], 'makeSlider/Toggle');
for (const m of html.matchAll(/[^a-zA-Z]t\(\s*'([^']+)'/g)) add(m[1], 't()');
for (const m of html.matchAll(/setAttribute\('data-i18n(?:-title)?',\s*'([^']+)'/g)) add(m[1], 'setAttribute');

// 3. dynamic labelKey variables: find makeSlider(d.label ...) style -> collect registry labels
for (const m of html.matchAll(/label:\s*'([^']+)'/g)) add(m[1], 'effect-param');

// 4. effect registry names (EFFECTS + VOCAL_EFFECTS object top-level keys)
const regKeys = [];
for (const regName of ['EFFECTS', 'VOCAL_EFFECTS']) {
    const start = html.indexOf('const ' + regName + ' = {');
    if (start < 0) continue;
    let i = html.indexOf('{', start), depth = 0, end = i;
    for (; i < html.length; i++) {
        if (html[i] === '{') depth++;
        else if (html[i] === '}') { depth--; if (!depth) { end = i; break; } }
    }
    const body = html.slice(start, end);
    for (const m of body.matchAll(/^    (\w+): \{/gm)) regKeys.push(m[1]);
}
regKeys.forEach(k => add(k, 'effect-name'));

// 5. I18N_ZH table
const zhStart = html.indexOf('const I18N_ZH = {');
const zhEnd = html.indexOf('};', zhStart);
const zhBody = html.slice(zhStart, zhEnd);
const zh = new Set();
for (const m of zhBody.matchAll(/^\s*'((?:[^'\\]|\\.)+)':/gm)) zh.add(m[1].replace(/\\'/g, "'"));

// 6. diff
const missing = [...keys.keys()].filter(k => !zh.has(k));
const used = new Set(keys.keys());
const dead = [...zh].filter(k => !used.has(k));

console.log('== MISSING IN I18N_ZH (' + missing.length + ') ==');
missing.forEach(k => console.log('  [' + keys.get(k) + '] ' + JSON.stringify(k)));
console.log('== DEAD IN I18N_ZH (' + dead.length + ') ==');
dead.forEach(k => console.log('  ' + JSON.stringify(k)));
console.log('== total ui keys: ' + keys.size + ', zh entries: ' + zh.size);
