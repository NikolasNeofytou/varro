// The pictures a shared Varro link shows in WhatsApp and iMessage (og:image): one 1200 x 630 card for the site and one per
// course, drawn from the home page's own mark, cameos and course figures. Run: node tools/share_cards.mjs  (needs Playwright)
// Writes assets/share/<course>.jpg and assets/share/varro.jpg. Rerun when a course is added or renamed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const img = (f) => 'data:image/webp;base64,' + fs.readFileSync(path.join(root, 'assets/varro', f)).toString('base64');

// each course row of the home page: its address, cameo, code, name and line figure
const courses = [...home.matchAll(/<a class="c"[^>]*href="([\w-]+)\/"><img class="cm" src="assets\/varro\/([\w.]+)"[^>]*><span><b>([^<]+)<\/b><small>([^<]+)<\/small><\/span>(<svg[\s\S]*?<\/svg>)/g)]
  .map((m) => ({ id: m[1], cameo: m[2], code: m[3], name: m[4], fig: m[5] }));
if (courses.length < 5) throw new Error('home page course rows not found');
const LINE = { 'math-101': 'Drills on the exam questions', 'ece-100': 'Circuits solved step by step', 'math-195': 'Limits and derivatives by doing', 'comp-113': 'C++ you can watch run', 'phys-150': 'Labs and a mock final' };

const css = `*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;background:#fff;color:#111;font-family:Inter,system-ui,sans-serif;overflow:hidden}
.top{position:absolute;left:64px;right:64px;top:40px;display:flex;justify-content:space-between;align-items:center;padding-bottom:22px;border-bottom:2px solid #111}
.logo{display:flex;align-items:center;gap:14px;font:900 40px Inter;letter-spacing:-.045em}.logo img{height:64px}.logo i{color:#1F4FE0;font-style:normal}
.logo span{font:inherit}.top span.r{font:700 24px Inter;color:#777}
h1{position:absolute;left:64px;bottom:166px;margin:0;font:900 168px/.86 Inter;letter-spacing:-.065em}h1 i{color:#1F4FE0;font-style:normal}
p{position:absolute;left:68px;bottom:64px;margin:0;font:700 40px/1.1 Inter;letter-spacing:-.02em}p small{display:block;font:600 26px Inter;color:#777;margin-top:10px;letter-spacing:0}
.cm{position:absolute;right:64px;top:160px;height:250px}
.fig{position:absolute;right:64px;bottom:60px;width:300px;height:150px}
.fig svg{width:100%;height:100%}svg .s{fill:none;stroke:#111;stroke-width:2.2;stroke-linecap:square}svg .r{fill:none;stroke:#1F4FE0;stroke-width:4;stroke-linecap:square}svg .d{fill:#111}
.row{position:absolute;right:64px;top:170px;display:flex;gap:18px}.row img{height:150px}
.codes{position:absolute;left:68px;bottom:64px;font:800 30px Inter;color:#777;letter-spacing:-.01em}.codes b{color:#111;font-weight:900;display:block;font-size:40px;margin-bottom:10px;letter-spacing:-.02em}`;
const head = `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800;900&display=swap" rel="stylesheet"><style>${css}</style>
<div class="top"><span class="logo"><img src="${img('mark.webp')}" alt=""><span>VARRO<i>.</i></span></span><span class="r">UNIC study tools · free, no sign-up</span></div>`;
const pages = courses.map((c) => [c.id, `${head}<img class="cm" src="${img(c.cameo)}" alt=""><h1>${c.code}<i>.</i></h1><p>${c.name}<small>${LINE[c.id] || ''}</small></p><div class="fig">${c.fig}</div>`]);
pages.push(['varro', `${head}<h1 style="bottom:190px;font-size:150px">Per aspera<br>ad astra<i>.</i></h1><div class="codes"><b>Hands-on labs for five UNIC courses</b>${courses.map((c) => c.code).join(' · ')}</div>`]);

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
fs.mkdirSync(path.join(root, 'assets/share'), { recursive: true });
for (const [id, html] of pages) {
  await pg.setContent(html, { waitUntil: 'networkidle' });
  await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: path.join(root, 'assets/share', id + '.jpg'), type: 'jpeg', quality: 86 });
}
await b.close();
console.log('wrote', pages.map((p) => p[0]).join(', '));
