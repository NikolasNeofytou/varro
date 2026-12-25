/* ECE-100 · Second-order RLC circuits (Nilsson 8.1–8.4), from the final pack (exam-second-order, mock finals).
   Notation as the notes: s1,2 = -α ± √(α² - ω0²), ωd = √(ω0² - α²); series α = R/2L, parallel α = 1/2RC, ω0 = 1/√LC.
   The recipe: v_C and i_L from before the switch (C open, L a wire at dc), carried across; the first slopes from
   di_L/dt = v_L/L and dv_C/dt = i_C/C; α against ω0 picks the form; the two constants from x(0) and x'(0).
   Times on screen in ms; α, ω0, ωd and the roots in rad/s (s⁻¹), as the paper asks. */
const VC = sb('v', 'C'), IC = sb('i', 'C');
/* a capacitor, vertical from y1 (top) to y2: two plates and a frosted pane between them that fills with its charge (q from -1 to 1) */
function cap(x, y1, y2, lab = '', { q = 0, side = 1, hot = false } = {}) {
  const m = (y1 + y2) / 2, c = hot ? CO : ink;
  let s = line(x, y1, x, m - 5, { c, w: 1.6 }) + line(x, m + 5, x, y2, { c, w: 1.6 });
  if (Math.abs(q) > 0.01) s += `<rect x="${N1(x - 15)}" y="${N1(m - 5)}" width="30" height="10" fill="${CO}" fill-opacity="${(0.06 + 0.3 * Math.min(1, Math.abs(q))).toFixed(3)}" filter="url(#gsoft)"/>`;
  s += line(x - 15, m - 5, x + 15, m - 5, { c: CO, w: 2.6 }) + line(x - 15, m + 5, x + 15, m + 5, { c: CO, w: 2.6 });
  if (Math.abs(q) > 0.05) s += txt(x - side * 20, q > 0 ? m - 7 : m + 15, '+', { a: side > 0 ? 'end' : 'start', size: 12, c: CO });
  if (lab) s += txt(x + side * 20, m + 4.5, lab, { a: side > 0 ? 'start' : 'end', size: 12 });
  return s;
}
/* natural response from x(0) = x0 with slope x'(0) = d0, for roots from α and ω0 (t in s) */
function nat(a, w0, x0, d0) {
  const D = a * a - w0 * w0;
  if (Math.abs(D) < 1e-6 * w0 * w0) { const B2 = d0 + a * x0; return (t) => (x0 + B2 * t) * Math.exp(-a * t); }
  if (D < 0) { const wd = Math.sqrt(-D), B2 = (d0 + a * x0) / wd; return (t) => Math.exp(-a * t) * (x0 * Math.cos(wd * t) + B2 * Math.sin(wd * t)); }
  const s1 = -a + Math.sqrt(D), s2 = -a - Math.sqrt(D), A1 = (d0 - s2 * x0) / (s1 - s2), A2 = x0 - A1;
  return (t) => A1 * Math.exp(s1 * t) + A2 * Math.exp(s2 * t);
}
const caseOf = (a, w0) => (Math.abs(a - w0) <= 1e-6 * w0 ? 'critically damped' : a < w0 ? 'underdamped' : 'overdamped');
/* numbers to read: rad/s with no decimals once large */
const rs = (v) => f3(v) + ' rad/s';
/* Pythagorean sets so α, ωd and ω0 come out whole: [ω0, α, ωd] */
const TRIPLES = [[1000, 600, 800], [1000, 800, 600], [1000, 280, 960], [500, 300, 400], [500, 400, 300], [2000, 1200, 1600], [2000, 1600, 1200], [250, 150, 200], [1300, 500, 1200]];
/* L (mH), C (µF) with 1/√LC = ω0 */
const LC_FOR = { 1000: [[100, 10], [50, 20], [200, 5], [25, 40]], 500: [[200, 20], [400, 10], [100, 40]], 2000: [[50, 5], [25, 10], [100, 2.5]], 250: [[400, 40], [800, 20]], 1300: [] };
const lcOf = (w0) => (LC_FOR[w0] && LC_FOR[w0].length ? pick(LC_FOR[w0]) : null);

/* the series loop: C (or a source) on the left, the switch and R on top, L on the right (and, with a source, C under L);
   i clockwise = out of the left part's + end */
function loopCirc({ R, L, C, closed = true, q = 0, i = 0, s = 0, labs = true, Vs = null, swLab = 't = 0' }) {
  const Lp = [[50, 86], [50, 26], [300, 26], [300, 118], [50, 118], [50, 104]];
  let o = wire([[50, 60], [50, 26], [72, 26]]) + wire([[122, 26], [140, 26]]) + wire([[210, 26], [300, 26], [300, 34]]) + wire([[50, 104], [50, 118], [300, 118]]);
  o += (Vs !== null ? bat(50, 60, 104, labs ? Vs + ' V' : '', { right: true }) : cap(50, 60, 104, labs ? C + ' µF' : '', { q, side: 1 })) + sw(72, 26, 122, 26, closed, swLab, { hot: closed });
  o += res(140, 26, 210, 26, labs ? R + ' Ω' : '');
  if (Vs === null) o += ind(300, 34, 300, 110, labs ? L + ' mH' : '', { e: Math.min(1, Math.abs(i)), side: -1 }) + wire([[300, 110], [300, 118]]);
  else o += ind(300, 34, 300, 70, labs ? L + ' mH' : '', { e: Math.min(1, Math.abs(i)), side: -1 }) + cap(300, 70, 118, labs ? C + ' µF' : '', { q, side: -1 });
  o += flow(Lp, s, i, { k: 30 });
  return o;
}
/* the parallel RLC: R, L and C side by side between two rails */
function parCirc({ R, L, C, labs = true, q = 0 }) {
  let o = wire([[60, 26], [300, 26]]) + wire([[60, 118], [300, 118]]);
  for (const x of [60, 180, 300]) o += wire([[x, 26], [x, 40]]) + wire([[x, 104], [x, 118]]);
  o += res(60, 40, 60, 104, labs ? R + ' Ω' : '') + ind(180, 40, 180, 104, labs ? L + ' mH' : '') + cap(300, 40, 104, labs ? C + ' µF' : '', { q, side: -1 });
  o += node(60, 26) + node(180, 26) + node(60, 118) + node(180, 118);
  return o;
}
/* several traces on one panel: [[f(ms), colour, label, width]], drawn up to scene time tc (ms) */
function traces(x, y, w, h, T, lo, hi, list, tc, { lab = '', tl = 't (ms)', marks = [] } = {}) {
  const X = (t) => x + (t / T) * w, Y = (v) => y + h - ((clamp(v, lo, hi) - lo) / (hi - lo)) * h;
  let s = line(x, y, x, y + h, { w: 1 }) + line(x, Y(0), x + w, Y(0), { w: 1 });
  for (const m of marks) s += line(X(m[0]), y, X(m[0]), y + h, { c: '#C9C9C9', dash: '3 3' }) + txt(X(m[0]), y + h + 13, m[1], { size: 10, c: '#777' });
  for (const [f, c, l, wd] of list) {
    let g = '', d = ''; const n = 140, tt = clamp(tc, 0, T);
    for (let k = 0; k <= n; k++) { const t = (T * k) / n; g += (k ? 'L' : 'M') + N1(X(t)) + ' ' + N1(Y(f(t))); }
    for (let k = 0; k <= n; k++) { const t = (tt * k) / n; d += (k ? 'L' : 'M') + N1(X(t)) + ' ' + N1(Y(f(t))); }
    s += `<path d="${g}" fill="none" stroke="#E3E3E3" stroke-width="1.4"/>`;
    if (tt > 0) s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${wd || 2.2}" stroke-linejoin="round"/><circle cx="${N1(X(tt))}" cy="${N1(Y(f(tt)))}" r="3.6" fill="${c}"/>`;
    if (l && tt > T * 0.85) s += txt(x + w + 4, Y(f(T)) + 4, l, { a: 'start', size: 10, c });
  }
  s += txt(x + 4, y + 2, lab, { a: 'start', size: 12, it: true }) + txt(x + w, Y(0) + 14, tl, { a: 'end', size: 11, it: true, c: '#777' });
  return s;
}

