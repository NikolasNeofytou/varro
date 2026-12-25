/* Varro together (14 Dec 2026): ways to use the labs with classmates and to say how a run went, with no accounts and nothing stored anywhere.
   - Send this step: the share icon in a lab's top bar sends a link that opens exactly that step, with the same numbers.
   - Challenge a friend: after a run, send a link; the friend gets the same questions in the same order and, at the end,
     both scores side by side, step by step. They can send their score back; that link shows both, no replay needed.
   - Did it click?: three buttons on the end screen (Yes, Almost, Lost) send one anonymous count
     (felt/<lab>/<activity>/<answer>), then show how many activities this device has finished.
   - Something's wrong here: the flag in the top bar sends one anonymous count (flag/<lab>/<activity>/step-<i>) to
     GoatCounter through assets/count.js, and an optional short note (note/<…>, the text as its title). No email, no form.
   How "the same numbers" works: each run of an activity draws its numbers and shuffles from its own seed. Math.random is
   swapped for a seeded generator from the moment the activity starts (the engines set #<activity> first, then build it)
   until the learner leaves it, so the same seed gives the same run on any phone. The seed travels in the link:
     #<activity>~s=<seed>&at=<step>                       a shared step
     #<activity>~s=<seed>&c=<score>.<of>.<misses>&n=<name>  a challenge (misses: one 0/1 per step, 1 = missed first time)
     … &r=<score>.<of>.<misses>&m=<name>&v=1               the reply: both results, shown as a scoreboard
   Everything after # stays on the phone; no server sees it. Load this file in <head>, before the lab's engine. */
