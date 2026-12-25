/* Varro's study room (Dec 2026): a few classmates on one link, one true-or-false card at a time, the same card on
   every phone. Everyone answers alone (True, False or Not sure), the room sees only how it split, never who chose
   what; if it split, people talk and answer again; then the answer and the reason. The score is the room's: a card is
   cleared when everyone who answered ends up right. This is peer instruction (answer, compare, convince, answer again).
   VROOM.page(el, base) is room/; VROOM.home(el, base) is the row on the home page. Cards are the daily sprint's
   (VSPRINT.deal in assets/sprint.js), dealt from the room's code, so load sprint.js first.

   No server of Varro's and no accounts. Phones in a room talk through free public MQTT relays over WebSocket
   (BROKERS; every message goes to all of them and is applied once). The link's code never leaves the phones: the
   relay topic and an AES-GCM key are both derived from it, so a relay carries only sealed bytes under a random-looking
   topic. Inside are a random id made for this room and the taps, no names. Nothing is kept: a relay passes messages
   on and forgets them, so phones tell each other what happened so far when one joins or reconnects.

   The room is a set of small facts that only grow, so every phone reaches the same picture in any order:
     p:<id>        someone is here (sent again every 25 s; quiet for 60 s means gone)
     g:<q>         the room moved to card q (g:0 starts it)
     a:<q>:<r>:<id> an answer in round r (1 alone, 2 after talking): 1 true, 0 false, 2 not sure. The first one stands.
     r:<q>:<r>     round r of card q is shown to the room
     m:<k>         eight more cards
   Counts (anonymous): room/open/<course>, room/start/<course>/<people>, room/done/<course>/<cleared>-of-<n>/<people>,
   share/room. Trying things: window.VROOM_BROKERS = [urls] or window.VROOM_NET = (code, onMsg, onState) => ({ send,
   close }) before this file swaps the relays (tools/room_test.mjs runs three phones against a local broker);
   window.VROOM_QS = '?r=…&c=…' stands in for the address where a page cannot change its own (a preview). */
