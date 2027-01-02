// Tap-through test for the generated labs: every activity, many fresh instances, one right answer per step,
// options distinct; then the real page: one wrong tap and the right tap per step, KaTeX leaves no raw $,
// no script errors, the score screen is reached. Run: node src/labs/test.cjs [lab-file ...]
// KaTeX is served from a local copy when KATEX_DIR is set (cdnjs may be blocked where this runs).
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..');
const ALL = ['math-101/labs/sets-lab.html', 'math-101/labs/relations-lab.html', 'math-101/labs/functions-lab.html', 'comp-113/labs/loops-lab.html', 'comp-113/labs/functions-lab.html', 'comp-113/labs/arrays1d-lab.html', 'comp-113/labs/recursion-lab.html', 'comp-113/labs/structs-lab.html', 'comp-113/labs/arrays2d-lab.html',
  ...['vectors', 'line', 'projectile', 'newton', 'apply', 'work', 'energy', 'momentum', 'mock'].map((n) => `phys-150/labs/${n}-lab.html`), 'ece-100/labs/rl-lab.html', 'ece-100/labs/rlc-lab.html', 'ece-100/labs/mock-lab.html', 'math-101/labs/exam-lab.html', 'math-101/labs/exam1-lab.html', 'math-101/labs/stats-lab.html', 'math-101/labs/graph-lab.html', 'math-101/labs/mock-lab.html', ...['limits', 'continuity', 'derivative'].map((n) => `math-195/labs/${n}-lab.html`)];
