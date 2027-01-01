// Varro's mark and course marks, drawn the way Cinna's arches and Ludi's planes are: one hue stepped from ink to chalk,
// flat nested shapes that run off the edge, one small gold thing at the centre. This file is the source of every one of them.
// Run: node tools/marks.mjs  (the PNGs need Playwright), then node tools/share_cards.mjs, python3 tools/stoa_shell.py and node tools/site_index.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const R = ['#0A1440', '#10206B', '#1736A3', '#1F4FE0', '#5B80EE', '#A3B8F6', '#E3EAFD']; // ink to chalk, the house cobalt in the middle
const GOLD = '#F2B33D';
const f = (n) => +n.toFixed(2), six = [0, 1, 2, 3, 4, 5];
const P = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const star = (x, y, r, k = 0.42) => { let d = ''; for (let i = 0; i < 16; i++) { const a = Math.PI * i / 8 - Math.PI / 2, q = i % 2 ? r * k : r; d += (i ? 'L' : 'M') + f(x + q * Math.cos(a)) + ' ' + f(y + q * Math.sin(a)); } return P(d + 'Z', GOLD); };
const svg = (body, rx = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180">${rx ? `<clipPath id="c"><rect width="180" height="180" rx="${rx}"/></clipPath><g clip-path="url(#c)">` : ''}<rect width="180" height="180" fill="${R[0]}"/>${body}${rx ? '</g>' : ''}</svg>\n`;

// The mark: an open book, its pages stacked and meeting in a V, and the star above it (per aspera ad astra)
const page = (l, y, fill) => P(`M0 180V${l}C40 ${l - 10} 78 ${l + 6} 90 ${y}C102 ${l + 6} 140 ${l - 10} 180 ${l}V180Z`, fill);
const full = six.map((i) => page(52 + i * 19, 92 + i * 17, R[i + 1])).join('') + star(90, 46, 17);
// under about 40px only three pages and the star survive
const small = page(66, 112, R[3]) + page(100, 142, R[5]) + page(134, 172, R[6]) + star(90, 50, 30, 0.5);

const courses = {
  // sets inside sets: N, Z, Q, R, C
  math101: six.map((i) => { const r = 82 - i * 12.5; return `<circle cx="90" cy="${f(172 - r)}" r="${r}" fill="${R[i + 1]}"/>`; }).join('') + `<circle cx="90" cy="157" r="6.5" fill="${GOLD}"/>`,
  // a lamp's flame
  ece100: six.map((i) => { const t = 16 + i * 22, w = 80 - i * 12, c = t + 34 - i * 3, s = t + 62 - i * 6, e = 170 + i; return P(`M90 ${t}C${f(90 + w / 4)} ${c} ${90 + w} ${s} ${90 + w} ${e}V180H${90 - w}V${e}C${90 - w} ${s} ${f(90 - w / 4)} ${c} 90 ${t}Z`, R[i + 1]); }).join('') + P('M90 150C93 160 99 164 99 172V180H81V172C81 164 87 160 90 150Z', GOLD),
  // the area under x, then under higher and higher powers of x
  math195: [1, 1.7, 2.8, 4.6, 7.6, 13].map((n, i) => { let d = 'M0 180'; for (let x = 0; x <= 180; x += 4) d += `L${x} ${f(180 - 156 * (x / 180) ** n)}`; return P(d + 'V180Z', R[i + 1]); }).join('') + `<circle cx="168" cy="169" r="6.5" fill="${GOLD}"/>`,
  // a call inside a call inside a call
  comp113: six.map((i) => { const s = 160 - i * 25; return `<rect x="${180 - s}" y="${180 - s}" width="${s}" height="${s}" fill="${R[i + 1]}"/>`; }).join('') + `<rect x="162" y="162" width="18" height="18" fill="${GOLD}"/>`,
  // one throw after another, each with a little less speed
  phys150: six.map((i) => { const w = 172 - i * 26, h = 160 - i * 24.2; return P(`M${f(90 - w / 2)} 180Q90 ${f(180 - 2 * h)} ${f(90 + w / 2)} 180Z`, R[i + 1]); }).join('') + `<circle cx="90" cy="169" r="6.5" fill="${GOLD}"/>`,
};

// The home picture: the same book opened wide, nine pages for Varro's nine disciplines. Written between the hero markers of index.html
const mix = (t) => { const k = Math.min(R.length - 2, Math.floor(t)), u = t - k, h = (c, j) => parseInt(c.slice(1 + 2 * j, 3 + 2 * j), 16); return '#' + [0, 1, 2].map((j) => Math.round(h(R[k], j) * (1 - u) + h(R[k + 1], j) * u).toString(16).padStart(2, '0')).join(''); };
const hero = `<svg viewBox="0 0 1280 430" preserveAspectRatio="xMidYMax slice" role="img" aria-label="An open book, nine pages deep, with a star above it"><rect x="-40" y="-40" width="1360" height="700" fill="${R[0]}"/><g class="hs">${star(640, 82, 34)}</g>`
  + [...Array(9).keys()].map((i) => { const l = 118 + i * 34, y = 214 + i * 27; return `<g class="hp" style="--i:${i}">${P(`M-60 640V${l + 14}C160 ${l - 34} 560 ${l - 22} 640 ${y}C720 ${l - 22} 1120 ${l - 34} 1340 ${l + 14}V640Z`, mix(1 + i * 5 / 8))}</g>`; }).join('') + '</svg>';

const out = (p, s) => { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), s); };
out('assets/varro/mark.svg', svg(full, 40));
out('assets/varro/mark-small.svg', svg(small, 40));
out('favicon.svg', svg(small, 40));
for (const k in courses) out(`assets/varro/${k}.svg`, svg(courses[k]));
const ix = path.join(root, 'index.html'), s = fs.readFileSync(ix, 'utf8'), t = s.replace(/<!--hero-->[\s\S]*?<!--\/hero-->/, () => `<!--hero-->${hero}<!--/hero-->`);
if (!t.includes(hero)) throw new Error('index.html: hero markers not found');
fs.writeFileSync(ix, t);

// app icons: square and full bleed, the phone rounds them; the star sits inside Android's safe circle
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch();
for (const [name, px] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512], ['maskable-512', 512]]) {
  const pg = await b.newPage({ viewport: { width: px, height: px }, deviceScaleFactor: 1 });
  await pg.setContent(`<style>*{margin:0}svg{display:block;width:${px}px;height:${px}px}</style>${svg(full)}`);
  await pg.screenshot({ path: path.join(root, 'assets/app', name + '.png') });
  await pg.close();
}
await b.close();
console.log('marks, course marks, home picture and app icons written');