(() => {
  const BROKERS = window.VROOM_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const SET = 8, BEAT = 25000, GONE = 60000;
  const COURSES = [['math-101', 'MATH-101'], ['ece-100', 'ECE-100'], ['math-195', 'MATH-195'], ['comp-113', 'COMP-113'], ['phys-150', 'PHYS-150']];
  const CODE = (c) => (COURSES.find((x) => x[0] === c) || [c, c])[1];
  const enc = new TextEncoder(), dec = new TextDecoder();
  const rid = (n, abc = 'abcdefghjkmnpqrstuvwxyz23456789') => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => abc[b % abc.length]).join('');
  const count = (p, t) => { try { window.VARRO_EV && window.VARRO_EV(p, t); } catch (e) {} };

  /* ---- the wire: just enough MQTT 3.1.1 over WebSocket (connect, subscribe, publish at QoS 0, ping) ---- */
  function mqtt(url, topic, onData, onState) {
    let ws = null, buf = new Uint8Array(0), ping = null, dead = false, tries = 0, up = false, timer = null;
    const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
    const pkt = (type, body) => { const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n); const out = new Uint8Array(1 + len.length + body.length); out[0] = type; out.set(len, 1); out.set(body, 1 + len.length); return out; };
    const down = () => { clearInterval(ping); if (up) { up = false; onState(); } };
    const again = () => { if (dead || timer) return; timer = setTimeout(() => { timer = null; open(); }, Math.min(15000, 800 * 2 ** tries++)); };
    function open() {
      if (dead) return;
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { return again(); }
      const me = ws; buf = new Uint8Array(0); ws.binaryType = 'arraybuffer';
      ws.onopen = () => me.send(pkt(0x10, [...str('MQTT'), 4, 2, 0, 45, ...str('vr' + rid(14))]));
      ws.onmessage = (e) => {
        const add = new Uint8Array(e.data), nb = new Uint8Array(buf.length + add.length); nb.set(buf); nb.set(add, buf.length); buf = nb;
        for (;;) {
          if (buf.length < 2) return;
          let rem = 0, mul = 1, i = 1, done = false;
          for (; i < buf.length && i < 5; i++) { rem += (buf[i] & 127) * mul; mul *= 128; if (!(buf[i] & 128)) { done = true; i++; break; } }
          if (!done || buf.length < i + rem) return;
          const type = buf[0] >> 4, body = buf.subarray(i, i + rem);
          if (type === 2) { if (body[1] === 0) me.send(pkt(0x82, [0, 1, ...str(topic), 0])); else me.close(); }
          else if (type === 9) { up = true; tries = 0; onState(); clearInterval(ping); ping = setInterval(() => { try { me.send(new Uint8Array([0xC0, 0])); } catch (x) {} }, 20000); }
          else if (type === 3) { const tl = (body[0] << 8) | body[1], skip = 2 + tl + (buf[0] & 6 ? 2 : 0); try { onData(body.slice(skip)); } catch (x) {} }
          buf = buf.slice(i + rem);
        }
      };
      ws.onclose = () => { if (ws !== me) return; down(); again(); };
      ws.onerror = () => { try { me.close(); } catch (e) {} };
    }
    open();
    return {
      up: () => up,
      pub: (bytes) => { if (!up) return false; const t = str(topic), body = new Uint8Array(t.length + bytes.length); body.set(t); body.set(bytes, t.length); try { ws.send(pkt(0x30, body)); return true; } catch (e) { return false; } },
      close: () => { dead = true; clearTimeout(timer); down(); try { ws && ws.close(); } catch (e) {} },
    };
  }

  /* the room's net: every relay at once, sealed with a key made from the code */
  async function relays(code, onMsg, onState) {
    const h = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
    const key = await crypto.subtle.importKey('raw', await h('varro room key ' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const topic = 'varro/room/' + Array.from((await h('varro room topic ' + code)).subarray(0, 12), (b) => b.toString(16).padStart(2, '0')).join('');
    const got = async (p) => { try { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.subarray(0, 12) }, key, p.subarray(12)); onMsg(JSON.parse(dec.decode(pt))); } catch (e) {} };
    const conns = BROKERS.map((u) => mqtt(u, topic, got, () => onState(conns.some((c) => c.up()))));
    return {
      send: async (o) => { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(o)))), out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); conns.forEach((c) => c.pub(out)); },
      close: () => conns.forEach((c) => c.close()),
    };
  }

  /* ---- the room: facts in, one picture out ---- */
  const seedOf = (code) => { let h = 7; for (const ch of code) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0; return Math.abs(h) || 1; };
  const deckFor = (code, course) => window.VSPRINT.deal(seedOf(code), [course]);

  function picture(log, deck, me, present) {
    let q = -1, sets = 1;
    for (const k in log) { if (k[0] === 'g') q = Math.max(q, +k.slice(2)); else if (k[0] === 'm') sets++; }
    const total = Math.min(deck.length, SET * sets);
    const ans = (i, r) => { const o = {}, pre = `a:${i}:${r}:`; for (const k in log) if (k.startsWith(pre)) o[k.slice(pre.length)] = log[k].v; return o; };
    const tally = (o) => { const t = [0, 0, 0]; for (const id in o) t[o[id]]++; return t; };
    const split = (o) => { const v = Object.values(o); return v.length > 1 && (v.includes(2) || v.some((x) => x !== v[0])); };
    const card = (i) => { const a1 = ans(i, 1), a2 = ans(i, 2), fin = { ...a1, ...a2 }, truth = deck[i][2], right = (o) => Object.values(o).filter((x) => x === truth).length; return { i, a1, a2, fin, truth, talked: !!log[`r:${i}:1`] && split(a1), n1: Object.keys(a1).length, n: Object.keys(fin).length, right1: right(a1), right: right(fin), cleared: Object.keys(fin).length > 0 && right(fin) === Object.keys(fin).length }; };
    const P = { q, total, here: present.length, present, more: deck.length > total };
    if (q < 0) return { ...P, at: 'lobby' };
    if (q >= total) { const cards = []; for (let i = 0; i < total; i++) cards.push(card(i)); return { ...P, at: 'end', cards }; }
    const c = card(q), shown1 = !!log[`r:${q}:1`], shown2 = !!log[`r:${q}:2`];
    const round = !shown1 ? 1 : c.talked && !shown2 ? 2 : 0, cur = round === 2 ? c.a2 : c.a1;
    return { ...P, at: round ? 'answer' : 'reveal', round, c, mine: round ? cur[me] : c.fin[me], answered: Object.keys(cur).length, waiting: present.filter((id) => cur[id] == null).length, t1: tally(c.a1), tf: tally(c.fin) };
  }

  const CSS = `.rm-tag{font:800 12px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#1F4FE0}
.rm h1{font:900 clamp(72px,19vw,150px)/.84 Inter,sans-serif;letter-spacing:-.07em;margin:10px 0 14px}.rm h1 em{font-style:normal;color:#1F4FE0}
.rm-lede{margin:0 0 22px;color:#777;font-weight:700;max-width:40ch}
.rm-ch{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px}.rm-ch button{min-height:44px;padding:0 14px;border:1px solid #111;background:#fff;color:#111;font:800 14px Inter,sans-serif;cursor:pointer}.rm-ch button[aria-pressed=true]{background:#111;color:#fff}
.rm-go{display:block;width:100%;min-height:60px;border:0;background:#1F4FE0;color:#fff;font:800 19px Inter,sans-serif;cursor:pointer;text-align:center;text-decoration:none;line-height:60px;margin-top:10px}
.rm-go.ghost{background:#fff;color:#111;border:2px solid #111;line-height:56px}.rm-go.quiet{background:none;color:#777;min-height:44px;line-height:44px;font-size:15px;text-decoration:underline}
.rm-steps{list-style:none;margin:0 0 22px;padding:0;border-top:1px solid #111}.rm-steps li{display:flex;gap:14px;align-items:baseline;padding:12px 0;border-bottom:1px solid #E3E3E3;font-weight:700}.rm-steps b{font:900 20px Inter,sans-serif;color:#1F4FE0;width:1ch}
.rm-safe{margin:18px 0 0;padding:12px 14px;border-left:4px solid #1F4FE0;font-weight:700;color:#111}.rm-safe a{color:inherit}
.rm-here{display:flex;align-items:center;gap:10px;margin:0 0 18px;font:800 15px Inter,sans-serif}.rm-dots{display:flex;flex-wrap:wrap;gap:4px}.rm-dots i{width:18px;height:18px;background:#111}.rm-dots i.me{background:#1F4FE0}.rm-dots i.w{background:#fff;border:2px solid #111}
.rm-top{display:flex;justify-content:space-between;align-items:baseline;margin:22px 0 10px;font:800 14px Inter,sans-serif;color:#777}
.rm-card{border:2px solid #111;background:#fff;min-height:190px;display:flex;flex-direction:column;justify-content:center;padding:22px 18px;font:800 22px/1.3 Inter,sans-serif;letter-spacing:-.01em;overflow-x:auto}
.rm-card code,.rm-list code{font:600 .8em/1.4 ui-monospace,Menlo,Consolas,monospace;background:#F2F2F2;padding:1px 4px;letter-spacing:0}
.rm-three{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.rm-three button{min-height:60px;border:2px solid #111;background:#fff;color:#111;font:800 18px Inter,sans-serif;cursor:pointer}.rm-three button:last-child{grid-column:1/-1;min-height:48px;font-size:16px;border-width:1px}.rm-three button[aria-pressed=true]{background:#111;color:#fff}.rm-three button:disabled{cursor:default;opacity:1}.rm-three button:disabled:not([aria-pressed=true]){color:#BBB;border-color:#E3E3E3}
.rm-say{margin:18px 0 0;font:900 24px/1.15 Inter,sans-serif;letter-spacing:-.03em}.rm-say small{display:block;font:700 15px/1.4 Inter,sans-serif;letter-spacing:0;color:#777;margin-top:6px}
.rm-bars{margin:14px 0 0;border-top:1px solid #111}.rm-bar{display:grid;grid-template-columns:84px 1fr 28px;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #E3E3E3;font:800 15px Inter,sans-serif}.rm-bar span:nth-child(2){height:18px;background:#F2F2F2}.rm-bar i{display:block;height:100%;background:#111}.rm-bar.ok i{background:#1F4FE0}.rm-bar.ok span:first-child{color:#1F4FE0}.rm-bar b{text-align:right;font-variant-numeric:tabular-nums}.rm-bar.you span:first-child::after{content:" · you";color:#777;font-weight:700}
.rm-why{margin:14px 0 0;font-weight:700}.rm-why b{font:900 24px Inter,sans-serif;letter-spacing:-.03em;display:block;margin-bottom:4px}.rm-why b.t{color:#1F4FE0}
.rm-lift{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:14px 0;border-bottom:1px solid #E3E3E3;font-weight:700}.rm-lift b{font:900 24px Inter,sans-serif;letter-spacing:-.04em;white-space:nowrap}.rm-lift:first-of-type{border-top:1px solid #111;margin-top:22px}
.rm-score{font:900 clamp(96px,26vw,170px)/.84 Inter,sans-serif;letter-spacing:-.07em;margin:14px 0 4px;font-variant-numeric:tabular-nums}.rm-score small{font:800 18px/1.2 Inter,sans-serif;letter-spacing:0;color:#777;margin-left:8px}
.rm-strip{display:flex;flex-wrap:wrap;gap:4px;margin:12px 0 18px}.rm-strip i{width:18px;height:18px;background:#1F4FE0}.rm-strip i.x{background:#fff;border:2px solid #111}
.rm-list{border-top:1px solid #111;margin-top:26px}.rm-list h2{font:900 15px Inter,sans-serif;margin:12px 0 0}.rm-list div{padding:12px 0;border-bottom:1px solid #E3E3E3;font-weight:700}.rm-list small{display:block;color:#777;font-weight:600;font-size:14px;margin-top:2px}
.rm-off{margin:0 0 14px;padding:10px 14px;background:#111;color:#fff;font:800 14px Inter,sans-serif}
.rm button:focus-visible,.rm a:focus-visible{outline:3px solid #1F4FE0;outline-offset:2px}
@media(min-width:1100px){.rm{max-width:620px}}`;
  const style = () => { if (!document.getElementById('vroom-css')) { const s = document.createElement('style'); s.id = 'vroom-css'; s.textContent = CSS; document.head.appendChild(s); } };
  const tex = (el) => { if (window.renderMathInElement) try { renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) {} };
  const mine = () => { try { const P = JSON.parse(localStorage.getItem('stoa:plan') || '{}'); if (P.picked || (P.off && Object.keys(P.off).length)) { const m = COURSES.map((x) => x[0]).filter((x) => !(P.off || {})[x]); if (m.length) return m; } } catch (e) {} return COURSES.map((x) => x[0]); };
  const people = (n) => (n === 1 ? 'Only you so far' : `${n} in the room`);
  const SAFE = (base) => `<p class="rm-safe">No names, no sign-up. The room sees how many chose each answer, never who. <a href="${base}about/">How Varro treats you</a></p>`;

  function page(el, base = '../') {
    style(); el.classList.add('rm');
    const D = (window.VSPRINT || {}).D || {}, qs = new URLSearchParams(window.VROOM_QS != null ? window.VROOM_QS : location.search);
    const put = (html) => { el.innerHTML = html; tex(el); };
    const code = /^[a-z0-9]{6,16}$/.test(qs.get('r') || '') ? qs.get('r') : null, course = D[qs.get('c')] ? qs.get('c') : null;
    if (!code || !course) return door();

    /* the front door: pick a course, open a room */
    function door() {
      let c = mine().find((x) => D[x]) || 'math-101';
      const draw = () => {
        put(`<div class="rm-tag">Study together</div><h1>Room<em>.</em></h1><p class="rm-lede">One link, a few classmates, eight cards. Nobody is marked: the room gets them right together.</p>
<ol class="rm-steps"><li><b>1</b><span>Everyone answers alone. Not sure is an answer.</span></li><li><b>2</b><span>The room sees how it split, not who.</span></li><li><b>3</b><span>Talk it over, answer again, then the reason.</span></li></ol>
<div class="rm-ch" role="group" aria-label="Course">${COURSES.filter((x) => D[x[0]]).map(([id, name]) => `<button type="button" data-c="${id}" aria-pressed="${id === c}">${name}</button>`).join('')}</div>
<button type="button" class="rm-go" id="rm-open" style="margin-top:0">Open a room</button>${SAFE(base)}`);
        el.querySelectorAll('.rm-ch button').forEach((b) => (b.onclick = () => { c = b.dataset.c; draw(); }));
        el.querySelector('#rm-open').onclick = () => { const to = `?r=${rid(10)}&c=${c}`; if (window.VROOM_QS != null) { window.VROOM_QS = to; page(el, base); } else location.search = to; };
      };
      draw();
    }

    /* inside a room */
    const deck = deckFor(code, course), log = {}, seen = {}, KEY = 'vroom:' + code;
    let me; try { me = sessionStorage.getItem(KEY) || rid(8); sessionStorage.setItem(KEY, me); } catch (e) { me = rid(8); }
    let net = null, online = false, ever = false, beat = 0, lastFull = 0, sig = '', counted = {}, hiTimer = null;
    const url = location.origin + location.pathname + `?r=${code}&c=${course}`;
    const present = () => { const now = Date.now(), out = [me]; for (const k in log) if (k[0] === 'p') { const id = k.slice(2); if (id !== me && log[k].on && now - (seen[id] || 0) < GONE) out.push(id); } return out.sort(); };
    const apply = (ev) => { if (!ev || typeof ev.k !== 'string' || ev.k.length > 60) return false; const old = log[ev.k]; if (ev.k[0] === 'p') { if (old && old.n >= ev.n) return false; } else if (old) return false; log[ev.k] = ev; return true; };
    const send = (o) => { if (net) net.send({ f: me, ...o }); };
    const say = (ev) => { if (apply(ev)) { send({ e: [ev] }); tick(); } };
    const hello = () => { log['p:' + me] = { k: 'p:' + me, n: ++beat, on: 1 }; send({ hi: 1, e: Object.values(log) }); lastFull = Date.now(); };
    const onMsg = (m) => {
      if (!m || typeof m.f !== 'string' || m.f === me) return;
      seen[m.f] = Date.now(); let ch = false;
      if (Array.isArray(m.e)) { if (m.e.length > 3) lastFull = Date.now(); for (const ev of m.e.slice(0, 2000)) ch = apply(ev) || ch; }
      if (m.hi) { setTimeout(() => send({ e: [log['p:' + me]] }), Math.random() * 300); clearTimeout(hiTimer); const asked = Date.now(); hiTimer = setTimeout(() => { if (lastFull < asked) { send({ e: Object.values(log) }); lastFull = Date.now(); } }, 80 + Math.random() * 600); }
      tick();
    };
    const onState = (up) => { online = up; if (up) { ever = true; hello(); } tick(); };

    function tick() {
      const pr = present(), V = picture(log, deck, me, pr);
      /* the room moves itself: once everyone here has answered, show the round */
      if (V.at === 'answer' && V.answered > 0 && V.waiting === 0) { const k = `r:${V.q}:${V.round}`; if (pr[0] === me) return say({ k }); setTimeout(() => { if (!log[k] && picture(log, deck, me, present()).waiting === 0) say({ k }); }, 1500 + Math.random() * 800); }
      const s = JSON.stringify([online, ever, V.at, V.q, V.round, V.mine, V.answered, V.waiting, V.here, V.total, V.tf, V.cards && V.cards.map((c) => [c.right, c.n])]);
      if (s === sig) return; sig = s; draw(V);
    }

    const dots = (V, cur) => `<span class="rm-dots" aria-hidden="true">${V.present.map((id) => `<i class="${id === me ? 'me' : ''}${cur && cur[id] == null ? ' w' : ''}"></i>`).join('')}</span>`;
    const bars = (t, truth, my) => { const mx = Math.max(1, t[0] + t[1] + t[2]); return `<div class="rm-bars">${[[1, 'True'], [0, 'False'], [2, 'Not sure']].map(([v, name]) => `<div class="rm-bar${truth === v ? ' ok' : ''}${my === v ? ' you' : ''}"><span>${name}</span><span><i style="width:${(100 * t[v]) / mx}%"></i></span><b>${t[v]}</b></div>`).join('')}</div>`; };
    const share = async (btn, text, what) => { count('share/room', what); try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text + '\n' + url); btn.textContent = 'Link copied. Paste it in the chat'; } catch (e) { btn.textContent = 'Copy this page’s address to invite'; } };

    function draw(V) {
      const off = ever && !online ? '<p class="rm-off" role="status">Reconnecting to the room…</p>' : '';
      if (!ever) return put(`<div class="rm-tag">${CODE(course)}</div><h1>Room<em>.</em></h1><p class="rm-lede" role="status" id="rm-wait">Opening the room…</p>`);
      if (V.at === 'lobby') {
        if (!counted.open) { counted.open = 1; count('room/open/' + course, 'Room opened · ' + CODE(course)); }
        put(`${off}<div class="rm-tag">${CODE(course)} · ${V.total} cards</div><h1>Room<em>.</em></h1>
<div class="rm-here" role="status">${dots(V)}<span>${people(V.here)}</span></div>
<button type="button" class="rm-go" id="rm-inv" style="margin-top:0">Invite classmates</button><button type="button" class="rm-go ghost" id="rm-start">${V.here > 1 ? 'Start for everyone' : 'Start'}</button>
<p class="rm-lede" style="margin-top:18px">Answer alone, see how the room split, talk, answer again. The score belongs to the room.</p>${SAFE(base)}`);
        el.querySelector('#rm-inv').onclick = (e) => share(e.currentTarget, `Study room for ${CODE(course)} on Varro. Same cards for all of us: answer, compare, talk it over. No names, no sign-up. Join:`, 'Room invite');
        el.querySelector('#rm-start').onclick = () => { count(`room/start/${course}/${V.here}`, `Room started · ${V.here}`); say({ k: 'g:0' }); };
        return;
      }
      if (V.at === 'answer') {
        const c = V.c, cd = deck[V.q], cur = V.round === 2 ? c.a2 : c.a1, done = V.mine != null;
        put(`${off}<div class="rm-top"><span class="rm-tag">${CODE(course)} · ${V.q + 1} of ${V.total}</span><span>${V.round === 2 ? 'After talking' : 'On your own'}</span></div>
<div class="rm-card"><span>${cd[1]}</span></div>
${V.round === 2 ? `<p class="rm-say">The room is split. Talk it over.<small>Say why you chose yours. Then answer again: changing your mind is the point.</small></p>${bars(V.t1, null, c.a1[me])}` : ''}
<div class="rm-three" role="group" aria-label="Your answer">${[[0, 'False'], [1, 'True'], [2, 'Not sure']].map(([v, name]) => `<button type="button" data-v="${v}" aria-pressed="${V.mine === v}"${done ? ' disabled' : ''}>${name}</button>`).join('')}</div>
<div class="rm-here" role="status" style="margin-top:18px">${dots(V, cur)}<span>${done ? (V.waiting ? `Waiting for ${V.waiting}` : 'Everyone is in') : `${V.answered} of ${V.here} answered`}</span></div>
${done && V.waiting ? '<button type="button" class="rm-go quiet" id="rm-skip">Don’t wait</button>' : ''}`);
        el.querySelectorAll('.rm-three button').forEach((b) => (b.onclick = () => say({ k: `a:${V.q}:${V.round}:${me}`, v: +b.dataset.v })));
        const sk = el.querySelector('#rm-skip'); if (sk) sk.onclick = () => say({ k: `r:${V.q}:${V.round}` });
        return;
      }
      if (V.at === 'reveal') {
        const c = V.c, cd = deck[V.q], all = c.right === c.n, last = V.q + 1 >= V.total;
        const line = c.talked ? (c.right > c.right1 ? 'Talking helped.' : all ? 'The room got there.' : 'A hard one. Now you all know.') : c.n > 1 ? (all ? 'The whole room agreed, and was right.' : c.right === 0 ? 'The whole room fell for it. Good one to have met today.' : 'Now you all know.') : '';
        put(`${off}<div class="rm-top"><span class="rm-tag">${CODE(course)} · ${V.q + 1} of ${V.total}</span><span>${c.cleared ? 'Cleared' : 'Still open'}</span></div>
<div class="rm-card"><span>${cd[1]}</span></div>
<div class="rm-why"><b class="${cd[2] ? 't' : ''}">${cd[2] ? 'True.' : 'False.'}</b>${cd[3]}</div>
${c.n > 1 ? bars(V.tf, c.truth, V.mine) : ''}
${c.talked ? `<div class="rm-lift"><span>Right before talking</span><b>${c.right1} of ${c.n1}</b></div><div class="rm-lift"><span>Right after</span><b>${c.right} of ${c.n}</b></div>` : ''}
${line ? `<p class="rm-say">${line}</p>` : ''}
<button type="button" class="rm-go" id="rm-next" style="margin-top:18px">${last ? 'See how the room did' : 'Next card'}</button>`);
        el.querySelector('#rm-next').onclick = () => say({ k: 'g:' + (V.q + 1) });
        window.scrollTo(0, 0);
        return;
      }
      /* the end: the room's result, then what is still open */
      const cs = V.cards.filter((c) => c.n), cleared = cs.filter((c) => c.cleared).length, size = Math.max(1, ...cs.map((c) => c.n));
      const talked = cs.filter((c) => c.talked), b = talked.reduce((s, c) => s + c.right1, 0), a = talked.reduce((s, c) => s + c.right, 0);
      const open = cs.filter((c) => !c.cleared), k = `${V.total}`;
      if (!counted[k]) { counted[k] = 1; count(`room/done/${course}/${cleared}-of-${cs.length}/${size}`, `Room · ${cleared} of ${cs.length} · ${size} people`); }
      put(`${off}<div class="rm-tag">${CODE(course)} · ${size > 1 ? `${size} classmates` : 'on your own'}</div><div class="rm-score">${cleared}<small>of ${cs.length} cleared${size > 1 ? ' together' : ''}</small></div>
<div class="rm-strip" aria-hidden="true">${cs.map((c) => `<i class="${c.cleared ? '' : 'x'}"></i>`).join('')}</div>
${talked.length && a > b ? `<div class="rm-lift"><span>Answers that talking turned right</span><b>+${a - b}</b></div>` : ''}
<button type="button" class="rm-go" id="rm-share">Send to the group chat</button>${V.more ? '<button type="button" class="rm-go ghost" id="rm-more">Eight more cards</button>' : ''}
${open.length ? `<div class="rm-list"><h2>Still open for the room</h2>${open.map((c) => `<div>${deck[c.i][1]}<small>${deck[c.i][2] ? 'True' : 'False'}. ${deck[c.i][3]}${c.fin[me] != null && c.fin[me] !== c.truth ? ' · one for you too' : ''}</small></div>`).join('')}</div>` : '<p class="rm-say">Every card cleared.<small>Nobody left behind on any of them.</small></p>'}`);
      el.querySelector('#rm-share').onclick = (e) => share(e.currentTarget, `Varro study room · ${CODE(course)}\n${size > 1 ? `${size} of us cleared` : 'Cleared'} ${cleared} of ${cs.length} cards${size > 1 ? ' together' : ''}\n${cs.map((c) => (c.cleared ? '🟦' : '⬜')).join('')}\nThe room is still open:`, 'Room result');
      const mo = el.querySelector('#rm-more'); if (mo) mo.onclick = () => say({ k: 'm:' + V.total });
      window.scrollTo(0, 0);
    }

    put(`<div class="rm-tag">${CODE(course)}</div><h1>Room<em>.</em></h1><p class="rm-lede" role="status" id="rm-wait">Opening the room…</p>`);
    setTimeout(() => { const w = el.querySelector('#rm-wait'); if (w && !ever) w.innerHTML = `Can’t reach the room yet. Check the connection, or switch between Wi-Fi and mobile data. Still trying…<br><a href="${base}sprint/">Practise on your own meanwhile</a>`; }, 9000);
    (window.VROOM_NET || relays)(code, onMsg, onState).then((n) => { net = n; }, () => { const w = el.querySelector('#rm-wait'); if (w) w.textContent = 'This browser can’t open a room. Try a newer one.'; });
    setInterval(() => { if (online && !document.hidden) { const ev = { k: 'p:' + me, n: ++beat, on: 1 }; log[ev.k] = ev; send({ e: [ev] }); } tick(); }, BEAT);
    setInterval(tick, 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && online) hello(); });
    addEventListener('pagehide', () => { const ev = { k: 'p:' + me, n: ++beat, on: 0 }; log[ev.k] = ev; send({ e: [ev] }); });
    window.VROOM.state = () => picture(log, deck, me, present()); // for tests
  }

  /* the home page: one row */
  function home(el, base = '') {
    el.innerHTML = `<style>#room a{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:16px 0;border-bottom:1px solid #E3E3E3;color:#111;text-decoration:none}#room b{display:block;font:900 22px Inter,system-ui,sans-serif;letter-spacing:-.02em}#room small{display:block;color:#777;font:700 14px Inter,sans-serif;margin-top:2px}#room .go{flex:none;font:800 15px Inter,sans-serif;background:#fff;color:#111;border:1px solid #111;padding:12px 16px;white-space:nowrap}#room a:hover b{color:#1F4FE0}</style>
<a href="${base}room/"><span><b>Study room</b><small>Same cards with classmates, live. No names.</small></span><span class="go">Open ›</span></a>`;
    el.hidden = false;
  }

  window.VROOM = { page, home, picture, deckFor, SET };
  const h = document.getElementById('room'); if (h) home(h, '');
})();