(() => {
  const NATIVE = Math.random.bind(Math);
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const fresh = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return Math.floor(NATIVE() * 4294967296); } };
  const H = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lab = location.pathname.replace(/^\/varro\//, '').replace(/\/(index)?(\.html)?$/, '').replace(/\.html$/, '') || 'home';
  const page = () => location.href.split('#')[0].split('?')[0];

  /* ---- read a shared link before the engine reads the address ---- */
  const parseRes = (s) => { const m = /^(\d+)\.(\d+)\.([01]{0,80})$/.exec(s || ''); return m ? { sc: +m[1], of: +m[2], bits: m[3] } : null; };
  let pending = null;
  {
    const h = location.hash.slice(1), k = h.indexOf('~');
    if (k > 0) {
      const id = decodeURIComponent(h.slice(0, k)), q = new URLSearchParams(h.slice(k + 1)), seed = parseInt(q.get('s') || '', 36);
      if (seed >= 0) {
        pending = { id, seed, at: Math.max(0, +q.get('at') || 0), chal: parseRes(q.get('c')), name: (q.get('n') || '').slice(0, 24), back: parseRes(q.get('r')), bname: (q.get('m') || '').slice(0, 24), view: q.get('v') === '1' };
        if (!pending.chal) pending.back = null;
      }
      history.replaceState(null, '', location.pathname + location.search + (pending && !pending.view ? '#' + encodeURIComponent(id) : ''));
    }
  }

  /* ---- one seed per run: hook the address the engines set when an activity starts ---- */
  let cur = null; // {id, seed, at, chal, name, miss:Set, N, ended, snap}
  const restore = () => { if (cur && cur.snap) { for (const [k, v] of cur.snap) try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} cur.snap = null; } };
  const begin = (id) => {
    restore();
    const p = pending && !pending.view && pending.id === id ? pending : null; if (p) pending = null;
    const seed = p ? p.seed : fresh();
    Math.random = mulberry(seed);
    cur = { id, seed, at: p ? p.at : 0, chal: p && p.chal, name: p ? p.name : '', miss: new Set(), N: 0, ended: false, snap: null };
    if (cur.at) { // a shared step: earlier steps are answered for you, so keep this device's progress as it was
      cur.snap = [];
      try { for (const k of [window.LAB && LAB.key, 'stoa:due']) if (k) cur.snap.push([k, localStorage.getItem(k)]); } catch (e) {}
      window.VARRO_QUIET = true;
    }
  };
  const end = () => { restore(); window.VARRO_QUIET = false; Math.random = NATIVE; cur = null; };
  const rs = history.replaceState.bind(history);
  history.replaceState = function (st, t, url) {
    const r = rs(st, t, url);
    try { const h = new URL(url == null ? location.href : url, location.href).hash.slice(1); if (h && h !== 'no-count' && h !== 'count') begin(decodeURIComponent(h)); else end(); } catch (e) {}
    return r;
  };

  /* ---- sharing: the phone's share sheet, else copy ---- */
  const toast = (t) => { let el = document.getElementById('vt-toast'); if (!el) { el = document.createElement('div'); el.id = 'vt-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 1800); };
  const send = async (url, title, text) => {
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title, text, url }); return; } } catch (e) { return; }
    try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch (e) { toast(url); }
  };
  const ev = (path, title) => { try { if (window.VARRO_EV) window.VARRO_EV(path, title); } catch (e) {} };
  const actTitle = (id) => { try { const a = LAB.acts.find((x) => x[0] === id); if (a) return String(a[1]).replace(/\$([^$]*)\$/g, '$1').replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '').trim(); } catch (e) {} return ''; };
  const labTitle = () => (document.title || '').replace(/\s*·.*$/, '');
  const app = () => document.getElementById('app') || document.querySelector('.wrap') || document.body;
  const step = () => { const c = app().querySelector('.cnt'); const m = c && c.textContent.match(/(\d+)\s*\/\s*(\d+)/); return m ? [+m[1], +m[2]] : null; };
  const resStr = (r) => `${r.sc}.${r.of}.${r.bits}`;

  /* ---- the two icons in the top bar ---- */
  const SHARE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/></svg>';
  const FLAG = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 21V4M6 4h11l-2.5 4L17 12H6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="miter"/></svg>';
  function tools(top) {
    if (top.querySelector('.vt-tools')) return;
    const w = document.createElement('span'); w.className = 'vt-tools';
    w.innerHTML = (cur ? `<button type="button" class="vt-share" aria-label="Send this step" title="Send this step">${SHARE}</button>` : '') + `<button type="button" class="vt-flag" aria-label="Something's wrong here" title="Something's wrong here">${FLAG}</button>`;
    top.appendChild(w);
    const sb = w.querySelector('.vt-share');
    if (sb) sb.onclick = () => { if (!cur) return; const s = step(), at = s ? Math.min(s[0], s[1] - 1) : 0; send(`${page()}#${encodeURIComponent(cur.id)}~s=${cur.seed.toString(36)}${at ? '&at=' + at : ''}`, labTitle(), at ? `Step ${at + 1} of ${actTitle(cur.id) || labTitle()}` : actTitle(cur.id) || labTitle()); };
    w.querySelector('.vt-flag').onclick = () => flag(top);
  }
  function flag(top) {
    const card = top.parentElement; if (card.querySelector('.vt-note')) return;
    const s = step(), at = s ? Math.min(s[0], s[1] - 1) + 1 : 0, act = cur ? cur.id : '-', where = `${lab}/${act}/step-${at || 'end'}`;
    const label = `${labTitle()}${cur ? ' · ' + actTitle(cur.id) : ''}${at ? ' · step ' + at : ''}`;
    ev('flag/' + where, 'Flag · ' + label);
    const box = document.createElement('form'); box.className = 'vt-note'; box.autocomplete = 'off';
    box.innerHTML = `<p><b>Flagged.</b> Thanks. What's wrong? <small>Optional, anonymous.</small></p><div><input type="text" maxlength="160" aria-label="What's wrong (optional)" placeholder="e.g. the answer should be 12"><button type="submit">Send</button></div>`;
    top.insertAdjacentElement('afterend', box);
    const inp = box.querySelector('input'); inp.focus({ preventScroll: true });
    box.onsubmit = (e) => { e.preventDefault(); const t = inp.value.trim().replace(/\s+/g, ' '); if (t) ev(`note/${where}/${fresh().toString(36)}`, `Note · ${label}: ${t}`.slice(0, 200)); box.innerHTML = '<p><b>Sent.</b> Thank you.</p>'; setTimeout(() => box.remove(), 1600); };
  }

  /* ---- step ticks and the scoreboard ---- */
  const ticks = (bits, n) => { let s = ''; for (let i = 0; i < n; i++) s += `<i class="${bits[i] === '1' ? 'x' : ''}"></i>`; return `<span class="vt-ticks" aria-hidden="true">${s}</span>`; };
  const row = (who, r, me) => `<div class="vt-row${me ? ' me' : ''}"><b>${H(who)}</b>${ticks(r.bits, r.bits.length)}<em>${r.sc}/${r.of}</em></div>`;
  const verdict = (a, an, b, bn) => (a.sc === b.sc ? 'A tie.' : `${H(a.sc > b.sc ? an : bn)} ${a.sc > b.sc && an === 'You' ? 'win' : 'wins'} by ${Math.abs(a.sc - b.sc)}.`);
  function ended(sc) {
    const s = step(), N = cur.N || (s ? s[1] : 0) || sc.of;
    let bits = ''; for (let i = 0; i < N; i++) bits += cur.miss.has(i) ? '1' : '0';
    const me = { sc: sc.sc, of: sc.of, bits }, box = document.createElement('div'); box.className = 'vt-duel';
    const base = `${page()}#${encodeURIComponent(cur.id)}~s=${cur.seed.toString(36)}`;
    const nameIn = `<input type="text" maxlength="24" class="vt-name" aria-label="Your name (optional)" placeholder="Your name (optional)">`;
    if (cur.chal) {
      const them = cur.name || 'Them';
      box.innerHTML = `<h3>Same questions</h3>${row('You', me, true)}${row(them, cur.chal)}<p>${verdict(me, 'You', cur.chal, them)}</p><div class="vt-go">${nameIn}<button type="button" class="vt-send">Send your score back</button></div>`;
      const chal = cur.chal, cname = cur.name;
      box.querySelector('.vt-send').onclick = () => { const n = box.querySelector('.vt-name').value.trim(); send(`${base}&c=${resStr(chal)}${cname ? '&n=' + encodeURIComponent(cname) : ''}&r=${resStr(me)}${n ? '&m=' + encodeURIComponent(n) : ''}&v=1`, labTitle(), `${n || 'I'} got ${me.sc}/${me.of} on your ${actTitle(cur ? cur.id : '') || labTitle()} challenge`); };
    } else {
      box.innerHTML = `<h3>Challenge a friend</h3><p>They get these exact questions. You both see the scores.</p><div class="vt-go">${nameIn}<button type="button" class="vt-send">Send challenge</button></div>`;
      const id = cur.id;
      box.querySelector('.vt-send').onclick = () => { const n = box.querySelector('.vt-name').value.trim(); send(`${base}&c=${resStr(me)}${n ? '&n=' + encodeURIComponent(n) : ''}`, labTitle(), `${n || 'I'} got ${me.sc}/${me.of} on ${actTitle(id) || labTitle()}. Same questions, your go:`); };
    }
    const at = app().querySelector('.score');
    const tail = at.parentElement.querySelector('#nx, .next, button.next') || null;
    if (tail && tail.parentElement === at.parentElement) tail.insertAdjacentElement('beforebegin', box); else at.insertAdjacentElement('afterend', box);
    box.insertAdjacentElement('beforebegin', felt(cur.id));
  }
  /* ---- Did it click? one tap at the end of a run: the only measure of how the learner feels.
     One anonymous count, felt/<lab>/<activity>/<yes|almost|lost>; the answer is not stored. Then what this device
     has built up so far, read from the Due today queue (stoa:due): activities finished, and how many of them clean. ---- */
  const tally = () => {
    let d = {}; try { d = JSON.parse(localStorage.getItem('stoa:due') || '{}'); } catch (e) {}
    const r = Object.values(d).filter((x) => x && !x.gap);
    return { done: r.length, clean: r.filter((x) => x.box >= 1).length };
  };
  function felt(id) {
    const el = document.createElement('div'); el.className = 'vt-felt';
    el.innerHTML = `<b>Did it click?</b><span><button type="button" data-v="yes">Yes</button><button type="button" data-v="almost">Almost</button><button type="button" data-v="lost">Lost</button></span>`;
    el.querySelectorAll('button').forEach((b) => (b.onclick = () => {
      const v = b.dataset.v, t = tally();
      ev(`felt/${lab}/${id}/${v}`, `Felt ${v} · ${labTitle()} · ${actTitle(id) || id}`);
      el.classList.add('said');
      el.innerHTML = `<b>${v === 'lost' ? 'Noted' : 'Thanks'}</b><span class="vt-sum">${t.done ? `<i>${t.done}</i> finished on this device${t.clean ? `, <i>${t.clean}</i> clean` : ''}` : ''}</span>`;
    }));
    return el;
  }
  function board(p) { // the reply link: both results, no replay
    const t = actTitle(p.id), a = p.name || 'Challenger', b = p.bname || 'Friend';
    const el = document.createElement('div'); el.className = 'vt-board';
    el.innerHTML = `<div class="vt-duel"><h3>${H(t || labTitle())}</h3><p class="vt-sub">Same questions, both scores.</p>${row(a, p.chal)}${row(b, p.back)}<p>${verdict(p.chal, a, p.back, b)}</p><div class="vt-go"><button type="button" class="vt-send">Rematch, new questions</button><button type="button" class="vt-close">Close</button></div></div>`;
    const a0 = app(); a0.insertAdjacentElement('afterbegin', el);
    el.querySelector('.vt-close').onclick = () => el.remove();
    el.querySelector('.vt-send').onclick = () => { el.remove(); if (window.LAB_RUN) LAB_RUN.start(p.id); };
  }

  /* ---- a shared step: answer the earlier steps quickly, out of sight ---- */
  function forward() {
    const want = cur.at, a = app(); a.classList.add('vt-ff'); window.LAB_FAST = 1;
    let n = 0;
    const tick = () => {
      const s = step();
      if (!cur || !s || s[0] >= want || s[0] >= s[1] || ++n > 400) { window.LAB_FAST = 0; a.classList.remove('vt-ff'); if (cur) cur.ff = false; if (s && cur) cur.atShown = s[0]; look(); return; }
      if (!a.querySelector('.fb.ok')) { if (window.LAB_SOLVE) window.LAB_SOLVE(); else { const b = a.querySelector('.opts button[data-c="1"]:not([disabled])'); if (b) b.click(); } }
      setTimeout(tick, 60);
    };
    cur.ff = true; setTimeout(tick, 30);
  }

  /* ---- watch each screen the engine draws ---- */
  let queued = false;
  const look = () => {
    queued = false;
    const a = app(); if (!a) return;
    a.querySelectorAll('.top').forEach(tools);
    if (!cur) return;
    const s = step(); if (s) cur.N = Math.max(cur.N, s[1]);
    if (cur.at && !cur.ff && cur.atShown == null && s && s[0] < cur.at) return forward();
    if (cur.ff) return;
    if (s && s[0] < s[1] && a.querySelector('.fb.no, .opts button.wrong, .bugl button.wrong, input.shake')) cur.miss.add(s[0]);
    if (cur.chal && !cur.ended && s && s[0] < s[1] && !a.querySelector('.vt-chip')) {
      const top = a.querySelector('.top'); if (top) top.insertAdjacentHTML('afterend', `<div class="vt-chip"><b>${H(cur.name || 'A classmate')}</b> scored ${cur.chal.sc}/${cur.chal.of}. Same questions, your go.</div>`);
    }
    if (cur.at && cur.atShown != null && s && s[0] === cur.atShown && !a.querySelector('.vt-chip')) {
      const top = a.querySelector('.top'); if (top) top.insertAdjacentHTML('afterend', `<div class="vt-chip">Shared step ${cur.atShown + 1} of ${s[1]}</div>`);
    }
    const scEl = a.querySelector('.score'), m = scEl && scEl.textContent.match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/);
    if (m && !cur.ended) {
      cur.ended = true;
      if (cur.at) { restore(); window.VARRO_QUIET = false; return; }
      if (!/^g-/.test(cur.id)) ended({ sc: +m[1], of: +m[2] });
    }
  };
  const start = () => {
    const css = document.createElement('style');
    css.textContent = `.vt-tools{display:inline-flex;gap:2px;margin-left:auto;flex:none}.top .vt-tools button{display:inline-grid;place-items:center;width:40px;min-height:44px;padding:0;color:#777}.top .vt-tools button:hover{color:#1F4FE0}
.vt-note{margin:-6px 0 14px;padding:10px 0 10px 14px;border-left:4px solid #1F4FE0;font:500 15px/1.4 Inter,system-ui,sans-serif}.vt-note p{margin:0 0 8px}.vt-note small{color:#777;font-size:13px}.vt-note div{display:flex;gap:8px}
.vt-note input,.vt-name{flex:1;min-height:44px;padding:8px 10px;border:2px solid #111;font:500 16px Inter,system-ui,sans-serif;background:#fff;color:#111;border-radius:0}.vt-note button,.vt-go button{min-height:44px;padding:8px 16px;border:2px solid #111;background:#111;color:#fff;font:800 15px Inter,system-ui,sans-serif;cursor:pointer;border-radius:0}
.vt-chip{margin:-6px 0 12px;font:600 14px/1.35 Inter,system-ui,sans-serif;color:#555}.vt-chip b{color:#1F4FE0}
.vt-duel{margin:18px 0;padding:14px 0;border-top:2px solid #111;border-bottom:1px solid #E3E3E3;font:500 15px/1.4 Inter,system-ui,sans-serif;color:#111}.vt-duel h3{font:900 20px/1.1 Inter,system-ui,sans-serif;letter-spacing:-.02em;margin:0 0 6px}.vt-duel h3::after{content:".";color:#1F4FE0}.vt-duel p{margin:6px 0 10px}.vt-sub{color:#777}
.vt-row{display:grid;grid-template-columns:minmax(60px,7em) 1fr auto;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #E3E3E3}.vt-row b{font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vt-row em{font:900 20px Inter,system-ui,sans-serif;font-style:normal;font-variant-numeric:tabular-nums}.vt-row.me b{color:#1F4FE0}
.vt-ticks{display:flex;flex-wrap:wrap;gap:3px}.vt-ticks i{width:12px;height:12px;background:#1F4FE0}.vt-ticks i.x{background:#fff;box-shadow:inset 0 0 0 2px #C8102E}
.vt-go{display:flex;gap:8px;flex-wrap:wrap}.vt-go .vt-name{min-width:9em}.vt-go .vt-close{background:#fff;color:#111}
.vt-felt{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:18px 0 -4px;font:500 15px/1.4 Inter,system-ui,sans-serif;color:#111}.vt-felt b{font:900 17px Inter,system-ui,sans-serif;letter-spacing:-.01em}.vt-felt span{display:flex;gap:6px}
.vt-felt button{min-height:44px;padding:8px 14px;border:2px solid #111;background:#fff;color:#111;font:800 15px Inter,system-ui,sans-serif;cursor:pointer;border-radius:0}.vt-felt button:hover{background:#111;color:#fff}.vt-felt .vt-sum{display:block;color:#555}.vt-felt .vt-sum i{font-style:normal;font-weight:900;color:#1F4FE0}
.vt-board{margin-bottom:8px}.vt-ff{visibility:hidden}
#vt-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);background:#111;color:#fff;padding:10px 16px;font:700 14px Inter,system-ui,sans-serif;opacity:0;pointer-events:none;transition:.2s;z-index:99;max-width:90vw;overflow-wrap:anywhere}#vt-toast.on{opacity:1;transform:translate(-50%,0)}`;
    document.head.appendChild(css);
    new MutationObserver(() => { if (!queued) { queued = true; Promise.resolve().then(look); } }).observe(document.body, { childList: true, subtree: true });
    look();
    if (pending && pending.view && pending.chal && pending.back) board(pending);
    if (pending && pending.view) pending = null;
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
