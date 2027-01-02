/* One Next button (2 Jan 2027): at the end of an activity the big button goes on to the next one this device has not
   finished, and after the last one to the next topic of the course. It also answers two addresses, so that a link can
   open a question and not a lab's menu: #next = the first activity not done yet, #again = one to do from memory (your
   turn, the one left longest). In the generated labs the engines call it; the older hand-written MATH-101 labs load the
   same file in their head (tools/stoa_shell.py) and NEXT.old() works on their own menu and score screen. */
const NEXT = (() => {
  /* the labs of a course in study order: [lab, name, link from its labs/ folder]; then where the older labs go on to */
  const ORDER = {
    'phys-150': [['vectors', 'Vectors'], ['line', 'Straight line'], ['projectile', 'Projectiles'], ['newton', "Newton's laws"], ['apply', 'Applying Newton'], ['work', 'Work and kinetic energy'], ['energy', 'Energy conservation'], ['momentum', 'Momentum'], ['mock', 'Mock final', 'mock-lab.html']],
    'ece-100': [['rl', 'RL circuits'], ['rlc', 'RLC circuits'], ['mock', 'Mock final', 'mock-lab.html']],
    'math-195': [['limits', 'Limits'], ['continuity', 'Continuity'], ['derivative', 'The derivative'], ['', 'Riemann sums', '../riemann/']],
    'comp-113': [['loops', 'Loops'], ['functions', 'Functions'], ['arrays1d', '1D arrays'], ['arrays2d', '2D arrays'], ['pointers', 'C-strings and pointers', 'pointers-lab.html#plate-4'], ['structs', 'Structures'], ['recursion', 'Recursion'], ['', 'Write a whole program', '../playground/']],
    'math-101': [['exam1', 'Chapters 1 to 3'], ['exam', 'Logic, proofs, graphs'], ['stats', 'Statistics'], ['graph', 'Limits from a graph'], ['mock', 'Mock final', 'mock-lab.html']],
  };
  const exam = (q, t) => [t, 'exam-lab.html#x-' + q], stats = ['Statistics', 'stats-lab.html#next'];
  const OLD = { sets: exam('q1', 'Truth tables'), relations: exam('q1', 'Truth tables'), functions: exam('q1', 'Truth tables'), logic: exam('q2', 'Induction'), proofs: exam('q3', 'Euclid + s, t'), 'direct-contradiction': exam('q3', 'Euclid + s, t'), graphs: exam('q6', 'Dijkstra'), algorithms: stats, graphs3: stats };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const where = () => location.pathname.match(/([a-z]+-\d+)\/labs\/([\w-]+)-lab(?:\.html)?$/) || [, '', ''];
  /* the next topic: [name, link] or null */
  const topic = () => {
    const [, c, lab] = where(), L = ORDER[c] || [], i = L.findIndex((x) => x[0] === lab), n = i < 0 ? null : L[i + 1];
    if (n) return [n[1], n[2] || n[0] + '-lab.html#next'];
    return (c === 'math-101' && OLD[lab]) || null;
  };
  /* the first one after `id` that is not done, going round; null when the lab is finished */
  const after = (ids, done, id) => { const i = ids.indexOf(id); return ids.slice(i + 1).concat(ids.slice(0, Math.max(i, 0))).find((k) => !done[k]) || null; };
  const link = () => { const t = topic(); return t ? `<a class="next" id="nx" target="_parent" href="${t[1]}">Next topic · ${esc(t[0])} ›</a>` : ''; };
  return {
    /* what #next and #again open: ids in study order, done = this lab's marks */
    open(how, ids, done) {
      const first = how === 'next' && ids.find((k) => !done[k]); if (first) return first;
      let d = {}; try { d = JSON.parse(localStorage.getItem('stoa:due') || '{}') || {}; } catch (e) {}
      const last = (k) => (d[location.pathname + '#' + k] || {}).last || 0;
      return ids.filter((k) => !/-p$/.test(k)).sort((a, b) => last(a) - last(b))[0] || ids[0];
    },
    /* the button's HTML. In from Due today, the review queue is what comes next, while it has something left. */
    btn(ids, done, id, name) {
      const q = DUE.btn(); if (/^<a /.test(q)) return q.replace('<a ', '<a id="nx" ');
      const k = after(ids, done, id);
      return q + (k ? `<button class="next" id="nx" type="button" data-next="${esc(k)}">Next · ${name(k)} ›</button>` : link() || '<button class="next" id="nx" type="button">Back to menu</button>');
    },
    wire(start, menu) { const b = document.getElementById('nx'); if (b && b.tagName === 'BUTTON') b.onclick = () => (b.dataset.next ? start(b.dataset.next) : menu()); return b; },
    /* the older labs: their menu is the list, and its ✓ says what is done */
    old() {
      const app = document.getElementById('app'); if (!app) return;
      let cur = '';
      const rows = () => [...app.querySelectorAll('.menu button[data-k]')];
      const todo = (r) => !r.querySelector('.done').textContent.trim();
      app.addEventListener('click', (e) => { const r = e.target.closest('.menu button[data-k]'); if (r) cur = r.dataset.k; }, true);
      const go = () => { // the menu is showing: open the first one after the last that is not done
        const L = rows(), i = L.findIndex((r) => r.dataset.k === cur), n = L.slice(i + 1).concat(L.slice(0, Math.max(i, 0))).find(todo);
        if (n) n.click(); return !!n;
      };
      if (location.hash === '#next' || location.hash === '#again') { history.replaceState(null, '', location.pathname + location.search); if (!go() && rows()[0]) rows()[0].click(); }
      new MutationObserver(() => {
        const b = document.getElementById('nx'); if (!b || b.tagName !== 'BUTTON' || b.dataset.on || !/^(Back to menu|Another)/.test(b.textContent)) return;
        b.dataset.on = 1; const was = b.onclick, more = /^Another/.test(b.textContent);
        const n = document.createElement('button'); n.type = 'button'; n.className = 'next'; n.textContent = 'Next ›';
        n.onclick = () => { document.getElementById('back').click(); if (!go()) { const t = topic(); if (t) (self !== top ? parent : window).location.href = new URL(t[1], location.href).href; } };
        b.before(n); if (more) { b.classList.add('ghost'); b.onclick = was; } else b.remove();
      }).observe(app, { childList: true, subtree: true });
    },
  };
})();
window.NEXT = NEXT;
