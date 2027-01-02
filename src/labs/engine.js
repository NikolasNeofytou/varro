/* Stoa lab engine: one decision per screen, each right answer writes the next line of the exam answer.
   A lab defines LAB = {key, title, acts:[[id, title, () => P]], gaps?}. P = {title, fig, steps, quick?, again?}
   fig: HTML, or a function (k) => HTML drawn with the first k steps done (it redraws after each right answer).
   A step is one of three kinds:
   - pick:  {q, o:[correct, ...wrong], w, line?, g?:{index of a wrong option: gap id}}. Options are shuffled.
   - type:  {q, out:{a, diag?:[[wrong answer, gap id, what it shows]], alt?:[also right], re?, short?, code?}, w, line?}
            (re: a regular expression the normalised answer may match instead, for headers with free parameter names)
            The learner types the answer (what prints, a value, an expression). Line ends and trailing spaces are
            ignored, spaces inside count; with code:true all spaces are ignored. A typed answer equal to a diag entry
            names the slip and opens its gap; anything else shows where it first goes wrong.
   - bug:   {q, bug:{src:[lines], at, fix:[right lines], gap?}, w, line?}. Tap the wrong line, then type it fixed.
   Exam problems (13 Dec 2026): P.exam = {src, text, parts:[[label, marks]]}. The problem (text) stays above every
   step, steps name their part, each part's first-try misses cost a mark of that part, and the score is in marks.
   Gaps (13 Dec 2026, COMP-113 research): LAB.gaps = {id: {name, drill: () => step}}. A gap opened by a slip is listed
   under "Gaps to fill" and goes into the site's Due today queue; its fix is three fresh drills. A clean fix closes it
   until a check a day later; a clean check takes it off the queue, a slip in the check opens it again. */
{
const app = document.getElementById('app');
const tex = () => { if (!window.renderMathInElement) return; mo.disconnect(); try { renderMathInElement(app, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) {} mo.observe(app, { childList: true, subtree: true }); };
const mo = new MutationObserver(tex); mo.observe(app, { childList: true, subtree: true }); window.addEventListener('load', tex);
let done = {}; try { done = JSON.parse(localStorage.getItem(LAB.key) || '{}'); } catch (e) {}
const save = () => { try { localStorage.setItem(LAB.key, JSON.stringify(done)); } catch (e) {} };
const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const figOf = (P, k) => (P.exam ? `<div class="exq"><span class="exsrc">${P.exam.src || ''}</span>${P.exam.text}</div>` : '') + (typeof P.fig === 'function' ? P.fig(k) : P.fig || '');
const H = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/* ---- gaps ---- */
LAB.gaps = LAB.gaps || {};
const GK = LAB.key + ':gaps', DAY = 864e5;
let gaps = {}; try { gaps = JSON.parse(localStorage.getItem(GK) || '{}'); } catch (e) {}
const gsave = () => { try { localStorage.setItem(GK, JSON.stringify(gaps)); } catch (e) {} };
const gname = (g) => (LAB.gaps[g] ? LAB.gaps[g].name : '');
function openGap(g) {
  if (!g || !LAB.gaps[g]) return null;
  const r = gaps[g] || { miss: 0 }; r.miss++; r.state = 'open'; r.last = Date.now(); delete r.due; gaps[g] = r; gsave();
  DUE.gap('g-' + g, gname(g), Date.now()); return g;
}
const dueGap = (r) => r && r.state === 'closed' && r.due && Date.now() >= r.due;
function fixed(g, clean) { // a fix run (or a check) ended
  const r = gaps[g] || { miss: 0 };
  if (!clean) { r.state = 'open'; delete r.due; DUE.gap('g-' + g, gname(g), Date.now()); }
  else if (r.state === 'closed') { r.state = 'done'; delete r.due; DUE.gap('g-' + g, gname(g), null); }
  else { r.state = 'closed'; r.due = Date.now() + DAY; DUE.gap('g-' + g, gname(g), r.due); }
  gaps[g] = r; gsave();
}
const IDS = LAB.acts.map((a) => a[0]); // in study order, for the Next button
LAB.acts = LAB.acts.concat(Object.keys(LAB.gaps).map((g) => ['g-' + g, LAB.gaps[g].name + ' · Fix', () => ({ title: LAB.gaps[g].name, fix: g, steps: [0, 1, 2].map(() => LAB.gaps[g].drill()), fig: '' })]));
function gapMenu() {
  const rows = Object.keys(LAB.gaps).filter((g) => gaps[g] && (gaps[g].state === 'open' || dueGap(gaps[g])));
  if (!rows.length) return '';
  return `<div class="gaps"><h2 class="exh">Gaps to fill</h2>${rows.map((g) => `<div class="brow"><span>${gname(g)}<small>${gaps[g].state === 'open' ? 'missed ' + gaps[g].miss + '×' : 'check it stuck'}</small></span><button type="button" data-k="g-${g}">${gaps[g].state === 'open' ? 'Fix it' : 'Check'} ›</button></div>`).join('')}</div>`;
}
const broke = (hit) => (hit.size ? `<div class="broke"><h3>Where it broke</h3>${[...hit].map((g) => `<div class="brow"><span>${gname(g)}</span><button type="button" data-k="g-${g}">Fix it ›</button></div>`).join('')}</div>` : '');

function menu() {
  window.LAB_SOLVE = window.LAB_WRONG = null;
  const acts = LAB.acts.filter((a) => !a[0].startsWith('g-'));
  app.innerHTML = `<h1>${LAB.title}</h1>${gapMenu()}<div class="menu">${acts.map(([id, t]) => `<button data-k="${id}"><span>${t}</span><span class="done">${done[id] ? '✓ ' + done[id] : ''}</span></button>`).join('')}</div>`;
  app.querySelectorAll('.menu button, .gaps button').forEach((b) => (b.onclick = () => start(b.dataset.k)));
  history.replaceState(null, '', location.pathname + location.search);
}
function start(id) {
  const a = LAB.acts.find((x) => x[0] === id);
  if (!a) return menu();
  history.replaceState(null, '', location.pathname + location.search + '#' + id);
  run(id, a[2]());
}

/* typed answers: compare line by line, trailing spaces and blank last lines ignored */
const norm = (s, code) => { const t = String(s).replace(/\r/g, '').split('\n').map((l) => l.replace(/\s+$/, '')); while (t.length && t[t.length - 1] === '') t.pop(); const j = t.join('\n'); return code ? j.replace(/\s+/g, '') : j.replace(/^\s+/, ''); };
const showWs = (s) => H(s).replace(/ /g, '·').replace(/\n/g, '↵') || '(nothing)';
function firstDiff(got, want) {
  let k = 0; while (k < got.length && k < want.length && got[k] === want[k]) k++;
  const ok = want.slice(0, k);
  if (k >= want.length) return `It should stop after <code>${showWs(want)}</code>. You have more: <code>${showWs(got.slice(k))}</code>.`;
  if (k >= got.length) return `Right so far, but it goes on: there is more after <code>${showWs(ok)}</code>.`;
  return `${k ? `Right up to <code>${showWs(ok)}</code>. Then` : 'From the very start,'} you have <code>${showWs(got.slice(k, k + 6))}</code> where it prints <code>${showWs(want.slice(k, k + 6))}</code>.`;
}

function run(id, P) {
  let i = 0, slips = 0, slipped = false; const lost = {}; const lines = []; const N = P.steps.length; const hit = new Set();
  /* COMP-113 labs (cs.js sets PLAY_PATH): every listing met on the way is offered on the end screen, to run in the playground */
  const runs = [];
  const grab = (html) => { if (!window.PLAY_PATH) return; const d = document.createElement('div'); d.innerHTML = html; d.querySelectorAll('pre.cs-code').forEach((p) => { const t = [...p.querySelectorAll('.ln')].map((x) => x.textContent.replace(/\s+$/, '')).join('\n').trim(); if (t && !runs.includes(t)) runs.push(t); }); };
  const playBox = () => { if (!window.PLAY_PATH || !runs.length) return ''; const b64 = (t) => btoa(unescape(encodeURIComponent(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); const name = (t) => (t.split('\n').find((l) => /\S/.test(l) && !/^\s*(#|using\b|\{|\})/.test(l)) || 'the code').trim().slice(0, 48); return `<div class="play"><span>Run it yourself</span>${runs.slice(-4).map((t) => `<a href="${window.PLAY_PATH}#w=1&c=${b64(t)}" target="_blank" rel="noopener"><code>${name(t).replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]))}</code><b>Playground ›</b></a>`).join('')}</div>`; };
  const top = () => `<div class="top"><button id="back" type="button">‹ Menu</button><div class="bar"><i style="width:${(100 * i) / N}%"></i></div><span class="cnt">${i}/${N}</span></div>`;
  const sheet = () => (lines.length && !P.quick ? `<div class="sheet">${lines.map((l) => `<p>${l}</p>`).join('')}</div>` : '');
  const slip = (g) => { if (!slipped) { slips++; slipped = true; if (P.exam) { const pt = P.steps[i].part; lost[pt] = (lost[pt] || 0) + 1; } } if (P.fix) g = g || P.fix; if (g && LAB.gaps[g]) { hit.add(g); if (!P.fix) openGap(g); } };
  const tag = (g) => (g && LAB.gaps[g] ? `<span class="gtag">${gname(g)}</span> ` : '');
  const right = (s, fb, extra = '') => {
    fb.className = 'fb ok'; fb.innerHTML = '✓ Right. ' + extra + s.w;
    window.LAB_SOLVE = window.LAB_WRONG = null;
    if (s.line) lines.push(s.line);
    if (typeof P.fig === 'function') document.getElementById('fig').innerHTML = figOf(P, i + 1);
    setTimeout(() => { i++; show(); }, window.LAB_FAST ? 40 : 1400);
  };
  const show = () => {
    window.LAB_SOLVE = window.LAB_WRONG = null;
    if (i === N) {
      const M = P.exam ? P.exam.parts.reduce((s, [, m]) => s + m, 0) : N;
      const sc = P.exam ? P.exam.parts.reduce((s, [pt, m]) => s + Math.max(0, m - (lost[pt] || 0)), 0) : Math.max(0, N - slips), title = (LAB.acts.find((x) => x[0] === id) || [, id])[1];
      if (P.fix) fixed(P.fix, slips === 0); else { done[id] = sc + '/' + M; save(); DUE.done(id, title, slips === 0); }
      const msg = P.fix ? (slips ? 'Not yet: it stays on your list. The fix comes back with new numbers.' : gaps[P.fix] && gaps[P.fix].state === 'done' ? 'It stuck. Off the list.' : 'Clean. It comes back tomorrow for one check.') : P.exam ? (slips ? 'A mark of that part lost for each step you missed first time. ' + P.exam.parts.map(([pt, m]) => `(${pt}) ${Math.max(0, m - (lost[pt] || 0))}/${m}`).join(' · ') : 'Full marks.') : slips ? 'One point lost per question you missed first time.' : 'Clean. That is full marks.';
      app.innerHTML = top() + `<div class="card"><div class="fig">${figOf(P, N)}</div>${sheet()}<div class="score">${sc}/${M}</div><p>${msg}</p>${P.fix ? '' : broke(hit)}${playBox()}${NEXT.btn(IDS, done, id, (k) => LAB.acts.find((x) => x[0] === k)[1])}${P.again ? '<button class="next ghost" id="ag" type="button">Another one, new numbers</button>' : ''}</div>`;
      document.getElementById('back').onclick = menu;
      app.querySelectorAll('.broke button').forEach((b) => (b.onclick = () => start(b.dataset.k)));
      if (P.again) document.getElementById('ag').onclick = () => start(id);
      NEXT.wire(start, menu).focus();
      return;
    }
    const s = P.steps[i]; slipped = false;
    grab(figOf(P, i) + (s.q || '')); if (s.bug && window.PLAY_PATH) grab(`<pre class="cs-code">${s.bug.src.map((l, k) => `<span class="ln">${(k === s.bug.at ? s.bug.fix[0] : l).replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]))}</span>`).join('')}</pre>`);
    const head = top() + `<div class="card"><div class="fig" id="fig">${figOf(P, i)}</div>${sheet()}<div class="q">${s.part ? `<span class="part">(${s.part})</span>` : ''}${s.q}</div>`;
    if (s.out) return typed(s, head);
    if (s.bug) return bug(s, head);
    const opts = shuf(s.o.map((o, j) => [o, j]));
    const long = opts.some(([o]) => o.replace(/\\[a-z]+/g, 'x').replace(/[${}]/g, '').length > 18);
    app.innerHTML = head + `<div class="opts ${opts.length === 2 && !long ? 'two' : long ? 'long' : ''}">${opts.map(([o, j]) => `<button type="button" data-c="${j === 0 ? 1 : 0}" data-j="${j}">${o}</button>`).join('')}</div><div class="fb" id="fb" role="status" aria-live="polite"></div></div>`;
    document.getElementById('back').onclick = menu;
    app.querySelectorAll('.opts button').forEach((b) => (b.onclick = () => {
      const fb = document.getElementById('fb');
      if (b.dataset.c === '1') { b.classList.add('right'); app.querySelectorAll('.opts button').forEach((z) => (z.disabled = true)); right(s, fb); }
      else { const g = s.g && s.g[b.dataset.j]; b.classList.add('wrong', 'shake'); b.disabled = true; slip(g); fb.className = 'fb no'; fb.innerHTML = '✗ ' + tag(g) + 'Not that. ' + s.w; }
    }));
  };
  /* type the answer */
  function typed(s, head) {
    const o = s.out, want = norm(o.a, o.code), multi = !o.short && /\n/.test(String(o.a));
    const box = multi ? `<textarea id="ans" rows="${String(o.a).split('\n').length + 1}" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your answer"></textarea>` : `<input id="ans" type="text" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Your answer">`;
    app.innerHTML = head + `<div class="type${o.short ? ' short' : ''}">${box}<button type="button" id="chk">Check</button></div>${multi ? '<p class="hint">Each line it prints on its own line.</p>' : ''}<div class="fb" id="fb" role="status" aria-live="polite"></div></div>`;
    document.getElementById('back').onclick = menu;
    const inp = document.getElementById('ans'), fb = document.getElementById('fb'), chk = document.getElementById('chk');
    let tries = 0;
    const check = () => {
      const got = norm(inp.value, o.code);
      if (!got) { inp.focus(); return; }
      if (got === want || (o.alt || []).some((x) => norm(x, o.code) === got) || (o.re && new RegExp(o.re).test(got))) { inp.classList.add('right'); inp.readOnly = true; chk.disabled = true; return right(s, fb); }
      tries++;
      const d = (o.diag || []).find(([x]) => norm(x, o.code) === got);
      slip(d && d[1]);
      inp.classList.add('shake'); setTimeout(() => inp.classList.remove('shake'), 400);
      fb.className = 'fb no';
      fb.innerHTML = '✗ ' + (d ? `${tag(d[1])}That is what you get if ${d[2]}.` : o.code ? 'Not that.' : firstDiff(got, want)) + (tries >= 2 ? ` <button type="button" class="reveal" id="rv">Show me</button>` : '');
      const rv = document.getElementById('rv');
      if (rv) rv.onclick = () => { inp.value = o.a; fb.className = 'fb'; fb.innerHTML = `It is <code>${showWs(norm(o.a, false))}</code>. ${s.w} Type it in to go on.`; inp.focus(); };
    };
    chk.onclick = check;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (!multi || e.metaKey || e.ctrlKey)) { e.preventDefault(); check(); } });
    if (!window.LAB_FAST) setTimeout(() => inp.focus({ preventScroll: true }), 50);
    window.LAB_SOLVE = () => { inp.value = o.a; check(); };
    window.LAB_WRONG = () => { inp.value = (o.diag && o.diag[0] ? o.diag[0][0] : 'zz' + o.a + 'zz'); check(); };
  }
  /* find the bug: tap the line, then type it fixed */
  function bug(s, head) {
    const b = s.bug;
    app.innerHTML = head + `<ol class="bugl">${b.src.map((l, k) => `<li><button type="button" data-k="${k}"><span class="bn">${k + 1}</span><code>${H(l) || ' '}</code></button></li>`).join('')}</ol><div id="fixw"></div><div class="fb" id="fb" role="status" aria-live="polite"></div></div>`;
    document.getElementById('back').onclick = menu;
    const fb = document.getElementById('fb');
    let found = false;
    const fixStep = () => {
      found = true;
      const w = document.getElementById('fixw');
      w.innerHTML = `<p class="hint">Line ${b.at + 1} is wrong. Type it as it should be:</p><div class="type"><input id="ans" type="text" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="The line, fixed" value="${H(b.src[b.at].trim())}"><button type="button" id="chk">Check</button></div>`;
      const inp = document.getElementById('ans'), chk = document.getElementById('chk'); let tries = 0;
      const check = () => {
        const got = norm(inp.value, true);
        if (b.fix.some((x) => norm(x, true) === got)) { inp.classList.add('right'); inp.readOnly = true; chk.disabled = true; return right(s, fb); }
        tries++; slip(b.gap); fb.className = 'fb no';
        fb.innerHTML = '✗ ' + (got === norm(b.src[b.at], true) ? 'That is the line as it was.' : 'Not quite.') + (tries >= 2 ? ` <button type="button" class="reveal" id="rv">Show me</button>` : '');
        const rv = document.getElementById('rv'); if (rv) rv.onclick = () => { inp.value = b.fix[0]; fb.className = 'fb'; fb.innerHTML = `${s.w} Check it to go on.`; };
      };
      chk.onclick = check; inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
      if (!window.LAB_FAST) inp.focus({ preventScroll: true });
      window.LAB_SOLVE = () => { inp.value = b.fix[0]; check(); };
      window.LAB_WRONG = () => { inp.value = b.src[b.at]; check(); };
    };
    app.querySelectorAll('.bugl button').forEach((btn) => (btn.onclick = () => {
      if (found) return;
      const k = +btn.dataset.k;
      if (k === b.at) { btn.classList.add('found'); fb.className = 'fb found'; fb.innerHTML = tag(b.gap) + 'Found it.'; app.querySelectorAll('.bugl button').forEach((z) => (z.disabled = true)); fixStep(); }
      else { btn.classList.add('wrong'); btn.disabled = true; slip(null); fb.className = 'fb no'; fb.innerHTML = `✗ Line ${k + 1} is fine as it is.`; }
    }));
    window.LAB_SOLVE = () => { app.querySelector(`.bugl button[data-k="${b.at}"]`).click(); window.LAB_SOLVE(); };
    window.LAB_WRONG = () => { const z = app.querySelector(`.bugl button:not([data-k="${b.at}"]):not([disabled])`); if (z) z.click(); };
  }
  show();
}
window.LAB_RUN = { start, menu };
const h = location.hash.slice(1);
if (h === 'next' || h === 'again') start(NEXT.open(h, IDS, done)); else if (h && LAB.acts.some((x) => x[0] === h)) start(h); else menu();
}
