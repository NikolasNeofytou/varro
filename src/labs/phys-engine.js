/* PHYS-150 lab engine: a lab is a list of plates, each with three tabs.
   Watch: the scene plays (pause, replay, scrub), live numbers underneath.
   Predict: the scene stops before the moment that matters; tap what happens, then it plays out.
   Your turn: fresh numbers, one decision per screen, each right tap writes the next line of the exam answer.
   LAB = {key, title, plates:[{id, title, watch:() => W, predict:() => P, turn:() => P}]}
   W (a scene) = {dur, draw(t) => SVG, read?(t) => [[name, value]], cap?(t) => text, loop?}
   P = {title, scene?: W, fig?: (k) => HTML, steps:[{q, o:[right, ...wrong], w, line?, at?, to?}], again?}
   In Predict a step shows the scene at time `at` and, once answered, plays it on to `to`.
   Exam problems (any course): LAB.exams = [{id, title, src, make: (fresh) => X}], listed under the plates.
   X = {marks, text, parts:[[label, marks, question]], fig:(state) => SVG, states:{name: chip text}, trap,
        steps:[{part, q, o:[right, ...wrong], w, line?, state?, after?}]}
   The problem stays on screen, the figure redraws into each step's state (after: the state once answered),
   right taps write the answer sheet part by part, and each miss costs a mark of that part. make(false) gives the
   paper's own numbers, make(true) new ones.
   Each exam also opens two other ways (13 Dec 2026, from the research on what works):
   Spot the slip (s-<id>): the full worked answer with one line carrying a known slip; tap it, then type the right value.
   First moves (m-<id>): only the problem; for each part tap the first move on the method sheet.
   The method sheet is LAB.sheet = [[id, TeX]]; a step names its method in `use`, and a step with `why: true` asks,
   once answered, which line of the sheet gives it (Say why). Finished work goes into the site's Due today queue. */
{
const app = document.getElementById('app');
const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
/* KaTeX: render once per real change, never for the scene's own frames (they hold no maths) */
const tex = () => { if (!window.renderMathInElement) return; mo.disconnect(); try { renderMathInElement(app, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) {} mo.observe(app, { childList: true, subtree: true }); };
const mo = new MutationObserver((rs) => { if (rs.some((r) => !(r.target.closest && r.target.closest('.live')))) tex(); });
mo.observe(app, { childList: true, subtree: true }); window.addEventListener('load', tex);
let done = {}; try { done = JSON.parse(localStorage.getItem(LAB.key) || '{}'); } catch (e) {}
const save = () => { try { localStorage.setItem(LAB.key, JSON.stringify(done)); } catch (e) {} };
let CID = 0;
const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
LAB.exams = LAB.exams || [];
LAB.acts = LAB.plates.flatMap((p) => [[p.id + '-p', p.title + ' · Predict', p.predict], [p.id + '-t', p.title + ' · Your turn', p.turn]])
  .concat(LAB.exams.flatMap((e) => [['x-' + e.id, e.title + ' · Exam', () => e.make(true)], ['s-' + e.id, e.title + ' · Spot the slip', () => e.make(true)], ['m-' + e.id, e.title + ' · First moves', () => e.make(true)]]));
LAB.sheet = LAB.sheet || [];
/* ---- gaps: every wrong answer names the misunderstanding it shows (step.gap, or step.g[index of the wrong option]).
   LAB.gaps = {id: {name, see?: {plate, from, to}, why, alt, drill: () => {q, o, w, fig?}}}. A gap stays open until two
   first-try right answers in a row in its fix loop; then it comes back about a day later for one check. ---- */
LAB.gaps = LAB.gaps || {};
const GK = LAB.key + ':gaps';
let gaps = {}; try { gaps = JSON.parse(localStorage.getItem(GK) || '{}'); } catch (e) {}
const gsave = () => { try { localStorage.setItem(GK, JSON.stringify(gaps)); } catch (e) {} };
const gapOf = (st, j) => { const g = (st.g && st.g[j]) || st.gap; return g && LAB.gaps[g] ? g : null; };
function note(g) { if (!g || !LAB.gaps[g]) return null; const r = gaps[g] || { miss: 0 }; r.miss++; r.state = 'open'; r.last = Date.now(); delete r.due; gaps[g] = r; gsave(); DUE.gap('g-' + g, LAB.gaps[g].name, Date.now()); return g; }
const broke = (hit) => (hit.size ? `<div class="broke"><h3>Where it broke</h3>${[...hit].map((g) => `<div class="brow"><span>${LAB.gaps[g].name}</span><button type="button" data-g="${g}">Fix it ›</button></div>`).join('')}</div>` : '');
const wireBroke = () => app.querySelectorAll('.broke button').forEach((b) => (b.onclick = () => start('g-' + b.dataset.g)));
const due = (r) => r.state === 'closed' && r.due && Date.now() >= r.due;
function gapMenu() {
  const rows = Object.keys(LAB.gaps).filter((g) => gaps[g] && (gaps[g].state === 'open' || due(gaps[g])));
  if (!rows.length) return '';
  return `<div class="gaps"><h2 class="exh">Gaps to fill</h2>${rows.map((g) => `<div class="brow"><span>${LAB.gaps[g].name}<small>${gaps[g].state === 'open' ? 'missed ' + gaps[g].miss + '×' : 'check it stuck'}</small></span><button type="button" data-k="g-${g}">${gaps[g].state === 'open' ? 'Fix it' : 'Check'} ›</button></div>`).join('')}</div>`;
}
/* the activities in study order, for the Next button: each plate's Predict and Your turn, then the exam problems */
const IDS = LAB.plates.flatMap((p) => [p.id + '-p', p.id + '-t']).concat(LAB.exams.map((e) => 'x-' + e.id));
const nameOf = (k) => (k.startsWith('x-') ? LAB.exams.find((e) => 'x-' + e.id === k).title : LAB.plates.find((p) => p.id === k.slice(0, -2)).title + (/-t$/.test(k) ? ' · Your turn' : ''));
const nextBtn = (id) => (LAB.mock ? DUE.btn() + '<button class="next" id="nx" type="button">Back to menu</button>' : NEXT.btn(IDS, done, id, nameOf));
LAB.acts = LAB.acts.concat(Object.keys(LAB.gaps).map((g) => ['g-' + g, LAB.gaps[g].name + ' · Fix', () => ({ steps: [0, 1, 2].map(() => LAB.gaps[g].drill()) })]));
const TABS = [['', 'Watch'], ['-p', 'Predict'], ['-t', 'Your turn']];

/* ---- the scene player ---- */
let stopAll = () => {};
function player(el, W, { controls = true, from = 0, to = W.dur, auto = true, onEnd = null } = {}) {
  stopAll();
  el.innerHTML = `<div class="scene live"></div><div class="rd live"></div>${controls ? `<div class="ctl"><button type="button" class="pp" aria-label="Pause">❚❚</button><button type="button" class="rw" aria-label="Replay">↺</button><input type="range" min="0" max="1000" value="0" aria-label="Time"></div>` : ''}<p class="cap live"></p>`;
  const sc = el.querySelector('.scene'), rd = el.querySelector('.rd'), cap = el.querySelector('.cap'), sl = el.querySelector('input'), pp = el.querySelector('.pp');
  let t = from, playing = false, last = null, raf = 0, hold = 0, dead = false;
  const paint = () => {
    sc.innerHTML = W.draw(t);
    rd.innerHTML = W.read ? W.read(t).map(([k, v]) => `<span><i>${k}</i>${v}</span>`).join('') : '';
    const c = W.cap ? W.cap(t) : ''; if (cap.textContent !== c) cap.textContent = c;
    if (sl) sl.value = Math.round((1000 * t) / W.dur);
  };
  const ui = () => { if (pp) { pp.textContent = playing ? '❚❚' : '▶'; pp.setAttribute('aria-label', playing ? 'Pause' : 'Play'); } };
  const tick = (now) => {
    if (!playing || dead) return;
    if (last !== null) t = Math.min(to, t + Math.min(0.05, (now - last) / 1000) * (W.speed || 1));
    last = now; paint();
    if (t >= to) {
      playing = false; ui();
      if (controls && W.loop !== false) { hold = setTimeout(() => { t = 0; play(); }, 2200); }
      if (onEnd) onEnd();
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  const play = () => { if (dead) return; if (t >= to) t = from; playing = true; last = null; ui(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); };
  const pause = () => { playing = false; clearTimeout(hold); cancelAnimationFrame(raf); ui(); };
  const kill = () => { dead = true; pause(); };
  stopAll = kill;
  if (pp) pp.onclick = () => (playing ? pause() : play());
  if (el.querySelector('.rw')) el.querySelector('.rw').onclick = () => { pause(); t = 0; paint(); play(); };
  if (sl) sl.oninput = () => { pause(); t = (sl.value / 1000) * W.dur; paint(); };
  paint();
  if (window.LAB_FAST) { t = to; paint(); if (onEnd) onEnd(); }
  else if (auto && motion) play();
  else if (auto) { t = to; paint(); ui(); if (onEnd) onEnd(); }
  else ui();
  return { play, pause, kill, seek: (x) => { t = x; paint(); } };
}

/* ---- menu: one row per plate, three ways in ---- */
function menu() {
  if (LAB.mock) return mockMenu();
  stopAll();
  app.innerHTML = `<h1>${LAB.title}</h1>${gapMenu()}<div class="pmenu">${LAB.plates.map((p, n) => `<div class="prow"><button type="button" class="pt" data-k="${p.id}"><span class="pn">${String(n + 1).padStart(2, '0')}</span><span>${p.title}</span></button><div class="pb">${TABS.map(([s, t]) => `<button type="button" data-k="${p.id + s}">${t}${s && done[p.id + s] ? `<b> ✓ ${done[p.id + s]}</b>` : ''}</button>`).join('')}</div></div>`).join('')}</div>`;
  if (LAB.exams.length) app.innerHTML += `<h2 class="exh">Exam problems</h2><div class="pmenu">${LAB.exams.map((e) => { const X = e.make(false); return `<div class="prow"><button type="button" class="pt" data-k="x-${e.id}"><span class="pn ex">${e.src || ''}</span><span>${e.title}</span></button><div class="pb">${[['x', X.marks + ' marks'], ['s', 'Spot the slip'], ['m', 'First moves']].filter(([m]) => m === 'x' || (m === 's' ? slipOf(X) : LAB.sheet.length && X.steps.some((s) => s.use))).map(([m, t]) => `<button type="button" data-k="${m}-${e.id}">${t}${done[m + '-' + e.id] ? `<b> ✓ ${done[m + '-' + e.id]}</b>` : ''}</button>`).join('')}</div></div>`; }).join('')}</div>`;
  app.querySelectorAll('.pmenu button, .gaps button').forEach((b) => (b.onclick = () => start(b.dataset.k)));
  history.replaceState(null, '', location.pathname + location.search);
}
const head = (p, s, extra = '') => `<div class="top"><button id="back" type="button">‹ Menu</button>${extra || `<span class="ptitle">${p.title}</span>`}</div><div class="tabs" role="tablist">${TABS.map(([x, t]) => `<button type="button" role="tab" data-k="${p.id + x}" aria-selected="${x === s}">${t}</button>`).join('')}</div>`;
const wire = () => { document.getElementById('back').onclick = menu; app.querySelectorAll('.tabs button').forEach((b) => (b.onclick = () => start(b.dataset.k))); };
function start(k, fresh = false) {
  if (k === 'paper') return LAB.mock ? mockMenu() : menu();
  if (k.startsWith('g-')) { const g = k.slice(2); if (!LAB.gaps[g]) return menu(); history.replaceState(null, '', '#' + k); return fix(g); }
  const xm = k.match(/^([xsm])-(.+)$/);
  if (xm) { const e = LAB.exams.find((x) => x.id === xm[2]); if (!e) return menu(); history.replaceState(null, '', '#' + k); const X = e.make(fresh || xm[1] !== 'x'); return xm[1] === 'x' ? exam(e, X) : xm[1] === 's' ? spot(e, X) : moves(e, X); }
  const m = k.match(/^(.*?)(-p|-t)?$/); const p = LAB.plates.find((x) => x.id === m[1]);
  if (!p) return menu();
  const s = m[2] || '';
  history.replaceState(null, '', '#' + k);
  if (!s) return watch(p);
  run(p, s, (s === '-p' ? p.predict : p.turn)());
}
function watch(p) {
  const W = p.watch();
  app.innerHTML = head(p, '') + `<div class="card"><div class="fig" id="fig"></div><button class="next" id="go" type="button">Predict ›</button></div>`;
  wire(); player(document.getElementById('fig'), W);
  document.getElementById('go').onclick = () => start(p.id + '-p');
}
function run(p, s, P) {
  const id = p.id + s;
  let i = 0, slips = 0, slipped = false; const lines = [], hit = new Set(); const N = P.steps.length;
  const bar = () => `<div class="bar"><i style="width:${(100 * i) / N}%"></i></div><span class="cnt">${i}/${N}</span>`;
  const sheet = () => (lines.length ? `<div class="sheet">${lines.map((l) => `<p>${l}</p>`).join('')}</div>` : '');
  const figure = (k, step) => { // a scene shown still at the step's time, or a drawn figure
    const f = document.getElementById('fig');
    const sc = (step && step.scene) || P.scene;
    if (step && step.nofig && k < N) { stopAll(); f.innerHTML = ''; return null; }
    if (sc) return player(f, sc, { controls: false, from: step && step.at !== undefined ? step.at : 0, to: step && step.at !== undefined ? step.at : 0, auto: false });
    stopAll(); f.innerHTML = typeof P.fig === 'function' ? P.fig(k) : P.fig || '';
    return null;
  };
  const show = () => {
    if (i === N) {
      const sc = Math.max(0, N - slips);
      done[id] = sc + '/' + N; save(); if (s === '-t') DUE.done(id, p.title + ' · Your turn', slips === 0);
      app.innerHTML = head(p, s) + `<div class="card"><div class="fig" id="fig"></div>${sheet()}<div class="score">${sc}/${N}</div><p>${slips ? 'One point lost per question you missed first time.' : 'Clean. That is full marks.'}</p>${broke(hit)}${s === '-p' ? '<button class="next" id="nx" type="button">Your turn ›</button>' : nextBtn(id) + (P.again ? '<button class="next ghost" id="ag" type="button">Another one, new numbers</button>' : '')}</div>`;
      wire();
      const last = P.steps[N - 1]; figure(N, last && last.to !== undefined ? { ...last, at: last.to } : last);
      if (s === '-p') document.getElementById('nx').onclick = () => start(p.id + '-t'); else NEXT.wire(start, menu);
      if (document.getElementById('ag')) document.getElementById('ag').onclick = () => start(id);
      wireBroke(); document.getElementById('nx').focus();
      return;
    }
    const st = P.steps[i]; slipped = false;
    app.innerHTML = head(p, s, bar()) + `<div class="card"><div class="fig" id="fig"></div>${sheet()}<div class="q">${st.part ? `<span class="part">(${st.part})</span>` : ''}${st.q}</div>${ansHTML(st)}</div>`;
    wire();
    const pl = figure(i, st);
    if (st.tap || st.multi || st.pol) { const f = document.getElementById('fig'); f.innerHTML = hot(f.innerHTML, st); }
    ansBind(st, (g, soft) => { const gp = (soft || !slipped) && note(g); if (gp) hit.add(gp); if (!slipped && !soft) { slips++; slipped = true; } }, () => {
      if (st.line) lines.push(st.line);
      const nxt = () => { i++; show(); };
      if (window.LAB_FAST) return setTimeout(nxt, 40);
      if (st.to !== undefined && (st.scene || P.scene)) { // play it out, then wait for a tap
        const sc = st.scene || P.scene;
        player(document.getElementById('fig'), sc, { controls: false, from: st.at || 0, to: st.to, auto: true, onEnd: () => {
          if (document.getElementById('nq')) return;
          const btn = document.createElement('button'); btn.className = 'next'; btn.id = 'nq'; btn.type = 'button'; btn.textContent = 'Next ›';
          btn.onclick = nxt; document.querySelector('.card').appendChild(btn); btn.focus({ preventScroll: true });
        } });
        return;
      }
      if (typeof P.fig === 'function' && !P.scene) document.getElementById('fig').innerHTML = P.fig(i + 1);
      if (!st.o) { const btn = document.createElement('button'); btn.className = 'next'; btn.id = 'nq'; btn.type = 'button'; btn.textContent = 'Next ›'; btn.onclick = nxt; document.querySelector('.card').appendChild(btn); return; }
      setTimeout(nxt, 1250);
    });
    void pl;
  };
  show();
}
/* ---- answering by doing: a step is answered in one of four ways ----
   o: [right, ...wrong]                      pick one (kept for quick concept checks)
   num: {v, u, miss: [[value, gap, note]], chips?, keys?, show?}   type the number; a typed wrong value that matches a known slip
      names it. Fractions, roots and π are read (−4/5, sqrt(5)); v may be Infinity, -Infinity or 'dne' (chips: ∞ −∞ DNE buttons)
   expr: {f, vars?: ['x'], miss: [[text, gap, note]], tex?, lhs?, dom?}   type an expression; equal by value at random points
   slope: {f, x0, xr, yr, m, gaps?: {sign, size}}   drag a line through (x0, f(x0)) until it is the tangent (slope m)
   tap: {zones: [[id, x, y, w, h, r?]], right, miss: {id: [gap, note]}}   tap the part on the figure
   curve: {T, lo, hi, x0, xf, tau, u, lab, gaps: {x0, xf, tau}}      drag the start, the end and the τ point
   multi: {zones, right: [ids], miss: {id: [gap, note]}, lack?: [gap, note], test?(sel) => null | [gap, note, ids], hint?}   tap a set of parts, then check
   grid: {head, rows, col, ans: [...], why?(badRows, vals) => [gap, note]}    fill one column of a table, cell by cell
   order: {lines: [in order], extra?: [[line, gap, note]], why?(line, pos)}   proof blocks: tap the lines into order
   A tap miss whose third entry is 'soft' (a tie) says why and costs nothing.
   pol: {items: [{id, name, a: [x, y], b: [x, y], zone: [x, y, w, h], right: 'a'|'b', gap, note}]}
        Mark the polarities: tap each part on the figure to put its + at end a or end b (which end is higher now)
   swap: {panels: [[id, chip]], items: [[id, x, y, w, h]], opts: {id: [stand-in, ...]}, right: {panel: {id: stand-in}},
          miss: {panel: {stand-in: [gap, note]}}, draw: (panel, {id: stand-in}) => SVG}
        Swap the parts: for each instant, tap each L or C until it shows its stand-in (wire, open, source)
   roots: {L, C (H, F), series, lo, hi, R0 (Ω), goal: {kind: 'crit'} | {kind: 'wd', v} | {kind: 'over'|'under'}, gap}
        Drag the roots: a slider on R moves s1, s2 on the s-plane and redraws the response; make it meet the goal
   scope: {f(t), T, lo, hi, lab, tu} on a num step: a plotted trace with two draggable cursors that read t and x,
        then type the value asked
   With LAB.prefix set, a typed number also needs its unit prefix (µ m · k), and right digits with the wrong prefix
   are named as that slip (gap 'prefix').
   ansHTML(st) gives the answer area; ansBind(st, onMiss(gap), onRight(clean)) wires it. Two misses on a typed or
   dragged answer show the worked answer and let you go on. */
const close = (x, v) => Math.abs(x - v) <= Math.max(0.021 * Math.abs(v), 0.006);
const polG = (it, set) => { const [pa, pb] = set === 'a' ? ['+', '−'] : set === 'b' ? ['−', '+'] : ['?', '?']; const c = set ? '#1F4FE0' : '#9A9A9A';
  return `<text class="polg" data-pg="${it.id}a" x="${it.a[0]}" y="${it.a[1] + 5}" text-anchor="middle" font-size="16" font-weight="800" fill="${c}">${pa}</text><text class="polg" data-pg="${it.id}b" x="${it.b[0]}" y="${it.b[1] + 5}" text-anchor="middle" font-size="16" font-weight="800" fill="${c}">${pb}</text>`; };
/* ---- typed maths (MATH-195, 13 Dec 2026): answers like -4/5, sqrt(5), 24x^7 + 2, (3 - 8x - 3x^2)/(x^2 + 1)^2.
   MX.parse(text, vars) gives a tree, MX.tex(tree) its TeX (shown back as you type), MX.fn(text, vars) a function of
   {x: …}, MX.same(f, g, vars, dom) compares two functions at random points. No eval. ---- */
const MX = (() => {
  const FN = { sqrt: Math.sqrt, cbrt: Math.cbrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, abs: Math.abs, exp: Math.exp };
  const TF = { sqrt: (a) => `\\sqrt{${a}}`, cbrt: (a) => `\\sqrt[3]{${a}}`, abs: (a) => `\\left|${a}\\right|`, exp: (a) => `e^{${a}}`, sin: (a) => `\\sin\\left(${a}\\right)`, cos: (a) => `\\cos\\left(${a}\\right)`, tan: (a) => `\\tan\\left(${a}\\right)`, ln: (a) => `\\ln\\left(${a}\\right)` };
  const NAMES = Object.keys(FN).sort((a, b) => b.length - a.length);
  function lex(s, vars) {
    s = s.replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\*\*/g, '^').replace(/[[{]/g, '(').replace(/[\]}]/g, ')').toLowerCase();
    const out = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      const num = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (num) { out.push({ k: 'n', v: parseFloat(num[1]), s: num[1] }); i += num[1].length; continue; }
      if (/[a-z]/.test(c)) {
        const rest = s.slice(i), fn = NAMES.find((n) => rest.startsWith(n));
        if (fn) { out.push({ k: 'f', f: fn }); i += fn.length; continue; }
        if (rest.startsWith('pi')) { out.push({ k: 'n', v: Math.PI, s: '\\pi' }); i += 2; continue; }
        if (vars.includes(c)) { out.push({ k: 'v', n: c }); i++; continue; }
        if (c === 'e') { out.push({ k: 'n', v: Math.E, s: 'e' }); i++; continue; }
        throw new Error(`no letter ${c} here${vars.length ? ' (use ' + vars.join(', ') + ')' : ''}`);
      }
      if ('+-*/^()'.includes(c)) { out.push({ k: c }); i++; continue; }
      throw new Error(`can't read “${c}”`);
    }
    return out;
  }
  function parse(text, vars = []) {
    const T = lex(String(text), vars); let p = 0;
    if (!T.length) throw new Error('type something');
    const peek = () => T[p] || { k: 'end' }, eat = (k) => { if (peek().k !== k) throw new Error(k === ')' ? 'a bracket is not closed' : `expected ${k}`); return T[p++]; };
    const starts = (t) => t.k === 'n' || t.k === 'v' || t.k === 'f' || t.k === '(';
    function expr() { let a = term(); while (peek().k === '+' || peek().k === '-') { const o = T[p++].k; a = { t: o, a, b: term() }; } return a; }
    function term() {
      let a = unary();
      for (;;) {
        const t = peek();
        if (t.k === '*' || t.k === '/') { p++; a = { t: t.k, a, b: unary() }; }
        else if (starts(t)) a = { t: '*', a, b: power(), imp: true };
        else return a;
      }
    }
    function unary() { if (peek().k === '-') { p++; return { t: 'neg', a: unary() }; } if (peek().k === '+') { p++; return unary(); } return power(); }
    function power() { const b = primary(); if (peek().k === '^') { p++; return { t: '^', a: b, b: unary() }; } return b; }
    function primary() {
      const t = peek();
      if (t.k === 'n') { p++; return { t: 'n', v: t.v, s: t.s }; }
      if (t.k === 'v') { p++; return { t: 'v', n: t.n }; }
      if (t.k === 'f') { p++; const a = peek().k === '(' ? primary() : power(); return { t: 'f', f: t.f, a }; }
      if (t.k === '(') { p++; const a = expr(); eat(')'); return { t: 'p', a }; }
      if (t.k === 'end') throw new Error('it stops too soon');
      throw new Error(`“${t.k}” in the wrong place`);
    }
    const tree = expr();
    if (p < T.length) throw new Error(peek().k === ')' ? 'one bracket too many' : 'something is left over');
    return tree;
  }
  function ev(n, env) {
    switch (n.t) {
      case 'n': return n.v; case 'v': return env[n.n]; case 'p': return ev(n.a, env); case 'neg': return -ev(n.a, env);
      case '+': return ev(n.a, env) + ev(n.b, env); case '-': return ev(n.a, env) - ev(n.b, env);
      case '*': return ev(n.a, env) * ev(n.b, env); case '/': return ev(n.a, env) / ev(n.b, env);
      case '^': { const b = ev(n.a, env), e = ev(n.b, env); if (b < 0 && !Number.isInteger(e)) { const q = Math.round(1 / e); if (Math.abs(1 / e - q) < 1e-9 && q % 2) return -Math.pow(-b, e); } return Math.pow(b, e); }
      case 'f': return FN[n.f](ev(n.a, env));
    }
    return NaN;
  }
  const bare = (n) => (n.t === 'p' ? n.a : n);
  const atom = (n) => n.t === 'n' || n.t === 'v' || n.t === 'p' || n.t === 'f';
  function tex(n) {
    switch (n.t) {
      case 'n': return n.s; case 'v': return n.n; case 'p': return `\\left(${tex(n.a)}\\right)`;
      case 'neg': return '-' + (n.a.t === '+' || n.a.t === '-' ? `\\left(${tex(n.a)}\\right)` : tex(n.a));
      case '+': return tex(n.a) + ' + ' + tex(n.b);
      case '-': return tex(n.a) + ' - ' + (n.b.t === '+' || n.b.t === '-' ? `\\left(${tex(n.b)}\\right)` : tex(n.b));
      case '*': { const w = (x) => (x.t === '+' || x.t === '-' ? `\\left(${tex(x)}\\right)` : tex(x)); const L = w(n.a), R = w(n.b); const dot = !n.imp || /^[\d.-]/.test(R) || n.b.t === 'neg'; return L + (dot ? ' \\cdot ' : ' ') + R; }
      case '/': return `\\dfrac{${tex(bare(n.a))}}{${tex(bare(n.b))}}`;
      case '^': return (atom(n.a) && !(n.a.t === 'n' && n.a.v < 0) ? tex(n.a) : `\\left(${tex(n.a)}\\right)`) + `^{${tex(bare(n.b)).replace(/\\dfrac/g, '\\tfrac')}}`;
      case 'f': return TF[n.f](tex(bare(n.a)));
    }
    return '';
  }
  const fn = (text, vars = ['x']) => { const t = parse(text, vars); return (env) => ev(t, env); };
  const val = (text) => ev(parse(text, []), {});
  /* equal as functions: compared at up to 14 random points where both are finite (dom = {var: [lo, hi]}) */
  function same(f, g, vars = ['x'], dom = {}) {
    let n = 0;
    for (let k = 0; k < 40 && n < 8; k++) {
      const env = {}; vars.forEach((v) => { const [a, b] = dom[v] || (v === 'h' ? [0.15, 1.4] : [0.35, 2.7]); env[v] = a + (b - a) * ((k * 0.6180339887 + vars.indexOf(v) * 0.37) % 1); });
      const x = f(env), y = g(env);
      if (!isFinite(y) || Math.abs(y) > 1e7) continue;
      if (!isFinite(x) || Math.abs(x - y) > 1e-6 * Math.max(1, Math.abs(y))) return false;
      n++;
    }
    return n >= 3;
  }
  return { parse, tex, fn, val, same };
})();
window.MX = MX;
/* a typed number: a decimal, a fraction (-4/5), a root (sqrt(5), √(2/5)), π; or ∞, −∞, DNE (does not exist) */
const readNum = (raw) => {
  const t = String(raw).trim().toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (/^(dne|doesnotexist|none|undefined|nolimit)$/.test(t)) return 'dne';
  if (/^\+?(∞|inf|infinity|oo)$/.test(t)) return Infinity;
  if (/^-(∞|inf|infinity|oo)$/.test(t)) return -Infinity;
  try { return MX.val(t.replace(/(\d),(\d)/g, '$1.$2')); } catch (e) { return NaN; }
};
const same = (x, v) => (typeof x === 'number' && typeof v === 'number' && isFinite(x) && isFinite(v) ? close(x, v) : x === v);
const fin = (v) => typeof v === 'number' && isFinite(v);
const showV = (N) => (N.show ? `$${N.show}$` : N.v === 'dne' ? 'does not exist' : N.v === Infinity ? '∞' : N.v === -Infinity ? '−∞' : f3(N.v));
const kx = (tx) => { try { return window.katex ? katex.renderToString(tx, { throwOnError: false }) : ''; } catch (e) { return ''; } };
/* a key row for phones: the characters a maths answer needs that a phone keyboard hides */
const keyRow = (keys) => `<div class="mkeys" aria-label="Maths keys">${keys.map((k) => `<button type="button" data-k="${k}">${k === 'sqrt(' ? '√' : k}</button>`).join('')}</div>`;
const wireKeys = (inp) => app.querySelectorAll('.mkeys button').forEach((b) => (b.onclick = () => { if (inp.disabled) return; const a = inp.selectionStart ?? inp.value.length, z = inp.selectionEnd ?? a; inp.value = inp.value.slice(0, a) + b.dataset.k + inp.value.slice(z); const c = a + b.dataset.k.length; inp.focus({ preventScroll: true }); inp.setSelectionRange(c, c); inp.dispatchEvent(new Event('input')); }));
const hot = (svgStr, st) => { if (st && st.pol) return svgStr.replace(/<\/svg>\s*$/, st.pol.items.map((it) => `<g data-pol="${it.id}">${polG(it, null)}<rect class="hotz" x="${it.zone[0]}" y="${it.zone[1]}" width="${it.zone[2]}" height="${it.zone[3]}" rx="4"/></g>`).join('') + '</svg>'); const T = st && (st.tap || st.multi); return T ? svgStr.replace(/<\/svg>\s*$/, T.zones.map(([id, x, y, w, h, r]) => (r ? `<circle class="hotz" data-hot="${id}" data-c="${id === T.right ? 1 : 0}" cx="${x}" cy="${y}" r="${r}"/>` : `<rect class="hotz" data-hot="${id}" data-c="${id === T.right ? 1 : 0}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`)).join('') + '</svg>') : svgStr; };
/* unit prefixes: 'ms' -> ['m', 's']; units with no plain prefix form (%, s⁻¹) -> null */
const PF = { 'µ': 1e-6, m: 1e-3, '': 1, k: 1e3 }, BASE = ['V', 'A', 'Ω', 'J', 's', 'H', 'W', 'F'];
const splitU = (u) => (!u ? null : BASE.includes(u) ? ['', u] : u.length === 2 && u[0] in PF && BASE.includes(u[1]) ? [u[0], u[1]] : null);
const pfxOn = (st) => LAB.prefix && st.num && splitU(st.num.u);
function curveSVG(C, u) { // u = {x0, xf, tau} the student's guesses; null parts are not drawn yet
  const W = 360, H = 210, x = 40, y = 16, w = 300, h = 160, X = (t) => x + (t / C.T) * w, Y = (v) => y + h - ((v - C.lo) / (C.hi - C.lo)) * h;
  let s = line(x, y, x, y + h, { w: 1 }) + line(x, Y(Math.max(C.lo, Math.min(C.hi, 0))), x + w, Y(Math.max(C.lo, Math.min(C.hi, 0))), { w: 1 });
  s += txt(x + 4, y + 2, C.lab, { a: 'start', size: 12, it: true }) + txt(x + w, y + h - 6, 't (ms)', { a: 'end', size: 11, c: '#777', it: true });
  for (let k = 1; k <= 4; k++) { const t = (C.T * k) / 4; s += line(X(t), y + h, X(t), y + h + 4, { w: 1 }) + txt(X(t), y + h + 16, f3(t), { size: 10, c: '#777' }); }
  const path = (a, b, tau, c, dash) => { let d = ''; for (let k = 0; k <= 90; k++) { const t = (C.T * k) / 90; d += (k ? 'L' : 'M') + N1(X(t)) + ' ' + N1(Y(b + (a - b) * Math.exp(-t / tau))); } return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${dash ? 2.4 : 2.6}"${dash ? ' stroke-dasharray="6 4"' : ''}/>`; };
  s += path(u.x0, u.xf, u.tau, '#111', false);
  if (u.show) s += path(C.x0, C.xf, C.tau, '#1F4FE0', true);
  const yt = Y(u.xf + (u.x0 - u.xf) * Math.exp(-1));
  s += line(x, Y(u.xf), x + w, Y(u.xf), { c: '#9A9A9A', dash: '3 3' }) + line(X(u.tau), y, X(u.tau), y + h, { c: '#9A9A9A', dash: '3 3' });
  s += `<circle class="hdl" data-h="x0" cx="${N1(x)}" cy="${N1(Y(u.x0))}" r="13" fill="url(#gbeadOn)" filter="url(#gsh)"/>` + txt(x + 16, Y(u.x0) - 8, 'start ' + f3(u.x0), { a: 'start', size: 11, c: '#1F4FE0' });
  s += `<rect class="hdl" data-h="xf" x="${N1(x + w - 26)}" y="${N1(Y(u.xf) - 12)}" width="26" height="24" fill="url(#gbeadOn)" filter="url(#gsh)"/>` + txt(x + w - 26, Y(u.xf) + (u.xf > u.x0 ? -12 : 20), 'end ' + f3(u.xf), { a: 'end', size: 11, c: '#1F4FE0' });
  s += `<circle class="hdl" data-h="tau" cx="${N1(X(u.tau))}" cy="${N1(yt)}" r="12" fill="#fff" stroke="${'#1F4FE0'}" stroke-width="2.4"/>` + txt(X(u.tau), y + h + 30, 'τ = ' + f3(u.tau), { size: 11, c: '#1F4FE0' });
  return { s: `<svg class="crv" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="Drag the start, the end and the time constant">${s}</svg>`, X, Y, x, y, w, h, W, H };
}
/* ---- second order: α, ω0, ωd, roots; the s-plane with its two roots, and the response from x(0) = 1, x'(0) = 0 ---- */
function rlcOf(Q, R) {
  const a = Q.series ? R / (2 * Q.L) : 1 / (2 * R * Q.C), w0 = 1 / Math.sqrt(Q.L * Q.C), d = a * a - w0 * w0;
  return { a, w0, wd: d < 0 ? Math.sqrt(-d) : 0, s1: d >= 0 ? -a + Math.sqrt(d) : -a, s2: d >= 0 ? -a - Math.sqrt(d) : -a, cplx: d < 0 };
}
function rlcX(r) {
  const { a, w0, wd, s1, s2 } = r;
  if (Math.abs(a - w0) <= 1e-9 * w0 || (!r.cplx && Math.abs(s1 - s2) < 1e-6 * w0)) return (t) => (1 + a * t) * Math.exp(-a * t);
  if (r.cplx) return (t) => Math.exp(-a * t) * (Math.cos(wd * t) + (a / wd) * Math.sin(wd * t));
  return (t) => (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s2 - s1);
}
function rootsSVG(Q, R, show) {
  const r = rlcOf(Q, R), w0 = r.w0, M = 2.4 * w0;
  const W = 360, H = 200, cx = 168, cy = 92, sc = 150 / M; // s-plane on the left, origin at (cx, cy)
  const X = (re) => Math.max(14, cx + re * sc), Y = (im) => cy - im * sc;
  let s = line(14, cy, cx + 10, cy, { c: '#9A9A9A' }) + line(cx, 14, cx, 170, { c: '#9A9A9A' });
  s += txt(cx + 6, 22, 'jω', { a: 'start', size: 11, c: '#777', it: true }) + txt(18, cy - 6, 'σ', { a: 'start', size: 11, c: '#777', it: true });
  s += `<circle cx="${cx}" cy="${cy}" r="${N1(w0 * sc)}" fill="none" stroke="#C9C9C9" stroke-dasharray="3 3"/>` + txt(cx - w0 * sc, cy + 14, '−ω₀', { size: 10, c: '#777' });
  const bead = (re, im) => { const off = re * sc + cx < 14; return `<circle cx="${N1(X(re))}" cy="${N1(Y(im))}" r="7" fill="url(#gbeadOn)" filter="url(#gsh)"/>` + (off ? txt(X(re) + 10, Y(im) - 8, '◀ far left', { a: 'start', size: 10, c: '#1F4FE0' }) : ''); };
  s += r.cplx ? bead(-r.a, r.wd) + bead(-r.a, -r.wd) : bead(r.s1, 0) + bead(r.s2, 0);
  const cs = r.cplx ? 'underdamped' : Math.abs(r.a - r.w0) <= 0.04 * r.w0 ? 'critically damped' : 'overdamped';
  if (show) s += txt(cx - 80, 188, cs, { size: 12, c: '#1F4FE0' });
  // response on the right
  const gx0 = 200, gw = 150, gy0 = 30, gh = 110, T = 9 / w0, f = rlcX(r);
  s += line(gx0, gy0, gx0, gy0 + gh, { w: 1 }) + line(gx0, gy0 + gh * 0.62, gx0 + gw, gy0 + gh * 0.62, { w: 1, c: '#9A9A9A' });
  let d = ''; for (let k = 0; k <= 120; k++) { const t = (T * k) / 120, v = clamp(f(t), -0.7, 1.05); d += (k ? 'L' : 'M') + N1(gx0 + (gw * k) / 120) + ' ' + N1(gy0 + gh * 0.62 - v * gh * 0.55); }
  s += `<path d="${d}" fill="none" stroke="#111" stroke-width="2.2"/>` + txt(gx0 + 4, gy0 - 6, 'x(t)', { a: 'start', size: 11, it: true }) + txt(gx0 + gw, gy0 + gh + 14, 't', { a: 'end', size: 11, c: '#777', it: true });
  return `<svg class="rts-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="The two roots on the s-plane and the response they give">${s}</svg>`;
}
/* ---- the scope: a trace and two cursors ---- */
function scopeBind(P) {
  const wrap = app.querySelector('.scw'); if (!wrap) return;
  const W = 360, H = 220, x = 44, y = 14, w = 300, h = 168, X = (t) => x + (t / P.T) * w, Y = (v) => y + h - ((v - P.lo) / (P.hi - P.lo)) * h;
  const c = [P.T * 0.2, P.T * 0.5]; let drag = -1;
  const step = P.T / 400, tu = P.tu || 'ms', vu = P.u || '';
  const draw = () => {
    let s = '';
    for (let k = 0; k <= 10; k++) { const t = (P.T * k) / 10; s += line(X(t), y, X(t), y + h, { c: k % 5 ? '#EFEFEF' : '#E0E0E0' }) + (k % 2 ? '' : txt(X(t), y + h + 14, f3(t), { size: 10, c: '#777' })); }
    for (let k = 0; k <= 8; k++) { const v = P.lo + ((P.hi - P.lo) * k) / 8; s += line(x, Y(v), x + w, Y(v), { c: '#EFEFEF' }) + (k % 2 ? '' : txt(x - 5, Y(v) + 4, f3(v), { a: 'end', size: 10, c: '#777' })); }
    if (P.lo < 0 && P.hi > 0) s += line(x, Y(0), x + w, Y(0), { c: '#9A9A9A' });
    let d = ''; for (let k = 0; k <= 400; k++) { const t = (P.T * k) / 400; d += (k ? 'L' : 'M') + N1(X(t)) + ' ' + N1(Y(clamp(P.f(t), P.lo, P.hi))); }
    s += `<path d="${d}" fill="none" stroke="#111" stroke-width="2"/>` + txt(x + 4, y + 12, P.lab || '', { a: 'start', size: 12, it: true }) + txt(x + w, y + h + 28, 't (' + tu + ')', { a: 'end', size: 11, c: '#777', it: true });
    c.forEach((t, j) => { const v = P.f(t); s += line(X(t), y, X(t), y + h, { c: '#1F4FE0', w: 1.6, dash: j ? '5 3' : '' }) + `<circle cx="${N1(X(t))}" cy="${N1(Y(clamp(v, P.lo, P.hi)))}" r="4.5" fill="#1F4FE0"/><rect class="hdl" data-c="${j}" x="${N1(X(t) - 14)}" y="${N1(y + h - 10)}" width="28" height="22" fill="url(#gbeadOn)" filter="url(#gsh)"/>` + txt(X(t), y + h + 5, j ? '2' : '1', { size: 11, c: '#fff' }); });
    const rd = c.map((t, j) => `<span><i>${j + 1}</i>t = ${f3(t)} ${tu}, ${f3(P.f(t))} ${vu}</span>`).join('') + `<span><i>Δt</i>${f3(Math.abs(c[1] - c[0]))} ${tu}</span>`;
    wrap.innerHTML = `<svg class="crv" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="A recorded trace with two cursors">${s}</svg><div class="rd">${rd}</div>`;
  };
  draw();
  const pt = (e) => { const el = wrap.querySelector('svg'), r = el.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * W; };
  wrap.addEventListener('pointerdown', (e) => { const hd = e.target.closest('[data-c]'); if (!hd) { const px = pt(e); drag = Math.abs(px - X(c[0])) < Math.abs(px - X(c[1])) ? 0 : 1; } else drag = +hd.dataset.c; wrap.setPointerCapture(e.pointerId); e.preventDefault(); c[drag] = clamp(Math.round(((pt(e) - x) / w) * P.T / step) * step, 0, P.T); draw(); });
  wrap.addEventListener('pointermove', (e) => { if (drag < 0) return; c[drag] = clamp(Math.round(((pt(e) - x) / w) * P.T / step) * step, 0, P.T); draw(); });
  const up = () => (drag = -1); wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
}
/* a truth table (or any table): fixed columns shown, one column to fill. grid = {head:[...], rows:[[...]], col: label, ans:[...], vals?} */
const gridHTML = (G) => `<div class="ttw"><table class="tt"><thead><tr>${G.head.map((h) => `<th>${h}</th>`).join('')}<th class="cur">${G.col}</th></tr></thead><tbody>${G.rows.map((r, i) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}<td class="cur"><button type="button" data-r="${i}" aria-label="Row ${i + 1}"></button></td></tr>`).join('')}</tbody></table></div>`;
const sheetHTML = (items, w) => `<div class="fsheet${w ? ' w' : ''}" role="group" aria-label="Method sheet">${(items || LAB.sheet).map(([id, t]) => `<button type="button" data-s="${id}">${t}</button>`).join('')}</div>`;
const kindOf = (st) => window.KINDS && Object.keys(window.KINDS).find((k) => st[k]);
function ansHTML(st) {
  if (st.scope && !st._in) return `<div class="scw"></div><p class="hint">Drag the two cursors along the trace; read t and the value under each.</p>` + ansHTML({ ...st, _in: 1 });
  if (st.roots) return `<div class="rtw"></div><div class="rts"><input type="range" min="0" max="1000" step="1" aria-label="Resistance"><b class="rtv"></b></div><button type="button" class="chkc">Check</button><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  const KD = kindOf(st); if (KD) return KINDS[KD].html(st) + '<div class="fb" id="fb" role="status" aria-live="polite"></div>';
  if (st.slip) return `<ol class="slipl">${st.slip.lines.map((l, j) => `<li><button type="button" data-j="${j}">${l}</button></li>`).join('')}</ol><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  if (st.pick) return `<p class="hint">Tap it on your method sheet.</p>${sheetHTML(st.pick.items)}<div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  if (st.num) { const su = pfxOn(st); return `<form class="num" autocomplete="off"><input type="text" inputmode="${st.num.keys || st.num.chips ? 'text' : 'decimal'}" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="Your answer" placeholder="your answer">${su ? '' : `<span class="u">${st.num.u || ''}</span>`}${st.num.keys || st.num.chips ? '' : '<button type="button" class="pmb" aria-label="Change the sign">±</button>'}<button type="submit">Check</button></form>${su ? `<div class="pfx" role="radiogroup" aria-label="Unit">${Object.keys(PF).map((k) => `<button type="button" role="radio" aria-checked="false" data-p="${k}">${k}${su[1]}</button>`).join('')}</div>` : ''}${st.num.chips ? `<div class="chips">${['∞', '−∞', 'DNE'].map((c) => `<button type="button" data-c="${c}">${c === 'DNE' ? 'does not exist' : c}</button>`).join('')}</div>` : ''}${st.num.keys ? keyRow(['/', 'sqrt(', '(', ')', 'pi']) : ''}<div class="pv live" aria-hidden="true"></div><div class="fb" id="fb" role="status" aria-live="polite"></div>`; }
  if (st.expr) return `<form class="num expr" autocomplete="off">${st.expr.lhs ? `<span class="lhs">${st.expr.lhs}</span>` : ''}<input type="text" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Your answer" placeholder="${st.expr.ph || 'type it, e.g. 3x^2 - 1/x'}"><button type="submit">Check</button></form>${keyRow((st.expr.vars || ['x']).concat(['^', '/', 'sqrt(', '(', ')']))}<div class="pv live" aria-hidden="true"></div><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  if (st.slope) return `<div class="cwrap"></div><p class="hint">Drag the cobalt handle: turn the line until it just touches the curve at the dot.</p><button type="button" class="chkc">Check my tangent</button><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  if (st.pol) return `<p class="hint">Tap each part to put its + on the higher end. Tap again to flip.</p><button type="button" class="chkc">Check my signs</button><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  if (st.swap) return `<p class="hint">Tap each part until it shows what it acts as at that instant.</p><div class="swp">${st.swap.panels.map(([id, chip]) => `<div class="swpp" data-sp="${id}"><span class="chip">${chip}</span><div class="swpf"></div><p class="swpl"></p></div>`).join('')}</div><button type="button" class="chkc">Check</button><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  if (st.tap) return `<p class="hint">Tap it on the figure.</p><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  if (st.multi) return `<p class="hint">${st.multi.hint || 'Tap each one on the figure, then check.'}</p><button type="button" class="chkc">Check</button><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  if (st.grid) return gridHTML(st.grid) + `<button type="button" class="chkc">Check</button><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  if (st.order) { const pool = shuf(st.order.lines.map((l, j) => [l, j]).concat((st.order.extra || []).map(([l], j) => [l, 'x' + j]))); return `<p class="hint">Tap the lines in order. Tap a placed line to take it back.</p><ol class="ordp" aria-label="Your proof"></ol><div class="ordpool">${pool.map(([l, j]) => `<button type="button" data-j="${j}">${l}</button>`).join('')}</div><button type="button" class="chkc">Check</button><div class="fb" id="fb" role="status" aria-live="polite"></div>`; }
  if (st.curve) return `<div class="cwrap"></div><p class="hint">Drag the start, the end, and τ (the point 63% of the way).</p><button type="button" class="chkc">Check my curve</button><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
  const opts = shuf(st.o.map((o, j) => [o, j === 0, j]));
  const long = opts.some(([o]) => o.replace(/<[^>]+>/g, '').replace(/\\[a-z]+/g, 'x').replace(/[${}]/g, '').length > 18);
  return `<div class="opts ${opts.length === 2 && !long ? 'two' : long ? 'long' : ''}">${opts.map(([o, c, j]) => `<button type="button" data-c="${c ? 1 : 0}" data-j="${j}">${o}</button>`).join('')}</div><div class="fb" id="fb" role="status" aria-live="polite"></div>`;
}
function ansBind(st, onMiss, onRight) {
  const fb = () => document.getElementById('fb');
  let tries = 0, over = false;
  if (st.scope) scopeBind(st.scope);
  if (st.why && st.use && LAB.sheet.length) { const inner = onRight; onRight = (clean) => sayWhy(st, onMiss, () => inner(clean)); }
  const ok = (msg) => { if (over) return; over = true; window.LAB_SOLVE = null; fb().className = 'fb ok'; fb().innerHTML = msg + ' ' + st.w; onRight(tries === 0); };
  const no = (gap, note) => { tries++; onMiss(gap || st.gap); const g = gap && LAB.gaps[gap] ? `<span class="gtag">${LAB.gaps[gap].name}</span> ` : ''; fb().className = 'fb no'; fb().innerHTML = '✗ ' + g + (note || 'Not yet.'); };
  const KD = kindOf(st); // a kind from phys-do.js: it draws, checks and reports through these helpers
  if (KD) return KINDS[KD].bind(st, { ok, no, miss: (g) => onMiss(g, true), tries: () => tries, give: (extra) => { if (over) return; over = true; window.LAB_SOLVE = null; fb().innerHTML += ' ' + (extra || '') + ' ' + st.w; onRight(false); } });
  if (st.slip) {
    const bs = app.querySelectorAll('.slipl button');
    bs.forEach((b) => (b.onclick = () => {
      if (over) return;
      if (+b.dataset.j === st.slip.bad) {
        over = true; b.classList.add('found'); bs.forEach((q) => (q.onclick = null));
        if (!st.slip.fix) { fb().className = 'fb ok'; fb().innerHTML = '✓ Found it. ' + (st.slip.note || ''); window.LAB_SOLVE = null; return onRight(tries === 0); }
        const F = { num: st.slip.fix, w: st.w, gap: st.gap };
        fb().outerHTML = `<p class="fb ok found">✓ Found it. ${st.slip.note || ''}</p><div class="q">Now type the right value.</div>` + ansHTML(F);
        return ansBind(F, onMiss, (clean) => onRight(clean && tries === 0));
      }
      b.classList.add('wrong'); b.disabled = true; no(st.gap, 'That line holds. Check each number follows from the lines it uses.');
    }));
    window.LAB_SOLVE = () => app.querySelector(`.slipl button[data-j="${st.slip.bad}"]`).dispatchEvent(new Event('click'));
    window.LAB_WRONG = () => { const w = app.querySelector(`.slipl button:not([data-j="${st.slip.bad}"]):not(.wrong)`); if (w) w.dispatchEvent(new Event('click')); };
    return;
  }
  if (st.pick) {
    const bs = app.querySelectorAll('.fsheet:not(.w) button');
    bs.forEach((b) => (b.onclick = () => {
      if (over) return;
      if (b.dataset.s === st.pick.right) { b.classList.add('right'); bs.forEach((q) => (q.disabled = true)); return ok('✓ Right.'); }
      b.classList.add('wrong'); b.disabled = true; const m = (st.pick.miss || {})[b.dataset.s] || [st.gap, 'Not the first thing to do here.']; no(m[0], m[1]);
      if (tries >= 2 && !over) { over = true; window.LAB_SOLVE = null; const r = app.querySelector(`.fsheet:not(.w) button[data-s="${st.pick.right}"]`); if (r) r.classList.add('right'); bs.forEach((q) => (q.disabled = true)); fb().innerHTML += ' ' + st.w; onRight(false); }
    }));
    window.LAB_SOLVE = () => app.querySelector(`.fsheet:not(.w) button[data-s="${st.pick.right}"]`).dispatchEvent(new Event('click'));
    window.LAB_WRONG = () => { const w = app.querySelector(`.fsheet:not(.w) button:not([data-s="${st.pick.right}"]):not(.wrong)`); if (w) w.dispatchEvent(new Event('click')); };
    return;
  }
  if (st.num) {
    const N = st.num, f = app.querySelector('form.num'), inp = f.querySelector('input'), pv = app.querySelector('.pv'), su = pfxOn(st);
    let pf = null; const pbs = app.querySelectorAll('.pfx button');
    const setP = (k) => { pf = k; pbs.forEach((b) => { const on = b.dataset.p === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); };
    pbs.forEach((b) => (b.onclick = () => { if (!over) setP(b.dataset.p); }));
    const check = () => {
      if (over) return;
      let x = readNum(inp.value);
      if (inp.value.trim() === '' || (typeof x === 'number' && isNaN(x))) { fb().className = 'fb no'; fb().innerHTML = N.chips ? 'Type a number, or tap ∞, −∞ or does not exist.' : 'Type a number (a fraction like −4/5 is fine).'; return; }
      if (su && pf === null) { fb().className = 'fb no'; fb().innerHTML = 'Pick the unit too.'; return; }
      const typedV = x; if (su && fin(x)) x = (x * PF[pf]) / PF[su[0]]; // into the step's own unit
      if (same(x, N.v)) { pbs.forEach((q) => (q.disabled = true)); inp.disabled = true; f.querySelector('[type=submit]').disabled = true; app.querySelectorAll('.chips button').forEach((c) => (c.disabled = true)); inp.classList.add('right'); return ok('✓ Right.'); }
      inp.classList.add('shake'); setTimeout(() => inp.classList.remove('shake'), 400);
      const m = (N.miss || []).find(([v]) => (typeof v === 'number' && isNaN(v) ? false : same(x, v)));
      const off = su && fin(x) && fin(N.v) && N.v !== 0 && [1e3, 1e-3, 1e6, 1e-6].find((k) => close(x * k, N.v));
      if (m) no(m[1], m[2]); else if (off) no('prefix', `Right digits, wrong size: ${f3(typedV)} ${pf}${su[1]} is ${off > 1 ? 'too small' : 'too big'} by a factor of ${f3(off > 1 ? off : 1 / off)}. Check the prefixes you multiplied.`); else no(null, tries >= 1 ? 'Not yet. Go one line at a time: what do you need first?' : 'Not yet. Check your working and try again.');
      if (tries >= 2 && !over) { inp.disabled = true; f.querySelector('[type=submit]').disabled = true; app.querySelectorAll('.chips button').forEach((c) => (c.disabled = true)); over = true; window.LAB_SOLVE = null; fb().innerHTML += `<br><b>Answer: ${showV(N)} ${N.u || ''}.</b> ${st.w}`; onRight(false); }
    };
    f.onsubmit = (e) => { e.preventDefault(); check(); };
    inp.oninput = () => { const t = inp.value.trim(); if (!/[a-z√π/(^]/i.test(t) || /^[-−+]?(∞|inf|dne)/i.test(t)) { pv.innerHTML = ''; return; } try { pv.innerHTML = '= ' + kx(MX.tex(MX.parse(t.replace(/[−–]/g, '-'), [])))} catch (e) { pv.innerHTML = ''; } };
    app.querySelectorAll('.chips button').forEach((c) => (c.onclick = () => { if (over) return; inp.value = c.dataset.c; pv.innerHTML = ''; check(); }));
    if (N.keys) wireKeys(inp);
    const pmb = f.querySelector('.pmb'); if (pmb) pmb.onclick = () => { if (inp.disabled) return; const t = inp.value.trim(); inp.value = /^[-−]/.test(t) ? t.slice(1) : '-' + t; inp.focus({ preventScroll: true }); }; // a phone's number pad has no minus key
    const typed = (v) => (v === 'dne' ? 'DNE' : v === Infinity ? '∞' : v === -Infinity ? '−∞' : String(v));
    window.LAB_SOLVE = () => { inp.value = typed(N.v); if (su) setP(su[0]); check(); };
    window.LAB_WRONG = () => { inp.value = fin(N.v) ? String(N.v * 3 + 7) : '12345'; if (su) setP(su[0]); check(); };
    if (!window.LAB_FAST) setTimeout(() => inp.focus({ preventScroll: true }), 50);
    return;
  }
  if (st.expr) { // type an expression; checked by value at random points, shown back as maths while you type
    const E = st.expr, vars = E.vars || ['x'], f = app.querySelector('form.num'), inp = f.querySelector('input'), pv = app.querySelector('.pv');
    const ans = MX.fn(E.f, vars), dom = E.dom || {};
    inp.oninput = () => { const t = inp.value.trim(); if (!t) { pv.innerHTML = ''; return; } try { pv.innerHTML = (E.lhs ? '' : '= ') + kx((E.lt || '') + MX.tex(MX.parse(t, vars))); pv.classList.remove('bad'); } catch (e) { pv.textContent = e.message; pv.classList.add('bad'); } };
    wireKeys(inp);
    const check = () => {
      if (over) return;
      let g; try { g = MX.fn(inp.value, vars); } catch (e) { fb().className = 'fb no'; fb().innerHTML = 'I can’t read that yet: ' + e.message + '.'; return; }
      if (MX.same(g, ans, vars, dom)) { inp.disabled = true; f.querySelector('[type=submit]').disabled = true; inp.classList.add('right'); return ok('✓ Right.'); }
      inp.classList.add('shake'); setTimeout(() => inp.classList.remove('shake'), 400);
      const m = (E.miss || []).find(([mt]) => { try { return MX.same(g, MX.fn(mt, vars), vars, dom); } catch (e) { return false; } });
      if (m) no(m[1], m[2]); else no(null, tries >= 1 ? 'Not yet. Do one piece at a time, then put them together.' : 'Not yet. Check each term and try again.');
      if (tries >= 2 && !over) { inp.disabled = true; f.querySelector('[type=submit]').disabled = true; over = true; window.LAB_SOLVE = null; fb().innerHTML += `<br><b>Answer: $${E.tex || MX.tex(MX.parse(E.f, vars))}$.</b> ${st.w}`; onRight(false); }
    };
    f.onsubmit = (e) => { e.preventDefault(); check(); };
    window.LAB_SOLVE = () => { inp.value = E.f; check(); };
    window.LAB_WRONG = () => { inp.value = '12345' + vars[0]; check(); };
    if (!window.LAB_FAST) setTimeout(() => inp.focus({ preventScroll: true }), 50);
    return;
  }
  if (st.slope) { // drag a line through a point on the curve until it is the tangent
    const S = st.slope, wrap = app.querySelector('.cwrap'), y0 = S.f(S.x0), dx = (S.xr[1] - S.xr[0]) * 0.2;
    const u = { m: S.start === undefined ? (S.m > 0 ? -0.6 : 0.6) * Math.max(1, Math.abs(S.m)) : S.start, show: false };
    const W = 360, H = 220, px = 30, py = 12, pw = 316, ph = 186;
    const X = (x) => px + ((x - S.xr[0]) / (S.xr[1] - S.xr[0])) * pw, Y = (y) => py + ph - ((y - S.yr[0]) / (S.yr[1] - S.yr[0])) * ph;
    const draw = () => {
      const cid = 'sc' + (++CID); // a counter, not Math.random: a run's numbers come from its seed (assets/together.js)
      let s = `<defs><clipPath id="${cid}"><rect x="${px}" y="${py}" width="${pw}" height="${ph}"/></clipPath></defs>`;
      if (S.yr[0] < 0 && S.yr[1] > 0) s += line(px, Y(0), px + pw, Y(0), { c: '#BBB', w: 1 });
      if (S.xr[0] < 0 && S.xr[1] > 0) s += line(X(0), py, X(0), py + ph, { c: '#BBB', w: 1 });
      let d = ''; for (let k = 0; k <= 200; k++) { const x = S.xr[0] + ((S.xr[1] - S.xr[0]) * k) / 200, y = S.f(x); if (isFinite(y)) d += (d ? 'L' : 'M') + N1(X(x)) + ' ' + N1(Y(y)); }
      s += `<g clip-path="url(#${cid})"><path d="${d}" fill="none" stroke="#111" stroke-width="2.2"/>`;
      const tl = (m, c, w, dash) => line(X(S.xr[0]), Y(y0 + m * (S.xr[0] - S.x0)), X(S.xr[1]), Y(y0 + m * (S.xr[1] - S.x0)), { c, w, dash });
      if (u.show) s += tl(S.m, '#1F4FE0', 2.4, '6 4');
      s += tl(u.m, u.show ? '#111' : '#1F4FE0', 2, '') + '</g>';
      s += ball(X(S.x0), Y(y0), 6) + `<circle class="hdl" data-h="m" cx="${N1(X(S.x0 + dx))}" cy="${N1(Y(y0 + u.m * dx))}" r="13" fill="url(#gbeadOn)" filter="url(#gsh)"/>`;
      s += txt(px + 4, py + 12, S.lab || 'y = f(x)', { a: 'start', size: 12, it: true }) + (u.show ? txt(px + pw - 4, py + 12, 'slope ' + f3(S.m), { a: 'end', size: 12, c: '#1F4FE0' }) : '');
      wrap.innerHTML = `<svg class="crv" viewBox="0 0 ${W} ${H}" role="img" aria-label="Drag the handle to set the slope of the line">${s}</svg>`;
    };
    draw();
    let drag = false;
    wrap.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-h]') || u.show) return; drag = true; wrap.setPointerCapture(e.pointerId); e.preventDefault(); });
    wrap.addEventListener('pointermove', (e) => { if (!drag) return; const r = wrap.querySelector('svg').getBoundingClientRect(), yy = ((e.clientY - r.top) / r.height) * H; const yv = S.yr[0] + ((py + ph - yy) / ph) * (S.yr[1] - S.yr[0]); u.m = Math.round(((yv - y0) / dx) * 20) / 20; draw(); });
    const up = () => (drag = false); wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
    const btn = app.querySelector('.chkc');
    const check = () => {
      if (over) return;
      if (Math.abs(u.m - S.m) <= Math.max(0.3, 0.15 * Math.abs(S.m))) { u.show = true; draw(); btn.disabled = true; return ok('✓ Right: the dashed line is the true tangent.'); }
      const G = S.gaps || {};
      if (Math.sign(u.m) !== Math.sign(S.m) && Math.abs(S.m) > 0.2) no(G.sign || st.gap, S.m > 0 ? 'The curve is going up here, so the slope is positive.' : 'The curve is going down here, so the slope is negative.');
      else no(G.size || st.gap, u.m > S.m ? 'Too steep: the line cuts through the curve.' : 'Not steep enough: the line cuts through the curve.');
      if (tries >= 2 && !over) { u.show = true; draw(); btn.disabled = true; over = true; window.LAB_SOLVE = null; fb().innerHTML += ` The dashed line is the true tangent. ${st.w}`; onRight(false); }
    };
    btn.onclick = check;
    window.LAB_SOLVE = () => { u.m = S.m; check(); };
    window.LAB_WRONG = () => { u.m = -S.m - 2; check(); };
    return;
  }
  if (st.tap) {
    const zs = app.querySelectorAll('[data-hot]');
    zs.forEach((z) => (z.onclick = () => {
      if (over) return;
      if (z.dataset.c === '1') { z.classList.add('right'); zs.forEach((q) => (q.onclick = null)); return ok('✓ Right.'); }
      const m = (st.tap.miss || {})[z.dataset.hot] || [st.gap, 'Not that one.'];
      if (m[2] === 'soft') { fb().className = 'fb'; fb().innerHTML = m[1]; return; } // a tie: say so, no mark lost
      z.classList.add('wrong'); no(m[0], m[1]);
    }));
    window.LAB_SOLVE = () => app.querySelector('[data-hot][data-c="1"]').dispatchEvent(new Event('click'));
    window.LAB_WRONG = () => { const w = app.querySelector('[data-hot][data-c="0"]:not(.wrong)'); if (w) w.dispatchEvent(new Event('click')); };
    return;
  }
  if (st.roots) {
    const Q = st.roots, wrap = app.querySelector('.rtw'), sl = app.querySelector('.rts input'), rv = app.querySelector('.rtv'), btn = app.querySelector('.chkc');
    const Rof = (k) => Q.lo + (k / 1000) * (Q.hi - Q.lo), kof = (R) => Math.round((1000 * (R - Q.lo)) / (Q.hi - Q.lo));
    let R = Q.R0 === undefined ? (Q.lo + Q.hi) / 2 : Q.R0; sl.value = kof(R);
    const draw = (show) => { wrap.innerHTML = rootsSVG(Q, R, show); rv.textContent = `R = ${f3(R)} Ω`; };
    draw(false);
    sl.oninput = () => { if (over) return; R = Rof(+sl.value); draw(false); };
    const meets = (R) => { const r = rlcOf(Q, R); const g = Q.goal; return g.kind === 'crit' ? Math.abs(r.a - r.w0) <= 0.04 * r.w0 : g.kind === 'wd' ? r.a < r.w0 && Math.abs(r.wd - g.v) <= 0.04 * g.v : g.kind === 'over' ? r.a > 1.04 * r.w0 : r.a < 0.96 * r.w0; };
    const target = () => { const g = Q.goal, w0 = 1 / Math.sqrt(Q.L * Q.C); const a = g.kind === 'crit' ? w0 : g.kind === 'wd' ? Math.sqrt(Math.max(0, w0 * w0 - g.v * g.v)) : g.kind === 'over' ? 1.6 * w0 : 0.4 * w0; return Q.series ? 2 * Q.L * a : 1 / (2 * a * Q.C); };
    const check = () => {
      if (over) return;
      if (meets(R)) { draw(true); btn.disabled = true; sl.disabled = true; return ok('✓ Right.'); }
      const r = rlcOf(Q, R), g = Q.goal;
      const hint = g.kind === 'crit' ? (r.a < r.w0 ? 'The roots are still a complex pair: it rings. Make α bigger.' : 'The roots are split on the real axis: overdamped. Make α smaller.') : g.kind === 'wd' ? (r.a >= r.w0 ? 'No ringing at all: the roots must leave the real axis first.' : `ω_d is now ${f3(r.wd)} rad/s.`) : 'Not that case yet.';
      no(Q.gap || st.gap, hint + (Q.series ? ' In series, α = R/2L grows with R.' : ' In parallel, α = 1/2RC shrinks as R grows.'));
      if (tries >= 2 && !over) { R = target(); sl.value = kof(R); draw(true); btn.disabled = true; sl.disabled = true; over = true; window.LAB_SOLVE = null; fb().innerHTML += ` Here it is: R = ${f3(R)} Ω. ${st.w}`; onRight(false); }
    };
    btn.onclick = check;
    window.LAB_SOLVE = () => { R = target(); sl.value = kof(R); draw(false); check(); };
    window.LAB_WRONG = () => { R = Q.series ? Q.lo : Q.hi; sl.value = kof(R); draw(false); if (!meets(R)) check(); };
    return;
  }
  if (st.pol) {
    const set = {}, its = st.pol.items, btn = app.querySelector('.chkc');
    const paint = (it, cls) => { const g = app.querySelector(`[data-pol="${it.id}"]`); if (!g) return; g.querySelectorAll('.polg').forEach((t) => t.remove()); g.insertAdjacentHTML('afterbegin', polG(it, set[it.id] || null)); const z = g.querySelector('.hotz'); z.classList.remove('right', 'wrong'); if (cls) z.classList.add(cls); };
    its.forEach((it) => { const g = app.querySelector(`[data-pol="${it.id}"]`); if (g) g.onclick = () => { if (over) return; set[it.id] = set[it.id] === 'a' ? 'b' : 'a'; paint(it); }; });
    const reveal = () => its.forEach((it) => { set[it.id] = it.right; paint(it, 'right'); });
    const check = () => {
      if (over) return;
      const un = its.filter((it) => !set[it.id]); if (un.length) { fb().className = 'fb no'; fb().innerHTML = `Mark every part first (${un.map((it) => it.name).join(', ')}).`; return; }
      const bad = its.filter((it) => set[it.id] !== it.right);
      its.forEach((it) => paint(it, bad.includes(it) ? 'wrong' : 'right'));
      if (!bad.length) { btn.disabled = true; return ok('✓ Every sign right.'); }
      bad.forEach((it, n) => { if (n === 0) no(it.gap || st.gap, bad.map((b) => `<b>${b.name}:</b> ${b.note}`).join(' ')); else onMiss(it.gap || st.gap); });
      if (tries >= 2 && !over) { reveal(); btn.disabled = true; over = true; window.LAB_SOLVE = null; fb().innerHTML += ' The blue signs are the right ones. ' + st.w; onRight(false); }
    };
    btn.onclick = check;
    window.LAB_SOLVE = () => { its.forEach((it) => (set[it.id] = it.right)); check(); };
    window.LAB_WRONG = () => { its.forEach((it) => (set[it.id] = it.right === 'a' ? 'b' : 'a')); check(); };
    return;
  }
  if (st.swap) {
    const S = st.swap, sel = {}, btn = app.querySelector('.chkc');
    S.panels.forEach(([p]) => { sel[p] = {}; S.items.forEach(([id]) => (sel[p][id] = S.opts[id][0])); });
    const NAME = { L: 'inductor', C: 'capacitor', wire: 'wire', open: 'open (a gap)', isrc: 'current source', vsrc: 'voltage source' };
    const draw = (p, cls = {}) => {
      const el = app.querySelector(`[data-sp="${p}"]`);
      const zs = S.items.map(([id, x, y, w, h]) => `<rect class="hotz${cls[id] ? ' ' + cls[id] : ''}" data-sw="${id}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`).join('');
      el.querySelector('.swpf').innerHTML = S.draw(p, sel[p]).replace(/<\/svg>\s*$/, zs + '</svg>');
      el.querySelector('.swpl').textContent = S.items.map(([id]) => `${id}: ${NAME[sel[p][id]] || sel[p][id]}`).join(' · ');
      el.querySelectorAll('[data-sw]').forEach((z) => (z.onclick = () => { if (over) return; const o = S.opts[z.dataset.sw]; sel[p][z.dataset.sw] = o[(o.indexOf(sel[p][z.dataset.sw]) + 1) % o.length]; draw(p); }));
    };
    S.panels.forEach(([p]) => draw(p));
    const check = () => {
      if (over) return;
      const bad = [];
      S.panels.forEach(([p, chip]) => { const cls = {}; S.items.forEach(([id]) => { const r = S.right[p][id], g = sel[p][id]; cls[id] = g === r ? 'right' : 'wrong'; if (g !== r) { const m = ((S.miss || {})[p] || {})[g] || [st.gap, `Not ${NAME[g] || g}.`]; bad.push([m[0], `<b>${chip}:</b> ${m[1]}`]); } }); draw(p, cls); });
      if (!bad.length) { btn.disabled = true; return ok('✓ All right.'); }
      bad.forEach(([g, nt], n) => { if (n === 0) no(g, bad.map((b) => b[1]).join(' ')); else onMiss(g); });
      if (tries >= 2 && !over) { S.panels.forEach(([p]) => { S.items.forEach(([id]) => (sel[p][id] = S.right[p][id])); const cls = {}; S.items.forEach(([id]) => (cls[id] = 'right')); draw(p, cls); }); btn.disabled = true; over = true; window.LAB_SOLVE = null; fb().innerHTML += ' Now each part shows its stand-in. ' + st.w; onRight(false); }
    };
    btn.onclick = check;
    window.LAB_SOLVE = () => { S.panels.forEach(([p]) => S.items.forEach(([id]) => (sel[p][id] = S.right[p][id]))); check(); };
    window.LAB_WRONG = () => { S.panels.forEach(([p]) => S.items.forEach(([id]) => (sel[p][id] = S.opts[id].find((o) => o !== S.right[p][id])))); check(); };
    return;
  }
  if (st.multi) { // tap a set of parts on the figure (Kruskal: every line of this length that goes in), then check
    const M = st.multi, sel = new Set(), zs = app.querySelectorAll('[data-hot]'), btn = app.querySelector('.chkc');
    zs.forEach((z) => (z.onclick = () => { if (over) return; const id = z.dataset.hot; if (sel.has(id)) { sel.delete(id); z.classList.remove('sel'); } else { sel.add(id); z.classList.add('sel'); } }));
    const check = () => {
      if (over) return;
      let m, bad = [];
      if (M.test) { const t = M.test([...sel]); if (t) { m = t; bad = t[2] || []; } }
      else { const extra = [...sel].filter((id) => !M.right.includes(id)), lack = M.right.filter((id) => !sel.has(id)); bad = extra; if (extra.length) m = (M.miss || {})[extra[0]] || [st.gap, 'One of those should not go in.']; else if (lack.length) m = M.lack || [st.gap, 'You left one out.']; }
      if (!m) { zs.forEach((z) => { z.onclick = null; if (sel.has(z.dataset.hot)) z.classList.add('right'); }); btn.disabled = true; return ok('✓ Right.'); }
      bad.forEach((id) => { const z = app.querySelector(`[data-hot="${id}"]`); if (z) { z.classList.add('wrong'); setTimeout(() => z.classList.remove('wrong'), 900); } });
      no(m[0], m[1]);
      if (tries >= 2 && !over) { over = true; window.LAB_SOLVE = null; zs.forEach((z) => { z.onclick = null; z.classList.toggle('sel', false); if (M.right.includes(z.dataset.hot)) z.classList.add('right'); }); btn.disabled = true; fb().innerHTML += ' ' + st.w; onRight(false); }
    };
    btn.onclick = check;
    window.LAB_SOLVE = () => { sel.clear(); M.right.forEach((id) => sel.add(id)); check(); };
    window.LAB_WRONG = () => { const w = [...zs].find((z) => !M.right.includes(z.dataset.hot)); sel.clear(); if (w) sel.add(w.dataset.hot); else M.right.slice(1).forEach((id) => sel.add(id)); check(); };
    return;
  }
  if (st.grid) { // fill a column of a table cell by cell: tap a cell to cycle blank → T → F
    const G = st.grid, cells = app.querySelectorAll('.tt button[data-r]'), btn = app.querySelector('.chkc'), val = G.ans.map(() => '');
    const vals = G.vals || ['T', 'F'];
    cells.forEach((c) => (c.onclick = () => { if (over) return; const r = +c.dataset.r; val[r] = vals[(vals.indexOf(val[r]) + 1) % vals.length] || vals[0]; c.textContent = val[r]; c.classList.remove('wrong'); }));
    const check = () => {
      if (over) return;
      if (val.some((v) => v === '')) { fb().className = 'fb no'; fb().innerHTML = 'Fill every cell first.'; return; }
      const bad = G.ans.map((a, r) => (val[r] === a ? -1 : r)).filter((r) => r >= 0);
      if (!bad.length) { cells.forEach((c) => { c.onclick = null; c.classList.add('right'); }); btn.disabled = true; return ok('✓ Right.'); }
      bad.forEach((r) => cells[r].classList.add('wrong'));
      const m = (G.why && G.why(bad, val)) || [st.gap, `${bad.length} cell${bad.length > 1 ? 's' : ''} wrong (marked).`];
      no(m[0], m[1]);
      if (tries >= 2 && !over) { over = true; window.LAB_SOLVE = null; cells.forEach((c, r) => { c.onclick = null; c.textContent = G.ans[r]; c.classList.remove('wrong'); c.classList.add('right'); }); btn.disabled = true; fb().innerHTML += ' ' + st.w; onRight(false); }
    };
    btn.onclick = check;
    window.LAB_SOLVE = () => { G.ans.forEach((a, r) => { val[r] = a; cells[r].textContent = a; }); check(); };
    window.LAB_WRONG = () => { G.ans.forEach((a, r) => { val[r] = r === 0 ? vals.find((v) => v !== a) : a; cells[r].textContent = val[r]; }); check(); };
    return;
  }
  if (st.order) { // proof blocks: tap lines into order; extra lines are real slips that do not belong
    const O = st.order, out = app.querySelector('.ordp'), pool = app.querySelector('.ordpool'), btn = app.querySelector('.chkc'), seq = [];
    const draw = () => { out.innerHTML = seq.map((j) => `<li><button type="button" data-j="${j}">${j.startsWith('x') ? O.extra[+j.slice(1)][0] : O.lines[+j]}</button></li>`).join(''); pool.querySelectorAll('button').forEach((b) => (b.hidden = seq.includes(b.dataset.j))); out.querySelectorAll('button').forEach((b) => (b.onclick = () => { if (over) return; seq.splice(seq.indexOf(b.dataset.j), 1); draw(); })); };
    pool.querySelectorAll('button').forEach((b) => (b.onclick = () => { if (over) return; seq.push(b.dataset.j); draw(); }));
    const check = () => {
      if (over) return;
      const x = seq.find((j) => j.startsWith('x'));
      if (x) { const [, g, note] = O.extra[+x.slice(1)]; out.querySelector(`button[data-j="${x}"]`).classList.add('wrong'); return no(g, note); }
      if (seq.length < O.lines.length) { fb().className = 'fb no'; fb().innerHTML = 'Some lines are still missing.'; return; }
      const k = seq.findIndex((j, n) => +j !== n);
      if (k < 0) { out.querySelectorAll('button').forEach((b) => { b.onclick = null; b.classList.add('right'); }); pool.hidden = true; btn.disabled = true; return ok('✓ Right.'); }
      out.querySelectorAll('button')[k].classList.add('wrong');
      const m = (O.why && O.why(+seq[k], k)) || [st.gap, `Line ${k + 1} is out of place. What does it need before it?`];
      no(m[0], m[1]);
      if (tries >= 2 && !over) { over = true; window.LAB_SOLVE = null; seq.length = 0; O.lines.forEach((_, n) => seq.push(String(n))); draw(); out.querySelectorAll('button').forEach((b) => { b.onclick = null; b.classList.add('right'); }); pool.hidden = true; btn.disabled = true; fb().innerHTML += ' ' + st.w; onRight(false); }
    };
    btn.onclick = check;
    window.LAB_SOLVE = () => { seq.length = 0; O.lines.forEach((_, n) => seq.push(String(n))); draw(); check(); };
    window.LAB_WRONG = () => { seq.length = 0; O.lines.forEach((_, n) => seq.push(String(n))); if (seq.length > 1) [seq[0], seq[1]] = [seq[1], seq[0]]; draw(); check(); };
    return;
  }
  if (st.curve) {
    const C = st.curve, wrap = app.querySelector('.cwrap');
    const u = { x0: (C.lo + C.hi) / 2, xf: (C.lo + C.hi) / 2, tau: C.T / 2, show: false };
    let G = null, drag = null;
    const draw = () => { G = curveSVG(C, u); wrap.innerHTML = G.s; };
    draw();
    const pt = (e) => { const svgEl = wrap.querySelector('svg'), r = svgEl.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * G.W, ((e.clientY - r.top) / r.height) * (G.H + 18)]; };
    const snap = (v, step) => Math.round(v / step) * step;
    const vstep = (C.hi - C.lo) / 80, tstep = C.T / 120;
    wrap.addEventListener('pointerdown', (e) => { const h = e.target.closest('[data-h]'); if (!h || u.show) return; drag = h.dataset.h; wrap.setPointerCapture(e.pointerId); e.preventDefault(); });
    wrap.addEventListener('pointermove', (e) => {
      if (!drag) return; const [px, py] = pt(e);
      if (drag === 'tau') u.tau = clamp(snap(((px - G.x) / G.w) * C.T, tstep), C.T / 60, C.T * 0.95);
      else u[drag] = clamp(snap(C.lo + ((G.y + G.h - py) / G.h) * (C.hi - C.lo), vstep), C.lo, C.hi);
      draw();
    });
    const up = () => (drag = null); wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
    const btn = app.querySelector('.chkc');
    const check = () => {
      const R = C.hi - C.lo, bad = [];
      if (Math.abs(u.x0 - C.x0) > 0.06 * R) bad.push(['x0', `The start should be ${f3(C.x0)} ${C.u}.`]);
      if (Math.abs(u.xf - C.xf) > 0.06 * R) bad.push(['xf', `The end should be ${f3(C.xf)} ${C.u}.`]);
      if (Math.abs(u.tau - C.tau) > 0.15 * C.tau) bad.push(['tau', `τ should be ${f3(C.tau)} ms.`]);
      if (!bad.length) { u.show = true; draw(); btn.disabled = true; return ok('✓ Right: the dashed blue curve is the true one.'); }
      bad.forEach(([k, note], n) => { if (n === 0) no((C.gaps || {})[k] || st.gap, bad.map((b) => b[1]).join(' ')); else onMiss((C.gaps || {})[k]); });
      if (tries >= 2 && !over) { u.show = true; draw(); btn.disabled = true; over = true; window.LAB_SOLVE = null; fb().innerHTML += ` The dashed blue curve is the true one. ${st.w}`; onRight(false); }
    };
    btn.onclick = check;
    window.LAB_SOLVE = () => { Object.assign(u, { x0: C.x0, xf: C.xf, tau: C.tau }); check(); };
    window.LAB_WRONG = () => { u.x0 = C.lo; u.xf = C.lo; check(); };
    return;
  }
  app.querySelectorAll('.opts button').forEach((b) => (b.onclick = () => {
    if (over) return;
    if (b.dataset.c === '1') { b.classList.add('right'); app.querySelectorAll('.opts button').forEach((z) => (z.disabled = true)); return ok('✓ Right.'); }
    b.classList.add('wrong', 'shake'); b.disabled = true;
    const j = +b.dataset.j, g = (st.g && st.g[j]) || st.gap; no(g, 'Not that. ' + st.w);
  }));
  window.LAB_SOLVE = null; window.LAB_WRONG = null;
}
/* ---- Say why: once a step is right, tap the line of the method sheet that gives it. A miss names the gap but costs
   no mark (the answer was right); two misses show the line. ---- */
