/* Bet on it (25 Dec 2026): say how sure you are before the answer shows. Loaded in the head of every lab by
   tools/stoa_shell.py, like together.js; the engines are not changed.
   On a pick question the learner's first tap only selects; three buttons ask "How sure?" (Sure, Think so, Guessing),
   and the tap on one of them is what answers. The end screen then shows a row per level (how many of each were right)
   and lists what was "sure, but wrong", the misses worth most. Over time it shows how often "Sure" is right.
   On by default in Predict (activities ending -p), off elsewhere; the link under the options turns it on or off
   everywhere ('stoa:bet' = { mode: 'on' | 'off', t: [[asked, right] × 3] }). Never in the mock finals (a clock runs).
   Only real taps are held back (event.isTrusted, and never with LAB_FAST set, as in src/labs/test.cjs): shared steps replayed by together.js and this file's own
   click pass straight through. Counts: bet/<lab>/<sure|think|guess>/<right|wrong>. No Math.random here (seeded runs). */
(() => {
  if (/mock-lab/.test(location.pathname)) return;
  const K = 'stoa:bet', LV = ['Sure', 'Think so', 'Guessing'], KEY = ['sure', 'think', 'guess'];
  const load = () => { let s = {}; try { s = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) {} if (!Array.isArray(s.t) || s.t.length !== 3) s.t = [[0, 0], [0, 0], [0, 0]]; return s; };
  const save = (s) => { try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {} };
  const on = () => { const m = load().mode; return m ? m === 'on' : /-p$/.test(location.hash); };
  const ev = (p, t) => { try { window.VARRO_EV && window.VARRO_EV(p, t); } catch (e) {} };
  const lab = () => (location.pathname.match(/([\w-]+)-lab\.html/) || [, 'lab'])[1];
  const app = () => document.getElementById('app');
  let log = []; // this run: [level, right, question]

  const css = document.createElement('style');
  css.textContent = `.opts button.betsel{background:#E3EAFD;border-color:#1F4FE0}
.betrow{margin-top:14px}.betrow b{display:block;font:800 17px Inter,system-ui,sans-serif;margin-bottom:8px}.betrow div{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.betrow button{min-height:54px;border:2px solid #111;background:#fff;color:#111;font:800 15px Inter,system-ui,sans-serif;cursor:pointer;padding:0 4px}.betrow button:hover{background:#F5F5F5}
.bettog{display:block;margin:14px 0 0;padding:8px 0;border:0;background:none;color:#777;font:700 13px Inter,system-ui,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.betnote{margin:8px 0 0;font-weight:800;color:#C8102E}
.betsum{margin-top:18px;border-top:1px solid #111}.betsum h3{font:900 15px Inter,system-ui,sans-serif;margin:12px 0 4px}
.betsum .br{display:flex;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid #E3E3E3;font-weight:700}.betsum .br span{width:84px;flex:none}.betsum .br em{margin-left:auto;font-style:normal;color:#777;font-size:14px;white-space:nowrap}
.betsum i{width:14px;height:14px;border-radius:50%;background:#1F4FE0;display:inline-block;flex:none}.betsum i.x{background:#fff;border:2px solid #C8102E}
.betsum .trap{margin:12px 0 0;padding:8px 0 8px 12px;border-left:4px solid #C8102E;font-weight:600}.betsum .trap b{display:block;font-weight:800}.betsum .trap p{margin:4px 0 0}
.betsum .long{margin:10px 0 0;color:#777;font-weight:700;font-size:14px}
.betrow button:focus-visible,.bettog:focus-visible{outline:3px solid #1F4FE0;outline-offset:2px}`;
  (document.head || document.documentElement).appendChild(css);

  const tog = (card) => {
    if (!card || card.querySelector('.bettog')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bettog';
    const paint = () => (b.textContent = on() ? 'Asking how sure you are: on. Turn off' : 'Bet on it: say how sure you are before the answer');
    paint(); b.onclick = () => { const s = load(); s.mode = on() ? 'off' : 'on'; save(s); paint(); const r = card.querySelector('.betrow'); if (r && !on()) { r.remove(); card.querySelectorAll('.betsel').forEach((z) => z.classList.remove('betsel')); } };
    card.appendChild(b);
  };

  /* the first real tap on an option selects it and asks; the level's tap answers */
  document.addEventListener('click', (e) => {
    if (!e.isTrusted || window.LAB_FAST || !on()) return; // LAB_FAST: the lab test taps for real
    const btn = e.target.closest && e.target.closest('.opts button[data-c]'); if (!btn || btn.disabled) return;
    const opts = btn.parentNode, a = app(); if (!a || !a.contains(opts) || opts.dataset.bet) return;
    e.preventDefault(); e.stopPropagation();
    opts.querySelectorAll('.betsel').forEach((z) => z.classList.remove('betsel')); btn.classList.add('betsel');
    let row = opts.parentNode.querySelector('.betrow');
    if (!row) { row = document.createElement('div'); row.className = 'betrow'; row.innerHTML = `<b>How sure are you?</b><div>${LV.map((l, i) => `<button type="button" data-l="${i}">${l}</button>`).join('')}</div>`; opts.insertAdjacentElement('afterend', row); }
    row.querySelectorAll('button').forEach((c) => (c.onclick = () => {
      const lv = +c.dataset.l, pick = opts.querySelector('.betsel'); if (!pick) return;
      const right = pick.dataset.c === '1', qEl = opts.parentNode.querySelector('.q'), q = qEl ? qEl.innerHTML.replace(/<span class="part">.*?<\/span>/, '') : '';
      opts.dataset.bet = String(lv); pick.classList.remove('betsel'); row.remove();
      log.push([lv, right, q]); const s = load(); s.t[lv][0]++; if (right) s.t[lv][1]++; save(s);
      ev(`bet/${lab()}/${KEY[lv]}/${right ? 'right' : 'wrong'}`, `Bet · ${LV[lv]} · ${right ? 'right' : 'wrong'}`);
      pick.click(); // not a trusted event: it goes straight to the engine
      if (!right && lv === 0) { const fb = opts.parentNode.querySelector('.fb'); if (fb) fb.insertAdjacentHTML('afterend', '<p class="betnote">Sure, but wrong. This is the one to remember.</p>'); }
      if (right && lv === 2) { const fb = opts.parentNode.querySelector('.fb'); if (fb) fb.insertAdjacentHTML('beforeend', ' A guess that landed: read the reason once more.'); }
    }));
  }, true);

  const summary = () => {
    const rows = LV.map((l, i) => { const r = log.filter((x) => x[0] === i); return r.length ? `<div class="br"><span>${l}</span>${r.map((x) => `<i class="${x[1] ? '' : 'x'}"></i>`).join('')}<em>${r.filter((x) => x[1]).length} of ${r.length} right</em></div>` : ''; }).join('');
    const traps = log.filter((x) => x[0] === 0 && !x[1]), lucky = log.filter((x) => x[0] === 2 && x[1]), t = load().t[0];
    return `<div class="betsum"><h3>Do you know what you know?</h3>${rows}${traps.length ? `<div class="trap"><b>Sure, but wrong: ${traps.length}</b>${traps.map((x) => `<p>${x[2]}</p>`).join('')}</div>` : ''}${lucky.length ? `<p class="long">Right, but guessing: ${lucky.length}. Worth one more look.</p>` : ''}${t[0] >= 5 ? `<p class="long">So far, when you say Sure you are right ${Math.round((100 * t[1]) / t[0])}% of the time (${t[0]} answers).</p>` : ''}</div>`;
  };
  const watch = () => {
    const a = app(); if (!a) return;
    const card = a.querySelector('.opts[class] button[data-c]') ? a.querySelector('.card') : null; if (card) tog(card);
    const sc = a.querySelector('.score');
    if (sc && log.length && !a.querySelector('.betsum')) { const after = sc.nextElementSibling && sc.nextElementSibling.tagName === 'P' ? sc.nextElementSibling : sc; after.insertAdjacentHTML('afterend', summary()); log = []; }
    else if (!sc && a.querySelector('.menu, .pmenu') && !a.querySelector('.card')) log = [];
  };
  const boot = () => { const a = app(); if (!a) return; new MutationObserver(watch).observe(a, { childList: true, subtree: true }); watch(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
