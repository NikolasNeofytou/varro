/* Anonymous usage counts for Varro, sent to GoatCounter (https://www.goatcounter.com).
   No cookies, nothing stored on the device, no IDs, no names: each count is a page path or a short event path.
   GoatCounter keeps no IP addresses; it shows totals only.
   What is counted:
     page views                          every page, with the referring site and screen width
     open/<lab>/<activity>               an activity (or plate tab, exam, gap fix) is started
     done/<lab>/<activity>               it is finished; clean/<…> as well when it was finished without a slip
     left/<lab>/<activity>/<i>-of-<N>    it was left unfinished, at step i of N (back to the menu, another activity, page closed)
     miss/<lab>/<activity>/step-<i>      a wrong first tap at step i (the questions that trip people)
     gap/<lab>/<gap>, gap-closed/<…>     a named misunderstanding opened by a wrong answer, and a gap fixed
     due/shown/<page>, due/open/<lab>/<activity>   the Due today list was shown, and an item opened from it
     felt/<lab>/<activity>/<answer>      the end screen's "Did it click?": yes, almost or lost (assets/together.js)
     flag/<lab>/<activity>/step-<i>      someone tapped "Something's wrong here" (assets/together.js)
     note/<lab>/<activity>/step-<i>/<id> the optional note they typed with it, as the event's title (anonymous)
   It only hooks what the labs already do (STOA_DUE, the #activity address, the .wrong class, the i/N counter),
   so the lab engines need no changes. It does nothing until SITE is set, on localhost and file:, for automated
   browsers, or on a device that has opted out: open any Varro page with #no-count (and #count to undo). */