function sayWhy(st, onMiss, cont) {
  const card = app.querySelector('.card'); if (!card) return cont();
  card.insertAdjacentHTML('beforeend', `<div class="whyq"><div class="q">Why? Tap the line on your sheet that gives this.</div>${sheetHTML(null, true)}<div class="fb" id="fbw" role="status" aria-live="polite"></div></div>`);
  const bs = card.querySelectorAll('.fsheet.w button'), fw = document.getElementById('fbw'); let n = 0, over = false;
  const end = () => { over = true; window.LAB_SOLVE = null; bs.forEach((q) => (q.disabled = true)); cont(); };
  bs.forEach((b) => (b.onclick = () => {
    if (over) return;
    if (b.dataset.s === st.use) { b.classList.add('right'); fw.className = 'fb ok'; fw.innerHTML = '✓ That is the reason.'; return end(); }
    n++; b.classList.add('wrong'); b.disabled = true; onMiss(st.gap, true); fw.className = 'fb no'; fw.innerHTML = '✗ That line does not give it.';
    if (n >= 2) { const r = card.querySelector(`.fsheet.w button[data-s="${st.use}"]`); if (r) r.classList.add('right'); fw.innerHTML += ' This one does.'; end(); }
  }));
  window.LAB_SOLVE = () => card.querySelector(`.fsheet.w button[data-s="${st.use}"]`).dispatchEvent(new Event('click'));
  window.LAB_WRONG = () => { const w = card.querySelector(`.fsheet.w button:not([data-s="${st.use}"]):not(.wrong)`); if (w) w.dispatchEvent(new Event('click')); };
  if (!window.LAB_FAST) card.querySelector('.whyq').scrollIntoView({ block: 'nearest', behavior: motion ? 'smooth' : 'auto' });
}
/* ---- Spot the slip: the exam's own worked answer, with one line carrying a slip the problem already knows about
   (a typed-answer miss tagged with a gap). The wrong value replaces the right one where that line ends. ---- */
