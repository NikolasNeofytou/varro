// The fewest presses, kept: every course's Start, and every task of the plan, opens a question (not a menu, an intro or
// another circuit), and the end of an activity has one Next button that opens the next question. Phone size.
// Run: [KATEX_DIR=<katex dist>] node tools/taps_test.mjs   (needs Playwright). Runs in CI.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/varro/, ''); if (u.endsWith('/')) u += 'index.html';
  const f = path.join(root, u);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/varro/`;
const browser = await chromium.launch(), errors = [];
const ok = (c, what) => { if (!c) errors.push(what); console.log((c ? '  ✓ ' : '  ✗ ') + what); };
const phone = async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.route((u) => !u.href.startsWith(base), (r) => {
    const m = r.request().url().match(/KaTeX\/0\.16\.9\/(.*)$/), f = m && process.env.KATEX_DIR && path.join(process.env.KATEX_DIR, m[1]);
    return f && fs.existsSync(f) ? r.fulfill({ path: f }) : m && !process.env.KATEX_DIR ? r.continue() : r.abort();
  });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(p.url().replace(base, '') + ': ' + e.message)); return p;
};
const inner = (p) => p.frames().find((f) => f !== p.mainFrame() && /\/labs\/|diakrita/.test(f.url())) || p.mainFrame();
/* something to answer is on the screen: a lab step, a Hodos circuit on Solve it (q5 has only See it and Predict first), a pointer plate or a playground */
const asks = async (p) => {
  const f = inner(p), u = f.url();
  if (/hodos/.test(u)) return f.evaluate(() => /\/solve|^#q5$/.test(location.hash) && !document.querySelector('.hodos-intro')?.offsetHeight && location.hash.slice(1).split('/')[0]);
  if (/pointers-lab|\/sim\/|riemann|playground|mock-lab/.test(u)) return u.split('/').slice(-2).join('/');
  return f.evaluate(() => !document.querySelector('#app .menu, #app .pmenu') && !!document.querySelector('#app .card .opts button, #app .card input, #app .card textarea, #app .card .chkc, #app .card .bugl, #app .card .q, #app .card .cellq, #app .card table') && (location.hash || 'old lab'));
};
const settle = (p) => p.waitForTimeout(700);

// 1. home -> course -> Start: two presses, and a question is there
const first = { 'math-101': /x-q|y1|./, 'ece-100': /^q1$/, 'phys-150': /-p$/, 'comp-113': /#rules/, 'math-195': /-p$/ };
await Promise.all(Object.entries(first).map(async ([c, want]) => {
  const p = await phone(); await p.goto(base); await p.locator(`a.c[href="${c}/"]`).tap(); await p.waitForURL('**/' + c + '/'); await settle(p);
  await p.locator('#start a.go').tap(); await settle(p); await settle(p);
  const a = await asks(p); ok(a && want.test(String(a)), `${c}: 2 presses to a question (${a})`); await p.context().close();
}));

// 2. every task in the plan opens something to answer, in both passes
{
  const p = await phone(); await p.goto(base);
  const links = await p.evaluate(() => [...new Set(VPLAN.C.flatMap((co) => co.t.map((t) => t[3])))]);
  await p.context().close(); let n = 0, bad = []; const q = links.slice();
  await Promise.all([1, 2, 3, 4].map(async () => { const t = await phone(); while (q.length) { const h = q.shift(); await t.goto('about:blank'); await t.goto(base + h); await settle(t); if (await asks(t)) n++; else bad.push(h); } await t.context().close(); }));
  ok(!bad.length, `${n} of ${links.length} plan links open something to work on${bad.length ? ': not ' + bad.join(', ') : ''}`);
}

// 3. one Next button: through a whole lab, each press of it opens the next question, and the last goes to the next topic
const finish = async (f) => {
  await f.evaluate(() => (window.LAB_FAST = 1));
  for (let i = 0; i < 90 && !(await f.$('#nx')); i++) {
    await f.evaluate(() => { const nq = document.getElementById('nq'); if (nq) return nq.click(); if (window.LAB_SOLVE) return window.LAB_SOLVE(); const b = document.querySelector('.opts button[data-c="1"]:not([disabled])'); if (b) b.click(); });
    await f.waitForTimeout(70);
  }
  return f.evaluate(() => ({ main: [...document.querySelectorAll('#app .next:not(.ghost)')].map((b) => b.textContent), at: location.hash }));
};
await Promise.all([['phys-150/labs/projectile-lab.html', /newton-lab/], ['comp-113/labs/loops-lab.html', /functions-lab/], ['math-195/labs/derivative-lab.html', /riemann/], ['ece-100/labs/rlc-lab.html', /ece-100\/labs\/mock-lab/]].map(async ([lab, to]) => {
  const p = await phone(); await p.goto(base + lab + '#next'); await settle(p);
  const seen = []; let one = true, end;
  for (let k = 0; k < 30; k++) {
    end = await finish(p); if (end.main.length !== 1) { one = false; break; } seen.push(end.at);
    await p.locator('#nx').tap(); await p.waitForTimeout(250); if (!p.url().includes(lab)) break;
    if (!(await asks(p))) { one = false; break; }
  }
  const ids = await phone(); await ids.goto(base + lab); const all = await ids.evaluate(() => LAB.acts.map((a) => a[0]).filter((k) => !/^[gsm]-/.test(k))); await ids.context().close();
  ok(one && new Set(seen).size === all.length && seen.length === all.length, `${lab}: Next runs through all ${all.length} activities, one button each (${seen.length} seen${one ? '' : ', stopped at ' + JSON.stringify(end)})`);
  await settle(p); ok(to.test(p.url()), `${lab}: then on to ${p.url().replace(base, '')}`); await p.context().close();
}));

// 4. inside a hub's full-screen view the last Next opens the next topic in the hub's place; in from Due today, Next follows the queue
{
  const p = await phone(); await p.goto(base + 'comp-113/#loop'); await settle(p);
  const f = inner(p); await f.evaluate(() => { const d = {}; LAB.acts.forEach((a) => a[0] !== 'rules' && (d[a[0]] = '1/1')); localStorage.setItem(LAB.key, JSON.stringify(d)); });
  await p.goto('about:blank'); await p.goto(base + 'comp-113/labs/loops-lab.html#next'); await settle(p); ok(/#rules$/.test(p.url()), '#next picks the one activity left');
  await p.goto('about:blank'); await p.goto(base + 'comp-113/#loop'); await settle(p); const g = inner(p); await g.locator('.menu button').first().tap(); await finish(g); await g.locator('#nx').tap(); await settle(p);
  ok(p.mainFrame().url().includes('comp-113/labs/functions-lab.html'), 'from the hub: on to ' + p.mainFrame().url().replace(base, ''));
  await p.evaluate(() => localStorage.setItem('stoa:due', JSON.stringify({ '/varro/comp-113/labs/recursion-lab.html#rules': { box: 0, t: 'Rules', lab: 'Recursion', c: 'comp-113', due: 1 } })));
  await p.goto(base + 'comp-113/labs/loops-lab.html?due=1#rules'); await settle(p); const e = await finish(p);
  ok(e.main.length === 1 && /^Next due/.test(e.main[0]), 'from Due today: ' + e.main); await p.context().close();
}
await browser.close(); server.close();
if (errors.length) { console.log('\nFAILED\n' + errors.join('\n')); process.exit(1); }
console.log('\npresses: all clear');
