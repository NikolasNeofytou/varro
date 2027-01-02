// Exam habits around the mocks: guess before the clock, how sure, a cause per lost mark, the review kept and reopened;
// and the planner never counts down to a date nobody confirmed. Phone size, real taps.
// Run: [KATEX_DIR=<katex dist>] [SHOTS=<dir>] node tools/mock_habits_test.mjs   (needs Playwright). Runs in CI.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (u.endsWith('/')) u += 'index.html';
  const f = path.join(root, u);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch(), errors = [];
const okAll = (c, what) => { if (!c) errors.push(what); console.log((c ? '  ✓ ' : '  ✗ ') + what); };
const phone = async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.route((u) => !u.href.startsWith(base), (r) => {
    const m = r.request().url().match(/KaTeX\/0\.16\.9\/(.*)$/), f = m && process.env.KATEX_DIR && path.join(process.env.KATEX_DIR, m[1]);
    return f && fs.existsSync(f) ? r.fulfill({ path: f }) : m && !process.env.KATEX_DIR ? r.continue() : r.abort();
  });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(p.url().replace(base, '') + ': ' + e.message)); return p;
};
const shot = async (p, n, full) => { if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png'), fullPage: !!full }); };
const store = (p, k) => p.evaluate((x) => JSON.parse(localStorage.getItem(x) || 'null'), k);

await Promise.all(['math-101', 'phys-150', 'ece-100'].map(async (course) => {
  const ok = (c, what) => okAll(c, course + ': ' + what);
  const p = await phone(); await p.goto(base + course + '/labs/mock-lab.html'); await p.waitForSelector('.mkind');
  const K = (await p.evaluate(() => LAB.key)); 
  await p.locator('.mkind[data-m=full]').tap();
  ok(!(await store(p, K + ':paper')), 'no clock before the guess'); await shot(p, course + '-1-guess');
  await p.locator('.mguess [data-p="75"]').tap(); await p.waitForSelector('.mq');
  ok((await store(p, K + ':paper')).p === 75, 'the guess is kept and the paper starts');
  await p.locator('.mq').first().tap(); await p.locator('.msure [data-s="0"]').tap(); await shot(p, course + '-2-sure');
  await p.reload(); await p.goto(base + course + '/labs/mock-lab.html'); await p.waitForSelector('.mq');
  ok(Object.values((await store(p, K + ':paper')).S)[0].sure === 0, 'how sure survives a reload');
  // one problem solved all through by the page's own solver, one wrong first tap if the step has options
  await p.evaluate(() => (window.LAB_FAST = 1)); await p.locator('.mq').first().tap();
  for (let i = 0; i < 120 && !(await p.$('.mpaper')); i++) { await p.evaluate(() => { const b = document.querySelector('.opts button[data-c="1"]:not([disabled])'); if (window.LAB_SOLVE) window.LAB_SOLVE(); else if (b) b.click(); }); await p.waitForTimeout(70); }
  ok(!!(await p.$('.mq.dn')), 'a problem can still be solved to the end');
  await p.evaluate(() => (window.LAB_FAST = 0));
  await p.locator('#hand').tap(); await p.locator('#hand').tap(); await p.waitForSelector('.wrow');
  ok(/guessed 75%/i.test(await p.locator('.mgot').textContent()), 'the review sets the guess beside the mark');
  const rows = await p.locator('.wrow').count();
  const sumLost = (await p.locator('.wrow em').allTextContents()).reduce((a, t) => a + +t.replace('−', ''), 0), [g, of] = (await p.locator('.score').textContent()).split('/').map(Number);
  ok(Math.abs(sumLost - (of - g)) < 1e-9, `${rows} lost parts add up to the ${of - g} marks lost`);
  const B = ['concept', 'setup', 'misread', 'algebra', 'setup', 'time'];
  for (let i = 0; i < rows; i++) await p.locator('.wrow').nth(i).locator(`[data-w=${B[i % B.length]}]`).tap();
  ok(/Most marks/.test(await p.locator('#wsum').textContent()), 'all causes in: says what cost most'); await shot(p, course + '-3-review', true);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  await p.reload(); await p.goto(base + course + '/labs/mock-lab.html'); await p.waitForSelector('button.mrow'); await shot(p, course + '-4-menu');
  const before = (await store(p, K + ':results')).length;
  await p.locator('button.mrow').first().tap(); await p.waitForSelector('.wrow');
  ok((await p.locator('.wrow [aria-pressed=true]').count()) === rows && (await p.locator('.score').textContent()) === `${g}/${of}` && (await store(p, K + ':results')).length === before, 'the review opens again, causes kept, not counted twice');
  await p.locator('#wcopy').tap(); await p.waitForTimeout(200);
  const t = (await p.$('.wtext')) ? await p.inputValue('.wtext') : await p.evaluate(() => navigator.clipboard.readText().catch(() => 'copied'));
  ok(t === 'copied' || /Guessed 75%, got \d+%/.test(t), 'the result copies'); if (t !== 'copied') console.log(t.split('\n').slice(0, 3).join('\n'));
  // out of time: unreached parts start as Time
  await p.evaluate(([k, pp]) => { localStorage.setItem(k, JSON.stringify(pp)); }, [K + ':paper', { kind: 'quick', seed: 7, ids: (await store(p, K + ':results'))[0].ids.slice(0, 3), min: 1, t0: Date.now() - 1e6, S: {} }]);
  await p.goto(base + course + '/'); await p.goto(base + course + '/labs/mock-lab.html'); await p.waitForSelector('.wrow');
  ok((await p.locator('.wrow').count()) === (await p.locator('.wrow [data-w=time][aria-pressed=true]').count()), 'a paper from before this change, out of time: unreached parts say Time');
  // results saved before this change still list
  await p.evaluate((k) => localStorage.setItem(k, JSON.stringify([{ at: 1, kind: 'full', got: 5, of: 10, ids: [] }])), K + ':results');
  await p.goto(base + course + '/'); await p.goto(base + course + '/labs/mock-lab.html'); ok((await p.locator('div.mrow').count()) === 1, 'older results still show');
  await p.context().close();
}));
{
  const ok = (c, what) => okAll(c, 'planner: ' + what);
  const p = await phone(); await p.goto(base + 'plan/?today=2027-01-03'); await p.waitForSelector('.rr');
  const txt = await p.locator('#vplan').innerText(); await shot(p, 'plan', true);
  const sure = await p.evaluate(() => VPLAN.C.filter((c) => c.date).length);
  ok(sure || (!/days? to [A-Z]/.test(txt) && /not confirmed/i.test(txt)), 'no countdown to a date nobody confirmed');
  ok((await p.locator('.rr.now').innerText()).includes('MATH-101'), 'the run-up marks today');
  await p.evaluate(() => { localStorage.setItem('stoa:plan', JSON.stringify({ picked: 1, off: { 'phys-150': 1 }, d: {}, done: {}, n: 3 })); });
  await p.goto(base + '?today=2027-01-03'); await p.waitForSelector('#plan .rr'); await p.locator('#plan').scrollIntoViewIfNeeded(); await shot(p, 'home');
  await p.goto(base + 'plan/?today=2027-01-03'); ok(!(await p.locator('.runs').innerText()).includes('PHYS-150'), 'a course not taken is left out');
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('stoa:plan')); s.d['math-101'] = '2027-01-19'; localStorage.setItem('stoa:plan', JSON.stringify(s)); });
  await p.goto(base + 'plan/?today=2027-01-04'); ok(/15/.test(await p.locator('h1').innerText()), "a student's own date still counts down");
  await p.goto(base + 'plan/?today=2027-01-18'); ok(!(await p.locator('.rr').count()), 'the run-up goes away after its last day');
  await p.context().close();
}
await browser.close(); server.close();
console.log(errors.length ? '\n' + errors.length + ' problem(s):\n' + errors.join('\n') : '\nAll good.'); process.exit(errors.length ? 1 : 0);