function slipOf(X) {
  const out = [], forms = [f3, (v) => f3(v).replace('−', '-'), (v) => String(v), (v) => String(v).replace('-', '−')]; // whole numbers print plain in maths
  X.steps.forEach((st, i) => {
    if (!st.line || !st.num || !fin(st.num.v)) return;
    for (const [v, g, note] of st.num.miss || []) {
      if (!g || !fin(v) || close(v, st.num.v)) continue;
      for (const fm of forms) {
        const a = fm(st.num.v), b = fm(v); if (a === b) continue;
        let k = st.line.length, hitAt = -1;
        while ((k = st.line.lastIndexOf(a, k - 1)) >= 0) { const pre = st.line[k - 1] || ' ', post = st.line[k + a.length] || ' '; if (!/[\d.]/.test(pre) && !/\d/.test(post)) { hitAt = k; break; } if (k === 0) break; }
        if (hitAt < 0) continue;
        out.push({ i, line: st.line.slice(0, hitAt) + b + st.line.slice(hitAt + a.length), gap: g, note }); break;
      }
    }
  });
  return out.length ? out : null;
}
function spot(e, X) {
  stopAll();
  const id = 's-' + e.id, C = slipOf(X); if (!C) return menu();
  const c = C[Math.floor(Math.random() * C.length)], hit = new Set(); let miss = 0;
  const rows = X.steps.map((st, i) => [st, i]).filter(([st]) => st.line);
  const bad = rows.findIndex(([, i]) => i === c.i), S = X.steps[c.i];
  const lines = rows.map(([st, i], j) => `<span class="pl">(${st.part})</span> ${i === c.i ? c.line : st.line}`);
  const top = (extra) => `<div class="top"><button id="back" type="button">‹ Menu</button>${extra}</div>`;
  const step = { q: 'One line of this worked answer has a slip. Tap it.', slip: { lines, bad, fix: { v: S.num.v, u: S.num.u, miss: [] }, note: c.note }, w: S.w, gap: c.gap };
  app.innerHTML = top(`<span class="ptitle">${e.title} · Spot the slip</span>`) + `<div class="card"><div class="xfig">${X.fig(X.steps[0].state)}</div><details class="paper"><summary>The problem · ${X.marks} marks</summary><div class="ptext">${X.text}</div><ol class="parts">${X.parts.map((P) => `<li><b>(${P[0]})</b><span class="pq">${P[2]}</span><span class="mk">${P[1]}</span></li>`).join('')}</ol></details><div class="q">${step.q}</div>${ansHTML(step)}</div>`;
  document.getElementById('back').onclick = menu;
  ansBind(step, (g) => { miss++; const gp = miss === 1 && note(g); if (gp) hit.add(gp); }, (clean) => {
    const sc = clean && !miss ? 2 : miss <= 1 ? 1 : 0;
    done[id] = sc + '/2'; save(); DUE.done(id, e.title + ' · Spot the slip', sc === 2);
    if (!hit.size && c.gap && LAB.gaps[c.gap]) hit.add(c.gap);
    const card = app.querySelector('.card');
    card.insertAdjacentHTML('beforeend', `<div class="score">${sc}/2</div><div class="trap"><b>The slip.</b> ${c.gap && LAB.gaps[c.gap] ? `<span class="gtag">${LAB.gaps[c.gap].name}</span> ` : ''}${c.note}</div>${sc < 2 ? broke(hit) : ''}${nextBtn('x-' + e.id)}<button class="next ghost" id="ag" type="button">Another slip</button>`);
    document.getElementById('ag').onclick = () => start(id, true); NEXT.wire(start, menu); wireBroke();
  });
}
/* ---- First moves: only the problem; for each part, tap the method you would start with. Built from the first step
   of each part that names its method (`use`), and run as a short exam, one mark a part. ---- */
