/* Countdown planner (Dec 2026): each course's final date becomes a few study tasks a day (3 by default), dealt out so
   the course whose final is nearest, with the most left to do, gets the most slots. Everything stays on the device
   (localStorage 'stoa:plan'); nothing is sent anywhere.
   - window.VPLAN.mini(el, base): the "Today" block on the home page (base = path from the page to the site root, '' there).
   - window.VPLAN.page(root, base): the whole planner on plan/ (dates, today, the days to come).
   - window.VPLAN.mine(el, base): "Which courses are you taking?" on the home page, asked once; the answer is the
     planner's own "not taking it" marks, so Today, the plan and the home list all follow it.
   - window.VPLAN.start(el, base): on a course hub, the one button for the next topic there, and "Send to a classmate".
   A task ticks itself when its lab records a finished activity today (the site's 'stoa:due' store, or the PHYS-150
   mock's results); it can always be ticked by hand. Today's tasks are fixed once dealt, so ticking one off never
   pulls a new one in; whatever is left over rolls into the next days. Add ?today=YYYY-MM-DD to try another day. */
(() => {
  const K = 'stoa:plan', DAY = 864e5;
  /* ---- EXAM DATES: the one place to change them. A date with sure: false is never counted down to or planned around;
     it shows as "not confirmed" beside the old date. When the university confirms one, put the date and time in and set
     sure: true; when all are, set note to ''. A date the student sets on their own device always wins. ---- */
  const DATES = {
    note: 'Exam dates are <b>not confirmed</b>. Students expect the first finals from the week of Monday 18 January, but that is not an official announcement. Check with the university.',
    finals: {
      'ece-100': { date: '2027-01-13', time: '08:30', sure: false },
      'phys-150': { date: '2027-01-14', time: '18:30', sure: false } },
    due: [{ c: 'comp-113', what: 'Project due', date: '2027-01-15', time: '23:59', sure: false }] };
  /* ---- THE RUN-UP: one step a day until the first finals, for any student (2 Jan 2027). [date, title, what to do, course
     (left out if the student isn't taking it), link from the site root]. Past its last day the whole block goes away. ---- */
  const RUN = [
    ['2027-01-03', 'MATH-101 mock', 'Full paper, timed. Guess your mark first.', 'math-101', 'math-101/labs/mock-lab.html'],
    ['2027-01-04', 'COMP-113, timed', 'Two hours of code on paper. Trace it before you run it.', 'comp-113', 'comp-113/'],
    ['2027-01-05', 'MATH-195, timed', 'Two hours of homework problems, no notes.', 'math-195', 'math-195/'],
    ['2027-01-06', 'ECE-100 mock', 'Full paper, timed. Guess your mark first.', 'ece-100', 'ece-100/labs/mock-lab.html'],
    ['2027-01-07', 'PHYS-150 mock', 'Full paper, timed. Guess your mark first.', 'phys-150', 'phys-150/labs/mock-lab.html'],
    ['2027-01-08', 'Rank your courses', 'By marks lost. The worst one goes first.'],
    ['2027-01-09', 'Worst course, day 1', 'The topics that cost you most.'],
    ['2027-01-10', 'Worst course, day 2', 'Mixed problems, no notes.'],
    ['2027-01-11', 'Second worst, day 1', 'The topics that cost you most.'],
    ['2027-01-12', 'Second worst, day 2', 'Mixed problems, no notes.'],
    ['2027-01-13', 'Third, day 1', 'The topics that cost you most.'],
    ['2027-01-14', 'Third, day 2', 'Last day for new theory.'],
    ['2027-01-15', 'Spare day', 'Catch up on anything you missed.'],
    ['2027-01-16', 'Your mistakes again', 'Every problem you lost marks on, on blank paper.'],
    ['2027-01-17', 'Light day', 'One page per course from memory, then sleep.']];
  /* ---- the courses: final date (from DATES; none = not out yet, the student sets it), the hub, and the
     tasks in study order: [id, title, what to do, link from the site root, how it ticks itself] ---- */
  const C = [
    { c: 'ece-100', name: 'Circuits', hub: 'ece-100/', review: 'Mock final, new paper', rhref: 'ece-100/labs/mock-lab.html', t: [
      ['hodos-dc', 'Nodal and mesh', 'Hodos, Q1 to Q4', 'ece-100/hodos/#q1/solve', null],
      ['hodos-th', 'Thévenin, dependent sources', 'Hodos, Q5 and Q6', 'ece-100/hodos/#q5', null],
      ['rl-rise', 'RL: the current rises', 'Watch, predict, your turn', 'ece-100/#rl-w0', 'ece-100/labs/rl-lab.html#rise'],
      ['rl-decay', 'RL: the switch opens', 'Watch, predict, your turn', 'ece-100/#rl-w1', 'ece-100/labs/rl-lab.html#decay'],
      ['rl-tau', 'What τ does', 'Watch, predict, your turn', 'ece-100/#rl-w2', 'ece-100/labs/rl-lab.html#tau'],
      ['rl-twice', 'Two switchings', 'Watch, predict, your turn', 'ece-100/#rl-w3', 'ece-100/labs/rl-lab.html#twice'],
      ['rl-p2', 'Exam problem P2', 'Whole problem, marks per part', 'ece-100/#rl-w4', 'ece-100/labs/rl-lab.html#x-p2'],
      ['hodos-first', 'First-order circuits', 'Hodos, switch to switch', 'ece-100/hodos/#rc-step/solve', null],
      ['rlc-cases', 'RLC: three ways to settle', 'Watch, predict, your turn', 'ece-100/#rlc-w0', 'ece-100/labs/rlc-lab.html#cases'],
      ['rlc-start', 'RLC: the first instant', 'Watch, predict, your turn', 'ece-100/#rlc-w1', 'ece-100/labs/rlc-lab.html#start'],
      ['rlc-scope', 'RLC: read the scope', 'Watch, predict, your turn', 'ece-100/#rlc-w2', 'ece-100/labs/rlc-lab.html#scope'],
      ['rlc-step', 'RLC: step response', 'Watch, predict, your turn', 'ece-100/#rlc-w3', 'ece-100/labs/rlc-lab.html#step'],
      ['rlc-p2', 'RLC exam problem', 'Whole problem, marks per part', 'ece-100/#rlc-w4', 'ece-100/labs/rlc-lab.html#x-p2'],
      ['mq1', 'Mock final, quick', '3 problems, 50 min', 'ece-100/labs/mock-lab.html', ['ece100mock', 'quick'], 'once'],
      ['sim', 'Build a circuit', 'In the simulator', 'ece-100/sim/', null, 'once'],
      ['mf1', 'Mock final, full', '7 problems, 120 min', 'ece-100/labs/mock-lab.html', ['ece100mock', 'full'], 'once'],
      ['mf2', 'Mock final, full again', 'A fresh paper, after the second pass', 'ece-100/labs/mock-lab.html', ['ece100mock', 'full'], 'end']] },
    { c: 'phys-150', name: 'Mechanics', hub: 'phys-150/', review: 'Mock final, new paper', rhref: 'phys-150/labs/mock-lab.html', t: [
      ['vec', 'Vectors', 'Watch, predict, your turn', 'phys-150/#vec', 'phys-150/labs/vectors-lab.html#'],
      ['line', 'Straight line', 'Watch, predict, your turn', 'phys-150/#line', 'phys-150/labs/line-lab.html#'],
      ['proj', 'Projectiles', 'Watch, predict, your turn', 'phys-150/#proj', 'phys-150/labs/projectile-lab.html#'],
      ['newton', "Newton's laws", 'Watch, predict, your turn', 'phys-150/#newton', 'phys-150/labs/newton-lab.html#'],
      ['mq1', 'Mock final, quick', '3 problems, 55 min', 'phys-150/labs/mock-lab.html', ['p150mock', 'quick'], 'once'],
      ['apply', 'Applying Newton', 'Watch, predict, your turn', 'phys-150/#apply', 'phys-150/labs/apply-lab.html#'],
      ['work', 'Work and kinetic energy', 'Watch, predict, your turn', 'phys-150/#work', 'phys-150/labs/work-lab.html#'],
      ['energy', 'Energy conservation', 'Watch, predict, your turn', 'phys-150/#energy', 'phys-150/labs/energy-lab.html#'],
      ['mom', 'Momentum', 'Watch, predict, your turn', 'phys-150/#mom', 'phys-150/labs/momentum-lab.html#'],
      ['mf1', 'Mock final, full', '6 problems, 120 min', 'phys-150/labs/mock-lab.html', ['p150mock', 'full'], 'once'],
      ['mf2', 'Mock final, full again', 'A fresh paper, after the second pass', 'phys-150/labs/mock-lab.html', ['p150mock', 'full'], 'end']] },
    { c: 'math-101', name: 'Discrete maths', hub: 'math-101/', review: 'Mock final, new paper', rhref: 'math-101/labs/mock-lab.html', t: [
      ['sets', 'Sets and Venn', 'Q1 to Q3', 'math-101/#y1', 'math-101/labs/exam1-lab.html#x-q'],
      ['rel', 'Relations', 'Classify, closures, Hasse', 'math-101/#y5', 'math-101/labs/exam1-lab.html#x-q'],
      ['fn', 'Functions and pigeonhole', 'Q8, Q9, k|B| + 1', 'math-101/#y8', 'math-101/labs/exam1-lab.html#x-'],
      ['logic', 'Truth tables', 'Tautology, equivalence', 'math-101/#q1', 'math-101/labs/exam-lab.html#x-q1'],
      ['ind', 'Induction', 'Sums and divisibility', 'math-101/#q2', 'math-101/labs/exam-lab.html#x-q2'],
      ['proof', 'Direct proof, contradiction', 'In the notes’ phrasing', 'math-101/labs/direct-contradiction-lab.html#next', null],
      ['euclid', 'Euclid + s, t', 'New numbers every time', 'math-101/#q3', 'math-101/labs/exam-lab.html#x-q3'],
      ['euler', 'Kₙ, Euler, Dirac, faces', 'Handshake and 3f ≤ 2e', 'math-101/#q5', 'math-101/labs/exam-lab.html#x-q'],
      ['dijk', 'Dijkstra', 'Box = order | label', 'math-101/#q6', 'math-101/labs/exam-lab.html#x-q6'],
      ['krus', 'Kruskal', 'Plus the interval for x', 'math-101/#q7', 'math-101/labs/exam-lab.html#x-q7'],
      ['iso', 'Matrices, isomorphism, trees', 'Graphs, part 3', 'math-101/labs/graphs3-lab.html#next', null],
      ['mq1', 'Mock final, quick', '3 problems, 45 min', 'math-101/labs/mock-lab.html', ['math101mock', 'quick'], 'once'],
      ['stats', 'Statistics', 'Lists, tables, classes', 'math-101/#s1', 'math-101/labs/stats-lab.html#x-s'],
      ['limg', 'Limits from a graph', 'One-sided, continuity', 'math-101/#g1', 'math-101/labs/graph-lab.html#x-g'],
      ['mf1', 'Mock final, full', '8 problems, 120 min', 'math-101/labs/mock-lab.html', ['math101mock', 'full'], 'once'],
      ['mf2', 'Mock final, full again', 'A fresh paper, after the second pass', 'math-101/labs/mock-lab.html', ['math101mock', 'full'], 'end']] },
    { c: 'comp-113', name: 'C++', hub: 'comp-113/', review: 'Write it in the playground', rhref: 'comp-113/playground/', t: [
      ['loop', 'Loops', 'What prints, find the bug', 'comp-113/#loop', 'comp-113/labs/loops-lab.html#'],
      ['fn', 'Functions', 'Value, reference, globals', 'comp-113/#fn', 'comp-113/labs/functions-lab.html#'],
      ['ar1', '1D arrays', 'Min, max, totals', 'comp-113/#ar1', 'comp-113/labs/arrays1d-lab.html#'],
      ['arr', '2D arrays', 'Rows, columns, diagonals', 'comp-113/#arr', 'comp-113/labs/arrays2d-lab.html#'],
      ['str', 'C-strings', 'Boxes to the \\0', 'comp-113/#str-w0', null],
      ['ptr', 'Pointers', '*p + 1, swap, new and delete', 'comp-113/#ptr-w0', null],
      ['st', 'Structures', 'Dot or arrow', 'comp-113/#st', 'comp-113/labs/structs-lab.html#'],
      ['rec', 'Recursion', 'The stack down and back up', 'comp-113/#rec', 'comp-113/labs/recursion-lab.html#'],
      ['play', 'Write a whole program', 'In the playground', 'comp-113/playground/', null, 'end']] },
    { c: 'math-195', name: 'Calculus I', hub: 'math-195/', review: 'HW problems, new numbers', rhref: 'math-195/', t: [
      ['lim', 'Limits', '0/0, one side, infinity', 'math-195/#lim', 'math-195/labs/limits-lab.html#'],
      ['hw1', 'HW1 limits', 'Five limits, typed', 'math-195/#lim-w5', 'math-195/labs/limits-lab.html#x-hw1'],
      ['cont', 'Continuity', 'Pieces, find k, breaks', 'math-195/#cont', 'math-195/labs/continuity-lab.html#'],
      ['der', 'The derivative', 'Secant, rules, slope', 'math-195/#der', 'math-195/labs/derivative-lab.html#'],
      ['hw2', 'HW2 derivatives', 'Ex 1 and Ex 7', 'math-195/#der-w4', 'math-195/labs/derivative-lab.html#x-hw2'],
      ['riem', 'Riemann sums', 'Rectangles to area', 'math-195/riemann/', null, 'once']] }];
  /* a task opens a question, not a lab's menu (2 Jan 2027): a whole lab opens on the first activity not done yet (#next),
     a plate on Predict; the second pass opens Your turn, from memory (#again, -t). src/labs/next.js answers #next and
     #again. MATH-101's links and the exam problems already open one question each, so they stay. */
  const ask = (co, t, again) => {
    const [page, act] = typeof t[4] === 'string' ? t[4].split('#') : []; if (!page || co.c === 'math-101' || /^x-/.test(act)) return t[3];
    return page + '#' + (!act ? (again ? 'again' : 'next') : act + (again ? '-t' : '-p'));
  };
  /* two passes: learn every topic, then come back to it from memory (spacing); mocks and one-offs once; 'end' items last */
  C.forEach((co) => {
    const one = co.t.filter((t) => t[5] !== 'end'), two = one.filter((t) => !t[5]).map((t) => [t[0] + '2', t[1] + ', again', /exam|hw|q\d/i.test(t[0] + t[1]) ? 'Again, new numbers' : 'Again, from memory: your turn first', ask(co, t, 1), t[4], 'again']);
    one.forEach((t) => { t[3] = ask(co, t); });
    co.t = one.concat(two, co.t.filter((t) => t[5] === 'end'));
  });
  C.forEach((co) => { const f = DATES.finals[co.c]; co.date = f && f.sure ? f.date : null; co.time = f && f.sure ? f.time : ''; co.old = f && !f.sure ? f.date : null; });
  const CODE = (c) => c.toUpperCase();
  /* ---- dates: plain 'YYYY-MM-DD' local days, counted in whole days ---- */
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const num = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };
  const fromNum = (n) => { const d = new Date(n * DAY); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
  const q = /[?&]today=(\d{4}-\d\d-\d\d)/.exec(location.search);
  const TODAY = q ? q[1] : iso(new Date());
  const T0 = num(TODAY);
  const startOfToday = () => { const [y, m, d] = TODAY.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const nice = (s, wd = true) => { const d = new Date(num(s) * DAY); return (wd ? WD[d.getUTCDay()] + ' ' : '') + d.getUTCDate() + ' ' + MO[d.getUTCMonth()]; };
  /* ---- the store ---- */
  const load = () => { let s = {}; try { s = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) {} return { d: {}, off: {}, done: {}, n: 3, ...s }; };
  const save = (s) => { try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {} };
  const dateOf = (S, co) => S.d[co.c] || co.date;
  const active = (S) => C.filter((co) => !S.off[co.c] && dateOf(S, co) && num(dateOf(S, co)) >= T0);
  const fullId = (co, t) => co.c + ':' + t[0];
  /* ---- a task ticks itself when its lab says so ---- */
  let dueStore = null;
  const auto = (m) => {
    if (!m) return false;
    const since = startOfToday();
    if (Array.isArray(m)) { try { return JSON.parse(localStorage.getItem(m[0] + ':results') || '[]').some((r) => r.at >= since && r.kind === m[1]); } catch (e) { return false; } }
    if (!dueStore) { try { dueStore = JSON.parse(localStorage.getItem('stoa:due') || '{}'); } catch (e) { dueStore = {}; } }
    return Object.entries(dueStore).some(([k, r]) => k.includes(m) && r.last >= since);
  };
  /* ---- the deal: day by day, slot by slot, to the course with the most work per day left ---- */
  const sig = (S) => JSON.stringify([S.n, active(S).map((co) => co.c + dateOf(S, co))]);
  function plan(S) {
    const A = active(S); if (!A.length) return [];
    const isDone = (id) => !!S.done[id];
    const fixed = S.day && S.day.date === TODAY && S.day.sig === sig(S) ? S.day.ids : null;
    const left = {}; A.forEach((co) => (left[co.c] = co.t.filter((t) => !isDone(fullId(co, t)) && !(fixed || []).includes(fullId(co, t)))));
    const last = Math.max(...A.map((co) => num(dateOf(S, co))));
    const days = [];
    for (let d = T0; d <= last; d++) {
      const ds = fromNum(d), finals = A.filter((co) => num(dateOf(S, co)) === d), open = A.filter((co) => num(dateOf(S, co)) > d);
      const day = { date: ds, finals, tasks: [] };
      if (d === T0 && fixed) { day.tasks = fixed.map(task).filter(Boolean); keep(S, day.tasks); days.push(day); continue; }
      const got = {};
      for (let s = 0, n = finals.length ? Math.max(1, S.n - 1) : S.n; s < n && open.length; s++) {
        let best = null, bp = -1;
        for (const co of open) {
          const dl = num(dateOf(S, co)) - d, n = left[co.c].length, g = got[co.c] || 0;
          let p = n ? n / dl : (dl <= 3 ? 0.9 : 0.25) / (1 + g * 2); // nothing new left: review, more as the final nears
          if (dl === 1 && !g) p = 99; // the night before: that course first
          p /= 1 + g; if (p > bp || (p === bp && dl < num(dateOf(S, best)) - d)) { bp = p; best = co; }
        }
        got[best.c] = (got[best.c] || 0) + 1;
        const dl = num(dateOf(S, best)) - d;
        if (dl === 1 && got[best.c] === 1) day.tasks.push(rev(best, 'night', ds));
        else if (left[best.c].length) day.tasks.push(task(fullId(best, left[best.c].shift())));
        else day.tasks.push(rev(best, 'r' + got[best.c], ds));
      }
      if (d === T0) { S.day = { date: TODAY, sig: sig(S), ids: day.tasks.map((t) => t.id) }; keep(S, day.tasks); save(S); }
      days.push(day);
    }
    return days;
  }
  /* a task its lab ticked today stays ticked tomorrow too */
  function keep(S, ts) { let ch = 0; ts.forEach((t) => { if (!S.done[t.id] && auto(t.m)) { S.done[t.id] = TODAY; ch = 1; } }); if (ch) save(S); }
  function task(id) {
    if (id.includes('~')) { const [c, k, ds] = id.split('~'); const co = C.find((x) => x.c === c); return co ? rev(co, k, ds) : null; }
    const [c, k] = id.split(':'), co = C.find((x) => x.c === c), t = co && co.t.find((x) => x[0] === k);
    return t ? { id, co, title: t[1], sub: t[2], href: t[3], m: t[4] } : null;
  }
  function rev(co, k, ds) {
    const id = [co.c, k, ds].join('~');
    if (k === 'night') return { id, co, title: 'Night before', sub: 'Gaps and Due today only, then sleep', href: co.hub, m: null, rev: 1 };
    const g = +k.slice(1), even = num(ds) % 2 === 0;
    if (g === 1 || g === 2) return (g === 1) === even ? { id, co, title: 'Review: Due today', sub: 'What the labs scheduled for ' + CODE(co.c), href: co.hub, m: null, rev: 1 }
      : { id, co, title: co.review, sub: 'Review', href: co.rhref, m: null, rev: 1 };
    const L = co.t.filter((t) => !t[5]), t = L[(num(ds) * 3 + g) % L.length]; // a third look at one topic, a different one each day
    return { id, co, title: t[1] + ', once more', sub: 'Your turn only, no watching', href: ask(co, t, 1), m: null, rev: 1 };
  }
  const isDone = (S, t) => !!S.done[t.id] || (t.co && auto(t.m));
  const tick = (S, id, on) => { if (on) S.done[id] = TODAY; else delete S.done[id]; save(S); };
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const daysTo = (S, co) => num(dateOf(S, co)) - T0;
  const CSS = `.vp-t{display:grid;grid-template-columns:44px minmax(0,1fr) 28px;gap:12px;align-items:center;border-bottom:1px solid #E3E3E3;min-height:64px}
.vp-t .ck{width:44px;height:44px;border:0;background:none;padding:0;cursor:pointer;display:grid;place-items:center}
.vp-t .ck span{width:26px;height:26px;border:2px solid #111;border-radius:50%;display:grid;place-items:center;transition:background .2s,border-color .2s}
.vp-t .ck span::after{content:"";width:7px;height:12px;border:solid #fff;border-width:0 3px 3px 0;transform:rotate(45deg) translate(-1px,-1px);opacity:0}
.vp-t.on .ck span{background:#1F4FE0;border-color:#1F4FE0}.vp-t.on .ck span::after{opacity:1}
.vp-t a{color:#111;text-decoration:none;padding:10px 0;display:block}.vp-t b{display:block;font:800 17px/1.25 Inter,system-ui,sans-serif;letter-spacing:-.01em}
.vp-t small{display:block;color:#777;font:600 13px/1.3 Inter,system-ui,sans-serif;margin-top:2px}.vp-t small i{font-style:normal;color:#1F4FE0;font-weight:800;margin-right:6px}
.vp-t.on b{color:#777;text-decoration:line-through;text-decoration-thickness:2px}.vp-t .ar{font:800 20px Inter,sans-serif;color:#1F4FE0;text-decoration:none}
.vp-t a:hover b{color:#1F4FE0}.vp-t .ck:focus-visible,.vp-t a:focus-visible{outline:3px solid #1F4FE0;outline-offset:2px}
@media(prefers-reduced-motion:no-preference){.vp-t.pop .ck span{animation:vpp .35s cubic-bezier(.3,1.6,.5,1)}}@keyframes vpp{50%{transform:scale(1.25)}}`;
  const row = (S, t, base) => {
    const on = isDone(S, t);
    return `<div class="vp-t${on ? ' on' : ''}" data-id="${t.id}"><button class="ck" type="button" aria-pressed="${on}" aria-label="Done: ${esc(t.title)}"><span></span></button><a href="${base + t.href}"><b>${esc(t.title)}</b><small><i>${CODE(t.co.c)}</i>${esc(t.sub)}</small></a><a class="ar" href="${base + t.href}" aria-hidden="true" tabindex="-1">→</a></div>`;
  };
  const wire = (S, el, after) => el.querySelectorAll('.vp-t .ck').forEach((b) => (b.onclick = () => {
    const r = b.closest('.vp-t'), on = r.classList.toggle('on'); b.setAttribute('aria-pressed', on); r.classList.add('pop');
    tick(S, r.dataset.id, on); if (after) after();
  }));
  const style = () => { if (!document.getElementById('vp-css')) { const s = document.createElement('style'); s.id = 'vp-css'; s.textContent = CSS; document.head.appendChild(s); } };

  /* ---- the run-up: the days still worth showing, for the courses this student takes ---- */
  const runUp = (S) => (TODAY > RUN[RUN.length - 1][0] ? [] : RUN.filter((r) => !r[3] || !S.off[r[3]]));
  const runRow = (r, base) => { const in1 = `<span class="rd">${nice(r[0])}</span><span><b>${r[1]}</b><small>${r[2]}</small></span>`, c = `rr${r[0] < TODAY ? ' past' : r[0] === TODAY ? ' now' : ''}`; return r[4] ? `<a class="${c}" href="${base + r[4]}">${in1}<em aria-hidden="true">→</em></a>` : `<div class="${c}">${in1}</div>`; };
  const RCSS = `.rr{display:grid;grid-template-columns:84px minmax(0,1fr) 24px;gap:12px;align-items:center;min-height:60px;padding:9px 0;border-bottom:1px solid #E3E3E3;color:#111;text-decoration:none}.rr .rd{font:800 14px Inter,system-ui,sans-serif;color:#777}.rr b{display:block;font:800 17px/1.25 Inter,system-ui,sans-serif;letter-spacing:-.01em}.rr small{display:block;font:600 13px/1.35 Inter,system-ui,sans-serif;color:#777;margin-top:2px}.rr em{font:800 20px Inter,sans-serif;font-style:normal;color:#1F4FE0}a.rr:hover b{color:#1F4FE0}a.rr:focus-visible{outline:3px solid #1F4FE0;outline-offset:2px}.rr.past{opacity:.45}.rr.now .rd{color:#1F4FE0}`;

  /* ---- the home page: today's tasks and the nearest final ---- */
  function mini(el, base = '') {
    style(); const S0 = load(); if (!picked(S0)) { el.hidden = true; return; } // a new visitor is asked for their courses first
    const S = S0, days = plan(S), A = active(S);
    const next = A.slice().sort((a, b) => daysTo(S, a) - daysTo(S, b))[0];
    const today = days[0];
    const css = `#plan{margin:28px 0 8px;border-top:2px solid #111;padding-top:12px}#plan .ph{display:flex;align-items:baseline;justify-content:space-between;gap:12px}#plan h2{font:900 22px Inter,system-ui,sans-serif;letter-spacing:-.02em;margin:0}#plan .pn{font:800 15px Inter,sans-serif;color:#777;white-space:nowrap}#plan .pn b{font:900 22px Inter,sans-serif;color:#1F4FE0;margin-right:4px}#plan .fin{font:800 17px Inter,sans-serif;padding:16px 0;border-bottom:1px solid #E3E3E3}#plan .all{display:inline-block;margin-top:10px;padding:10px 0;font:800 15px Inter,sans-serif;color:#1F4FE0;text-decoration:none}#plan .all:focus-visible{outline:3px solid #1F4FE0;outline-offset:2px}`;
    const step = next ? null : runUp(S).find((r) => r[0] >= TODAY); // no confirmed date yet: the run-up's step
    if (step) { el.innerHTML = `<style>${css}${RCSS}</style><div class="ph"><h2>${step[0] === TODAY ? 'Today' : 'Next'}</h2><span class="pn">Exam dates not confirmed</span></div>${runRow(step, base)}<a class="all" href="${base}plan/">Full plan ›</a>`; el.hidden = false; return; }
    if (!next) { el.innerHTML = `<style>${css}</style><div class="ph"><h2>Countdown</h2></div><a class="all" href="${base}plan/">Set your finals, get a plan ›</a>`; el.hidden = false; return; }
    const dn = daysTo(S, next);
    const fin = today && today.finals.length ? `<div class="fin">Final today: ${today.finals.map((co) => CODE(co.c) + (co.time ? ' ' + co.time : '')).join(', ')}. Good luck.</div>` : '';
    el.innerHTML = `<style>${css}</style><div class="ph"><h2>Today</h2><span class="pn">${dn ? `<b>${dn}</b>day${dn === 1 ? '' : 's'} to ${CODE(next.c)}` : `${CODE(next.c)} today`}</span></div>${fin}<div>${(today ? today.tasks : []).map((t) => row(S, t, base)).join('')}</div><a class="all" href="${base}plan/">Full plan ›</a>`;
    wire(S, el); el.hidden = false;
  }

  /* ---- whose courses: asked once on the home page, kept as the planner's own "not taking it" marks ---- */
  const picked = (S) => !!S.picked || [S.d, S.off, S.done].some((o) => Object.keys(o).length);
  const count = (path, title) => { try { window.VARRO_EV && window.VARRO_EV(path, title); } catch (e) {} };
  const MCSS = `#mine{margin:0 0 34px}#mine .mh{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 12px}
#mine h2{font:900 22px Inter,system-ui,sans-serif;letter-spacing:-.02em;margin:0}
#mine .mc{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
#mine .mc>*{display:block;text-align:left;min-height:64px;padding:11px 14px;border:1.5px solid #111;background:#fff;color:#111;text-decoration:none;cursor:pointer;font:inherit;position:relative;transition:background .15s,color .15s,border-color .15s}
#mine .mc b{display:block;font:900 20px/1.1 Inter,system-ui,sans-serif;letter-spacing:-.03em}#mine .mc small{display:block;font:600 13px/1.3 Inter,system-ui,sans-serif;color:#777;margin-top:3px}
#mine a:hover{border-color:#1F4FE0}#mine a:hover b{color:#1F4FE0}#mine a::after{content:"→";position:absolute;right:12px;top:10px;font:800 18px Inter,sans-serif;color:#1F4FE0}
#mine button[aria-pressed=true]{background:#1F4FE0;border-color:#1F4FE0;color:#fff}#mine button[aria-pressed=true] small{color:#DCE5FB}
#mine button[aria-pressed]::after{content:"";position:absolute;right:12px;top:12px;width:18px;height:18px;border:2px solid #111;border-radius:50%}
#mine button[aria-pressed=true]::after{border-color:#fff;background:#fff;box-shadow:inset 0 0 0 4px #1F4FE0}
#mine .mgo{display:flex;align-items:center;justify-content:center;width:100%;min-height:56px;margin-top:10px;border:0;background:#1F4FE0;color:#fff;font:800 17px Inter,system-ui,sans-serif;cursor:pointer}
#mine .mgo:disabled{background:#E3E3E3;color:#777;cursor:default}
#mine .mch{border:0;background:none;padding:10px 0 10px 12px;font:800 15px Inter,system-ui,sans-serif;color:#1F4FE0;cursor:pointer}
#mine .mc>*:focus-visible,#mine .mgo:focus-visible,#mine .mch:focus-visible{outline:3px solid #1F4FE0;outline-offset:2px}
@media(max-width:520px){#mine .mc{grid-template-columns:1fr 1fr}}
.list a.c.nt{opacity:.45}.list a.c.nt:hover,.list a.c.nt:focus-visible{opacity:1}.list .oth{grid-column:1/-1;padding:26px 0 10px;font:800 13px Inter,system-ui,sans-serif;color:#777;border-bottom:1px solid #E3E3E3}`;
  /* the courses in the order the home page lists them (kept from the first look, before any reordering) */
  let ORD = null;
  const order = (base) => {
    if (!ORD) { const hrefs = [...document.querySelectorAll('.list a.c')].map((a) => a.getAttribute('href')); ORD = C.slice().sort((x, y) => hrefs.indexOf(base + x.hub) - hrefs.indexOf(base + y.hub)); }
    return ORD;
  };
  /* the home list of courses: the visitor's own first, the others dimmed under "Other courses" */
  function sortList(S, base) {
    const list = document.querySelector('.list'); if (!list) return;
    list.querySelectorAll('.oth').forEach((o) => o.remove());
    const rows = order(base).map((co) => [co, list.querySelector(`a.c[href="${base + co.hub}"]`)]).filter((r) => r[1]);
    const end = list.querySelector('.soon'), put = (n) => list.insertBefore(n, end);
    const mine = rows.filter(([co]) => !S.off[co.c]), oth = picked(S) ? rows.filter(([co]) => S.off[co.c]) : [];
    mine.forEach(([, a]) => { a.classList.remove('nt'); put(a); });
    if (oth.length) { const d = document.createElement('div'); d.className = 'oth'; d.textContent = 'Other courses'; put(d); }
    oth.forEach(([, a]) => { a.classList.add('nt'); put(a); });
  }
  function mine(el, base = '') {
    if (!document.getElementById('vm-css')) { const s = document.createElement('style'); s.id = 'vm-css'; s.textContent = MCSS; document.head.appendChild(s); }
    const draw = (edit) => {
      const S = load();
      if (picked(S) && !edit) {
        const A = order(base).filter((co) => !S.off[co.c]);
        const when = (co) => { const ds = dateOf(S, co); if (!ds) return co.name; const d = num(ds) - T0; return d < 0 ? co.name : d === 0 ? 'Final today' : `Final in ${d} day${d === 1 ? '' : 's'}`; };
        el.innerHTML = `<div class="mh"><h2>Your courses</h2><button type="button" class="mch">Change</button></div><div class="mc">${A.map((co) => `<a href="${base + co.hub}"><b>${CODE(co.c)}</b><small>${esc(when(co))}</small></a>`).join('')}</div>`;
        el.querySelector('.mch').onclick = () => draw(true);
      } else {
        const on = new Set(picked(S) ? C.filter((co) => !S.off[co.c]).map((co) => co.c) : []);
        el.innerHTML = `<div class="mh"><h2>Which courses are you taking?</h2></div><div class="mc" role="group" aria-label="Your courses">${order(base).map((co) => `<button type="button" data-c="${co.c}" aria-pressed="${on.has(co.c)}"><b>${CODE(co.c)}</b><small>${esc(co.name)}</small></button>`).join('')}</div><button type="button" class="mgo"${on.size ? '' : ' disabled'}>Show my courses</button>`;
        const go = el.querySelector('.mgo');
        el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { const c = b.dataset.c; on.has(c) ? on.delete(c) : on.add(c); b.setAttribute('aria-pressed', on.has(c)); go.disabled = !on.size; }));
        go.onclick = () => {
          const s = load(); s.off = {}; C.forEach((co) => { if (!on.has(co.c)) s.off[co.c] = 1; }); s.picked = 1; save(s);
          count('pick/' + C.filter((co) => on.has(co.c)).map((co) => co.c).join('+'), 'Courses picked · ' + [...on].map(CODE).join(', '));
          draw(); const p = document.getElementById('plan'); if (p && !p.dataset.page) mini(p, base);
        };
      }
      el.hidden = false; sortList(S, base);
    };
    draw();
    addEventListener('pageshow', (e) => { if (e.persisted) draw(); });
  }

  /* ---- a course hub: one button for the next thing to do there, and one to send the course to a classmate ----
     Next = the first topic of the course, in study order, that this device has not finished (a lab's 'stoa:due' record,
     a mock result, a tick in the plan, or, for pages that keep no record, having been opened from this button). */
  const ever = (m) => {
    if (!m) return false;
    try {
      if (Array.isArray(m)) return JSON.parse(localStorage.getItem(m[0] + ':results') || '[]').some((r) => r.kind === m[1]);
      return Object.keys(JSON.parse(localStorage.getItem('stoa:due') || '{}')).some((k) => k.includes(m));
    } catch (e) { return false; }
  };
  const SCSS = `#start{margin:0 0 26px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px}
#start a.go{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:64px;padding:10px 18px;background:#1F4FE0;color:#fff;text-decoration:none}
#start a.go span{display:block;min-width:0}#start a.go small{display:block;font:700 13px/1.2 Inter,system-ui,sans-serif;color:#DCE5FB}
#start a.go b{display:block;font:900 20px/1.15 Inter,system-ui,sans-serif;letter-spacing:-.02em}#start a.go em{font:800 22px Inter,sans-serif;font-style:normal}
#start button{min-height:64px;padding:0 18px;border:1.5px solid #111;background:#fff;color:#111;font:800 15px Inter,system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;gap:8px}
#start button svg{width:20px;height:20px;flex:none}#start button:hover{border-color:#1F4FE0;color:#1F4FE0}
#start a.go:focus-visible,#start button:focus-visible{outline:3px solid #1F4FE0;outline-offset:3px}
@media(max-width:520px){#start button span{display:none}#start button{padding:0 20px}}`;
  function start(el, base = '../') {
    const co = C.find((x) => x.c === el.dataset.course); if (!co) return;
    if (!document.getElementById('vs-css')) { const s = document.createElement('style'); s.id = 'vs-css'; s.textContent = SCSS; document.head.appendChild(s); }
    const first = co.t.filter((t) => !t[5] || t[5] === 'once');
    const draw = () => {
      const S = load(), seen = S.seen || {}, did = (t) => !!S.done[fullId(co, t)] || !!seen[fullId(co, t)] || ever(t[4]);
      const n = first.filter(did).length, t = first.find((x) => !did(x));
      const href = (h) => (h.startsWith(co.hub + '#') ? h.slice(co.hub.length) : base + h); // a topic on this page opens here
      const go = t ? { k: n ? 'Continue' : 'Start here', title: t[1], href: href(t[3]), id: fullId(co, t), rec: !t[4] }
        : { k: 'All ' + first.length + ' done. Now', title: co.review, href: href(co.rhref) };
      el.innerHTML = `<a class="go" href="${go.href}"><span><small>${go.k}${t ? ` · ${n + 1} of ${first.length}` : ''}</small><b>${esc(go.title)}</b></span><em aria-hidden="true">→</em></a><button type="button" aria-label="Send ${CODE(co.c)} to a classmate"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13V2M6 6l4-4 4 4M4 10v7h12v-7"/></svg><span>Send to a classmate</span></button>`;
      el.querySelector('a.go').onclick = () => { count(`start/${co.c}/${t ? t[0] : 'review'}`, `${go.k} · ${CODE(co.c)} · ${go.title}`); if (go.rec) { const s = load(); (s.seen = s.seen || {})[go.id] = 1; save(s); } setTimeout(draw, 400); };
      const sb = el.querySelector('button'), lab = sb.querySelector('span');
      sb.onclick = async () => {
        const url = location.origin + location.pathname, text = el.dataset.share || document.title;
        count('share/' + co.c, 'Sent to a classmate · ' + CODE(co.c));
        try { if (navigator.share) { await navigator.share({ title: document.title, text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
        try { await navigator.clipboard.writeText(text + ' ' + url); lab.textContent = 'Link copied'; lab.style.display = 'inline'; } catch (e) { lab.textContent = url; lab.style.display = 'inline'; }
        setTimeout(() => { lab.textContent = 'Send to a classmate'; lab.style.display = ''; }, 2400);
      };
      el.hidden = false;
    };
    draw();
    addEventListener('pageshow', (e) => { if (e.persisted) draw(); });
    addEventListener('storage', (e) => { if (e.key === K || e.key === 'stoa:due') draw(); });
  }

  /* ---- the planner page ---- */
  function page(root, base = '../') {
    style();
    const draw = () => {
      dueStore = null; const S = load(), days = plan(S), A = active(S);
      const next = A.slice().sort((a, b) => daysTo(S, a) - daysTo(S, b))[0];
      const dn = next ? daysTo(S, next) : null;
      const hero = next ? `<h1>${dn}<em>.</em></h1><p class="lede">${dn === 1 ? 'day' : 'days'} to ${CODE(next.c)}, ${nice(dateOf(S, next))}${next.time ? ' at ' + next.time : ''}. ${S.n} tasks a day until your last final.</p>`
        : `<h1>Plan<em>.</em></h1><p class="lede">Set a final’s date once it is confirmed. Varro turns it into ${S.n} tasks a day.</p>`;
      const run = runUp(S), due = DATES.due.filter((x) => !S.off[x.c] && x.date >= TODAY);
      const courses = C.map((co) => {
        const ds = dateOf(S, co), off = !!S.off[co.c], d = ds ? num(ds) - T0 : null;
        const tot = co.t.length, dn2 = co.t.filter((t) => isDone(S, task(fullId(co, t)))).length;
        const past = ds && d < 0;
        return `<div class="co${off ? ' off' : ''}${ds ? '' : ' unset'}" data-c="${co.c}"><div class="cn"><b>${CODE(co.c)}</b><small>${co.name}${!off && !ds && co.old ? ` · was ${nice(co.old)}` : ''}</small></div>
<div class="cd">${off ? '<span class="dl">Not taking it</span>' : ds ? `<span class="big">${past ? '✓' : d === 0 ? 'Today' : d}</span><span class="dl">${past ? 'done' : d === 0 ? '' : d === 1 ? 'day' : 'days'}</span>` : '<span class="dl">Not confirmed</span>'}</div>
<div class="cbar" title="${dn2} of ${tot} tasks done"><span style="width:${((dn2 / tot) * 100).toFixed(1)}%"></span></div>
<div class="cact">${off ? `<button type="button" data-on="${co.c}">Add back</button>` : `<label class="date"><span>${ds ? nice(ds) + (co.time && !S.d[co.c] ? ' ' + co.time : '') : 'Set date'}</span><input type="date" value="${ds || ''}" min="${TODAY}" data-d="${co.c}" aria-label="${CODE(co.c)} final date"></label><button type="button" class="x" data-off="${co.c}" aria-label="Not taking ${CODE(co.c)}">✕</button>`}</div></div>`;
      }).join('');
      const today = days[0];
      const rest = days.slice(1);
      const dayHTML = (day, i) => `<section class="day${i >= 6 ? ' more' : ''}"><h3><span>${nice(day.date)}</span><small>${num(day.date) - T0 === 1 ? 'tomorrow' : 'in ' + (num(day.date) - T0) + ' days'}</small></h3>${day.finals.map((co) => `<div class="fd">Final · ${CODE(co.c)}${co.time && !S.d[co.c] ? ' · ' + co.time : ''}</div>`).join('')}${day.tasks.map((t) => row(S, t, base)).join('')}</section>`;
      root.innerHTML = `<style>${RCSS}</style><section class="hero">${hero}</section>
${DATES.note ? `<p class="dnote">${DATES.note}</p>` : ''}
<div class="cols"><div class="colA"><h2><span>Your finals</span><span class="per" role="group" aria-label="Tasks a day">${[2, 3, 4, 5].map((n) => `<button type="button" data-n="${n}" aria-pressed="${S.n === n}">${n}</button>`).join('')}<i>a day</i></span></h2>
<div class="cos">${courses}</div>${due.map((x) => `<p class="ddue"><b>${CODE(x.c)} · ${x.what}</b> ${nice(x.date)} ${x.time}${x.sure ? '' : '. Check it on the course page.'}</p>`).join('')}</div><div class="colB">
${today ? `<h2><span>Today · ${nice(TODAY)}</span><span class="cnt">${today.tasks.filter((t) => isDone(S, t)).length}/${today.tasks.length}</span></h2>${today.finals.map((co) => `<div class="fd">Final today · ${CODE(co.c)}${co.time && !S.d[co.c] ? ' · ' + co.time : ''}. Good luck.</div>`).join('')}<div class="today">${today.tasks.map((t) => row(S, t, base)).join('')}</div>` : ''}</div></div>
${rest.length ? `<h2><span>Coming up</span><span class="cnt">to ${nice(days[days.length - 1].date, false)}</span></h2><div class="days${rest.length > 6 ? ' clip' : ''}" id="days">${rest.map(dayHTML).join('')}</div>${rest.length > 6 ? `<button type="button" class="allb" id="allb">Show all ${rest.length} days</button>` : ''}` : ''}
${run.length ? `<h2 id="runup"><span>Until the first finals</span><span class="cnt">to ${nice(RUN[RUN.length - 1][0], false)}</span></h2><div class="runs">${run.map((r) => runRow(r, base)).join('')}</div><button type="button" class="allb" id="sendplan">Send this plan to a classmate</button>` : ''}`;
      const sp = root.querySelector('#sendplan'); if (sp) sp.onclick = async () => {
        const url = location.origin + location.pathname, text = 'A study plan until the first finals, one step a day:';
        count('share/plan', 'Plan sent to a classmate');
        try { if (navigator.share) { await navigator.share({ title: document.title, text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
        try { await navigator.clipboard.writeText(text + ' ' + url); sp.textContent = 'Link copied'; } catch (e) { sp.textContent = url; }
      };
      wire(S, root, () => { const t = root.querySelector('.today'); const c = root.querySelector('h2 .cnt'); if (t && c) c.textContent = t.querySelectorAll('.vp-t.on').length + '/' + t.querySelectorAll('.vp-t').length; });
      root.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { const s = load(); s.n = +b.dataset.n; save(s); draw(); }));
      root.querySelectorAll('[data-off]').forEach((b) => (b.onclick = () => { const s = load(); s.off[b.dataset.off] = 1; save(s); draw(); }));
      root.querySelectorAll('[data-on]').forEach((b) => (b.onclick = () => { const s = load(); delete s.off[b.dataset.on]; save(s); draw(); }));
      root.querySelectorAll('input[data-d]').forEach((inp) => (inp.onchange = () => { const s = load(); if (inp.value) s.d[inp.dataset.d] = inp.value; else delete s.d[inp.dataset.d]; save(s); draw(); }));
      const ab = root.querySelector('#allb'); if (ab) ab.onclick = () => { root.querySelector('#days').classList.remove('clip'); ab.remove(); };
    };
    draw();
    addEventListener('pageshow', (e) => { if (e.persisted) draw(); });
    addEventListener('storage', (e) => { if (e.key === K || e.key === 'stoa:due') draw(); });
  }
  window.VPLAN = { mini, page, mine, start, plan: (s) => plan(s || load()), C };
  const me = document.getElementById('mine'); if (me) mine(me, me.dataset.base || '');
  const el = document.getElementById('plan'); if (el && !el.dataset.page) mini(el, el.dataset.base || '');
  const st = document.getElementById('start'); if (st) start(st, st.dataset.base || '../');
})();