/* ---- 01 Three ways to settle: the same charged C into the same L, with R = 100, 200, 500 Ω ---- */
const K1 = { L: 0.1, C: 1e-5, V0: 10 }, K1R = [[100, CO, 'under'], [200, ink, 'critical'], [500, '#9A9A9A', 'over']];
const K1f = K1R.map(([R]) => { const a = R / (2 * K1.L), w0 = 1 / Math.sqrt(K1.L * K1.C), f = nat(a, w0, K1.V0, 0); return (tm) => f(tm / 1000); });
const K1pre = 0.5, K1k = 4, K1T = 14, K1dur = K1pre + K1T / K1k;
const k1t = (t) => (t - K1pre) * K1k;
function casesFig(t, ghost = true) {
  const tc = k1t(t), v = tc < 0 ? K1.V0 : K1f[0](tc);
  let s = loopCirc({ R: '100 · 200 · 500', L: 100, C: 10, closed: tc >= 0, q: v / K1.V0 });
  s += traces(34, 150, 290, 116, K1T, -6, 10.5, K1R.map(([R, c], j) => [K1f[j], c, ghost || tc > K1T * 0.9 ? R + ' Ω' : '', j ? 1.8 : 2.4]), tc < 0 ? 0 : tc, { lab: sb('v', 'C', ' (V)') });
  return svg(s, 360, 290, 'A charged capacitor discharging into a resistor and an inductor, for three resistances');
}
const CA_W = (ghost = true) => ({ dur: K1dur, draw: (t) => casesFig(t, ghost),
  read: (t) => { const c = k1t(t); return [['t', tms(c)]].concat(K1R.map(([R], j) => [R + ' Ω', V(c < 0 ? K1.V0 : K1f[j](c))])); },
  cap: (t) => { const c = k1t(t); return c < 0 ? 'C holds 10 V. L = 100 mH, C = 10 µF, so ω₀ = 1/√LC = 1000 rad/s.' : c < 3 ? 'α = R/2L: 500, 1000 and 2500 s⁻¹ against ω₀ = 1000.' : c < 7 ? '100 Ω: α < ω₀, so it rings and swings below zero.' : '200 Ω: α = ω₀, the fastest way down that never crosses. 500 Ω: slow, two real roots.'; } });
const quiet = (W) => ({ ...W, read: (t) => W.read(t).slice(0, 1), cap: () => '' });
const CA_P = () => { const W = quiet(CA_W(false)), a = K1pre + 0.05; return { title: 'Three ways to settle', scene: W, steps: [
  { q: 'Series RLC: $L = 100$ mH, $C = 10\\,\\mu$F. $\\omega_0 = 1/\\sqrt{LC}$ =', o: ['1000 rad/s', '100 rad/s', '10⁶ rad/s'], w: '$LC = 0.1 \\times 10^{-5} = 10^{-6}$, and $1/\\sqrt{10^{-6}} = 1000$.', at: K1pre - 0.2, gap: 'roots' },
  { q: 'With $R = 100\\,\\Omega$, $\\alpha = R/2L$ =', o: ['500 s⁻¹', '1000 s⁻¹', '5000 s⁻¹'], w: '$100/(2 \\times 0.1) = 500$. In series, more R means more α.', at: K1pre - 0.2, gap: 'alpha' },
  { q: '$\\alpha = 500 < \\omega_0 = 1000$. The 100 Ω curve will…', o: ['ring: swing below zero and back', 'sink to zero without crossing', 'drop to zero at once'], w: 'α < ω₀ gives complex roots: a decaying sine with $\\omega_d = \\sqrt{\\omega_0^2 - \\alpha^2} = 866$ rad/s.', at: a, to: K1pre + 5 / K1k, gap: 'case' },
  { q: 'Which R gets $v_C$ to zero fastest without ever crossing it?', o: ['200 Ω: α = ω₀, critically damped', '500 Ω: the biggest R damps most', '100 Ω: it falls first'], w: 'Critical damping is the edge: any less R rings, any more R is slower (one root gets close to 0).', at: K1pre + 5 / K1k, to: K1dur, gap: 'case' },
  { q: 'For 500 Ω the roots are…', o: ['two different real negatives', 'a complex pair', 'one double root at −1000'], w: '$\\alpha = 2500 > \\omega_0$: $s_{1,2} = -2500 \\pm \\sqrt{2500^2 - 1000^2} = -209, -4790$ s⁻¹. The −209 one is slow.', at: K1dur, gap: 'roots' },
] }; };
function rlcSet() {
  const series = Math.random() < 0.6, want = pick(['under', 'under', 'crit', 'over']);
  const [w0, a0] = pick(TRIPLES), lc = lcOf(w0); if (!lc) return null;
  const [Lm, Cu] = lc, Lh = Lm / 1000, Cf = Cu * 1e-6;
  const a = want === 'under' ? a0 : want === 'crit' ? w0 : pick([1.25, 1.3, 1.6, 2.5]) * w0;
  const R = series ? 2 * Lh * a : 1 / (2 * a * Cf);
  if (!(R >= 1 && R <= 20000) || Math.abs(R - Math.round(R * 10) / 10) > 1e-6) return null;
  return { series, Lm, Cu, Lh, Cf, R: Math.round(R * 10) / 10, a, w0 };
}
const CA_T = () => retry(() => {
  const S = rlcSet(); if (!S) return null;
  const { series, Lm, Cu, Lh, Cf, R, a, w0 } = S, cs = caseOf(a, w0), D = a * a - w0 * w0;
  const aWrong = series ? [R / Lh, 1 / (2 * R * Cf), R / (2 * Lm)] : [R / (2 * Lh), 1 / (R * Cf), 1 / (2 * R * Cu)];
  const fig = (k) => svg((series ? loopCirc({ R, L: Lm, C: Cu }) : parCirc({ R, L: Lm, C: Cu })) + (k >= 1 ? txt(60, 146, 'α = ' + rs(a), { a: 'start', size: 12, c: CO }) : '') + (k >= 2 ? txt(200, 146, 'ω₀ = ' + rs(w0), { a: 'start', size: 12, c: CO }) : '') + (k >= 3 ? txt(60, 164, cs, { a: 'start', size: 12, c: CO }) : ''), 360, 172);
  const steps = [
    { part: 'a', q: `${series ? 'Series' : 'Parallel'} RLC: $R = ${R}\\,\\Omega$, $L = ${Lm}$ mH, $C = ${Cu}\\,\\mu$F. $\\alpha$ =`, num: { v: a, u: 's⁻¹', miss: [[aWrong[0], 'alpha', series ? 'You left out the 2: $\\alpha = R/2L$.' : 'That is $R/2L$, the series formula. In parallel $\\alpha = 1/2RC$.'], [aWrong[1], 'alpha', series ? 'That is $1/2RC$, the parallel formula. In series $\\alpha = R/2L$.' : 'You left out the 2: $\\alpha = 1/2RC$.'], [aWrong[2], 'prefix', series ? 'L in henries: mH ÷ 1000.' : 'C in farads: µF × 10⁻⁶.']] }, w: series ? '$\\alpha = R/2L$, L in henries.' : '$\\alpha = 1/2RC$, C in farads.', line: series ? `$\\alpha = \\dfrac{${R}}{2(${Lh})} = ${f3(a)}$ s⁻¹` : `$\\alpha = \\dfrac{1}{2(${R})(${Cu}\\times10^{-6})} = ${f3(a)}$ s⁻¹`, gap: 'alpha' },
    { part: 'b', q: '$\\omega_0$ =', num: { v: w0, u: 'rad/s', miss: [[1 / (Lh * Cf), 'roots', 'That is $1/LC$, which is $\\omega_0^2$. Take the root.'], [1 / Math.sqrt(Lm * Cu), 'prefix', 'L in henries and C in farads before the root.'], [Math.sqrt(Lh * Cf), 'roots', 'It is one over the root.']] }, w: '$\\omega_0 = 1/\\sqrt{LC}$, the same for series and parallel.', line: `$\\omega_0 = 1/\\sqrt{(${Lh})(${Cu}\\times10^{-6})} = ${f3(w0)}$ rad/s`, gap: 'roots' },
    { part: 'c', q: 'So the response is…', o: [cs, ...['underdamped', 'critically damped', 'overdamped'].filter((x) => x !== cs)], w: 'Compare α with ω₀: α < ω₀ rings (underdamped), α = ω₀ critical, α > ω₀ overdamped.', line: `$\\alpha ${a < w0 - 1e-6 ? '<' : a > w0 + 1e-6 ? '>' : '='} \\omega_0$: ${cs}`, gap: 'case' },
  ];
  if (D < -1e-6) steps.push({ part: 'd', q: '$\\omega_d$ =', num: { v: Math.sqrt(-D), u: 'rad/s', miss: [[Math.sqrt(w0 * w0 + a * a), 'roots', 'It is $\\omega_0^2 - \\alpha^2$ under the root, a minus.'], [w0 - a, 'roots', 'Square them first: $\\sqrt{\\omega_0^2 - \\alpha^2}$.'], [-D, 'roots', 'Take the square root.']] }, w: '$\\omega_d = \\sqrt{\\omega_0^2 - \\alpha^2}$. The roots are $-\\alpha \\pm j\\omega_d$.', line: `$\\omega_d = \\sqrt{${w0}^2 - ${f3(a)}^2} = ${f3(Math.sqrt(-D))}$ rad/s, $s_{1,2} = -${f3(a)} \\pm j${f3(Math.sqrt(-D))}$`, gap: 'roots' });
  else if (D > 1e-6) { const s1 = -a + Math.sqrt(D), s2 = -a - Math.sqrt(D); steps.push({ part: 'd', q: 'The slower root $s_1 = -\\alpha + \\sqrt{\\alpha^2 - \\omega_0^2}$ =', num: { v: s1, u: 's⁻¹', miss: [[s2, 'roots', 'That is $s_2$, the fast one (the minus sign). $s_1$ is the one nearer 0.'], [-s1, 'roots', 'Roots of a passive circuit are negative.'], [-a + Math.sqrt(a * a + w0 * w0), 'roots', 'Under the root it is $\\alpha^2 - \\omega_0^2$.']] }, w: 'Both roots are real and negative. The one nearer zero dies slowest and sets how long it takes.', line: `$s_{1,2} = -${f3(a)} \\pm ${f3(Math.sqrt(D))} = ${f3(s1)},\\ ${f3(s2)}$ s⁻¹`, gap: 'roots' }); }
  else steps.push({ part: 'd', q: 'The double root $s_1 = s_2$ =', num: { v: -a, u: 's⁻¹', miss: [[a, 'roots', 'Negative: $s = -\\alpha$.'], [-2 * a, 'roots', 'The square root is zero here, so $s = -\\alpha$.']] }, w: 'α = ω₀, so the root term is zero: $s_1 = s_2 = -\\alpha$. The form is $(D_1t + D_2)e^{-\\alpha t}$.', line: `$s_1 = s_2 = -${f3(a)}$ s⁻¹`, gap: 'roots' });
  const Rc = series ? 2 * Lh * w0 : 1 / (2 * w0 * Cf);
  steps.push({ part: 'e', q: `Now set R yourself: drag it until the response is critically damped.`, roots: { L: Lh, C: Cf, series, lo: Rc / 5, hi: Rc * 4, R0: R === Rc ? Rc * 2.2 : R, goal: { kind: 'crit' }, gap: 'case' }, w: series ? `In series, $\\alpha = R/2L = \\omega_0$ gives $R = 2L\\omega_0 = ${f3(Rc)}\\,\\Omega$.` : `In parallel, $1/2RC = \\omega_0$ gives $R = 1/(2C\\omega_0) = ${f3(Rc)}\\,\\Omega$.`, line: `<b>Critical: $R = ${f3(Rc)}\\,\\Omega$</b>`, gap: 'case' });
  return { title: series ? 'A series RLC' : 'A parallel RLC', again: true, fig, steps };
});