function moves(e, X) {
  const lab = (u) => ((LAB.sheet.find((r) => r[0] === u) || [])[1] || u);
  const steps = X.parts.map((P) => { const st = X.steps.find((s) => s.part === P[0] && s.use); return st && { part: P[0], q: 'Your first move for this part?', pick: { right: st.use }, w: '', gap: st.gap, state: X.steps.find((s) => s.part === P[0]).state, line: 'First: ' + lab(st.use) }; }).filter(Boolean);
  return exam(e, { ...X, steps, marks: steps.length, parts: X.parts.filter((P) => steps.some((s) => s.part === P[0])).map((P) => [P[0], 1, P[2]]), trap: null }, 'm');
}
/* ---- an exam problem: the paper on top, the figure changing state, the answer sheet by parts, marks.
   In a mock paper (M = {S, back, end, clock}) the progress lives in M.S, so the problem can be left and resumed;
   "‹ Paper" goes back to the paper, the clock shows, and the end hands the marks to the paper instead of a score screen. ---- */
function exam(e, X, mode = 'x', M = null) {
  stopAll();
  const id = mode + '-' + e.id, N = X.steps.length;
  const S = M ? M.S : { i: 0, lost: {}, lines: [], hit: [] };
  const { lost, lines } = S, hit = new Set(S.hit);
  let slipped = false, open = !M || !S.i;
  const pm = (P) => Math.max(0, P[1] - (lost[P[0]] || 0));
  const paper = (cur) => `<details class="paper"${open ? ' open' : ''}><summary>The problem · ${X.marks} marks</summary><div class="ptext">${X.text}</div><ol class="parts">${X.parts.map((P) => { const last = X.steps.map((s) => s.part).lastIndexOf(P[0]); const dn = S.i > last; return `<li class="${P[0] === cur ? 'cur' : dn ? 'dn' : ''}"><b>(${P[0]})</b><span class="pq">${P[2]}</span><span class="mk">${dn ? pm(P) + '/' : ''}${P[1]}</span></li>`; }).join('')}</ol></details>`;
  const sheet = () => { if (!lines.length) return ''; let h = '', lp = ''; for (const [pt, l] of lines) { if (pt !== lp) { h += `<h4>(${pt})</h4>`; lp = pt; } h += `<p>${l}</p>`; } return `<div class="sheet">${h}</div>`; };
  const fig = (state, st) => `<div class="xfig">${state && X.states && X.states[state] ? `<span class="chip">${X.states[state]}</span>` : ''}${hot(X.fig(state), st)}</div>`;
  const top = (extra) => `<div class="top"><button id="back" type="button">‹ ${M ? 'Paper' : 'Menu'}</button>${extra}${M ? M.clock() : ''}</div>`;
  const back = () => (M ? M.back() : menu());
  const keep = () => { const d = app.querySelector('details.paper'); if (d) d.ontoggle = () => (open = d.open); };
  const show = () => {
    if (S.i === N) {
      const got = X.parts.reduce((a, P) => a + pm(P), 0);
      done[id] = got + '/' + X.marks; save(); DUE.done(id, e.title + (mode === 'm' ? ' · First moves' : ' · Exam'), got >= 0.9 * X.marks);
      if (M) return M.end(got);
      app.innerHTML = top(`<span class="ptitle">${e.title}</span>`) + `<div class="card">${fig(X.steps[N - 1].after || X.steps[N - 1].state)}${paper('')}${sheet()}<div class="score">${got}/${X.marks}</div>${broke(hit)}${X.trap ? `<div class="trap"><b>The trap.</b> ${X.trap}</div>` : ''}${nextBtn('x-' + e.id)}<button class="next ghost" id="ag" type="button">Same problem, new numbers</button></div>`;
      document.getElementById('back').onclick = menu; keep();
      document.getElementById('ag').onclick = () => start(id, true); NEXT.wire(start, menu); wireBroke();
      return;
    }
    const st = X.steps[S.i]; slipped = false;
    app.innerHTML = top(`<div class="bar"><i style="width:${(100 * S.i) / N}%"></i></div><span class="cnt">${S.i}/${N}</span>`) + `<div class="card">${fig(st.state, st)}${paper(st.part)}${sheet()}${M && !S.i ? sureHTML(S) : ''}<div class="q"><span class="part">(${st.part})</span>${st.q}</div>${ansHTML(st)}</div>`;
    document.getElementById('back').onclick = back; keep(); if (M && !S.i) sureWire(S, M.save);
    ansBind(st, (g, soft) => { const gp = (soft || !slipped) && note(g); if (gp) { hit.add(gp); S.hit = [...hit]; } if (!slipped && !soft) { lost[st.part] = (lost[st.part] || 0) + 1; slipped = true; } if (M) M.save(); }, () => {
      if (st.line) lines.push([st.part, st.line]);
      if (st.after) { const f = app.querySelector('.xfig'); if (f) f.outerHTML = fig(st.after); }
      const nxt = () => { S.i++; if (M) M.save(); show(); };
      if (window.LAB_FAST) return setTimeout(nxt, 40);
      const btn = document.createElement('button'); btn.className = 'next'; btn.id = 'nq'; btn.type = 'button'; btn.textContent = 'Next ›';
      btn.onclick = nxt; document.querySelector('.card').appendChild(btn); btn.focus({ preventScroll: true });
    });
  };
  show();
}
/* ---- the fix loop: see it (a scene or a figure, and the idea in a sentence), then fresh questions on just that idea.
   Two first-try right in a row closes it (a check of a closed gap needs one). A miss shows the idea another way. ---- */
