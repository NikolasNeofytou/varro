/* Sketch it (25 Dec 2026): an answer kind for the PHYS engine, in every lab that runs on it (PHYS-150, ECE-100,
   MATH-195). The learner draws a curve freehand, left to right, with a finger or the mouse; it is checked against the
   true curve by the features that matter (where it starts, where it crosses zero, whether it is straight, whether it
   rings), not by pixel distance. A step uses it by carrying
     sketch: { x:[x0, x1], y:[lo, hi], f:(x) => y, xl, yl, guide?: y of a dashed level,
               over?: { f, y:[lo, hi], label, marks:[x…] }   a second panel above, on the same x axis (f above, f′ below)
               checks: [[what it must do, (u, xs) => true/false, gap?]] }
   u is the drawn curve sampled at the 57 columns xs. All checks right: the true curve is drawn over it with a match
   percentage. A miss names the features that are off and the drawing stays, to be drawn over. Two misses: the true
   curve is shown and the step moves on (the engine's give()). SK holds helpers for writing checks. */
(window.KINDS = window.KINDS || {}).sketch = (() => {
  const W = 360, Hh = 232, L = 40, Rm = 10, T = 12, B = 26, N = 56, OH = 96;
  const n1 = (v) => (+v).toFixed(1);
  const lab = (v) => { const s = Math.abs(v) < 1e-9 ? '0' : String(+v.toPrecision(3)); return s.replace('-', '−'); };
  const ticks = (a, b, n) => { const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw), out = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) out.push(+v.toPrecision(10)); return out; };
  const geom = (S) => ({ X: (x) => L + ((x - S.x[0]) / (S.x[1] - S.x[0])) * (W - L - Rm), Y: (y) => T + ((S.y[1] - y) / (S.y[1] - S.y[0])) * (Hh - T - B), xs: Array.from({ length: N + 1 }, (_, i) => S.x[0] + ((S.x[1] - S.x[0]) * i) / N) });
  function draw(S, u, show) {
    const { X, Y, xs } = geom(S), y0 = S.y[0] <= 0 && S.y[1] >= 0 ? Y(0) : Hh - B;
    let s = '';
    for (const t of ticks(S.x[0], S.x[1], 4)) { if (Math.abs(t - S.x[0]) > 1e-9) s += `<line x1="${n1(X(t))}" y1="${T}" x2="${n1(X(t))}" y2="${Hh - B}" stroke="#EEE"/>`; s += `<text x="${n1(X(t))}" y="${Hh - 9}" text-anchor="middle" font-size="10" fill="#777">${lab(t)}</text>`; }
    for (const t of ticks(S.y[0], S.y[1], 4)) { if (Math.abs(t) < 1e-9) continue; s += `<line x1="${L}" y1="${n1(Y(t))}" x2="${W - Rm}" y2="${n1(Y(t))}" stroke="#EEE"/><text x="${L - 5}" y="${n1(Y(t) + 3.5)}" text-anchor="end" font-size="10" fill="#777">${lab(t)}</text>`; }
    s += `<line x1="${L}" y1="${T}" x2="${L}" y2="${Hh - B}" stroke="#111"/><line x1="${L}" y1="${n1(y0)}" x2="${W - Rm}" y2="${n1(y0)}" stroke="#111"/>`;
    if (S.guide != null) s += `<line x1="${L}" y1="${n1(Y(S.guide))}" x2="${W - Rm}" y2="${n1(Y(S.guide))}" stroke="#777" stroke-dasharray="3 3"/>`;
    s += `<text x="${W - Rm}" y="${n1(y0 - 6)}" text-anchor="end" font-size="11" fill="#111">${S.xl || ''}</text><text x="${L + 6}" y="${T + 9}" font-size="11" fill="#111">${S.yl || ''}</text>`;
    if (show) s += `<path d="${xs.map((x, i) => (i ? 'L' : 'M') + n1(X(x)) + ' ' + n1(Y(Math.max(S.y[0], Math.min(S.y[1], S.f(x)))))).join('')}" fill="none" stroke="#1F4FE0" stroke-width="2.6" stroke-dasharray="6 4"/>`;
    let d = '', pen = false; for (let i = 0; i <= N; i++) { if (u[i] == null) { pen = false; continue; } d += (pen ? 'L' : 'M') + n1(X(xs[i])) + ' ' + n1(Y(u[i])); pen = true; }
    s += `<path d="${d}" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<svg class="crv" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Your sketch">${s}</svg>`;
  }
  function overSVG(S) {
    const O = S.over, { X, xs } = geom(S), OY = (y) => 8 + ((O.y[1] - y) / (O.y[1] - O.y[0])) * (OH - 16), z = O.y[0] <= 0 && O.y[1] >= 0 ? OY(0) : OH - 8;
    return `<svg class="crv" viewBox="0 0 ${W} ${OH}" role="img" aria-label="${O.label || 'The given curve'}"><line x1="${L}" y1="4" x2="${L}" y2="${OH - 4}" stroke="#111"/><line x1="${L}" y1="${n1(z)}" x2="${W - Rm}" y2="${n1(z)}" stroke="#111"/>${(O.marks || []).map((m) => `<line x1="${n1(X(m))}" y1="4" x2="${n1(X(m))}" y2="${OH - 4}" stroke="#1F4FE0" stroke-dasharray="3 3"/><circle cx="${n1(X(m))}" cy="${n1(OY(O.f(m)))}" r="4" fill="#1F4FE0"/>`).join('')}<polyline points="${xs.map((x) => n1(X(x)) + ',' + n1(OY(O.f(x)))).join(' ')}" fill="none" stroke="#111" stroke-width="2.5"/><text x="${L + 6}" y="14" font-size="11" fill="#111">${O.label || ''}</text></svg>`;
  }
  return {
    html: (st) => `${st.sketch.over ? `<div class="skover">${overSVG(st.sketch)}</div>` : ''}<div class="skw dragw"></div><p class="hint">Draw it with your finger, left to right. Draw over any part to change it.</p><div class="skb"><button type="button" class="chkc" disabled>Check my curve</button><button type="button" class="skclr">Clear</button></div>`,
    bind(st, h) {
      const S = st.sketch, app = document.getElementById('app'), wrap = app.querySelector('.skw'), btn = app.querySelector('.chkc'), clr = app.querySelector('.skclr'), { xs } = geom(S);
      let u = new Array(N + 1).fill(null), last = null, done = false, show = false;
      const paint = () => { wrap.innerHTML = draw(S, u, show); btn.disabled = done || u.filter((v) => v != null).length < 0.85 * (N + 1); };
      paint();
      const at = (e) => { const r = wrap.querySelector('svg').getBoundingClientRect(), sx = ((e.clientX - r.left) / r.width) * W, sy = ((e.clientY - r.top) / r.height) * Hh; return [Math.max(0, Math.min(N, Math.round(((sx - L) / (W - L - Rm)) * N))), Math.max(S.y[0], Math.min(S.y[1], S.y[1] - ((sy - T) / (Hh - T - B)) * (S.y[1] - S.y[0])))]; };
      const put = (e) => { const [c, v] = at(e); if (last) { const [c0, v0] = last, a = Math.min(c0, c), b = Math.max(c0, c); for (let i = a; i <= b; i++) u[i] = c === c0 ? v : v0 + ((v - v0) * (i - c0)) / (c - c0); } else u[c] = v; last = [c, v]; paint(); };
      wrap.addEventListener('pointerdown', (e) => { if (done) return; e.preventDefault(); try { wrap.setPointerCapture(e.pointerId); } catch (x) {} last = null; put(e); });
      wrap.addEventListener('pointermove', (e) => { if (done || last == null) return; put(e); });
      const up = () => { last = null; }; wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
      clr.onclick = () => { if (done) return; u = new Array(N + 1).fill(null); paint(); };
      const check = () => {
        if (done) return;
        for (let i = 0; i <= N; i++) if (u[i] == null) { let j = i; while (j <= N && u[j] == null) j++; u[i] = j <= N ? u[j] : u[i - 1]; }
        const bad = S.checks.filter(([, f]) => !f(u, xs));
        const err = xs.reduce((s, x, i) => s + Math.abs(u[i] - S.f(x)), 0) / (N + 1) / (S.y[1] - S.y[0]), pct = Math.max(0, Math.min(100, Math.round(100 * (1 - err / 0.28))));
        if (!bad.length) { done = show = true; paint(); clr.hidden = true; return h.ok(`✓ Right: ${pct}% match with the true curve (dashed blue).`); }
        h.no(bad[0][2] || st.gap, 'Not yet.' + bad.map((b) => '<br>· ' + b[0]).join('')); bad.slice(1).forEach((b) => b[2] && h.miss(b[2]));
        if (h.tries() >= 2) { done = show = true; paint(); clr.hidden = true; h.give('The dashed blue line is the true curve.'); } else paint();
      };
      btn.onclick = check;
      window.LAB_SOLVE = () => { u = xs.map((x) => Math.max(S.y[0], Math.min(S.y[1], S.f(x)))); check(); };
      window.LAB_WRONG = () => { u = xs.map(() => S.y[0] + 0.93 * (S.y[1] - S.y[0])); check(); };
    },
  };
})();
/* helpers for a sketch step's checks: u is the drawn curve, xs its x values */
const SK = {
  at: (u, xs, x) => { let k = 0; for (let i = 1; i < xs.length; i++) if (Math.abs(xs[i] - x) < Math.abs(xs[k] - x)) k = i; return u[k]; },
  zeros: (u, xs, level = 0) => { const z = []; for (let i = 1; i < u.length; i++) if ((u[i - 1] < level) !== (u[i] < level)) z.push(xs[i - 1] + ((xs[i] - xs[i - 1]) * (level - u[i - 1])) / (u[i] - u[i - 1])); return z; },
  /* one straight line (r² of the best line), sloping the way sign says */
  straight: (u, xs, sign) => { const n = u.length, mx = xs.reduce((a, b) => a + b) / n, my = u.reduce((a, b) => a + b) / n; let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (u[i] - my); sxx += (xs[i] - mx) ** 2; syy += (u[i] - my) ** 2; } return (sign ? sxy * sign > 0 : true) && syy > 0 && (sxy * sxy) / (sxx * syy) > 0.95; },
  /* never climbs (dir −1) or never falls (dir +1) by more than slack */
  mono: (u, dir, slack) => { let ext = u[0]; for (const v of u) { if (dir < 0 ? v > ext + slack : v < ext - slack) return false; ext = dir < 0 ? Math.min(ext, v) : Math.max(ext, v); } return true; },
  tail: (u, k = 6) => u.slice(-k).reduce((a, b) => a + b) / k,
};
