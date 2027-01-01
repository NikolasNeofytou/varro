// The pictures a shared Varro link shows in WhatsApp and iMessage (og:image): one 1200 x 630 card for the site and one per
// course, drawn from the layered marks of tools/marks.mjs. Run: node tools/share_cards.mjs  (needs Playwright)
// Writes assets/share/<course>.jpg and assets/share/varro.jpg. Rerun when a course is added or renamed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const img = (f) => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'assets/varro', f)).toString('base64');

// each course tile of the home page: its address, mark, code and name
const courses = [...home.matchAll(/<a class="c"[^>]*href="([\w-]+)\/"><img class="cm" src="assets\/varro\/([\w.]+)"[^>]*><span><b>([^<]+)<\/b><small>([^<]+)<\/small>/g)]
  .map((m) => ({ id: m[1], mark: m[2], code: m[3], name: m[4] }));
if (courses.length < 5) throw new Error('home page course rows not found');
const LINE = { 'math-101': 'Drills on the exam questions', 'ece-100': 'Circuits solved step by step', 'math-195': 'Limits and derivatives by doing', 'comp-113': 'C++ you can watch run', 'phys-150': 'Labs and a mock final' };

const css = `*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;background:#0A1440;color:#fff;font-family:Inter,system-ui,sans-serif;overflow:hidden}
.art{position:absolute;right:0;bottom:0;height:630px}
.logo{position:absolute;left:64px;top:48px;font:900 40px Inter;letter-spacing:-.045em}i{color:#F2B33D;font-style:normal}
h1{position:absolute;left:58px;bottom:176px;margin:0;font:900 124px/.88 Inter;letter-spacing:-.065em}
p{position:absolute;left:64px;bottom:58px;margin:0;font:700 40px/1.1 Inter;letter-spacing:-.02em}p small{display:block;font:600 26px Inter;color:#C9D5FA;margin-top:12px;letter-spacing:0}`;
const card = (mark, h1, p, small) => `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800;900&display=swap" rel="stylesheet"><style>${css}</style>
<img class="art" src="${img(mark)}" alt=""><span class="logo">VARRO<i>.</i></span>${h1}<p>${p}<small>${small}</small></p>`;
const pages = courses.map((c) => [c.id, card(c.mark, `<h1>${c.code}</h1>`, c.name, LINE[c.id] || '')]);
// the site's own card: the home picture, full bleed
const hero = home.match(/<!--hero-->(<svg[\s\S]*?<\/svg>)<!--\/hero-->/)[1];
pages.push(['varro', `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800;900&display=swap" rel="stylesheet"><style>${css}svg{position:absolute;inset:0;width:1200px;height:630px}.logo{font-size:84px;top:44px;letter-spacing:-.06em}.r{position:absolute;right:64px;top:62px;text-align:right;font:700 28px/1.35 Inter}.r small{display:block;font:600 24px Inter;color:#C9D5FA}</style>
${hero}<span class="logo">VARRO<i>.</i></span><div class="r">UNIC study tools<small>Free, no sign-up</small></div>`]);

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