function fix(g) {
  stopAll();
  const G = LAB.gaps[g], r = gaps[g] || { miss: 0, state: 'open' };
  let need = r.state === 'closed' ? 1 : 2;
  let streak = 0, n = 0, slipped = false, other = false;
  const top = (extra) => `<div class="top"><button id="back" type="button">‹ Menu</button>${extra}</div>`;
  const pips = () => `<span class="pips">${Array.from({ length: need }, (_, k) => `<i class="${k < streak ? 'on' : ''}"></i>`).join('')}</span>`;
  const see = () => {
    app.innerHTML = top(`<span class="ptitle">${G.name}</span>`) + `<div class="card"><span class="chip fixc">${need === 1 ? 'Check it stuck' : 'Fix the gap'}</span><div class="fig" id="fig"></div><p class="why">${G.why}</p><button class="next" id="go" type="button">Try it ›</button></div>`;
    document.getElementById('back').onclick = menu;
    const pl = G.see && LAB.plates.find((p) => p.id === G.see.plate);
    if (pl) player(document.getElementById('fig'), pl.watch(), { from: G.see.from || 0, to: G.see.to === undefined ? undefined : G.see.to });
    else document.getElementById('fig').innerHTML = G.fig ? G.fig() : '';
    document.getElementById('go').onclick = ask;
    if (window.LAB_FAST) ask();
  };
  const finish = (ok) => {
    stopAll();
    if (ok) { gaps[g] = { ...r, state: 'closed', closed: Date.now(), due: need === 2 ? Date.now() + 20 * 3600e3 : undefined }; if (need === 1) delete gaps[g].due; gsave(); DUE.gap('g-' + g, G.name, need === 2 ? gaps[g].due : null); }
    app.innerHTML = top(`<span class="ptitle">${G.name}</span>`) + `<div class="card"><div class="score">${ok ? '✓' : '…'}</div><p class="why">${ok ? (need === 2 ? 'Gap closed. It comes back tomorrow for one quick check, to see it stuck.' : 'It stuck. Gap closed for good.') : 'Still open. Watch the scene once more, then try again later: it stays at the top of the menu.'}</p>${nextBtn('')}${ok ? '' : '<button class="next ghost" id="again" type="button">See it again</button>'}</div>`;
    document.getElementById('back').onclick = menu; NEXT.wire(start, menu);
    if (!ok) document.getElementById('again').onclick = () => { n = 0; streak = 0; see(); };
  };
  const ask = () => {
    if (streak >= need) return finish(true);
    if (n >= 8) return finish(false);
    stopAll(); n++; slipped = false;
    const D = G.drill();
    app.innerHTML = top(`<span class="ptitle">${G.name}</span>${pips()}`) + `<div class="card">${D.fig ? `<div class="fig">${hot(D.fig, D)}</div>` : ''}${other ? `<div class="trap"><b>Another way to see it.</b> ${G.alt}</div>` : ''}<div class="q">${D.q}</div>${ansHTML(D)}</div>`;
    document.getElementById('back').onclick = menu;
    ansBind(D, () => {
      if (slipped) return; slipped = true; streak = 0; other = true; r.miss = (r.miss || 0) + 1; r.state = 'open'; delete r.due; need = 2; gaps[g] = { ...r }; gsave();
      const p = app.querySelector('.pips'); if (p) p.outerHTML = pips();
      if (!app.querySelector('.card .trap')) app.querySelector('.card .q').insertAdjacentHTML('beforebegin', `<div class="trap"><b>Another way to see it.</b> ${G.alt}</div>`);
    }, () => {
      if (!slipped) streak++;
      const p = app.querySelector('.pips'); if (p) p.outerHTML = pips();
      if (window.LAB_FAST) return setTimeout(ask, 40);
      const btn = document.createElement('button'); btn.className = 'next'; btn.id = 'nq'; btn.type = 'button'; btn.textContent = streak >= need ? 'Done ›' : 'Next ›';
      btn.onclick = ask; document.querySelector('.card').appendChild(btn); btn.focus({ preventScroll: true });
    });
  };
  see();
}
/* ---- Mock paper (14 Dec 2026): a timed paper of whole exam problems from every lab of the course, fresh numbers,
   marked part by part. LAB.mock = {kinds: {full: {n, min, name}, quick: {...}}}. The paper (its seed, problems, clock
   and progress) lives in localStorage, so a reload or a closed tab picks it up where it was. Numbers come from a
   seeded Math.random, so the same paper can be printed with its answer key. Hand in (or the clock) gives the review:
   marks per problem and part, where it broke, the worked answers; each problem also goes into Due today. ---- */