/* ---- 02 The first instant: C charged, L empty, the switch moves (exam-second-order Problem 2) ---- */
const P2c = { V: 50, R: 120, L: 100, C: 10 }, P2a = 600, P2w0 = 1000, P2wd = 800;
const p2i = (tm) => (tm < 0 ? 0 : (P2c.V / (P2c.L / 1000) / P2wd) * Math.exp(-P2a * tm / 1000) * Math.sin(P2wd * tm / 1000));
const p2v = (tm) => (tm < 0 ? P2c.V : P2c.V * Math.exp(-P2a * tm / 1000) * (Math.cos(P2wd * tm / 1000) + (P2a / P2wd) * Math.sin(P2wd * tm / 1000)));
const P2pre = 0.8, P2k = 3, P2T = 12, P2dur = P2pre + P2T / P2k;
const p2t = (t) => (t - P2pre) * P2k;
const p2q = (tm) => { let q = 0; const n = 60; for (let k = 0; k < n; k++) q += p2i(((k + 0.5) * tm) / n) * (tm / n); return q; };
function startFig(t, ghost = true) {
  const tc = p2t(t), i = p2i(tc), v = p2v(tc);
  let s = loopCirc({ R: P2c.R, L: P2c.L, C: P2c.C, closed: tc >= 0, q: v / P2c.V, i: i * 3, s: tc < 0 ? 0 : p2q(tc) * 40 });
  if (ghost || tc >= 0) s += pm(76, 62, 104, VC, ghost ? V(v) : '', { a: 'start' });
  s += traces(30, 160, 130, 96, P2T, -0.32, 0.72, [[p2i, CO, '', 2.2]], tc < 0 ? 0 : tc, { lab: 'i (A)', tl: 't' });
  s += traces(208, 160, 130, 96, P2T, -15, 52, [[p2v, CO, '', 2.2]], tc < 0 ? 0 : tc, { lab: sb('v', 'C', ' (V)'), tl: 't' });
  return svg(s, 360, 290, 'A charged capacitor switched onto a resistor and an inductor in series; the current and the capacitor voltage');
}
const ST_W = (ghost = true) => ({ dur: P2dur, draw: (t) => startFig(t, ghost),
  read: (t) => { const c = p2t(t); return [['t', tms(c)], ['i', A(p2i(c))], ['v<sub>C</sub>', V(p2v(c))], ['v<sub>L</sub>', V(c < 0 ? 0 : p2v(c) - P2c.R * p2i(c))]]; },
  cap: (t) => { const c = p2t(t); return c < 0 ? 'C has 50 V, L carries nothing. The switch closes the loop at t = 0.' : c < 0.6 ? 'At 0⁺: still 50 V on C and 0 A in L, so all 50 V sits on L. di/dt = 50/0.1 = 500 A/s.' : c < 4 ? 'α = 600, ω₀ = 1000: underdamped, ωd = 800 rad/s.' : 'C swings below zero and back: the energy sloshes between C and L, R takes some each time.'; } });
const ST_P = () => { const W = quiet(ST_W(false)), a = P2pre + 0.05; return { title: 'The first instant', scene: W, steps: [
  { q: 'Just after the switch, $v_C(0^+)$ and $i(0^+)$ are…', o: ['50 V and 0 A', '0 V and 0.417 A', '50 V and 0.417 A', '0 V and 0 A'], w: 'Neither jumps: $v_C(0^+) = v_C(0^-) = 50$ V, $i_L(0^+) = i_L(0^-) = 0$.', at: P2pre - 0.3, gap: 'cont' },
  { q: 'KVL round the loop at $0^+$: the voltage on L is…', o: ['50 V: no current, so nothing on R', '0 V: L has no current', '−50 V'], w: '$v_C = Ri + v_L$ with $i = 0$, so $v_L(0^+) = 50$ V.', at: P2pre - 0.3, to: a, gap: 'deriv' },
  { q: 'So $di/dt(0^+) = v_L/L$ =', o: ['500 A/s', '0.5 A/s', '5 A/s'], w: '$50/0.1 = 500$ A/s. The current starts at 0 but rising fast. ($dv_C/dt(0^+) = -i/C = 0$.)', at: a, to: P2pre + 1.2 / P2k, gap: 'deriv' },
  { q: '$\\alpha = 600$, $\\omega_d = 800$. With $i(0) = 0$, $i(t)$ is…', o: ['$B_2e^{-600t}\\sin 800t$, $B_2 = 500/800$', '$B_1e^{-600t}\\cos 800t$', '$0.417(1 - e^{-600t})$'], w: '$i(0) = 0$ kills the cosine. Then $di/dt(0) = \\omega_dB_2 = 500$, so $B_2 = 0.625$ A.', at: P2pre + 1.2 / P2k, to: P2dur, gap: 'consts' },
] }; };
function startSet() {
  const [w0, a, wd] = pick(TRIPLES.filter((x) => x[1] < x[0])), lc = lcOf(w0); if (!lc) return null;
  const [Lm, Cu] = lc, Lh = Lm / 1000, R = 2 * Lh * a, V0 = pick([10, 20, 24, 30, 40, 50, 60, 80, 100]);
  if (R < 5 || Math.abs(R - Math.round(R)) > 1e-9) return null;
  return { w0, a, wd, Lm, Cu, Lh, R, V0 };
}
const ST_T = () => retry(() => {
  const S = startSet(); if (!S) return null;
  const { w0, a, wd, Lm, Cu, Lh, R, V0 } = S, d0 = V0 / Lh, B2 = d0 / wd, tp = Math.atan(wd / a) / wd, ip = B2 * Math.exp(-a * tp) * Math.sin(wd * tp);
  const fig = (k) => svg(loopCirc({ R, L: Lm, C: Cu, closed: k >= 1, q: 1 }) + (k >= 1 ? txt(60, 146, VC + '(0⁺) = ' + V0 + ' V', { a: 'start', size: 12, c: CO }) : '') + (k >= 3 ? txt(200, 146, 'di/dt = ' + f3(d0) + ' A/s', { a: 'start', size: 12, c: CO }) : ''), 360, 162);
  const steps = [
    { part: 'a', q: `C holds ${V0} V, L carries nothing. The switch closes the loop. $i(0^+)$ =`, num: { v: 0, u: 'A', miss: [[V0 / R, 'cont', 'That would need the inductor current to jump. $i_L(0^+) = i_L(0^-) = 0$.']] }, w: 'The current in L cannot jump.', line: '$i(0^+) = i_L(0^-) = 0$', gap: 'cont' },
    { part: 'a', q: '$v_L(0^+)$ by KVL =', num: { v: V0, u: 'V', miss: [[0, 'deriv', 'L has no current, but it does have voltage: with $i = 0$, R takes nothing, so all of $v_C$ is on L.'], [-V0, 'sign', 'Sign: C pushes the current down through L, so L’s top is +.']] }, w: '$v_C = Ri + v_L$ and $i = 0$.', line: `$v_L(0^+) = v_C(0^+) - R\\,i(0^+) = ${V0}$ V`, gap: 'deriv' },
    { part: 'b', q: '$di/dt(0^+)$ =', num: { v: d0, u: 'A/s', miss: [[V0 * Lh, 'deriv', 'It is $v_L / L$, not $v_L \\times L$.'], [V0 / Lm, 'prefix', 'L in henries: mH ÷ 1000.'], [V0 / R, 'deriv', 'That is a current, $V/R$. The slope is $v_L/L$.']] }, w: '$v_L = L\\,di/dt$, so $di/dt = v_L/L$.', line: `$\\dfrac{di}{dt}(0^+) = \\dfrac{${V0}}{${Lh}} = ${f3(d0)}$ A/s`, gap: 'deriv' },
    { part: 'c', q: `$\\alpha = R/2L = ${a}$, $\\omega_0 = ${w0}$. $\\omega_d$ =`, num: { v: wd, u: 'rad/s', miss: [[Math.sqrt(w0 * w0 + a * a), 'roots', 'Minus under the root: $\\omega_0^2 - \\alpha^2$.'], [w0 - a, 'roots', 'Square first.']] }, w: 'Underdamped: $\\omega_d = \\sqrt{\\omega_0^2 - \\alpha^2}$.', line: `$\\omega_d = \\sqrt{${w0}^2 - ${a}^2} = ${wd}$ rad/s`, gap: 'roots' },
    { part: 'c', q: `$i = e^{-${a}t}(B_1\\cos ${wd}t + B_2\\sin ${wd}t)$. $B_2$ =`, num: { v: B2, u: 'A', miss: [[d0, 'consts', 'Divide by ωd: $di/dt(0) = -\\alpha B_1 + \\omega_d B_2$ and $B_1 = 0$.'], [d0 / a, 'consts', 'It is $\\omega_d$ that multiplies $B_2$, not α.'], [d0 / w0, 'consts', 'Divide by $\\omega_d$, not $\\omega_0$.']] }, w: '$B_1 = i(0) = 0$. Then $di/dt(0) = \\omega_dB_2$.', line: `$B_1 = 0$, $B_2 = ${f3(d0)}/${wd} = ${f3(B2)}$ A: $i = ${f3(B2)}e^{-${a}t}\\sin ${wd}t$ A`, gap: 'consts' },
    { part: 'd', q: 'The current peaks where $di/dt = 0$, at $\\tan\\omega_dt = \\omega_d/\\alpha$. That time =', num: { v: tp * 1000, u: 'ms', miss: [[(Math.PI / 2 / wd) * 1000, 'consts', 'Not a quarter period: the decay pulls the peak earlier. Use $\\tan^{-1}(\\omega_d/\\alpha)/\\omega_d$.'], [(Math.atan(a / wd) / wd) * 1000, 'consts', 'Upside down: $\\tan\\omega_dt = \\omega_d/\\alpha$.'], [Math.atan(wd / a) * 1000, 'consts', 'Divide by $\\omega_d$.']] }, w: 'Radians on the calculator.', line: `$t = \\tan^{-1}(${wd}/${a})/${wd} = ${f3(tp * 1000)}$ ms, $i_{max} = ${f3(ip)}$ A`, gap: 'consts' },
  ];
  return { title: 'C into L and R', again: true, fig, steps };
});