(() => {
  const SITE = 'varro'; // the GoatCounter code: https://varro.goatcounter.com
  const OPT = 'skipgc'; // GoatCounter's own opt-out key
  try {
    if (location.hash === '#no-count') { localStorage.setItem(OPT, 't'); history.replaceState(null, '', location.pathname + location.search); }
    if (location.hash === '#count') { localStorage.removeItem(OPT); history.replaceState(null, '', location.pathname + location.search); }
  } catch (e) {}
  let off = !SITE || navigator.webdriver || !/^https?:$/.test(location.protocol) || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname);
  try { off = off || localStorage.getItem(OPT) === 't'; } catch (e) {}
  const send = (q) => {
    if (off || window.VARRO_QUIET) return; // quiet: a shared step being opened (assets/together.js)
    let rnd = ''; try { rnd = crypto.getRandomValues(new Uint32Array(1))[0].toString(36); } catch (e) { rnd = Date.now().toString(36); } // not Math.random: a lab run's numbers come from a seed
    const url = `https://${SITE}.goatcounter.com/count?` + new URLSearchParams({ ...q, rnd });
    try { if (navigator.sendBeacon && navigator.sendBeacon(url)) return; } catch (e) {}
    new Image().src = url;
  };
  const ev = (path, title) => send({ p: path.slice(0, 500), t: (title || path).slice(0, 200), e: 'true' });
  window.VARRO_EV = ev; // for the flag in assets/together.js: flag/<lab>/<activity>/step-<i>, note/<…>/<id> (the note is the title); and for assets/plan.js: pick/<courses>, start/<course>/<topic>, share/<course>

  /* page view */
  let ref = ''; try { if (document.referrer && new URL(document.referrer).host !== location.host) ref = document.referrer; } catch (e) {}
  send({ p: location.pathname, t: document.title, r: ref, s: screen.width });

  /* names: lab = the page path without the site folder and .html; activity = the address after # */
  const lab = location.pathname.replace(/^\/varro\//, '').replace(/\/(index)?(\.html)?$/, '').replace(/\.html$/, '') || 'home';
  const labTitle = (document.title || '').replace(/\s*·.*$/, '');
  const plain = (t) => String(t).replace(/\$([^$]*)\$/g, '$1').replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '').trim();
  const actTitle = (id) => { try { const a = LAB.acts.find((x) => x[0] === id); if (a) return plain(a[1]); } catch (e) {} return id; };
  const app = () => document.getElementById('app') || document.body;
  const step = () => { const c = app().querySelector('.cnt'); const m = c && c.textContent.match(/(\d+)\s*\/\s*(\d+)/); return m ? [+m[1], +m[2]] : null; };

  /* an activity runs from the moment its #id is set until it is done or left */
  let cur = null; // {id, done}
  const scored = (id) => { try { return LAB.acts.some((x) => x[0] === id); } catch (e) { return true; } }; // not a Watch tab
  const leave = () => {
    if (!cur || cur.done || !scored(cur.id)) return;
    const s = step() || cur.at;
    ev(`left/${lab}/${cur.id}/${s ? s[0] + '-of-' + s[1] : 'unknown'}`, `Left · ${labTitle} · ${actTitle(cur.id)}${s ? ` · at ${s[0]}/${s[1]}` : ''}`);
    cur.done = true;
  };
  const opened = (id) => {
    if (cur && cur.id === id && !cur.done) return;
    leave();
    cur = { id, done: false, missed: new Set() };
    ev(`open/${lab}/${id}`, `Open · ${labTitle} · ${actTitle(id)}`);
    if (/[?&]due=1/.test(location.search)) ev(`due/open/${lab}/${id}`, `Due today · opened · ${labTitle} · ${actTitle(id)}`);
  };
  const rs = history.replaceState.bind(history);
  history.replaceState = function (st, t, url) {
    const r = rs(st, t, url);
    try {
      const h = new URL(url == null ? location.href : url, location.href).hash.slice(1);
      if (h && h !== 'no-count' && h !== 'count') opened(decodeURIComponent(h)); else if (!h) leave();
    } catch (e) {}
    return r;
  };
  addEventListener('pagehide', leave);

  /* the engines' own hooks: finished work and gaps go through the Due today queue */
  const hook = () => {
    const D = window.STOA_DUE; if (!D || D.__counted) return; D.__counted = true;
    const done = D.done, gap = D.gap;
    D.done = function (act, title, clean) {
      ev(`done/${lab}/${act}`, `Done · ${labTitle} · ${actTitle(act)}`);
      if (clean) ev(`clean/${lab}/${act}`, `Clean · ${labTitle} · ${actTitle(act)}`);
      if (cur && cur.id === act) cur.done = true;
      return done.apply(this, arguments);
    };
    D.gap = function (act, title, due) {
      const name = plain(title || act), g = String(act).replace(/^g-/, '');
      if (due != null && due <= Date.now() + 1000) ev(`gap/${lab}/${g}`, `Gap · ${labTitle} · ${name}`);
      else ev(`gap-closed/${lab}/${g}`, `Gap closed · ${labTitle} · ${name}`);
      return gap.apply(this, arguments);
    };
  };
  hook(); document.addEventListener('DOMContentLoaded', hook);

  /* where the learner is, read before each tap is handled (the menu button wipes the counter before the address changes) */
  document.addEventListener('click', () => { if (cur && !cur.done) cur.at = step() || cur.at; }, true);

  /* a wrong first tap at a step: the engines mark the button .wrong in their own click handler, which runs first */
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button.wrong');
    if (!b || !cur || cur.done) return;
    const s = step(), at = s ? s[0] + 1 : 0;
    if (cur.missed.has(at)) return; cur.missed.add(at);
    ev(`miss/${lab}/${cur.id}/step-${at || 'unknown'}`, `Miss · ${labTitle} · ${actTitle(cur.id)} · step ${at || '?'}`);
  });

  /* an activity opened straight from an address (#id), e.g. from Due today */
  const first = location.hash.slice(1), pick = first === 'next' || first === 'again'; // #next and #again: the lab chooses which (src/labs/next.js)
  if (first && first !== 'no-count' && first !== 'count') addEventListener('load', () => { const now = location.hash.slice(1); if (pick ? now && now !== first : now === first) opened(decodeURIComponent(now)); });

  /* Due today on the home page and hubs (assets/due.js fills #due and unhides it) */
  addEventListener('load', () => {
    const d = document.getElementById('due');
    if (d && !d.hidden) ev(`due/shown/${lab}`, `Due today · shown · ${lab === 'home' ? 'home' : lab}`);
  });
})();