const PK = LAB.key + ':paper', RK = LAB.key + ':results';
const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const seeded = (seed, fn) => { const R = Math.random; Math.random = rng(seed); try { return fn(); } finally { Math.random = R; } };
const mld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const mst = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
let tick = 0;
function newPaper(kind) {
  const K = LAB.mock.kinds[kind], seed = (Math.random() * 2 ** 31) | 0;
  const past = mld(RK, []), ago = (id) => { const k = past.findIndex((r) => (r.ids || []).includes(id)); return k < 0 ? 1e9 : k; }; // papers since this problem last came up
  const from = (pre, n) => shuf(LAB.exams.map((e) => e.id).filter((id) => id.startsWith(pre))).sort((a, b) => ago(b) - ago(a)).slice(0, n); // the ones not seen lately first. // K.pick = [[id prefix, how many], ...]: so many from each part of the course
  const ids = seeded(seed, () => (K.pick ? K.pick.flatMap(([pre, n]) => from(pre, n)) : from('', K.n)));
  ids.sort((a, b) => LAB.exams.findIndex((e) => e.id === a) - LAB.exams.findIndex((e) => e.id === b)); // in lecture order, like the real paper
  return { kind, seed, ids, min: K.min, t0: Date.now(), S: {} };
}
const probs = (Pp) => Pp.ids.map((id, k) => { const e = LAB.exams.find((x) => x.id === id); return e && { e, X: seeded(Pp.seed + 7919 * (k + 1), () => e.make(true)), k }; }).filter(Boolean);
const left = (Pp) => Pp.min * 60e3 - (Date.now() - Pp.t0);
/* marks so far: whole parts only (a part counts once all its steps are answered) */
const partsGot = (X, S) => X.parts.map((P) => { const last = X.steps.map((s) => s.part).lastIndexOf(P[0]); return [P[0], S && S.i > last ? Math.max(0, P[1] - (S.lost[P[0]] || 0)) : 0, P[1]]; });
const got = (X, S) => partsGot(X, S).reduce((a, p) => a + p[1], 0);
const clockHTML = (Pp) => `<span class="mclock${left(Pp) < 10 * 60e3 ? ' low' : ''}" aria-label="Time left">${mmss(left(Pp))}</span>`;
function startClock(Pp) {
  clearInterval(tick);
  tick = setInterval(() => {
    const L = left(Pp);
    app.querySelectorAll('.mclock').forEach((c) => { c.textContent = mmss(L); c.classList.toggle('low', L < 10 * 60e3); });
    if (L <= 0) { clearInterval(tick); handIn(Pp, true); }
  }, 1000);
}
function mockMenu() {
  stopAll(); clearInterval(tick);
  const Pp = mld(PK, null);
  if (Pp && !Pp.end) return paperView(Pp);
  const res = mld(RK, []), K = LAB.mock.kinds;
  const avg = (pre) => { const E = LAB.exams.filter((e) => e.id.startsWith(pre)); return E.reduce((a, e) => a + e.make(false).marks, 0) / (E.length || 1); };
  const marksOf = (v) => Math.round(v.pick ? v.pick.reduce((a, [pre, n]) => a + n * avg(pre), 0) : v.n * avg(''));
  app.innerHTML = `<h1>${LAB.title}</h1><p class="msub">Whole exam problems, fresh numbers every time, marked part by part.</p>${gapMenu()}<div class="mkinds">${Object.entries(K).map(([k, v]) => `<button type="button" class="mkind" data-m="${k}"><b>${v.name}</b><span>${v.n} problems · ~${marksOf(v)} marks · ${v.min} min</span><em>›</em></button>`).join('')}</div><button type="button" class="next ghost" id="pr">Print a paper with its answer key</button>${res.length ? `<h2 class="exh">Your papers</h2><div class="mres">${res.slice(0, 8).map((r) => `<${r.seed === undefined ? 'div class="mrow"' : `button type="button" class="mrow" data-at="${r.at}" aria-label="Open the review"`}><span>${new Date(r.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} · ${K[r.kind] ? K[r.kind].name : r.kind}${r.p ? ` · guessed ${r.p}%` : ''}${r.seed === undefined ? '' : ' ›'}</span><b>${r.got}/${r.of}</b><i style="--p:${Math.round((100 * r.got) / r.of)}%"></i></${r.seed === undefined ? 'div' : 'button'}>`).join('')}</div>` : ''}`;
  app.querySelectorAll('.mkind').forEach((b) => (b.onclick = () => guessFirst(b.dataset.m)));
  app.querySelectorAll('.mrow[data-at]').forEach((b) => (b.onclick = () => reopen(+b.dataset.at)));
  document.getElementById('pr').onclick = () => printPaper(newPaper('full'));
  app.querySelectorAll('.gaps button').forEach((b) => (b.onclick = () => start(b.dataset.k)));
  history.replaceState(null, '', location.pathname + location.search);
}
function paperView(Pp) {
  stopAll(); history.replaceState(null, '', '#paper');
  if (left(Pp) <= 0) return handIn(Pp, true);
  const PS = probs(Pp), of = PS.reduce((a, p) => a + p.X.marks, 0);
  app.innerHTML = `<div class="top"><button id="back" type="button">‹ Menu</button><span class="ptitle">${LAB.mock.kinds[Pp.kind].name} · ${of} marks</span>${clockHTML(Pp)}</div><div class="mpaper">${PS.map(({ e, X, k }) => { const S = Pp.S[e.id], dn = S && S.i >= X.steps.length; return `<button type="button" class="mq${dn ? ' dn' : S ? ' on' : ''}" data-k="${k}"><span class="pn">${String(k + 1).padStart(2, '0')}</span><span class="mt"><b>${e.title}</b><small>${X.parts.length} parts${S && !dn ? ' · ' + X.parts.filter((P) => S.i > X.steps.map((s) => s.part).lastIndexOf(P[0])).length + ' done' : ''}</small></span><span class="mk">${dn ? got(X, S) + '/' : ''}${X.marks}</span></button>`; }).join('')}</div><p class="hint">Any order, like the real paper. You can leave a problem and come back to it.</p><button type="button" class="next" id="hand">Hand in</button>`;
  document.getElementById('back').onclick = () => { clearInterval(tick); menuOnly(); };
  app.querySelectorAll('.mq').forEach((b) => (b.onclick = () => { const { e, X } = PS[+b.dataset.k]; const S = (Pp.S[e.id] = Pp.S[e.id] || { i: 0, lost: {}, lines: [], hit: [] }); if (S.i >= X.steps.length) return; mst(PK, Pp); exam(e, X, 'x', { S, back: () => paperView(Pp), end: () => { mst(PK, Pp); paperView(Pp); }, save: () => mst(PK, Pp), clock: () => clockHTML(Pp) }); }));
  document.getElementById('hand').onclick = () => { const b = document.getElementById('hand'); if (b.dataset.sure || window.LAB_FAST) return handIn(Pp, false); b.dataset.sure = 1; b.textContent = 'Tap again to hand in'; };
  startClock(Pp);
}
/* the menu without the paper (leaving keeps the paper and its clock running, as in an exam room) */
function menuOnly() { const Pp = mld(PK, null); stopAll(); app.innerHTML = ''; mockMenuIdle(Pp); }
function mockMenuIdle(Pp) {
  const K = LAB.mock.kinds[Pp.kind];
  app.innerHTML = `<h1>${LAB.title}</h1><div class="trap"><b>${K.name} running.</b> The clock keeps going: ${clockHTML(Pp)} left.</div><button type="button" class="next" id="res">Back to the paper</button><button type="button" class="next ghost" id="quit">Drop this paper</button>`;
  document.getElementById('res').onclick = () => paperView(Pp);
  document.getElementById('quit').onclick = () => { const b = document.getElementById('quit'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again: no marks are kept'; return; } mst(PK, null); mockMenu(); };
  startClock(Pp); history.replaceState(null, '', location.pathname + location.search);
}
function handIn(Pp, timeUp) {
  clearInterval(tick); stopAll();
  const PS = probs(Pp), of = PS.reduce((a, p) => a + p.X.marks, 0), tot = PS.reduce((a, p) => a + got(p.X, Pp.S[p.e.id]), 0);
  const used = Math.min(Pp.min * 60e3, (Pp.end || Date.now()) - Pp.t0), hit = new Set(PS.flatMap((p) => (Pp.S[p.e.id] || {}).hit || []).filter((g) => LAB.gaps[g]));
  if (!Pp.end) {
    Pp.end = Date.now(); mst(PK, null);
    const res = mld(RK, []), S = {}; for (const id in Pp.S) { const { i, lost, hit: h, sure } = Pp.S[id]; S[id] = { i, lost, hit: h, sure }; }
    Pp.why = {}; if (timeUp) lostParts(PS, Pp).forEach((l) => { if (l.un) Pp.why[l.key] = 'time'; }); // never reached, and the clock ran out
    res.unshift({ at: Pp.end, kind: Pp.kind, got: tot, of, ids: Pp.ids, p: Pp.p, seed: Pp.seed, min: Pp.min, t0: Pp.t0, S, up: !!timeUp, why: Pp.why });
    res.slice(5).forEach((r) => { delete r.seed; delete r.S; }); // the last five reviews can be opened again
    mst(RK, res.slice(0, 30));
    PS.forEach(({ e, X }) => { const S = Pp.S[e.id]; if (S) DUE.done('x-' + e.id, e.title + ' · Exam', got(X, S) >= 0.9 * X.marks); });
  }
  const pct = Math.round((100 * tot) / of);
  app.innerHTML = `<div class="top"><button id="back" type="button">‹ Menu</button><span class="ptitle">${LAB.mock.kinds[Pp.kind].name}</span></div><div class="card">${timeUp ? '<div class="trap"><b>Time.</b> The paper was handed in when the clock ran out.</div>' : ''}<div class="score">${tot}/${of}</div><p class="msub">${pct}% · ${mmss(used)} used of ${Pp.min} min</p>${guessHTML(Pp, pct)}<div id="why"></div><div class="mrev">${PS.map(({ e, X, k }) => { const S = Pp.S[e.id]; const ln = X.steps.filter((s) => s.line); let h = '', lp = ''; for (const s of ln) { if (s.part !== lp) { h += `<h4>(${s.part})</h4>`; lp = s.part; } h += `<p>${s.line}</p>`; } return `<details class="mr"><summary><span class="pn">${String(k + 1).padStart(2, '0')}</span><span class="mt"><b>${e.title}</b><span class="mparts">${partsGot(X, S).map(([l, g2, m]) => `<i class="${g2 === m ? 'ok' : g2 ? 'pp' : 'no'}">(${l}) ${g2}/${m}</i>`).join('')}</span></span><span class="mk">${got(X, S)}/${X.marks}</span></summary><div class="ptext">${X.text}</div>${X.fig(X.steps[0].state)}<div class="sheet">${h}</div>${X.trap ? `<div class="trap"><b>The trap.</b> ${X.trap}</div>` : ''}<button type="button" class="next ghost" data-x="${e.id}">Try this one again, new numbers</button></details>`; }).join('')}</div>${broke(hit)}<button type="button" class="next" id="again">New paper</button><button type="button" class="next ghost" id="pr">Print this paper with its answer key</button></div>`;
  document.getElementById('back').onclick = mockMenu;
  document.getElementById('again').onclick = () => guessFirst(Pp.kind);
  document.getElementById('pr').onclick = () => printPaper(Pp);
  whyWire(Pp, PS, { tot, of, pct, used });
  app.querySelectorAll('.mr button[data-x]').forEach((b) => (b.onclick = () => start('x-' + b.dataset.x, true)));
  wireBroke(); history.replaceState(null, '', location.pathname + location.search);
}
/* ---- Exam habits around a mock (2 Jan 2027): guess your mark before the clock starts, say how sure you are as a problem
   opens (optional, one tap, never in the way), and after it give every lost mark a cause. All of it stays in this
   device's results ('<lab>:results'): p = guessed %, S[id].sure, why = { '<id>/<part>': cause }. Nothing is counted. ---- */
const WHY = { concept: ['Concept', 'Read that idea again, then write it on a blank page from memory.'], setup: ['Set-up', 'Practise first lines only: what is given, what is asked, which method.'], algebra: ['Algebra', 'Write one step per line, and put the answer back in to check it.'], misread: ['Misread', 'Underline what is asked before you start. Read it again before you hand in.'], time: ['Time', 'Easy marks first. Over time on one? Leave a gap and move on.'] };
const SURE = ['Sure', 'Think so', 'Guessing'];
const plain = (t) => String(t).replace(/<[^>]*>/g, '').replace(/\$/g, '');
function guessFirst(kind) {
  const go = (p) => { const P2 = newPaper(kind); if (p) P2.p = p; mst(PK, P2); paperView(P2); };
  if (window.LAB_FAST) return go();
  const K = LAB.mock.kinds[kind];
  stopAll(); clearInterval(tick);
  app.innerHTML = `<div class="top"><button id="back" type="button">‹ Menu</button><span class="ptitle">${K.name} · ${K.min} min</span></div><div class="card"><div class="q">What mark will you get?</div><p class="msub">Your tap starts the clock.</p><div class="mguess">${[40, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100].map((n) => `<button type="button" data-p="${n}">${n}%</button>`).join('')}</div><button type="button" class="next ghost" id="nog">Start without a guess</button></div>`;
  document.getElementById('back').onclick = mockMenu;
  app.querySelectorAll('.mguess button').forEach((b) => (b.onclick = () => go(+b.dataset.p)));
  document.getElementById('nog').onclick = () => go();
}
const sureHTML = (S) => `<div class="msure" role="group" aria-label="How sure are you?"><span>How sure are you?</span>${SURE.map((l, k) => `<button type="button" data-s="${k}" aria-pressed="${S.sure === k}">${l}</button>`).join('')}</div>`;
function sureWire(S, save) { app.querySelectorAll('.msure button').forEach((b) => (b.onclick = () => { S.sure = +b.dataset.s; save(); app.querySelectorAll('.msure button').forEach((c) => c.setAttribute('aria-pressed', c === b)); })); }
/* every part that lost marks; un = never finished */
const lostParts = (PS, Pp) => PS.flatMap(({ e, X, k }) => { const S = Pp.S[e.id]; return partsGot(X, S).filter(([, g, m]) => g < m).map(([l, g, m]) => ({ key: e.id + '/' + l, k, l, n: m - g, title: e.title, un: !(S && S.i > X.steps.map((s) => s.part).lastIndexOf(l)) })); });
function guessHTML(Pp, pct) {
  const d = pct - Pp.p;
  return Pp.p ? `<p class="mgot">You guessed ${Pp.p}%. ${Math.abs(d) <= 3 ? 'Close: you know where you stand.' : d < 0 ? `${-d} too high.` : `${d} too low.`}</p>` : '';
}
function reopen(at) { const r = mld(RK, []).find((x) => x.at === at); if (r && r.S) handIn({ ...r, end: r.at }, r.up); }
function whyWire(Pp, PS, { tot, of, pct, used }) {
  const el = document.getElementById('why'), L = lostParts(PS, Pp), why = Pp.why || {};
  const sums = () => Object.keys(WHY).map((w) => [w, L.filter((l) => why[l.key] === w).reduce((a, l) => a + l.n, 0)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const sureLost = PS.filter(({ e, X }) => (Pp.S[e.id] || {}).sure === 0 && got(X, Pp.S[e.id]) < 0.9 * X.marks);
  const text = () => `${document.title.split(' · ').slice(1, 2).join('')} mock, ${LAB.mock.kinds[Pp.kind].name.toLowerCase()}, ${new Date(Pp.end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}. ${Pp.p ? `Guessed ${Pp.p}%, got` : 'Got'} ${pct}% (${tot}/${of}) in ${mmss(used)} of ${Pp.min} min.${L.length ? '\nLost: ' + (sums().map(([w, n]) => `${WHY[w][0].toLowerCase()} ${n}`).join(', ') || 'no causes yet') + '\n' + L.map((l) => `Q${l.k + 1}(${l.l}) ${plain(l.title)}: -${l.n}, ${why[l.key] ? WHY[why[l.key]][0].toLowerCase() : 'no cause yet'}`).join('\n') : ''}`;
  const sum = () => { const s = sums(), n = L.filter((l) => !why[l.key]).length, most = s[0]; return s.length ? `<div class="wsum">${s.map(([w, m]) => `<div><span>${WHY[w][0]}</span><i style="--p:${Math.round((100 * m) / most[1])}%"></i><b>${m}</b></div>`).join('')}</div>${n ? '' : `<div class="trap"><b>Most marks: ${WHY[most[0]][0].toLowerCase()}.</b> ${WHY[most[0]][1]}</div>`}` : ''; };
  el.innerHTML = `${sureLost.length ? `<div class="trap"><b>Sure, but lost marks.</b> ${sureLost.map(({ e, k }) => `${k + 1}. ${e.title}`).join(', ')}</div>` : ''}${L.length ? `<h2 class="exh">Why did each mark go?</h2><div class="wrows">${L.map((l, n) => `<div class="wrow"><a href="#" data-q="${l.k}"><b>${l.k + 1}(${l.l})</b> ${l.title}<em>−${l.n}</em></a><div role="group" aria-label="Cause">${Object.keys(WHY).map((w) => `<button type="button" data-n="${n}" data-w="${w}" aria-pressed="${why[l.key] === w}">${WHY[w][0]}</button>`).join('')}</div></div>`).join('')}</div><div id="wsum">${sum()}</div>` : ''}<button type="button" class="next ghost" id="wcopy">Copy my result</button>`;
  el.querySelectorAll('.wrow button').forEach((b) => (b.onclick = () => {
    const key = L[+b.dataset.n].key; if (why[key] === b.dataset.w) delete why[key]; else why[key] = b.dataset.w;
    const res = mld(RK, []), r = res.find((x) => x.at === Pp.end); if (r) { r.why = why; mst(RK, res); }
    b.parentNode.querySelectorAll('button').forEach((c) => c.setAttribute('aria-pressed', why[key] === c.dataset.w)); document.getElementById('wsum').innerHTML = sum();
  }));
  el.querySelectorAll('.wrow a').forEach((a) => (a.onclick = (ev) => { ev.preventDefault(); const d = app.querySelectorAll('.mrev .mr')[+a.dataset.q]; d.open = true; d.scrollIntoView({ block: 'start' }); }));
  const c = document.getElementById('wcopy');
  c.onclick = async () => { try { await navigator.clipboard.writeText(text()); c.textContent = 'Copied'; } catch (e) { const t = document.createElement('textarea'); t.className = 'wtext'; t.readOnly = true; t.value = text(); c.replaceWith(t); t.select(); } };
}
/* print: the paper as it would be handed out, then the answer key on a new page */
function printPaper(Pp) {
  const PS = probs(Pp), of = PS.reduce((a, p) => a + p.X.marks, 0);
  let el = document.getElementById('mprint'); if (!el) { el = document.createElement('div'); el.id = 'mprint'; document.body.appendChild(el); }
  const key = PS.map(({ e, X, k }) => { let h = '', lp = ''; for (const s of X.steps.filter((s) => s.line)) { if (s.part !== lp) { h += `<h4>${k + 1}(${s.part})</h4>`; lp = s.part; } h += `<p>${s.line}</p>`; } return `<section><h3>${k + 1}. ${e.title}</h3>${h}</section>`; }).join('');
  el.innerHTML = `<header><b>${document.title.replace(/\s*·.*$/, '')}</b><span>${LAB.mock.kinds[Pp.kind].name} · ${of} marks · ${Pp.min} minutes</span></header>${PS.map(({ e, X, k }) => `<section class="pq"><h3>Question ${k + 1} <span>[${X.marks} marks]</span></h3><p>${X.text}</p>${X.fig(X.steps[0].state)}<ol>${X.parts.map((P) => `<li><b>(${P[0]})</b> ${P[2]} <span>[${P[1]}]</span></li>`).join('')}</ol></section>`).join('')}<div class="pkey"><header><b>Answer key</b><span>${LAB.mock.kinds[Pp.kind].name}</span></header>${key}</div>`;
  if (window.renderMathInElement) try { renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) {}
  if (!window.LAB_FAST) setTimeout(() => window.print(), 60);
}
/* Spot the slip only where the exam has a known slip to plant */
LAB.acts = LAB.acts.filter(([k]) => { const e = /^[sm]-/.test(k) && LAB.exams.find((x) => k.slice(2) === x.id); return !e || (k[0] === 's' ? slipOf(e.make(false)) : LAB.sheet.length); });
window.LAB_RUN = { start, menu };
const h = location.hash.slice(1);
if (!LAB.mock && (h === 'next' || h === 'again')) start(NEXT.open(h, IDS, done)); else if (h) start(h); else menu();
}