/* ---- 03 Read the scope: a measured ringing trace gives ωd from the period and α from how fast the peaks shrink ---- */
const SC = { A: 8, a: 200, Td: 5 }, SCwd = (2 * Math.PI) / (SC.Td / 1000);
const scf = (tm) => SC.A * Math.exp(-SC.a * tm / 1000) * Math.cos(SCwd * tm / 1000);
const SCpre = 0.3, SCk = 5, SCT = 20, SCdur = SCpre + SCT / SCk;
const sct = (t) => (t - SCpre) * SCk;
function scopeFig(t, ghost = true) {
  const tc = Math.max(0, sct(t));
  let s = `<rect x="14" y="10" width="332" height="196" fill="url(#gpane)" stroke="#1F4FE0" stroke-opacity=".35"/>`;
  for (let k = 0; k <= 8; k++) s += line(30 + k * 37.5, 22, 30 + k * 37.5, 186, { c: '#DCE3F7' });
  const marks = ghost ? [[0, '0'], [5, '5'], [10, '10'], [15, '15']] : [];
  s += traces(30, 22, 300, 164, SCT, -8.5, 8.5, [[scf, CO, '', 2.4]], tc, { lab: 'v (V)', marks });
  if (ghost && tc > 10.5) s += txt(180, 232, 'peaks 5 ms apart; each one 0.368 × the last', { size: 12, c: CO });
  return svg(s, 360, 244, 'A ringing voltage on an oscilloscope screen');
}
const SC_W = (ghost = true) => ({ dur: SCdur, draw: (t) => scopeFig(t, ghost),
  read: (t) => { const c = Math.max(0, sct(t)); return [['t', fx(c, 1) + ' ms'], ['v', V(scf(c))]]; },
  cap: (t) => { const c = sct(t); return c < 5 ? 'An underdamped response on the scope: a cosine inside a shrinking envelope.' : c < 12 ? 'One period between peaks: Td = 5 ms, so ωd = 2π/Td = 1257 rad/s.' : 'Each peak is e^(−αTd) times the last: 0.368 = e^(−1), so α Td = 1 and α = 200 s⁻¹.'; } });
const SC_P = () => { const W = quiet(SC_W(false)); return { title: 'Read the scope', scene: W, steps: [
  { q: 'Successive peaks are 5 ms apart. $\\omega_d$ =', o: ['2π/5 ms = 1257 rad/s', '1/5 ms = 200 rad/s', '2π × 5 ms = 0.0314 rad/s'], w: 'One full swing is one period $T_d$, and $\\omega_d = 2\\pi/T_d$.', at: SCpre + 11 / SCk, gap: 'scope' },
  { q: 'Each peak is 0.368 of the one before. One period shrinks it by $e^{-\\alpha T_d}$, so $\\alpha$ =', o: ['ln(1/0.368)/5 ms = 200 s⁻¹', '0.368/5 ms = 73.6 s⁻¹', '1/0.368 = 2.72 s⁻¹'], w: '$e^{-\\alpha T_d} = 0.368$ gives $\\alpha T_d = 1$, $\\alpha = 1/0.005 = 200$.', at: SCdur, gap: 'scope' },
  { q: 'Then $\\omega_0$ =', o: ['√(200² + 1257²) = 1273 rad/s', '1257 − 200 = 1057 rad/s', '1257 rad/s'], w: '$\\omega_0^2 = \\alpha^2 + \\omega_d^2$. Light damping: ω₀ is just above ωd.', at: SCdur, gap: 'roots' },
] }; };
const SC_T = () => retry(() => {
  const Td = pick([2, 2.5, 4, 5, 8, 10]), aTd = pick([0.25, 0.4, 0.5, 0.6, 0.75, 1]), a = aTd / (Td / 1000), Av = pick([5, 6, 8, 10, 12]);
  const wd = (2 * Math.PI) / (Td / 1000), w0 = Math.sqrt(a * a + wd * wd), r = Math.exp(-aTd), T = Td * 3.2;
  const f = (tm) => Av * Math.exp(-a * tm / 1000) * Math.cos(wd * tm / 1000);
  const S = { f, T, lo: -Av * 1.1, hi: Av * 1.1, lab: 'v (V)', tu: 'ms', u: 'V' };
  const Lm = pick([50, 100, 200]), Cu = 1 / (w0 * w0 * (Lm / 1000)) * 1e6;
  const steps = [
    { part: 'a', q: 'Put one cursor on a peak and the other on the next peak. $T_d$ =', scope: S, num: { v: Td, u: 'ms', miss: [[Td / 2, 'scope', 'That is peak to trough, half a period.'], [Td * 2, 'scope', 'That spans two periods.']] }, w: 'Peak to the next peak is one full period.', line: `$T_d = ${f3(Td)}$ ms`, gap: 'scope' },
    { part: 'b', q: '$\\omega_d$ =', num: { v: wd, u: 'rad/s', miss: [[1000 / Td, 'scope', 'That is $1/T_d$, the frequency in Hz. Times 2π.'], [(2 * Math.PI) / Td, 'prefix', '$T_d$ in seconds: ms ÷ 1000.']] }, w: '$\\omega_d = 2\\pi/T_d$.', line: `$\\omega_d = 2\\pi/${f3(Td / 1000)} = ${f3(wd)}$ rad/s`, gap: 'scope' },
    { part: 'c', q: 'Read the first two peaks with the cursors. One period shrinks a peak by $e^{-\\alpha T_d}$. $\\alpha$ =', scope: S, num: { v: a, u: 's⁻¹', miss: [[aTd, 'scope', 'That is $\\alpha T_d$. Divide by $T_d$ in seconds.'], [(1 - r) / (Td / 1000), 'scope', 'Take the log: $\\alpha = \\ln(v_1/v_2)/T_d$.'], [a / 1000, 'prefix', '$T_d$ in seconds.']] }, w: `The peaks are ${f3(Av)} V and ${f3(Av * r)} V.`, line: `$\\alpha = \\ln(${f3(Av)}/${f3(Av * r)})/${f3(Td / 1000)} = ${f3(a)}$ s⁻¹`, gap: 'scope' },
    { part: 'd', q: '$\\omega_0$ =', num: { v: w0, u: 'rad/s', miss: [[wd - a, 'roots', 'Squares: $\\omega_0^2 = \\alpha^2 + \\omega_d^2$.'], [Math.sqrt(Math.abs(wd * wd - a * a)), 'roots', 'Plus: $\\omega_0^2 = \\alpha^2 + \\omega_d^2$.']] }, w: 'From $\\omega_d^2 = \\omega_0^2 - \\alpha^2$.', line: `$\\omega_0 = \\sqrt{${f3(a)}^2 + ${f3(wd)}^2} = ${f3(w0)}$ rad/s`, gap: 'roots' },
    { part: 'e', q: `It is a series RLC with $L = ${Lm}$ mH. $C$ =`, num: { v: Cu, u: 'µF', miss: [[1 / (w0 * (Lm / 1000)) * 1e6, 'roots', '$\\omega_0^2 = 1/LC$: square ω₀.'], [Cu * 1000, 'prefix', 'L in henries first.']] }, w: '$C = 1/(\\omega_0^2L)$.', line: `<b>$C = 1/(${f3(w0)}^2 \\cdot ${Lm / 1000}) = ${f3(Cu)}\\,\\mu$F, $R = 2L\\alpha = ${f3(2 * (Lm / 1000) * a)}\\,\\Omega$</b>`, gap: 'roots' },
  ];
  return { title: 'A trace to read', again: true, steps };
});

