// Builds the two lists the site keeps about itself (run after adding or rebuilding any page):
//   assets/search-index.js : everything search (the / key) can find: courses, hub topics, every lab activity and
//                            exam problem, Diakrita figures, the tools. window.VINDEX = [[title, where, href, extra words]].
//   assets/precache.js     : every file the offline app saves on install, and a version that changes with them.
// Run: node tools/site_index.mjs   (needs Playwright, like tools/check.mjs). tools/check.mjs fails when either is stale.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const plain = (s) => String(s).replace(/\$([^$]*)\$/g, '$1').replace(/\\(text|mathrm|operatorname)\{([^}]*)\}/g, '$2').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}_^]/g, '').replace(/\s+/g, ' ').trim();

const COURSES = [['math-101', 'MATH-101', 'Discrete maths'], ['ece-100', 'ECE-100', 'Circuits'], ['math-195', 'MATH-195', 'Calculus I'], ['comp-113', 'COMP-113', 'Programming principles C++'], ['phys-150', 'PHYS-150', 'Mechanics physics']];
const out = [];
const add = (t, where, href, extra = '') => { t = plain(t); if (t && !out.some((r) => r[2] === href && r[0] === t)) out.push([t, where, href, plain(extra)]); };

// 1. courses, the planner, the tools (titles and descriptions from the shell's page list)
for (const [c, code, name] of COURSES) add(code, name, c + '/', name);
add('Countdown', 'Study plan to your finals', 'plan/', 'planner schedule calendar exam dates tasks today');
add('Daily sprint', '60 seconds, true or false', 'sprint/', 'quiz game swipe cards daily streak challenge classmates');
add('Study room', 'Same cards with classmates, live', 'room/', 'together group study session friends live room peer talk collaborate team');
add('How Varro treats you', 'No account, no name, what is counted', 'about/', 'privacy trust data tracking cookies who made about safe');
const shell = read('tools/stoa_shell.py');
for (const m of shell.matchAll(/"([\w./-]+\.html)": \(\[\("([A-Z0-9-]+)"[^\]]*\], "([^"]+)", (?:"((?:[^"\\]|\\.)*)"|None)\)/g)) {
  const [, rel, code, title, desc] = m;
  if (!/labs\//.test(rel)) add(title, code, rel.replace(/index\.html$/, ''), desc || '');
}

// 2. hub topics and their plate buttons (the hubs' T lists: [n, title, small, key, page, glyph, [[button, id]]])
for (const [c, code] of COURSES) {
  const s = read(c + '/index.html'), m = s.match(/const T=(\[[\s\S]*?\]\]\]?);\n/);
  if (!m) continue;
  const T = Function('return ' + m[1])();
  for (const t of T) {
    if (String(t[3]).startsWith('soon')) continue;
    add(t[1], code, `${c}/#${t[3]}`, t[2]);
    (t[6] || []).forEach((w, j) => add(w[0], `${code} · ${plain(t[1])}`, `${c}/#${t[3]}-w${j}`, t[2]));
  }
}

// 3. every activity of every lab that has a LAB (generated labs), opened straight in its lab
const { chromium } = require('playwright');
const labs = [];
(function walk(d) { for (const f of fs.readdirSync(path.join(root, d), { withFileTypes: true })) { const p = d + '/' + f.name; if (f.isDirectory()) walk(p); else if (/\/labs\/[\w-]+\.html$/.test(p)) labs.push(p.slice(2)); } })('.');
const b = await chromium.launch(); const page = await (await b.newContext()).newPage();
await page.route(/^https?:/, (r) => r.abort());
for (const f of labs.sort()) {
  await page.goto('file://' + path.join(root, f)).catch(() => {});
  const L = await page.evaluate(() => { try { return { title: LAB.title, acts: LAB.acts.filter((a) => !/^[gsm]-/.test(a[0])).map((a) => [a[0], a[1]]) }; } catch (e) { return null; } });
  const code = f.split('/')[0].toUpperCase();
  const shellTitle = (shell.match(new RegExp(`"${f.replace(/[.]/g, '\\.')}": \\(\\[[^\\]]*\\], "([^"]+)", "((?:[^"\\\\]|\\\\.)*)"`)) || []);
  const title = (L && L.title) || shellTitle[1] || path.basename(f, '.html');
  add(title, code + ' · lab', f, shellTitle[2] || '');
  if (L && !/mock-lab/.test(f)) for (const [id, t] of L.acts) add(t.replace(/\s*·\s*(Predict|Your turn)$/, (x, k) => ' · ' + k), `${code} · ${title}`, `${f}#${id}`);
}
await b.close();

const idx = '/* Built by tools/site_index.mjs: [title, where, href from the site root, extra words]. Do not edit by hand. */\nwindow.VINDEX=' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(root, 'assets/search-index.js'), idx);

// 4. the offline list: every page and file the site serves (not the tools, sources or docs)
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
    if (f.name.startsWith('.') || ['src', 'tools', 'node_modules', 'README.md', 'sw.js', '404.html', 'precache.js'].includes(f.name)) continue;
    const p = d ? d + '/' + f.name : f.name;
    if (f.isDirectory()) walk(p); else files.push(p);
  }
})('');
files.sort();
const h = crypto.createHash('sha1'); for (const f of files) h.update(f).update(fs.readFileSync(path.join(root, f)));
const list = files.map((f) => f.replace(/(^|\/)index\.html$/, '$1') || './');
fs.writeFileSync(path.join(root, 'assets/precache.js'), `/* Built by tools/site_index.mjs: what the offline app saves, and its version. Do not edit by hand. */\nself.VERSION='${h.digest('hex').slice(0, 10)}';\nself.PRECACHE=${JSON.stringify(list)};\n`);
console.log(`search: ${out.length} entries · offline: ${files.length} files, ${(files.reduce((a, f) => a + fs.statSync(path.join(root, f)).size, 0) / 1e6).toFixed(1)} MB`);