const files = (process.argv.slice(2).length ? process.argv.slice(2).map((f) => (f.includes('/') ? f : 'math-101/labs/' + f)) : ALL).filter((f) => fs.existsSync(path.join(root, f)));
const KX = process.env.KATEX_DIR;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'] });
  if (KX) await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/KaTeX\/0\.16\.9\/(.*)$/, (r) => { const rel = r.request().url().split('/0.16.9/')[1]; r.fulfill({ path: path.join(KX, rel) }); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  let bad = 0;
  for (const f of files) {
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto('file://' + path.join(root, f));
    await page.evaluate(() => (window.LAB_FAST = 1));
    // 1. generators
    const gen = await page.evaluate(() => {
      const out = [];
      for (const [id, , make] of LAB.acts) {
        let n = 0;
        for (let t = 0; t < 60; t++) {
          let P; try { P = make(); } catch (e) { out.push(`${id}: threw ${e.message}`); break; }
          for (const [k, s] of P.steps.entries()) {
            if (!s.num && !s.expr && !s.slope && !s.tap && !s.curve && !s.multi && !s.grid && !s.order && !s.slip && !s.out && !s.bug && !s.pol && !s.swap && !s.roots && !Object.keys(window.KINDS || {}).some((k) => s[k]) && (!s.o || s.o.length < 2)) out.push(`${id} step ${k}: fewer than 2 options`);
            if (s.num && !isFinite(s.num.v) && ![Infinity, -Infinity, 'dne'].includes(s.num.v)) out.push(`${id} step ${k}: answer not a number`);
            if (s.num && location.pathname.includes('/math-195/') && (s.num.miss || []).some(([v]) => (isFinite(v) && isFinite(s.num.v) ? Math.abs(v - s.num.v) <= Math.max(0.021 * Math.abs(s.num.v), 0.006) : v === s.num.v))) out.push(`${id} step ${k}: a slip equals the answer ${s.num.v}`);
            if (s.expr) { // the answer parses, and no listed slip is the answer itself
              try { const MX = window.MX, vs = s.expr.vars || ['x'], f = MX.fn(s.expr.f, vs); if (!MX.same(f, f, vs, s.expr.dom || {})) out.push(`${id} step ${k}: answer has too few finite points: ${s.expr.f}`); for (const [m] of s.expr.miss || []) if (MX.same(MX.fn(m, vs), f, vs, s.expr.dom || {})) out.push(`${id} step ${k}: slip ${m} equals the answer ${s.expr.f}`); } catch (e) { out.push(`${id} step ${k}: ${e.message} in ${s.expr.f}`); }
            }
            if (s.slope && !isFinite(s.slope.m)) out.push(`${id} step ${k}: slope not a number`);
            if (s.out && (!String(s.out.a).trim() || /undefined|NaN/.test(s.out.a + s.q))) out.push(`${id} step ${k}: bad typed answer ${JSON.stringify(s.out.a)}`);
            if (s.bug && (s.bug.at < 0 || s.bug.at >= s.bug.src.length || s.bug.fix.some((x) => x.replace(/\s+/g, '') === s.bug.src[s.bug.at].replace(/\s+/g, '')))) out.push(`${id} step ${k}: bad bug`);
            if (s.swap) for (const [pn] of s.swap.panels) { const d = s.swap.draw(pn, s.swap.right[pn]); if (/NaN|undefined/.test(d)) out.push(`${id} step ${k}: swap panel ${pn} NaN`); }
            if (s.o && new Set(s.o).size !== s.o.length) out.push(`${id} step ${k}: repeated option ${JSON.stringify(s.o)}`);
          }
          n++;
        }
      }
      return [...new Set(out)].slice(0, 20);
    });
    for (const g of gen) { console.log(f, 'GEN', g); bad++; }
    // 1b. PHYS-150 scenes: every Watch and Predict scene draws at many times with no NaN
    const scn = await page.evaluate(() => {
      if (!LAB.plates) return [];
      const out = [];
      const chk = (nm, W) => { for (let k = 0; k <= 40; k++) { const t = (W.dur * k) / 40; let s; try { s = W.draw(t) + (W.read ? JSON.stringify(W.read(t)) : '') + (W.cap ? W.cap(t) : ''); } catch (e) { out.push(nm + ' threw at t=' + t.toFixed(2) + ': ' + e.message); return; } if (/NaN|undefined|Infinity/.test(s)) { out.push(nm + ' NaN/undefined at t=' + t.toFixed(2) + ': ' + s.match(/.{0,40}(NaN|undefined|Infinity).{0,20}/)[0]); return; } } };
      for (const p of LAB.plates) {
        for (let r = 0; r < 5; r++) chk(p.id + ' watch', p.watch());
        for (let r = 0; r < 5; r++) { const P = p.predict(); P.steps.forEach((s, i) => { const W = s.scene || P.scene; if (W) chk(p.id + ' predict ' + i, W); }); const T = p.turn(); if (T.scene) chk(p.id + ' turn scene', T.scene); if (typeof T.fig === 'function') for (let k = 0; k <= T.steps.length; k++) { const s = T.fig(k); if (/NaN|undefined/.test(s)) out.push(p.id + ' turn fig ' + k + ' NaN'); } }
      }
      return [...new Set(out)].slice(0, 20);
    });
    for (const g of scn) { console.log(f, 'SCENE', g); bad++; }
    // 2. tap through every activity once
    const acts = await page.evaluate(() => LAB.acts.map((a) => a[0]));
    for (const id of acts) {
      await page.evaluate((id) => LAB_RUN.start(id), id);
      for (let guard = 0; guard < 60; guard++) {
        await page.waitForTimeout(60);
        if (await page.$('#nx')) break;
        const raw = await page.evaluate(() => { const t = document.getElementById('app').innerText; return /\$/.test(t) ? t.slice(t.indexOf('$') - 30, t.indexOf('$') + 30) : ''; });
        if (raw) { console.log(f, id, 'RAW $ left:', JSON.stringify(raw)); bad++; break; }
        const kind = await page.evaluate(() => (window.LAB_SOLVE ? 'do' : document.querySelector('.opts button[data-c="1"]') ? 'pick' : ''));
        if (kind === 'do') { // typed, tapped or dragged answers: sometimes a wrong one first, then the right one
          if (guard % 3 === 0) await page.evaluate(() => window.LAB_WRONG && window.LAB_WRONG());
          await page.evaluate(() => window.LAB_SOLVE && window.LAB_SOLVE());
          const nq = await page.$('#nq'); if (nq) await nq.click();
          await page.waitForTimeout(80); continue;
        }
        const wrong = await page.$('.opts button[data-c="0"]:not([disabled])');
        if (wrong && guard % 3 === 0) await wrong.click();
        const right = await page.$('.opts button[data-c="1"]');
        if (!right) { if (await page.$('#nq')) { await page.click('#nq'); continue; } console.log(f, id, 'no right option'); bad++; break; }
        await right.click();
        await page.waitForTimeout(80);
      }
      if (!(await page.$('#nx'))) { console.log(f, id, 'never reached the score'); bad++; }
    }
    await page.screenshot({ path: `/tmp/lab-${path.basename(f)}.png` });
    for (const e of errs) { console.log(f, 'ERROR', e); bad++; }
    console.log(f, acts.length, 'activities', gen.length ? '' : 'ok');
    await page.close();
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