/* ---- 04 Step response: a source switched onto an empty series RLC; v_C overshoots its final value ---- */
const SP = { V: 12, R: 120, L: 100, C: 10 }, SPa = 600, SPwd = 800;
const spv = (tm) => (tm < 0 ? 0 : SP.V - SP.V * Math.exp(-SPa * tm / 1000) * (Math.cos(SPwd * tm / 1000) + (SPa / SPwd) * Math.sin(SPwd * tm / 1000)));
const spi = (tm) => (tm < 0 ? 0 : (SP.V / (SP.L / 1000) / SPwd) * Math.exp(-SPa * tm / 1000) * Math.sin(SPwd * tm / 1000));
const SPpre = 0.6, SPk = 3, SPT = 12, SPdur = SPpre + SPT / SPk, SPtp = (Math.PI / SPwd) * 1000, SPmax = spv(SPtp);
const spt = (t) => (t - SPpre) * SPk;
const spq = (tm) => { let q = 0; const n = 60; for (let k = 0; k < n; k++) q += spi(((k + 0.5) * tm) / n) * (tm / n); return q; };
function stepFig(t, ghost = true) {
  const tc = spt(t), v = spv(tc), i = spi(tc);
  let s = loopCirc({ R: SP.R, L: SP.L, C: SP.C, Vs: SP.V, closed: tc >= 0, q: v / SP.V, i: i * 8, s: tc < 0 ? 0 : spq(tc) * 120 });
  s += traces(34, 156, 290, 110, SPT, 0, 14, [[spv, CO, '', 2.4]], tc < 0 ? 0 : tc, { lab: sb('v', 'C', ' (V)'), marks: ghost ? [[SPtp, 'π/ωd']] : [] }) + line(34, 156 + 110 - (12 / 14) * 110, 324, 156 + 110 - (12 / 14) * 110, { c: '#9A9A9A', dash: '4 3' }) + txt(326, 156 + 110 - (12 / 14) * 110 + 4, '12', { a: 'start', size: 10, c: '#777' });
  return svg(s, 360, 290, 'A 12 V source switched onto an empty series RLC; the capacitor voltage overshoots and settles');
}
const SP_W = (ghost = true) => ({ dur: SPdur, draw: (t) => stepFig(t, ghost),
  read: (t) => { const c = spt(t); return [['t', tms(c)], ['v<sub>C</sub>', V(spv(c))], ['i', A(spi(c))]]; },
  cap: (t) => { const c = spt(t); return c < 0 ? 'Everything empty: v_C = 0, i = 0.' : c < 1 ? 'At 0⁺ nothing jumps: v_C = 0 and i = 0, so all 12 V sits on L.' : c < SPtp + 0.6 ? 'It overshoots: the inductor keeps pushing after v_C passes 12 V. Peak at π/ωd = 3.93 ms.' : 'It settles at 12 V: at dc C is open, L a wire, no current.'; } });
const SP_P = () => { const W = quiet(SP_W(false)); return { title: 'Step response', scene: W, steps: [
  { q: 'Long after the switch, $v_C$ =', o: ['12 V: at dc C is open, so no current and no drop on R', '0 V', '6 V'], w: 'The final value comes from the dc circuit: L a wire, C open.', at: SPpre - 0.2, gap: 'final' },
  { q: 'Underdamped (α = 600, ωd = 800). $v_C(t)$ has the form…', o: ['$12 + e^{-600t}(B_1\\cos 800t + B_2\\sin 800t)$', '$e^{-600t}(B_1\\cos 800t + B_2\\sin 800t)$', '$12(1 - e^{-600t})$'], w: 'Step response = final value + the natural form. $B_1 = v_C(0) - 12 = -12$.', at: SPpre + 0.1, to: SPpre + 1.2 / SPk, gap: 'final' },
  { q: 'The first peak is at $t = \\pi/\\omega_d$. $v_C$ reaches about…', o: ['13.1 V: it overshoots', 'exactly 12 V', '24 V'], w: '$12(1 + e^{-\\alpha\\pi/\\omega_d}) = 12(1 + e^{-2.36}) = 13.1$ V.', at: SPpre + 1.2 / SPk, to: SPdur, gap: 'consts' },
] }; };
const SP_T = () => retry(() => {
  const S = startSet(); if (!S) return null;
  const { w0, a, wd, Lm, Cu, Lh, R } = S, Vs = pick([5, 9, 10, 12, 15, 20, 24]), B1 = -Vs, B2 = (a * B1) / wd, tp = Math.PI / wd, vmax = Vs * (1 + Math.exp(-a * tp));
  const fig = (k) => svg(loopCirc({ R, L: Lm, C: Cu, Vs, closed: k >= 1 }) + (k >= 1 ? txt(60, 146, VC + '(∞) = ' + Vs + ' V', { a: 'start', size: 12, c: CO }) : ''), 360, 156);
  const steps = [
    { part: 'a', q: `${Vs} V is switched onto an empty series RLC ($R = ${R}\\,\\Omega$, $L = ${Lm}$ mH, $C = ${Cu}\\,\\mu$F). $v_C(\\infty)$ =`, num: { v: Vs, u: 'V', miss: [[0, 'final', 'That is the start. At dc C is open: no current, so all of the source ends on C.'], [Vs / 2, 'final', 'No current at dc, so R and L take nothing.']] }, w: 'At dc, C is open and L a wire.', line: `$v_C(\\infty) = ${Vs}$ V`, gap: 'final' },
    { part: 'b', q: '$dv_C/dt(0^+)$ =', num: { v: 0, u: 'V/s', miss: [[Vs / (Cu * 1e-6), 'deriv', '$dv_C/dt = i_C/C$ and $i(0^+) = 0$: the inductor current cannot jump.'], [Vs / (R * Cu * 1e-6), 'deriv', 'That would be an RC circuit. Here L holds the current at 0.']] }, w: '$i_C = i_L$ in series, and it starts at 0.', line: '$\\dfrac{dv_C}{dt}(0^+) = \\dfrac{i(0^+)}{C} = 0$', gap: 'deriv' },
    { part: 'c', q: `$\\alpha = ${a}$, $\\omega_d = ${wd}$. $v_C = ${Vs} + e^{-${a}t}(B_1\\cos ${wd}t + B_2\\sin ${wd}t)$. $B_1$ =`, num: { v: B1, u: 'V', miss: [[Vs, 'consts', 'Put t = 0: $0 = ' + Vs + ' + B_1$.'], [0, 'consts', '$v_C(0) = 0$ means $' + Vs + ' + B_1 = 0$.']] }, w: 'At t = 0 the brackets give $B_1$.', line: `$0 = ${Vs} + B_1 \\Rightarrow B_1 = ${B1}$ V`, gap: 'consts' },
    { part: 'c', q: '$B_2$ (from $dv_C/dt(0) = -\\alpha B_1 + \\omega_dB_2 = 0$) =', num: { v: B2, u: 'V', miss: [[-B2, 'consts', 'Sign: $\\omega_dB_2 = \\alpha B_1$ and $B_1$ is negative.'], [(wd * B1) / a, 'consts', 'Upside down: $B_2 = \\alpha B_1/\\omega_d$.'], [0, 'consts', 'The slope is 0, but $-\\alpha B_1$ is not: $B_2$ must cancel it.']] }, w: '$B_2 = \\alpha B_1/\\omega_d$.', line: `$B_2 = ${a}(${B1})/${wd} = ${f3(B2)}$ V`, gap: 'consts' },
    { part: 'd', q: 'The overshoot peak, at $t = \\pi/\\omega_d$: $v_C$ =', num: { v: vmax, u: 'V', miss: [[Vs, 'consts', 'It goes past the final value first.'], [2 * Vs, 'consts', 'The decay shrinks it: $V(1 + e^{-\\alpha\\pi/\\omega_d})$.']] }, w: 'At $\\pi/\\omega_d$ the cosine is −1 and the sine 0.', line: `<b>$v_{C,max} = ${Vs}(1 + e^{-${a}\\pi/${wd}}) = ${f3(vmax)}$ V at ${f3(tp * 1000)} ms</b>`, gap: 'consts' },
  ];
  { // Sketch it: the whole step response, in ms
    const os = Math.exp(-a * tp), per = (2 * Math.PI) / wd, settle = 4.5 / a <= 5 * per, xe = 1000 * Math.min(4.5 / a, 5 * per), yh = Math.max(vmax * 1.15, 1.3 * Vs);
    const f = (ms) => Vs + Math.exp((-a * ms) / 1000) * (B1 * Math.cos((wd * ms) / 1000) + B2 * Math.sin((wd * ms) / 1000));
    const checks = [['It starts at 0 V: the capacitor voltage cannot jump.', (u) => Math.abs(u[0]) < 0.14 * Vs]];
    if (os >= 0.06) checks.push([`It overshoots ${Vs} V, up to about ${f3(vmax)} V.`, (u) => { const m = Math.max(...u); return m > Vs * (1 + 0.4 * os) && m < vmax + 0.18 * Vs; }]);
    if (os * os >= 0.08) checks.push([`It rings: after the peak it dips back under ${Vs} V.`, (u) => Math.min(...u.slice(u.indexOf(Math.max(...u)))) < Vs * (1 - 0.3 * os * os)]);
    if (settle) checks.push([`It settles at ${Vs} V.`, (u) => Math.abs(SK.tail(u, 5) - Vs) < 0.1 * Vs]);
    steps.push({ part: 'e', q: `Draw $v_C(t)$${settle ? ' until it settles' : ' for the first five swings'}.`, sketch: { x: [0, xe], y: [-0.1 * Vs, yh], f, xl: 't (ms)', yl: 'v (V)', guide: Vs, checks }, w: `From 0 with a flat start, past ${Vs} V to ${f3(vmax)} V at ${f3(tp * 1000)} ms, then smaller swings around ${Vs} V.` });
  }
  steps.push({ q: TW + 'R is made larger, still underdamped. The overshoot…', o: ['gets smaller', 'gets larger', 'stays the same'], w: '$\\alpha = R/2L$ grows, so the swings die sooner: $e^{-\\alpha\\pi/\\omega_d}$ shrinks.' });
  return { title: 'Switch on a series RLC', again: true, fig, steps };
});

