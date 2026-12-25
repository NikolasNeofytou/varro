/* Search everything, and Varro as an app (Dec 2026). On every page:
   - Search: press / (or Ctrl K, ⌘ K), or the Search button in the page's bar. Finds courses, hub topics, every lab
     activity and exam problem, Diakrita figures and the tools (assets/search-index.js, built by tools/site_index.mjs,
     loaded the first time search opens). Arrows to move, Enter to open, Esc to close. Inside a hub's frame the
     search opens over the hub.
   - The app: registers sw.js (the whole site saved for offline use) and, on the home page, offers "Install Varro"
     where the browser allows it (Chrome, Edge, Android) or says how (iPhone: Share, then Add to Home Screen). */
(() => {
  const me = document.currentScript && document.currentScript.src;
  const BASE = me ? me.replace(/assets\/varro\.js.*$/, '') : '/varro/';
  const framed = (() => { try { return self !== top && !!top.VSEARCH; } catch (e) { return false; } })();

  /* ---------------- search ---------------- */
  const fold = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/τ/g, 'tau ').replace(/σ/g, 'sigma ').replace(/π/g, 'pi ').replace(/[ₙ]/g, 'n').replace(/[^a-z0-9+#*&=<>./ -]+/g, ' ');
  let idx = null, box = null, list = null, inp = null, hits = [], sel = 0, last = null;
  const load = () => new Promise((ok) => {
    if (window.VINDEX) return ok();
    const s = document.createElement('script'); s.src = BASE + 'assets/search-index.js'; s.onload = ok; s.onerror = ok; document.head.appendChild(s);
  }).then(() => {
    idx = (window.VINDEX || []).map(([t, w, h, x], i) => ({ t, w, h, i, T: fold(t), W: fold(w), X: fold(x) }));
  });
  function find(q) {
    const words = fold(q).split(/\s+/).filter(Boolean);
    if (!words.length) return idx.filter((r) => /^([a-z]+-\d+|plan)\/$/.test(r.h)); // the courses and the plan
    const out = [];
    for (const r of idx) {
      let score = 0, ok = true;
      for (const w of words) {
        const re = new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        if (re.test(r.T)) score += r.T.startsWith(w) ? 12 : 8;
        else if (r.T.includes(w)) score += 5;
        else if (re.test(r.W)) score += 4;
        else if (re.test(r.X)) score += 2;
        else if (w.length > 2 && (r.W.includes(w) || r.X.includes(w))) score += 1;
        else { ok = false; break; }
      }
      if (!ok) continue;
      if (!/#/.test(r.h)) score += 3; // whole pages before single activities
      score -= r.t.length / 60;
      out.push([score, r]);
    }
    return out.sort((a, b) => b[0] - a[0] || a[1].i - b[1].i).slice(0, 40).map((x) => x[1]);
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function mark(t, q) {
    let h = esc(t);
    for (const w of fold(q).split(/\s+/).filter((w) => w.length > 0)) {
      const i = fold(t).indexOf(w); if (i < 0) continue;
      // fold() keeps lengths for plain text; marking is only a hint, so skip it when lengths differ
      if (fold(t).length !== t.length) break;
      h = esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + w.length)) + '</mark>' + esc(t.slice(i + w.length)); break;
    }
    return h;
  }
  const CSS = `#vs{position:fixed;inset:0;z-index:1000;background:rgba(17,17,17,.28);display:flex;justify-content:center;align-items:flex-start;padding:min(12vh,90px) 14px 14px}
#vs[hidden]{display:none}#vs .p{width:min(640px,100%);max-height:100%;display:flex;flex-direction:column;background:#fff;border:1px solid #111;box-shadow:0 18px 60px rgba(31,79,224,.22)}
#vs .f{display:flex;align-items:center;gap:10px;padding:0 10px 0 16px;border-bottom:1px solid #111}
#vs .f svg{flex:none;width:22px;height:22px;color:#1F4FE0}
#vs input{flex:1;border:0;outline:0;font:800 20px Inter,system-ui,sans-serif;letter-spacing:-.02em;padding:18px 0;color:#111;background:none;min-width:0}
#vs input::placeholder{color:#BBB}
#vs .x{border:0;background:none;font:800 13px Inter,system-ui,sans-serif;color:#777;min-height:44px;padding:0 8px;cursor:pointer}
#vs ul{list-style:none;margin:0;padding:0;overflow:auto;overscroll-behavior:contain}
#vs li a{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:12px 16px;min-height:52px;border-bottom:1px solid #E3E3E3;color:#111;text-decoration:none;font:700 16px/1.3 Inter,system-ui,sans-serif}
#vs li a small{color:#777;font:600 13px/1.3 Inter,system-ui,sans-serif;text-align:right;flex:none;max-width:45%}
#vs li a[aria-selected=true]{background:#1F4FE0;color:#fff}#vs li a[aria-selected=true] small{color:#DCE5FB}#vs li a[aria-selected=true] mark{color:#fff}
#vs mark{background:none;color:#1F4FE0;font-weight:900}
#vs .no{padding:22px 16px;color:#777;font:700 15px Inter,system-ui,sans-serif}
#vs input::-webkit-search-cancel-button{display:none}#vs .k{display:flex;gap:14px;padding:8px 16px;color:#777;font:600 12px Inter,system-ui,sans-serif;border-top:1px solid #E3E3E3}#vs kbd{font:800 11px Inter,sans-serif;border:1px solid #CCC;padding:1px 5px;margin-right:4px}
@media(max-width:600px){#vs{padding:0}#vs .p{height:100%;border:0}#vs .k{display:none}#vs li a{flex-direction:column;align-items:flex-start;gap:2px}#vs li a small{text-align:left;max-width:none}}
@media(prefers-reduced-motion:no-preference){#vs:not([hidden]) .p{animation:vsin .18s cubic-bezier(.2,.8,.2,1)}}@keyframes vsin{from{opacity:0;transform:translateY(-8px)}}
.vs-b{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 12px;border:1px solid #111;background:#fff;color:#111;font:800 14px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.vs-b:hover{border-color:#1F4FE0;color:#1F4FE0}.vs-b:focus-visible{outline:3px solid #1F4FE0;outline-offset:2px}.vs-b svg{width:16px;height:16px}
.vs-b kbd{font:800 11px Inter,sans-serif;color:#777;border:1px solid #CCC;padding:0 5px}
@media(hover:none){.vs-b kbd{display:none}}`;
  const LENS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';
  const style = () => { if (document.getElementById('vsearch-css')) return; const s = document.createElement('style'); s.id = 'vsearch-css'; s.textContent = CSS; document.head.appendChild(s); };
  function draw() {
    const q = inp.value; hits = find(q); sel = 0;
    list.innerHTML = hits.length ? hits.map((r, i) => `<li><a href="${BASE + r.h}" id="vs-${i}" role="option" aria-selected="${i === 0}"><span>${mark(r.t, q)}</span><small>${esc(r.w)}</small></a></li>`).join('') : `<li class="no">Nothing for “${esc(q)}”. Try a topic, a course code or a question number.</li>`;
    inp.setAttribute('aria-activedescendant', hits.length ? 'vs-0' : '');
  }
  const move = (d) => {
    if (!hits.length) return; const a = list.querySelectorAll('a'); a[sel].setAttribute('aria-selected', 'false');
    sel = (sel + d + hits.length) % hits.length; a[sel].setAttribute('aria-selected', 'true'); a[sel].scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', 'vs-' + sel);
  };
  function build() {
    style();
    box = document.createElement('div'); box.id = 'vs'; box.hidden = true;
    box.innerHTML = `<div class="p" role="dialog" aria-modal="true" aria-label="Search Varro"><div class="f">${LENS}<input type="search" placeholder="Search labs, topics, questions" aria-label="Search Varro" role="combobox" aria-expanded="true" aria-controls="vs-l" autocomplete="off" spellcheck="false" enterkeyhint="go"><button class="x" type="button">Close</button></div><ul id="vs-l" role="listbox"></ul><div class="k"><span><kbd>↑</kbd><kbd>↓</kbd>move</span><span><kbd>Enter</kbd>open</span><span><kbd>/</kbd>search from any page</span></div></div>`;
    document.body.appendChild(box);
    inp = box.querySelector('input'); list = box.querySelector('ul');
    inp.addEventListener('input', draw);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter' && hits[sel]) { e.preventDefault(); go(hits[sel]); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    list.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); go(hits[+a.id.slice(3)]); } });
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    box.querySelector('.x').onclick = close;
  }
  function go(r) {
    try { if (window.VCOUNT) VCOUNT('search/' + r.h.replace(/[#?].*$/, ''), 'Search · ' + r.t); } catch (e) {}
    const u = new URL(BASE + r.h, location.href);
    close(false);
    // same page, new hash (a hub topic from its own hub): the hub reacts to hashchange
    if (u.pathname === location.pathname && u.hash) { location.hash = u.hash; return; }
    location.href = u.href;
  }
  async function open(q = '') {
    if (framed) return top.VSEARCH.open(q);
    if (!box) build();
    last = document.activeElement;
    box.hidden = false; document.documentElement.style.overflow = 'hidden';
    inp.value = q; inp.focus();
    if (!idx) { list.innerHTML = '<li class="no">Loading…</li>'; await load(); }
    draw();
  }
  function close(back = true) {
    if (!box || box.hidden) return;
    box.hidden = true; document.documentElement.style.overflow = '';
    if (back && last && last.focus) last.focus();
  }
  window.VSEARCH = { open, close, find: (q) => (idx ? find(q) : []), load };
  addEventListener('keydown', (e) => {
    const t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) {
      if (box && !box.hidden) return; e.preventDefault(); open();
    }
  });
  /* the visible button, in whichever bar the page has (none inside a hub's frame: the hub has its own) */
  function button() {
    if (framed || document.querySelector('.vs-b')) return;
    const bar = document.querySelector('.top, .mast, #stoa-bar');
    if (!bar) return;
    style();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vs-b'; b.setAttribute('aria-label', 'Search (press /)');
    b.innerHTML = LENS + '<span>Search</span><kbd>/</kbd>'; b.onclick = () => open();
    if (bar.id === 'stoa-bar') { b.style.marginLeft = 'auto'; bar.appendChild(b); }
    else { const tail = bar.lastElementChild; if (tail && tail.tagName === 'SPAN' && bar.children.length > 1) bar.insertBefore(b, tail); else bar.appendChild(b); bar.classList.add('vs-has'); }
    if (!document.getElementById('vs-bar-css')) {
      const s = document.createElement('style'); s.id = 'vs-bar-css';
      s.textContent = '.vs-has{flex-wrap:nowrap}.vs-has .vs-b{margin-left:auto}.vs-has>span:last-child{margin-left:12px}@media(max-width:520px){.vs-has .vs-b span{display:none}.vs-has .vs-b{padding:0 10px}}#stoa-bar .vs-b{min-height:36px}@media(max-width:420px){#stoa-bar .vs-b span{display:none}}';
      document.head.appendChild(s);
    }
  }

  /* ---------------- the app ---------------- */
  const appSlot = () => document.getElementById('app-install');
  let promptEv = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function showInstall() {
    const el = appSlot(); if (!el || standalone()) return;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (promptEv) {
      el.innerHTML = `<button type="button" class="ai-b"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>Install Varro</button><span>Opens like an app, and works with no connection.</span>`;
      el.querySelector('button').onclick = async () => { promptEv.prompt(); const r = await promptEv.userChoice.catch(() => null); promptEv = null; if (r && r.outcome === 'accepted') el.innerHTML = '<span>Installed. Find Varro with your apps.</span>'; };
      el.hidden = false;
    } else if (ios) {
      el.innerHTML = `<span><b>On iPhone:</b> tap Share, then <b>Add to Home Screen</b>. It works with no connection.</span>`;
      el.hidden = false;
    }
  }
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptEv = e; showInstall(); });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !framed) {
    addEventListener('load', () => {
      navigator.serviceWorker.register(BASE + 'sw.js', { scope: BASE }).catch(() => {});
      navigator.serviceWorker.addEventListener('message', (e) => {
        if (e.data && e.data.varro === 'offline-ready') { const el = document.getElementById('app-offline'); if (el) { el.textContent = 'Saved on this device: works offline.'; el.hidden = false; } }
      });
      navigator.serviceWorker.ready.then(() => { const el = document.getElementById('app-offline'); if (el && navigator.serviceWorker.controller) { el.textContent = 'Saved on this device: works offline.'; el.hidden = false; } }).catch(() => {});
    });
  }

  const boot = () => { button(); showInstall(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