const LAB = { key: 'e100rlc', title: 'RLC circuits', plates: [
  { id: 'cases', title: 'Three ways to settle', watch: CA_W, predict: CA_P, turn: CA_T },
  { id: 'start', title: 'The first instant', watch: ST_W, predict: ST_P, turn: ST_T },
  { id: 'scope', title: 'Read the scope', watch: SC_W, predict: SC_P, turn: SC_T },
  { id: 'step', title: 'Step response', watch: SP_W, predict: SP_P, turn: SP_T },
] };

/* ---- Exam problem: exam-second-order Problem 2 (16 marks), the paper's numbers first, then new ones ---- */
function x2fig(st, F) {
  const at = st === 'given' || st === 'dc';
  let s = wire([[24, 50], [24, 26], [40, 26]]) + wire([[98, 26], [120, 26]]) + wire([[176, 26], [192, 26]]) + wire([[256, 26], [300, 26], [300, 40]]) + wire([[300, 104], [300, 118], [24, 118], [24, 94]]);
  s += bat(24, 50, 94, F.V + ' V', { dead: !at, right: true }) + res(40, 26, 98, 26, sb('R', '1', ' ' + (F.R1 >= 1000 ? F.R1 / 1000 + ' kΩ' : F.R1 + ' Ω')), { dead: !at });
  /* the two-way switch: pole at (148, 50) above C, throws a (120, 26) and b (176, 26) */
  s += `<circle cx="120" cy="26" r="2.6" fill="#fff" stroke="${ink}" stroke-width="1.3"/><circle cx="176" cy="26" r="2.6" fill="#fff" stroke="${ink}" stroke-width="1.3"/>` + txt(120, 16, 'a', { size: 12, it: true }) + txt(176, 16, 'b', { size: 12, it: true });
  s += line(148, 50, at ? 121 : 175, 28, { c: at ? ink : CO, w: 2.4 }) + node(148, 50);
  if (st === 'zero') s += wire([[148, 50], [148, 58]]) + bat(148, 58, 104, sb('v', 'C', ' = ' + F.V + ' V'), { right: true }) + txt(300 - 12, 72, 'open (i = 0)', { a: 'end', size: 11, c: CO });
  else s += wire([[148, 50], [148, 58]]) + cap(148, 58, 104, F.C + ' µF', { q: st === 'given' || st === 'dc' || st === 'zero' ? 1 : 0.4, side: -1 });
  s += wire([[148, 104], [148, 118]]);
  s += res(192, 26, 256, 26, F.R + ' Ω');
  if (st === 'zero') s += `<circle cx="300" cy="62" r="2.6" fill="#fff" stroke="${CO}"/><circle cx="300" cy="82" r="2.6" fill="#fff" stroke="${CO}"/>` + wire([[300, 40], [300, 60]]) + wire([[300, 84], [300, 104]]);
  else s += ind(300, 40, 300, 104, F.L + ' mH', { side: -1 });
  if (st === 'given' || st === 'after') s += arr(316, 56, 316, 88, { c: CO, w: 1.6 }) + txt(322, 76, 'i', { a: 'start', size: 12, c: CO, it: true });
  if (st === 'dc') s += txt(160, 150, 'dc: C open, charged to ' + F.V + ' V through R₁', { size: 12, c: CO });
  if (st === 'after') s += txt(160, 150, 'series RLC: α = R/2L, ω₀ = 1/√LC', { size: 12, c: CO });
  if (st === 'peak') s += txt(160, 150, 'i peaks where di/dt = 0', { size: 12, c: CO });
  return svg(s, 360, 162, 'Problem 2: a capacitor switched from a source onto a resistor and an inductor');
}
function x2(fresh) {
  let P = { V: 50, R1: 1000, R: 120, L: 100, C: 10, w0: 1000, a: 600, wd: 800 };
  if (fresh) P = retry(() => { const S = startSet(); return S && { V: pick([20, 24, 30, 40, 50, 60, 80, 100]), R1: pick([500, 1000, 2000]), R: S.R, L: S.Lm, C: S.Cu, w0: S.w0, a: S.a, wd: S.wd }; });
  const { V: V0, R, L, C, w0, a, wd } = P, Lh = L / 1000, Cf = C * 1e-6, d0 = V0 / Lh, B2 = d0 / wd, tp = Math.atan(wd / a) / wd, ip = B2 * Math.exp(-a * tp) * Math.sin(wd * tp);
  const vB2 = (a * V0) / wd, tm = Math.PI / wd, vmin = -V0 * Math.exp(-a * tm);
  const F = P;
  const steps = [
    { use: 'dc', part: 'a', q: 'In position a for a long time. $v_C(0^-)$ =', num: { v: V0, u: 'V', miss: [[0, 'final', 'At dc C is open: no current through $R_1$, so no drop on it, and C has the full source.'], [V0 / 2, 'final', 'No current flows at dc, so $R_1$ takes nothing.']] }, w: 'At dc, C is open.', line: `$v_C(0^-) = ${V0}$ V, $i(0^-) = 0$ (L is not connected)`, gap: 'final', state: 'dc' },
    { use: 'cont', why: true, part: 'a', q: '$i(0^+)$ =', num: { v: 0, u: 'A', miss: [[V0 / R, 'cont', 'The inductor current cannot jump from 0.']] }, w: '$i_L(0^+) = i_L(0^-) = 0$, and $v_C(0^+) = ' + V0 + '$ V.', line: `$v_C(0^+) = ${V0}$ V, $i(0^+) = 0$`, gap: 'cont', state: 'zero' },
    { use: 'kvl', part: 'a', q: '$v_L(0^+)$ (+ at the top) =', num: { v: V0, u: 'V', miss: [[0, 'deriv', 'No current in L, but with $i = 0$ nothing drops on R: all of $v_C$ is across L.'], [-V0, 'sign', 'Sign: the current leaves C’s + plate and goes down through L, so the top of L is +.']] }, w: 'KVL: $v_C = Ri + v_L$.', line: `$v_L(0^+) = ${V0} - ${R}(0) = ${V0}$ V`, gap: 'deriv', state: 'zero' },
    { use: 'deriv', why: true, part: 'a', q: '$di/dt(0^+)$ =', num: { v: d0, u: 'A/s', miss: [[V0 * Lh, 'deriv', 'It is $v_L/L$.'], [V0 / L, 'prefix', 'L in henries.']] }, w: '$v_L = L\\,di/dt$. And $dv_C/dt(0^+) = -i/C = 0$.', line: `$\\dfrac{di}{dt}(0^+) = ${V0}/${Lh} = ${f3(d0)}$ A/s, $\\dfrac{dv_C}{dt}(0^+) = 0$`, gap: 'deriv', state: 'zero' },
    { use: 'alpha', why: true, part: 'b', q: '$\\alpha$ =', num: { v: a, u: 's⁻¹', miss: [[R / Lh, 'alpha', 'You left out the 2.'], [1 / (2 * R * Cf), 'alpha', 'That is the parallel formula. In series $\\alpha = R/2L$.'], [(P.R1 + R) / (2 * Lh), 'alpha', '$R_1$ is cut off once the switch leaves a.']] }, w: 'Series: $\\alpha = R/2L$.', line: `$\\alpha = ${R}/(2 \\cdot ${Lh}) = ${a}$ s⁻¹`, gap: 'alpha', state: 'after' },
    { use: 'w0', part: 'b', q: '$\\omega_0$ =', num: { v: w0, u: 'rad/s', miss: [[1 / (Lh * Cf), 'roots', 'That is $\\omega_0^2$.'], [1 / Math.sqrt(L * C), 'prefix', 'L in henries and C in farads.']] }, w: '$1/\\sqrt{LC}$.', line: `$\\omega_0 = 1/\\sqrt{${Lh} \\cdot ${C}\\times10^{-6}} = ${w0}$ rad/s`, gap: 'roots', state: 'after' },
    { use: 'case', part: 'b', q: 'Which case, and $\\omega_d$ =', num: { v: wd, u: 'rad/s', miss: [[Math.sqrt(w0 * w0 + a * a), 'roots', 'Minus under the root.'], [w0 - a, 'roots', 'Square first.']] }, w: `$\\alpha < \\omega_0$: underdamped.`, line: `$\\alpha < \\omega_0$: underdamped, $\\omega_d = \\sqrt{${w0}^2 - ${a}^2} = ${wd}$ rad/s`, gap: 'case', state: 'after' },
    { use: 'consts', why: true, part: 'c', q: `$i = e^{-${a}t}(B_1\\cos ${wd}t + B_2\\sin ${wd}t)$. $B_2$ =`, num: { v: B2, u: 'A', miss: [[d0, 'consts', 'Divide by $\\omega_d$.'], [d0 / a, 'consts', '$\\omega_d$ multiplies $B_2$, not α.'], [d0 / w0, 'consts', 'Divide by $\\omega_d$, not $\\omega_0$.']] }, w: '$B_1 = i(0) = 0$; $di/dt(0) = \\omega_dB_2$.', line: `$i(t) = ${f3(B2)}e^{-${a}t}\\sin ${wd}t$ A, $t \\ge 0$`, gap: 'consts', state: 'after' },
    { use: 'peak', part: 'd', q: 'When is $i$ largest? (ms)', num: { v: tp * 1000, u: 'ms', miss: [[(Math.PI / 2 / wd) * 1000, 'consts', 'Not a quarter period: solve $di/dt = 0$, $\\tan\\omega_dt = \\omega_d/\\alpha$.'], [(Math.atan(a / wd) / wd) * 1000, 'consts', 'Upside down: $\\omega_d/\\alpha$.']] }, w: '$di/dt = e^{-\\alpha t}B_2(\\omega_d\\cos - \\alpha\\sin) = 0$.', line: `$t = \\tan^{-1}(${wd}/${a})/${wd} = ${f3(tp * 1000)}$ ms`, gap: 'consts', state: 'peak' },
    { use: 'peak', part: 'd', q: '$i_{max}$ =', num: { v: ip, u: 'A', miss: [[B2, 'consts', 'The envelope has already shrunk by then: times $e^{-\\alpha t}\\sin\\omega_dt$.']] }, w: 'Put that t back into $i(t)$, radians.', line: `$i_{max} = ${f3(B2)}e^{-${a}(${f3(tp)})}\\sin(${f3(wd * tp)}) = ${f3(ip)}$ A`, gap: 'consts', state: 'peak' },
    { use: 'consts', part: 'e', q: `$v_C = e^{-${a}t}(${V0}\\cos ${wd}t + B_2\\sin ${wd}t)$, with $dv_C/dt(0) = 0$. $B_2$ =`, num: { v: vB2, u: 'V', miss: [[-vB2, 'consts', 'Sign: $-\\alpha B_1 + \\omega_dB_2 = 0$ gives $B_2 = +\\alpha B_1/\\omega_d$.'], [(wd * V0) / a, 'consts', 'Upside down.'], [0, 'consts', 'The slope is 0, but $-\\alpha B_1$ is not: $B_2$ cancels it.']] }, w: '$B_1 = v_C(0) = ' + V0 + '$, then the slope.', line: `$v_C = e^{-${a}t}(${V0}\\cos ${wd}t + ${f3(vB2)}\\sin ${wd}t)$ V`, gap: 'consts', state: 'after' },
    { use: 'peak', part: 'e', q: '$v_C$ is most negative when $i = 0$ again, at $\\pi/\\omega_d$. Its value =', num: { v: vmin, u: 'V', miss: [[-V0, 'consts', 'R has taken energy by then: times $e^{-\\alpha\\pi/\\omega_d}$.'], [-vmin, 'sign', 'It is below zero there: the cosine is −1.']] }, w: 'At $\\pi/\\omega_d$: cos = −1, sin = 0.', line: `<b>$v_{C,min} = -${V0}e^{-${a}\\pi/${wd}} = ${f3(vmin)}$ V at ${f3(tm * 1000)} ms</b>`, gap: 'consts', state: 'after' },
  ];
  return { marks: 16, fig: (st) => x2fig(st, F), steps,
    states: { given: 'As drawn', dc: 't < 0 · dc: C open', zero: 't = 0⁺ · C a source, L open', after: 't > 0 · series RLC', peak: 't > 0 · the peak' },
    text: `The switch has been in position $a$ for a long time and moves to $b$ at $t = 0$. $i$ is the current down through the inductor. ${V0} V, $R_1 = ${P.R1 >= 1000 ? P.R1 / 1000 + '\\,\\text{k}\\Omega' : P.R1 + '\\,\\Omega'}$, $C = ${C}\\,\\mu$F, $R = ${R}\\,\\Omega$, $L = ${L}$ mH.`,
    parts: [['a', 4, 'Find $v_C(0^-)$, $i(0^-)$; at $0^+$ find $v_C$, $i$, $v_L$, $di/dt$ and $dv_C/dt$.'], ['b', 3, 'Find α, ω₀ and ωd. Which case is it?'], ['c', 3, 'Find $i(t)$ for $t \\ge 0$.'], ['d', 3, 'When does $i$ reach its largest value, and what is it?'], ['e', 3, 'Find $v_C(t)$; when is it most negative, and how negative?']],
    trap: '$R_1$ is not in α: once the switch leaves a, only R, L and C are in the loop. And $i(0^+) = 0$ does not mean $di/dt(0^+) = 0$: the inductor has the whole capacitor voltage across it.' };
}
LAB.sheet = [
  ['dc', 'At dc: C is open, L is a wire'],
  ['cont', '$v_C(0^+) = v_C(0^-)$, $i_L(0^+) = i_L(0^-)$'],
  ['kvl', 'KVL around the loop'],
  ['deriv', '$\\dfrac{di_L}{dt} = \\dfrac{v_L}{L}$, $\\dfrac{dv_C}{dt} = \\dfrac{i_C}{C}$'],
  ['alpha', 'Series $\\alpha = R/2L$, parallel $\\alpha = 1/2RC$'],
  ['w0', '$\\omega_0 = 1/\\sqrt{LC}$'],
  ['case', 'α < ω₀ under, α = ω₀ critical, α > ω₀ over; $\\omega_d = \\sqrt{\\omega_0^2 - \\alpha^2}$'],
  ['consts', '$x = x_f + e^{-\\alpha t}(B_1\\cos\\omega_dt + B_2\\sin\\omega_dt)$: $B_1$ from $x(0)$, $B_2$ from $x\'(0) = -\\alpha B_1 + \\omega_dB_2$'],
  ['peak', 'Largest or smallest where the derivative is 0'],
];
LAB.exams = [{ id: 'p2', src: 'P2', title: 'A capacitor rings into R and L', make: x2 }];

/* ---- Gaps ---- */
LAB.gaps = {
  alpha: { name: 'Which α: series or parallel', see: { plate: 'cases', from: K1pre - 0.3, to: K1pre + 3 / K1k },
    why: 'Series RLC: $\\alpha = R/2L$, so more R damps more. Parallel RLC: $\\alpha = 1/2RC$, so more R damps less (a big R in parallel is nearly not there). Units: L in H, C in F.',
    alt: 'Ask where the energy leaks. In series every amp goes through R, so a bigger R wastes more. In parallel R is a side path: a bigger R takes less current and wastes less.',
    drill: () => pick([
      () => { const R = pick([40, 80, 100, 200, 400]), L = pick([50, 100, 200]); return { q: `Series: $R = ${R}\\,\\Omega$, $L = ${L}$ mH. $\\alpha$ =`, num: { v: R / (2 * L / 1000), u: 's⁻¹', miss: [[R / (L / 1000), 'alpha', 'You left out the 2.'], [R / (2 * L), 'prefix', 'L in henries.']] }, w: '$R/2L$.' }; },
      () => { const R = pick([100, 200, 250, 500, 1000]), C = pick([1, 2, 5, 10]); return { q: `Parallel: $R = ${R}\\,\\Omega$, $C = ${C}\\,\\mu$F. $\\alpha$ =`, num: { v: 1 / (2 * R * C * 1e-6), u: 's⁻¹', miss: [[1 / (R * C * 1e-6), 'alpha', 'You left out the 2.'], [R / 2, 'alpha', 'That is not a formula: $1/2RC$.']] }, w: '$1/2RC$.' }; },
    ])() },
  case: { name: 'Which case: α against ω₀', see: { plate: 'cases', from: K1pre, to: K1dur },
    why: 'Compare α with ω₀. α < ω₀: complex roots, it rings (underdamped). α = ω₀: one double root, the fastest that never overshoots (critical). α > ω₀: two real roots, slow (overdamped).',
    alt: 'Think of a door closer. Weak damping: the door swings past and back. Just right: it shuts quickly without bouncing. Too strong: it creeps shut.',
    drill: () => { const w0 = pick([500, 1000, 2000]), a = w0 * pick([0.3, 0.6, 1, 1.5, 2.5]); const cs = caseOf(a, w0); return { q: `$\\alpha = ${f3(a)}$ s⁻¹, $\\omega_0 = ${w0}$ rad/s. The response is…`, o: [cs, ...['underdamped', 'critically damped', 'overdamped'].filter((x) => x !== cs)], w: `$\\alpha ${a < w0 ? '<' : a > w0 ? '>' : '='} \\omega_0$.` }; } },
  roots: { name: 'ω₀, ωd and the roots', see: { plate: 'cases', from: K1pre, to: K1dur },
    why: '$\\omega_0 = 1/\\sqrt{LC}$. The roots are $s_{1,2} = -\\alpha \\pm \\sqrt{\\alpha^2 - \\omega_0^2}$; when that root is of a negative number they are $-\\alpha \\pm j\\omega_d$ with $\\omega_d = \\sqrt{\\omega_0^2 - \\alpha^2}$.',
    alt: 'α, ωd and ω₀ make a right triangle: ω₀ is the long side. So ωd is always less than ω₀, and ω₀² = α² + ωd².',
    drill: () => pick([
      () => { const [w0, a, wd] = pick(TRIPLES); return { q: `$\\omega_0 = ${w0}$, $\\alpha = ${a}$. $\\omega_d$ =`, num: { v: wd, u: 'rad/s', miss: [[w0 - a, 'roots', 'Square them first.'], [Math.sqrt(w0 * w0 + a * a), 'roots', 'Minus under the root.']] }, w: '$\\sqrt{\\omega_0^2 - \\alpha^2}$.' }; },
      () => { const lc = pick([[100, 10, 1000], [200, 20, 500], [50, 5, 2000], [400, 10, 500]]); return { q: `$L = ${lc[0]}$ mH, $C = ${lc[1]}\\,\\mu$F. $\\omega_0$ =`, num: { v: lc[2], u: 'rad/s', miss: [[lc[2] ** 2, 'roots', 'That is $1/LC$. Take the root.']] }, w: '$1/\\sqrt{LC}$, L in H, C in F.' }; },
    ])() },
  cont: { name: 'v_C and i_L cannot jump', see: { plate: 'start', from: P2pre - 0.4, to: P2pre + 0.5 },
    why: 'A capacitor’s voltage and an inductor’s current are continuous. Find them just before the switch (dc: C open, L a wire) and carry them across. Everything else may jump.',
    alt: 'C is a bucket of charge and L a flywheel: neither empties or spins up in no time.',
    drill: () => pick([
      () => { const v = pick([10, 20, 24, 50]); return { q: `$v_C(0^-) = ${v}$ V. The switch moves. $v_C(0^+)$ =`, num: { v, u: 'V', miss: [[0, 'cont', 'It cannot drop at once.']] }, w: 'Continuity.' }; },
      () => { const i = pick([0, 0.5, 2, 3]); return { q: `$i_L(0^-) = ${i}$ A. $i_L(0^+)$ =`, num: { v: i, u: 'A', miss: [[i ? 0 : 1, 'cont', 'Same as just before.']] }, w: 'Continuity.' }; },
    ])() },
  deriv: { name: 'The first slopes: v_L/L and i_C/C', see: { plate: 'start', from: P2pre - 0.2, to: P2pre + 1 },
    why: 'The second constant needs the slope at $0^+$. Find $v_L(0^+)$ by KVL and $i_C(0^+)$ by KCL with the continuous values in place, then $di_L/dt = v_L/L$, $dv_C/dt = i_C/C$.',
    alt: '$i_L(0^+) = 0$ says nothing about its slope. An inductor with zero current can have the whole loop voltage across it, and so a big $di/dt$.',
    drill: () => pick([
      () => { const v = pick([10, 20, 50]), L = pick([50, 100, 200]); return { q: `$v_L(0^+) = ${v}$ V, $L = ${L}$ mH. $di_L/dt(0^+)$ =`, num: { v: v / (L / 1000), u: 'A/s', miss: [[v * L / 1000, 'deriv', 'Divide by L.'], [v / L, 'prefix', 'L in henries.']] }, w: '$v_L/L$.' }; },
      () => { const i = pick([0.1, 0.2, 0.5, 1]), C = pick([5, 10, 20]); return { q: `$i_C(0^+) = ${i}$ A, $C = ${C}\\,\\mu$F. $dv_C/dt(0^+)$ =`, num: { v: i / (C * 1e-6), u: 'V/s', miss: [[i * C * 1e-6, 'deriv', 'Divide by C.'], [i / C, 'prefix', 'C in farads.']] }, w: '$i_C/C$.' }; },
    ])() },
  consts: { name: 'The two constants B₁, B₂', see: { plate: 'start', from: P2pre, to: P2dur },
    why: 'Write $x = x_f + e^{-\\alpha t}(B_1\\cos\\omega_dt + B_2\\sin\\omega_dt)$. At $t = 0$: $x(0) = x_f + B_1$. Its slope at 0: $x\'(0) = -\\alpha B_1 + \\omega_dB_2$. Two equations, two constants.',
    alt: 'Check with the two ends: put t = 0 and you must get the start; let t grow and you must get $x_f$. And the slope at 0 must match $v_L/L$ or $i_C/C$.',
    drill: () => { const [w0, a, wd] = pick(TRIPLES.filter((x) => x[1] < x[0])), x0 = pick([0, 5, 10, 12]), d0 = pick([0, 500, 1000, 2000]); return { q: `$x = e^{-${a}t}(B_1\\cos ${wd}t + B_2\\sin ${wd}t)$, $x(0) = ${x0}$, $x'(0) = ${d0}$. $B_2$ =`, num: { v: (d0 + a * x0) / wd, u: '', miss: [[d0 / wd, 'consts', 'Add $\\alpha B_1$: $\\omega_dB_2 = x\'(0) + \\alpha B_1$.'], [(d0 - a * x0) / wd, 'consts', 'Sign: $x\'(0) = -\\alpha B_1 + \\omega_dB_2$.']] }, w: `$B_1 = ${x0}$, $B_2 = (${d0} + ${a} \\cdot ${x0})/${wd}$.` }; } },
  scope: { name: 'Reading ωd and α off a trace', see: { plate: 'scope', from: SCpre, to: SCdur },
    why: 'Peak to the next peak is one period $T_d$: $\\omega_d = 2\\pi/T_d$. One period shrinks a peak by $e^{-\\alpha T_d}$, so $\\alpha = \\ln(v_1/v_2)/T_d$.',
    alt: 'Use two peaks on the same side (both tops). Peak to trough is half a period.',
    drill: () => { const Td = pick([2, 4, 5, 10]); return { q: `Peaks ${Td} ms apart. $\\omega_d$ =`, num: { v: (2 * Math.PI) / (Td / 1000), u: 'rad/s', miss: [[1000 / Td, 'scope', 'Times 2π.']] }, w: '$2\\pi/T_d$, $T_d$ in s.' }; } },
  final: { name: 'The final value from the dc circuit', see: { plate: 'step', from: SPpre, to: SPdur },
    why: 'Long after a switching, nothing changes: C is open and L a wire. Solve that resistor circuit for $x_f$. Same before the switch, for the starting values.',
    alt: 'In a series RLC driven by V, no current flows at dc (C blocks it), so no voltage on R or L: all of V ends on C.',
    drill: () => { const V0 = pick([5, 10, 12, 24]); return { q: `${V0} V switched onto a series RLC. $i(\\infty)$ =`, num: { v: 0, u: 'A', miss: [[V0 / 100, 'final', 'C is open at dc: no current.']] }, w: 'C blocks dc.' }; } },
  sign: { name: 'Which end is higher',
    why: 'A part that delivers energy (a charged C, a source) pushes current out of its + end. A part that absorbs it takes current in at its + end.',
    alt: 'Walk with the current: down through a resistor, up through a source or a discharging C.',
    drill: () => { const v = pick([10, 20, 50]); return { q: `C (${v} V, + on top) starts pushing current clockwise into R and L. With $i = 0$ at $0^+$, $v_L$ (+ at its top) =`, num: { v, u: 'V', miss: [[-v, 'sign', 'L’s top is +: the current goes in there.']] }, w: 'KVL: $v_C = Ri + v_L$.' }; } },
  prefix: { name: 'Unit prefixes (m, µ)',
    why: 'Put L in henries and C in farads before any formula: 100 mH = 0.1 H, 10 µF = 10⁻⁵ F. Then α and ω₀ come out in s⁻¹ and rad/s.',
    alt: 'Sanity check: ω₀ in these circuits is hundreds to thousands of rad/s, α likewise.',
    drill: () => { const [L, C, w0] = pick([[100, 10, 1000], [200, 20, 500], [50, 5, 2000], [400, 10, 500]]); return { q: `$L = ${L}$ mH, $C = ${C}\\,\\mu$F. $\\omega_0 = 1/\\sqrt{LC}$ =`, num: { v: w0, u: 'rad/s', miss: [[1 / Math.sqrt(L * C), 'prefix', 'Convert first: L in H, C in F.'], [1000 / Math.sqrt(L * C), 'prefix', 'C in farads too: µF × 10⁻⁶.']] }, w: 'mH × µF = 10⁻⁹ s².' }; } },
};
LAB.prefix = true;
