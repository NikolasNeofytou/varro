/* ECE-100 · First-order RL circuits (Nilsson 7.1–7.5), from the midterm-2 notes (first-order-examples, exam-first-order,
   spot-it-start-it). The recipe: i_L(0-) from dc (L a wire), i_L(0+) = i_L(0-), i_L(inf) and R_Th after the switch,
   tau = L/R_Th, then x(t) = x_f + [x(0+) - x_f] e^(-t/tau). Times in ms (mH over ohms gives ms). */
const LN2 = Math.log(2);
/* two small graphs under a circuit: i_L on the left, v_L on the right, against scene time */
function graphs(t, T, fi, [ilo, ihi], fv, [vlo, vhi], { ghost = true, extra = '' } = {}) {
  return plot({ x: 30, y: 166, w: 140, h: 96, T, f: fi, lo: ilo, hi: ihi, t, lab: sb('i', 'L', ' (A)'), n: 220, ghost })
    + plot({ x: 204, y: 166, w: 140, h: 96, T, f: fv, lo: vlo, hi: vhi, t, lab: sb('v', 'L', ' (V)'), n: 220, ghost }) + extra;
}
const gx = (x0, w, T) => (s) => x0 + (s / T) * w; // scene time -> x on a graph
const gy = (y0, h, lo, hi) => (v) => y0 + h - ((v - lo) / (hi - lo)) * h;

/* ---- 01 The current rises: switch closes on a source, a resistor and an empty inductor ---- */
const R1c = { V: 12, R: 4, L: 20 }, R1tau = R1c.L / R1c.R, R1f = R1c.V / R1c.R; // 5 ms, 3 A
const R1pre = 0.7, R1k = 6, R1dur = R1pre + (6 * R1tau) / R1k;
const r1tc = (t) => (t - R1pre) * R1k;
const r1i = (t) => { const c = r1tc(t); return c < 0 ? 0 : fo(0, R1f, R1tau)(c); };
const r1v = (t) => { const c = r1tc(t); return c < 0 ? 0 : R1c.V * Math.exp(-c / R1tau); };
/* the series loop: source on the left, switch and resistor on top, inductor on the right */
function riseCirc({ V, R, L, closed, i = 0, q = 0, vL = '', e = 0, labs = true }) {
  const Lp = [[50, 50], [50, 26], [230, 26], [230, 118], [50, 118], [50, 94]];
  let s = wire([[50, 50], [50, 26], [70, 26]]) + wire([[120, 26], [140, 26]]) + wire([[205, 26], [230, 26], [230, 40]]) + wire([[230, 104], [230, 118], [50, 118], [50, 94]]);
  s += bat(50, 50, 94, labs ? V + ' V' : '') + sw(70, 26, 120, 26, closed, 't = 0', { hot: closed }) + res(140, 26, 205, 26, labs ? R + ' Ω' : '') + ind(230, 40, 230, 104, labs ? L + ' mH' : '', { e, side: -1 });
  if (vL !== '') s += pm(246, 40, 104, VL, vL, { a: 'start' });
  s += flow(Lp, q, i, { k: 2.4 });
  return s;
}
function riseFig(t, ghost = true) {
  const i = r1i(t), v = r1v(t), c = r1tc(t);
  let s = riseCirc({ ...R1c, closed: c >= 0, i, q: c < 0 ? 0 : foInt(0, R1f, R1tau)(c), vL: ghost ? V(v) : '', e: (i / R1f) ** 2 });
  const X = gx(30, 140, R1dur), Y = gy(166, 96, 0, 3.4), ts = R1pre + R1tau / R1k;
  let ex = line(30, Y(R1f), 170, Y(R1f), { c: '#C9C9C9', dash: '3 3' }) + txt(172, Y(R1f) + 4, '3', { a: 'start', size: 10, c: '#777' });
  if (t >= ts || ghost) ex += line(X(ts), Y(0), X(ts), Y(0.632 * R1f), { c: '#9A9A9A', dash: '3 3' }) + line(30, Y(0.632 * R1f), X(ts), Y(0.632 * R1f), { c: '#9A9A9A', dash: '3 3' }) + txt(X(ts), Y(0) + 13, 'τ', { size: 11, c: '#777', it: true }) + (t >= ts && ghost ? txt(X(ts) + 4, Y(0.632 * R1f) - 5, '63%', { a: 'start', size: 10, c: CO }) : '');
  s += graphs(t, R1dur, r1i, [0, 3.4], r1v, [0, 13.4], { ghost, extra: ex });
  return svg(s, 360, 290, 'A source, resistor and inductor in series; the switch closes and the current rises');
}
const RI_W = (ghost = true) => ({ dur: R1dur, draw: (t) => riseFig(t, ghost),
  read: (t) => [['t', tms(r1tc(t))], ['i<sub>L</sub>', A(r1i(t))], ['v<sub>L</sub>', V(r1v(t))], ['v<sub>R</sub>', V(R1c.R * r1i(t))]],
  cap: (t) => { const c = r1tc(t); return c < 0 ? 'Switch open: nothing flows.' : c < 0.6 ? 'Closed. The current starts at 0, so all 12 V is across L.' : c < R1tau * 1.15 && c > R1tau * 0.85 ? 'One τ = L/R = 5 ms: 63% of the way to 3 A.' : c < 4.5 * R1tau ? 'The current climbs, the inductor voltage falls: R and L share the 12 V.' : 'After 5τ: L is a wire, 3 A flows, v_L = 0.'; } });
const quiet = (W) => ({ ...W, read: (t) => W.read(t).slice(0, 1), cap: () => '' }); // Predict: no numbers that give it away
const RI_P = () => { const W = quiet(RI_W(false)), t0 = R1pre + 0.12, tt = R1pre + R1tau / R1k; return { title: 'The current rises', scene: W, steps: [
  { q: 'The switch closes on an empty inductor. Right after…', o: ['$i_L = 0$ and $v_L = 12$ V', '$i_L = 3$ A and $v_L = 0$', '$i_L = 0$ and $v_L = 0$', '$i_L = 3$ A and $v_L = 12$ V'], w: '$i_L(0^+) = i_L(0^-) = 0$: it cannot jump. No current, no voltage on R, so all 12 V is on L. $v_L$ jumped.', at: R1pre - 0.1, to: t0 },
  { q: '$\\tau = L/R = 20\\text{ mH}/4\\,\\Omega = 5$ ms. At $t = \\tau$, $i_L$ has reached…', o: ['63% of 3 A: 1.90 A', 'half: 1.50 A', 'all of it: 3 A'], w: '$1 - e^{-1} = 0.632$ of the way. (2τ: 86.5%, 3τ: 95%.)', at: t0, to: tt },
  { q: 'Long after, the inductor is…', o: ['a wire: 3 A, and $v_L = 0$', 'an open circuit: $i_L = 0$', 'still holding 12 V'], w: 'At dc, $v_L = L\\,di/dt = 0$. The current settles at $V/R = 3$ A.', at: tt, to: R1dur },
  { q: 'Energy stored in L at the end:', o: ['$\\tfrac12Li^2$ = 90 mJ', '$Li^2$ = 180 mJ', '0: L is a wire now'], w: '$\\tfrac12(0.02)(3)^2 = 0.09$ J. A wire carrying current still holds energy in its field.', at: R1dur },
] }; };
const RI_T = () => retry(() => {
  const Vs = pick([6, 9, 12, 15, 18, 24, 30, 36, 48]), Rr = pick([2, 3, 4, 5, 6, 8, 10, 12]), Lm = pick([10, 15, 20, 30, 40, 50, 60, 80, 100]);
  const tau = Lm / Rr, If = Vs / Rr, tq = pick([1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
  if (tq / tau < 0.25 || tq / tau > 3.5 || tau < 1 || tau > 40) return null;
  const it = If * (1 - Math.exp(-tq / tau)), th = tau * LN2;
  const fig = (k) => svg(riseCirc({ V: Vs, R: Rr, L: Lm, closed: k >= 1, vL: '' }) + (k >= 3 ? txt(250, 150, 'τ = ' + f3(tau) + ' ms', { a: 'start', size: 12, c: CO }) : '') + (k >= 2 ? txt(60, 150, IL + ' → ' + f3(If) + ' A', { a: 'start', size: 12, c: CO }) : ''), 360, 162);
  const steps = [
    { part: 'a', q: `${Vs} V, ${Rr} Ω and ${Lm} mH in series. The inductor holds no current before the switch closes at t = 0. $i_L(0^+)$ =`, o: nopts(0, [If, If / 2], 'A', 3), w: 'Continuity: $i_L(0^+) = i_L(0^-)$.', line: '$i_L(0^+) = i_L(0^-) = 0$' },
    { part: 'b', q: '$i_L(\\infty)$ =', o: nopts(If, [Vs * Rr, If / 2, Vs / (2 * Rr) + If], 'A'), w: 'At dc the inductor is a wire, so all of the source is across R.', line: `$i_L(\\infty) = ${Vs}/${Rr} = ${f3(If)}$ A` },
    { part: 'c', q: '$\\tau$ =', o: nopts(tau, [Rr * Lm, 2 * tau, tau / 2], 'ms'), w: '$\\tau = L/R$. mH over Ω gives ms.', line: `$\\tau = ${Lm}\\text{ mH}/${Rr}\\,\\Omega = ${f3(tau)}$ ms` },
    { part: 'd', q: 'So for $t \\ge 0$:', o: [`$i_L = ${f3(If)}(1 - e^{-t/${f3(tau)}})$ A`, `$i_L = ${f3(If)}e^{-t/${f3(tau)}}$ A`, `$i_L = ${f3(If)}(1 - e^{-${f3(tau)}t})$ A`], w: '$x_f + [x(0^+) - x_f]e^{-t/\\tau}$ with $x(0^+) = 0$. t in ms.', line: `$i_L = ${f3(If)}(1 - e^{-t/${f3(tau)}\\text{ ms}})$ A, $t \\ge 0$` },
    { part: 'e', q: `At t = ${tq} ms, $i_L$ =`, o: nopts(it, [If * Math.exp(-tq / tau), If * Math.min(1, tq / tau) * 0.9, If * (1 - Math.exp(-tau / tq))], 'A'), w: `Put t = ${tq} into the line above.`, line: `$i_L(${tq}\\text{ ms}) = ${f3(If)}(1 - e^{-${m3(tq / tau)}}) = ${f3(it)}$ A` },
    { part: 'f', q: '$v_L$ right after the switch closes:', o: nopts(Vs, [0, Vs / 2, If], 'V'), w: 'At $0^+$ no current flows, so $v_R = 0$ and all of V sits on L. Then $v_L = Ve^{-t/\\tau}$.', line: `$v_L(0^+) = ${Vs}$ V, $v_L = ${Vs}e^{-t/\\tau}$ V` },
    { part: 'g', q: 'When does $i_L$ reach half its final value?', o: nopts(th, [tau / 2, tau, 2 * tau], 'ms'), w: '$\\tfrac12 = 1 - e^{-t/\\tau}$, so $t = \\tau\\ln2$.', line: `<b>$t = \\tau\\ln2 = ${f3(th)}$ ms</b>` },
  ];
  if (steps.some((s) => !s.o)) return null;
  steps.push({ q: TW + 'The inductance is doubled. The final current is…', o: ['the same', 'half', 'double'], w: 'At dc the inductor is a wire, so $i_L(\\infty)$ depends only on the source and R. Only $\\tau$ doubles: it gets there more slowly.' });
  return { title: 'Switch on an RL loop', again: true, fig, steps };
});

/* ---- 02 The switch opens: the inductor keeps its current, its voltage jumps (notes, Example 3) ---- */
const D = { V: 24, Rs: 4, L: 20, Ra: 12, Rb: 6 }, Di0 = D.V / D.Rs, Dreq = par(D.Ra, D.Rb), Dtau = D.L / Dreq; // 6 A, 4 Ω, 5 ms
const Dpre = 0.9, Dk = 6, Ddur = Dpre + (6 * Dtau) / Dk;
const dtc = (t) => (t - Dpre) * Dk;
const di = (t) => { const c = dtc(t); return c < 0 ? Di0 : Di0 * Math.exp(-c / Dtau); };
const dv = (t) => { const c = dtc(t); return c < 0 ? 0 : -Dreq * Di0 * Math.exp(-c / Dtau); };
function decayCirc({ V, Rs, L, Ra, Rb, open, i = 0, q = 0, vL = '', e = 0, labs = true, ia = '', ib = '' }) {
  let s = wire([[30, 50], [30, 26], [44, 26]]) + wire([[96, 26], [104, 26]]) + wire([[146, 26], [310, 26]]) + wire([[310, 118], [30, 118], [30, 94]]);
  s += wire([[170, 26], [170, 40]]) + wire([[170, 104], [170, 118]]) + wire([[240, 26], [240, 40]]) + wire([[240, 104], [240, 118]]) + wire([[310, 26], [310, 40]]) + wire([[310, 104], [310, 118]]);
  s += bat(30, 50, 94, labs ? V + ' V' : '', { dead: open, right: true }) + res(44, 26, 96, 26, labs ? Rs + ' Ω' : '', { dead: open }) + sw(104, 26, 146, 26, !open, 't = 0', { hot: open });
  s += ind(170, 40, 170, 104, labs ? L + ' mH' : '', { e, side: -1 }) + res(240, 40, 240, 104, labs ? Ra + ' Ω' : '', { dead: !open }) + res(310, 40, 310, 104, labs ? Rb + ' Ω' : '', { dead: !open });
  s += node(170, 26) + node(170, 118) + node(240, 26) + node(240, 118);
  if (vL !== '') s += pm(184, 40, 104, VL, vL, { a: 'start' });
  if (!open) s += flow([[30, 50], [30, 26], [170, 26], [170, 118], [30, 118], [30, 94]], q, i, { k: 1.2 });
  else if (i > 0.01) {
    s += flow([[170, 26], [170, 118], [240, 118], [240, 26], [170, 26]], (q * Rb) / (Ra + Rb), (i * Rb) / (Ra + Rb), { k: 1.2 });
    s += flow([[170, 30], [170, 118], [310, 118], [310, 26], [174, 26]], (q * Ra) / (Ra + Rb), (i * Ra) / (Ra + Rb), { k: 1.2, gap: 15 });
  }
  if (ia) s += txt(252, 134, ia, { a: 'middle', size: 11, c: CO });
  if (ib) s += txt(322, 134, ib, { a: 'middle', size: 11, c: CO });
  return s;
}
function decayFig(t, ghost = true) {
  const i = di(t), v = dv(t), c = dtc(t), open = c >= 0;
  const q = c < 0 ? Di0 * c : Di0 * Dtau * (1 - Math.exp(-c / Dtau));
  let s = decayCirc({ ...D, open, i, q, vL: ghost ? V(v) : '', e: (i / Di0) ** 2, ia: ghost && open && i > 0.05 ? '↑ ' + f3((i * D.Rb) / (D.Ra + D.Rb)) + ' A' : '', ib: ghost && open && i > 0.05 ? '↑ ' + f3((i * D.Ra) / (D.Ra + D.Rb)) + ' A' : '' });
  const X = gx(30, 140, Ddur), ts = Dpre + Dtau / Dk, Yv = gy(166, 96, -26, 4);
  let ex = vmark(X(Dpre), 166, 96, '0');
  if (t >= Dpre && ghost) ex += txt(204 + (Dpre / Ddur) * 140 + 6, Yv(-24) + 4, '−24', { a: 'start', size: 10, c: CO });
  if (t >= ts) ex += vmark(X(ts), 166, 96, 'τ');
  s += graphs(t, Ddur, di, [0, 6.8], dv, [-26, 4], { ghost, extra: ex });
  return svg(s, 360, 290, 'A switch opens; the inductor current flows on through two resistors and dies away');
}
const DE_W = (ghost = true) => ({ dur: Ddur, draw: (t) => decayFig(t, ghost),
  read: (t) => [['t', tms(dtc(t))], ['i<sub>L</sub>', A(di(t))], ['v<sub>L</sub>', V(dv(t))], ['½Li²', rv(0.5 * 0.02 * di(t) ** 2, 'J')]],
  cap: (t) => { const c = dtc(t); return c < 0 ? 'Closed for a long time: L is a wire, 6 A, and it shorts both resistors.' : c < 0.8 ? 'Open. L keeps its 6 A: it now pushes it up through 12 Ω and 6 Ω.' : c < 4.5 * Dtau ? 'The inductor voltage jumped from 0 to −24 V. Both die away with τ = L/(12 ∥ 6) = 5 ms.' : 'All 0.36 J ended as heat in the two resistors.'; } });
const DE_P = () => { const W = quiet(DE_W(false)), t0 = Dpre + 0.1; return { title: 'The switch opens', scene: W, steps: [
  { q: 'Closed for a long time. $i_L(0^-)$ =', o: ['6 A: L shorts both resistors', '2 A', '0 A'], w: 'At dc L is a wire, so the 12 Ω and 6 Ω carry nothing: $24/4 = 6$ A.', at: Dpre - 0.3 },
  { q: 'The switch opens. Right after…', o: ['$i_L$ stays 6 A, $v_L$ jumps to −24 V', '$i_L$ drops to 0, $v_L$ stays 0', '$i_L$ stays 6 A, $v_L$ stays 0', '$i_L$ drops to 0, $v_L$ jumps to +24 V'], w: '$i_L$ cannot jump, so its 6 A goes up through $12 \\parallel 6 = 4\\,\\Omega$: $v_L = -(4)(6) = -24$ V. The minus is real: L delivers.', at: Dpre - 0.3, to: t0 },
  { q: 'Which resistance sets $\\tau$?', o: ['$12 \\parallel 6 = 4\\,\\Omega$: τ = 5 ms', '$4 + 12 \\parallel 6 = 8\\,\\Omega$: τ = 2.5 ms', '$12 + 6 = 18\\,\\Omega$: τ = 1.11 ms'], w: 'Only what L sees after the switch. The source branch is cut off.', at: t0, to: Ddur },
  { q: 'Where did the $\\tfrac12Li^2$ = 0.36 J go?', o: ['heat in the 12 Ω and 6 Ω', 'back into the source', 'it is still in L'], w: '0.12 J in the 12 Ω, 0.24 J in the 6 Ω (parallel: split by 1/R).', at: Ddur },
] }; };
const DE_T = () => retry(() => {
  const [Ra, Rb] = pick([[12, 6], [6, 3], [20, 5], [10, 10], [30, 6], [12, 4], [6, 6], [24, 8], [15, 10], [60, 20]]);
  const Vs = pick([12, 18, 24, 30, 36, 48, 60]), Rs = pick([2, 3, 4, 5, 6, 8, 10, 12]), Lm = pick([10, 20, 25, 40, 50, 60, 100]);
  const i0 = Vs / Rs, Req = par(Ra, Rb), tau = Lm / Req, v0 = -Req * i0, ia = (i0 * Rb) / (Ra + Rb), W = 0.5 * (Lm / 1000) * i0 * i0;
  if (i0 > 15 || tau < 1 || tau > 40) return null;
  const fig = (k) => svg(decayCirc({ V: Vs, Rs, L: Lm, Ra, Rb, open: k >= 1 }) + (k >= 4 ? txt(184, 150, 'τ = ' + f3(tau) + ' ms', { a: 'start', size: 12, c: CO }) : '') + (k >= 1 ? txt(30, 150, IL + ' = ' + f3(i0) + ' A', { a: 'start', size: 12, c: CO }) : ''), 360, 162);
  const steps = [
    { part: 'a', q: `The switch has been closed a long time and opens at t = 0. $i_L(0^-)$ =`, o: nopts(i0, [Vs / (Rs + Req), Vs / (Rs + Ra + Rb), 0], 'A'), w: 'At dc L is a wire: it shorts both resistors, so only the source resistor limits the current.', line: `$i_L(0^-) = ${Vs}/${Rs} = ${f3(i0)}$ A` },
    { part: 'b', q: '$i_L(0^+)$ =', o: nopts(i0, [0, i0 / 2], 'A', 3), w: 'Continuity. It is the same current, on a new path.', line: `$i_L(0^+) = ${f3(i0)}$ A` },
    { part: 'c', q: 'Resistance the inductor sees for $t > 0$:', o: nopts(Req, [Ra + Rb, Rs + Req, Rs + Ra + Rb], 'Ω'), w: 'The source branch is cut off. The two resistors sit side by side across L.', line: `$R_{eq} = ${Ra} \\parallel ${Rb} = ${f3(Req)}\\,\\Omega$` },
    { part: 'd', q: '$\\tau$ =', o: nopts(tau, [Lm / (Ra + Rb), Lm / (Rs + Req), Lm * Req], 'ms'), w: '$L/R_{eq}$.', line: `$\\tau = ${Lm}/${m3(Req)} = ${f3(tau)}$ ms, $i_L = ${f3(i0)}e^{-t/${f3(tau)}\\text{ ms}}$ A` },
    { part: 'e', q: '$v_L(0^+)$ =', o: nopts(v0, [-v0, 0, -Vs, v0 / 2], 'V'), w: 'The current goes up through the resistors: $v_L = -R_{eq}\\,i_L$. It jumps from 0.', line: `$v_L(0^+) = -(${m3(Req)})(${m3(i0)}) = ${m3(v0)}$ V` },
    { part: 'f', q: `Current in the ${Ra} Ω at $0^+$:`, o: nopts(ia, [(i0 * Ra) / (Ra + Rb), i0, i0 / 2], 'A'), w: `Current divider: the other resistor over the sum, $\\tfrac{${Rb}}{${Ra + Rb}}$ of it.`, line: `$i_{${Ra}\\Omega}(0^+) = ${m3(i0)} \\cdot \\tfrac{${Rb}}{${Ra + Rb}} = ${f3(ia)}$ A` },
    { part: 'g', q: 'Energy the resistors take in all:', o: nopts(W, [2 * W, W / 2, (Lm / 1000) * i0], 'J'), w: 'Natural response: all of the stored energy ends as heat.', line: `<b>$w = \\tfrac12(${Lm / 1000})(${m3(i0)})^2 = ${f3(W)}$ J</b>` },
  ];
  if (steps.some((s) => !s.o)) return null;
  steps.push({ part: 'h', q: 'Draw $i_L(t)$ for the first $5\\tau$.', sketch: { x: [0, 5 * tau], y: [-0.08 * i0, 1.25 * i0], f: (t) => i0 * Math.exp(-t / tau), xl: 't (ms)', yl: 'i (A)', checks: [
    [`It starts at ${f3(i0)} A: the inductor current cannot jump.`, (u) => Math.abs(u[0] - i0) < 0.15 * i0],
    ['It only falls. It never rises again.', (u) => SK.mono(u, -1, 0.06 * i0)],
    [`After one $\\tau$ (${f3(tau)} ms) about 37% is left.`, (u, xs) => { const v = SK.at(u, xs, tau) / i0; return v > 0.2 && v < 0.55; }],
    ['By $5\\tau$ it is almost zero.', (u) => Math.abs(SK.tail(u, 5)) < 0.12 * i0],
  ] }, w: 'An exponential: steepest at the start, 37% left after each $\\tau$, gone by $5\\tau$.' });
  steps.push({ q: TW + 'Both resistors across L are doubled. The current now dies away…', o: ['twice as fast', 'half as fast', 'at the same rate'], w: '$\\tau = L/R_{eq}$ and $R_{eq}$ doubles, so $\\tau$ halves.' });
  return { title: 'Switch opens on an RL', again: true, fig, steps };
});

/* ---- 03 What τ does: the same loop with L doubled, and with R doubled ---- */
const TC = [ // [label, tau ms, final A, on]
  ['20 mH, 4 Ω', 5, 3, true], ['40 mH, 4 Ω', 10, 3, false], ['20 mH, 8 Ω', 2.5, 1.5, false]];
const Tpre = 0.3, Tk = 6, Tdur = Tpre + 30 / Tk;
const ttc = (t) => Math.max(0, (t - Tpre) * Tk);
function tauFig(t, ghost = true) {
  const x0 = 40, y0 = 20, w = 290, h = 190, X = (c) => x0 + (c / 30) * w, Y = gy(y0, h, 0, 3.4), c = ttc(t);
  let s = line(x0, y0, x0, y0 + h, { w: 1 }) + line(x0, y0 + h, x0 + w, y0 + h, { w: 1 });
  for (let k = 1; k <= 6; k++) s += line(X(5 * k), y0 + h, X(5 * k), y0 + h + 4, { w: 1 }) + txt(X(5 * k), y0 + h + 16, k === 1 ? '5 ms' : String(5 * k), { size: 10, c: '#777' });
  for (const v of [1.5, 3]) s += line(x0 - 4, Y(v), x0, Y(v), { w: 1 }) + txt(x0 - 7, Y(v) + 4, v + ' A', { a: 'end', size: 10, c: '#777' });
  s += txt(x0 + 4, y0 + 2, sb('i', 'L'), { a: 'start', size: 12, it: true });
  /* the 63%, 86%, 95%, 99% marks on the first curve, as it passes them */
  [[1, '63%'], [2, '86%'], [3, '95%'], [5, '99%']].forEach(([n, lab]) => { if (c >= 5 * n || ghost) { const yy = Y(3 * (1 - Math.exp(-n))); s += line(X(5 * n), yy, X(5 * n), y0 + h, { c: '#D3D3D3', dash: '2 3' }) + (c >= 5 * n && ghost ? txt(X(5 * n) + 3, y0 + h - 6, lab, { a: 'start', size: 10, c: CO }) : ''); } });
  TC.forEach(([lab, tau, If, on], j) => {
    const f = fo(0, If, tau), pts = (a, b) => { const P = []; for (let k = 0; k <= 120; k++) { const cc = a + ((b - a) * k) / 120; P.push([X(cc), Y(f(cc))]); } return P; };
    const path = (P) => 'M' + P.map(([a, b]) => N1(a) + ' ' + N1(b)).join('L');
    if (ghost) s += `<path d="${path(pts(0, 30))}" fill="none" stroke="#E0E0E0" stroke-width="1.4"/>`;
    if (c > 0) s += `<path d="${path(pts(0, c))}" fill="none" stroke="${on ? CO : j === 1 ? '#111' : '#8A8A8A'}" stroke-width="${on ? 2.6 : 1.8}"${j === 2 ? ' stroke-dasharray="5 3"' : ''}/>`;
    s += ball(X(c), Y(f(c)), on ? 6 : 5, on);
    const ly = 150 + 17 * j; // the key, in the empty corner under the curves
    s += `<path d="M206 ${ly}H230" stroke="${on ? CO : j === 1 ? '#111' : '#8A8A8A'}" stroke-width="${on ? 2.6 : 1.8}"${j === 2 ? ' stroke-dasharray="5 3"' : ''}/>` + txt(236, ly + 4, lab, { a: 'start', size: 11, c: on ? CO : j === 1 ? '#111' : '#666' });
  });
  return svg(s, 360, 236, 'Three RL step responses: the original, with L doubled, and with R doubled');
}
const TA_W = (ghost = true) => ({ dur: Tdur, draw: (t) => tauFig(t, ghost),
  read: (t) => { const c = ttc(t); return [['t', fx(c, 1) + ' ms'], ['20 mH, 4 Ω', A(fo(0, 3, 5)(c))], ['40 mH', A(fo(0, 3, 10)(c))], ['8 Ω', A(fo(0, 1.5, 2.5)(c))]]; },
  cap: (t) => { const c = ttc(t); return c < 2 ? '12 V each time. Same start, 0 A.' : c < 12 ? 'Double R: τ halves, but it heads for half the current.' : c < 26 ? 'Double L: τ doubles, same 3 A in the end.' : 'After 5τ a response is done (99.3%).'; } });
const TA_P = () => { const W = quiet(TA_W(false)); return { title: 'What τ does', scene: W, steps: [
  { q: 'Same 12 V and 4 Ω, L doubled to 40 mH. τ…', o: ['doubles: 10 ms', 'halves: 2.5 ms', 'stays 5 ms'], w: '$\\tau = L/R$: L on top.', at: 0 },
  { q: 'And where does it end?', o: ['3 A, the same', '1.5 A', '6 A'], w: 'At dc L is a wire whatever its size: $i = V/R$.', at: 0 },
  { q: 'Now R doubled to 8 Ω instead. Which is true?', o: ['τ halves and the final current halves', 'τ doubles, same final current', 'τ halves, same final current'], w: 'R is underneath in L/R, and in V/R.', at: 0, to: Tdur },
  { q: 'At $t = 3\\tau$ a response has gone…', o: ['95% of the way', '63% of the way', 'all the way'], w: '$1 - e^{-3} = 0.950$. $e^{-1} = 0.368$, $e^{-2} = 0.135$, $e^{-3} = 0.050$.', at: Tdur },
  { q: 'Call it done after about…', o: ['5τ (99.3%)', 'τ', '2τ'], w: '$e^{-5} = 0.0067$: under 1% left.', at: Tdur },
] }; };
/* Your turn: an exam-style Thévenin: source, R1, R2 across, then R3 to the inductor */
function thevCirc({ V, R1, R2, R3, L, closed }) {
  let s = wire([[30, 50], [30, 26], [42, 26]]) + wire([[88, 26], [100, 26]]) + wire([[150, 26], [184, 26]]) + wire([[250, 26], [300, 26], [300, 40]]);
  s += wire([[170, 26], [170, 40]]) + wire([[170, 104], [170, 118]]) + wire([[300, 104], [300, 118], [30, 118], [30, 94]]);
  s += bat(30, 50, 94, V + ' V', { right: true }) + sw(42, 26, 88, 26, closed, 't = 0', { hot: closed }) + res(100, 26, 150, 26, sb('R', '1', ' = ' + R1 + ' Ω')) + res(170, 40, 170, 104, sb('R', '2', ' = ' + R2 + ' Ω'), { side: 1 });
  s += res(184, 26, 250, 26, sb('R', '3', ' = ' + R3 + ' Ω')) + ind(300, 40, 300, 104, L + ' mH', { side: -1 }) + node(170, 26) + node(170, 118);
  s += arr(316, 56, 316, 88, { c: CO, w: 1.6 }) + txt(322, 76, IL, { a: 'start', size: 12, c: CO, it: true });
  return s;
}
const TA_T = () => retry(() => {
  const [R1, R2] = pick([[6, 3], [4, 4], [12, 6], [6, 12], [10, 10], [3, 6], [8, 8], [20, 5], [12, 4]]);
  const R3 = pick([1, 2, 3, 4, 5, 6, 8, 10]), Vs = pick([12, 18, 24, 30, 36, 48]), Lm = pick([10, 20, 30, 40, 60, 80]);
  const Rth = R3 + par(R1, R2), Vth = (Vs * R2) / (R1 + R2), If = Vth / Rth, tau = Lm / Rth, iT = If * (1 - Math.exp(-1));
  if (tau < 1 || tau > 40) return null;
  const fig = (k) => svg(thevCirc({ V: Vs, R1, R2, R3, L: Lm, closed: true }) + (k >= 2 ? txt(30, 150, sb('R', 'Th', ' = ' + f3(Rth) + ' Ω')) .replace('text-anchor="middle"', 'text-anchor="start"') : '') + (k >= 3 ? txt(200, 150, 'τ = ' + f3(tau) + ' ms', { a: 'start', size: 12, c: CO }) : ''), 360, 162);
  const steps = [
    { part: 'a', q: `The inductor is empty and the switch closes at t = 0. To find τ, look in from L's terminals with the source…`, o: ['off: a wire', 'off: an open circuit', 'left on'], w: 'A voltage source switched off is a short. (A current source would be an open.)' },
    { part: 'b', q: '$R_{Th}$ seen by the inductor:', o: nopts(Rth, [R1 + R2 + R3, R3, par(R1, R2), R1 + R3], 'Ω'), w: '$R_1 \\parallel R_2$ (the source is a wire), then $R_3$ in series.', line: `$R_{Th} = ${R1} \\parallel ${R2} + ${R3} = ${f3(Rth)}\\,\\Omega$` },
    { part: 'c', q: '$\\tau$ =', o: nopts(tau, [Lm / (R1 + R2 + R3), Lm / R3, Lm * Rth], 'ms'), w: '$L/R_{Th}$.', line: `$\\tau = ${Lm}/${m3(Rth)} = ${f3(tau)}$ ms` },
    { part: 'd', q: '$i_L(\\infty)$ =', o: nopts(If, [Vs / Rth, Vs / (R1 + R3), Vth / R3], 'A'), w: `L is a wire. The Thévenin voltage is the divider $${Vs}\\cdot\\tfrac{${R2}}{${R1 + R2}}$, then over $R_{Th}$.`, line: `$i_L(\\infty) = \\dfrac{v_{Th}}{R_{Th}} = \\dfrac{${m3(Vth)}}{${m3(Rth)}} = ${f3(If)}$ A` },
    { part: 'e', q: 'At $t = \\tau$, $i_L$ =', o: nopts(iT, [If * Math.exp(-1), If / 2, If], 'A'), w: '$1 - e^{-1} = 0.632$ of the final value.', line: `<b>$i_L(\\tau) = ${f3(If)}(1 - e^{-1}) = ${f3(iT)}$ A</b>` },
  ];
  if (steps.some((s) => !s.o)) return null;
  return { title: 'Find R_Th, then τ', again: true, fig, steps };
});

/* ---- 04 Two switchings: a switch shorts R2 at 0 and opens again at t1 (each switching starts a fresh problem) ---- */
const SW = { V: 12, R1: 2, R2: 4, L: 30 }, S0 = SW.V / (SW.R1 + SW.R2), Sf1 = SW.V / SW.R1, St1 = SW.L / SW.R1, Sf2 = S0, St2 = SW.L / (SW.R1 + SW.R2);
const St = 15, Si1 = fo(S0, Sf1, St1)(St); // t1 = 15 ms, i(t1) = 4.53 A
const Spre = 0.6, Sk = 8, Sdur = Spre + 40 / Sk;
const stc = (t) => (t - Spre) * Sk;
const si = (t) => { const c = stc(t); return c < 0 ? S0 : c < St ? fo(S0, Sf1, St1)(c) : fo(Si1, Sf2, St2)(c - St); };
const sv = (t) => { const c = stc(t), i = si(t); return c < 0 ? 0 : c < St ? SW.V - SW.R1 * i : SW.V - (SW.R1 + SW.R2) * i; };
const sq = (c) => (c < 0 ? S0 * c : c < St ? foInt(S0, Sf1, St1)(c) : foInt(S0, Sf1, St1)(St) + foInt(Si1, Sf2, St2)(c - St));
function twoCirc({ V, R1, R2, L, shut, i = 0, q = 0, vL = '', e = 0, labs = true, hot = false }) {
  let s = wire([[40, 75], [40, 50], [58, 50]]) + wire([[118, 50], [150, 50]]) + wire([[220, 50], [290, 50], [290, 64]]) + wire([[290, 126], [290, 140], [40, 140], [40, 115]]);
  s += wire([[140, 50], [140, 20], [160, 20]]) + wire([[210, 20], [230, 20], [230, 50]]) + node(140, 50) + node(230, 50);
  s += bat(40, 75, 115, labs ? V + ' V' : '', { right: true }) + res(58, 50, 118, 50, labs ? R1 + ' Ω' : '') + res(150, 50, 220, 50, labs ? R2 + ' Ω' : '', { dead: shut });
  s += sw(160, 20, 210, 20, shut, '', { hot }) + txt(220, 13, 'S', { a: 'start', size: 12, c: hot ? CO : '#777', it: true });
  s += ind(290, 64, 290, 126, labs ? L + ' mH' : '', { e, side: 1 });
  if (vL !== '') s += pm(272, 64, 126, VL, vL, { a: 'end' });
  const P = shut ? [[40, 75], [40, 50], [140, 50], [140, 20], [230, 20], [230, 50], [290, 50], [290, 140], [40, 140], [40, 115]] : [[40, 75], [40, 50], [290, 50], [290, 140], [40, 140], [40, 115]];
  s += flow(P, q, i, { k: 1.6 });
  return s;
}
function twoFig(t, ghost = true) {
  const c = stc(t), i = si(t), v = sv(t), shut = c >= 0 && c < St, hot = Math.abs(c) < 3 || Math.abs(c - St) < 3;
  let s = twoCirc({ ...SW, shut, i, q: sq(c), vL: ghost ? V(v) : '', e: (i / Sf1) ** 2, hot });
  const X = gx(30, 140, Sdur), Xv = gx(204, 140, Sdur), a = Spre, b = Spre + St / Sk;
  let ex = vmark(X(a), 166, 96, '0') + vmark(X(b), 166, 96, sb('t', '1')) + vmark(Xv(a), 166, 96, '') + vmark(Xv(b), 166, 96, '');
  s += graphs(t, Sdur, si, [0, 6.6], sv, [-17, 10], { ghost, extra: ex });
  return svg(s, 360, 290, 'A switch shorts one resistor, then opens again; the inductor current rises, then falls');
}
const TW_W = (ghost = true) => ({ dur: Sdur, draw: (t) => twoFig(t, ghost),
  read: (t) => [['t', tms(stc(t))], ['i<sub>L</sub>', A(si(t))], ['v<sub>L</sub>', V(sv(t))]],
  cap: (t) => { const c = stc(t); return c < 0 ? 'S open a long time: 12/(2 + 4) = 2 A.' : c < St ? 'S shorts the 4 Ω: heading for 6 A with τ₁ = 30/2 = 15 ms.' : c < St + 2 ? 'S opens at t₁ = 15 ms. The current holds 4.53 A; the inductor voltage jumps to −15.2 V.' : 'Back toward 2 A, now with τ₂ = 30/6 = 5 ms.'; } });
const TW_P = () => { const W = quiet(TW_W(false)), a = Spre, b = Spre + St / Sk; return { title: 'Two switchings', scene: W, steps: [
  { q: 'S has been open a long time. $i_L(0^-)$ =', o: ['2 A: 12/(2 + 4)', '6 A: 12/2', '0 A'], w: 'L is a wire at dc; the 2 Ω and 4 Ω are in series.', at: a - 0.3 },
  { q: 'S closes and shorts the 4 Ω. $i_L(0^+)$ =', o: ['still 2 A', '6 A', '0 A'], w: 'Continuity again. What changes at once is $v_L$: $12 - 2(2) = 8$ V.', at: a - 0.3, to: a + 0.15 },
  { q: 'It heads for…', o: ['6 A with τ₁ = 30/2 = 15 ms', '6 A with τ₁ = 30/6 = 5 ms', '2 A with τ₁ = 15 ms'], w: 'With the 4 Ω shorted, L sees only the 2 Ω: final $12/2 = 6$ A, $\\tau = L/2\\,\\Omega$.', at: a + 0.15, to: b - 0.02 },
  { q: 'At $t_1$ = 15 ms (one τ₁) S opens again. $i_L(t_1^+)$ =', o: ['4.53 A: where it got to', '6 A', '2 A'], w: '$6 + (2 - 6)e^{-1} = 4.53$ A. The value reached at $t_1$ is the new start.', at: b - 0.02, to: b + 0.1 },
  { q: 'From $t_1$ on, $i_L$ falls to…', o: ['2 A with τ₂ = 5 ms', '0 A with τ₂ = 5 ms', '2 A with τ₂ = 15 ms'], w: 'Back in series with 6 Ω: final 2 A, τ₂ = 30/6 = 5 ms. $i_L = 2 + 2.53e^{-(t - t_1)/5\\text{ ms}}$ A.', at: b + 0.1, to: Sdur },
] }; };
const TW_T = () => retry(() => {
  const Vs = pick([12, 18, 24, 30, 36]), R1 = pick([2, 3, 4, 5, 6]), R2 = pick([2, 4, 6, 8, 10, 12]), Lm = pick([20, 30, 40, 60]), m = pick([0.5, 1, 2]);
  const i0 = Vs / (R1 + R2), f1 = Vs / R1, t1v = Lm / R1, t1 = m * t1v, i1 = f1 + (i0 - f1) * Math.exp(-m), t2v = Lm / (R1 + R2);
  if (t1v > 40 || f1 > 15 || R1 === R2) return null;
  const fig = (k) => svg(twoCirc({ V: Vs, R1, R2, L: Lm, shut: k >= 1 && k < 3 }), 360, 150);
  const steps = [
    { part: 'a', q: `S (across the ${R2} Ω) has been open a long time. $i_L(0^-)$ =`, o: nopts(i0, [f1, Vs / R2, 0], 'A'), w: 'L is a wire at dc: both resistors in series.', line: `$i_L(0^-) = ${Vs}/(${R1} + ${R2}) = ${f3(i0)}$ A` },
    { part: 'b', q: `S closes at 0, shorting the ${R2} Ω. $i_L$ heads for…`, o: nopts(f1, [i0, Vs / R2, 2 * i0], 'A'), w: `Only the ${R1} Ω is left.`, line: `$i_L(\\infty) = ${Vs}/${R1} = ${f3(f1)}$ A` },
    { part: 'c', q: '… with $\\tau_1$ =', o: nopts(t1v, [t2v, Lm / R2, Lm * R1], 'ms'), w: 'L over what it sees now.', line: `$\\tau_1 = ${Lm}/${R1} = ${f3(t1v)}$ ms` },
    { part: 'd', q: `S opens again at $t_1 = ${f3(t1)}$ ms. $i_L(t_1^+)$ =`, o: nopts(i1, [f1, i0, f1 * (1 - Math.exp(-m)), i0 * Math.exp(-m)], 'A'), w: 'Evaluate the first piece at $t_1$; the current carries over.', line: `$i_L(t_1) = ${m3(f1)} + (${m3(i0)} - ${m3(f1)})e^{-${m}} = ${f3(i1)}$ A` },
    { part: 'e', q: 'After $t_1$, the time constant is…', o: nopts(t2v, [t1v, Lm / R2], 'ms', 3), w: 'Both resistors in series again.', line: `$\\tau_2 = ${Lm}/${R1 + R2} = ${f3(t2v)}$ ms` },
    { part: 'f', q: 'So for $t \\ge t_1$:', o: [`$i_L = ${f3(i0)} + ${f3(i1 - i0)}e^{-(t - t_1)/${f3(t2v)}}$ A`, `$i_L = ${f3(i0)} + ${f3(i1 - i0)}e^{-t/${f3(t2v)}}$ A`, `$i_L = ${f3(f1)} + ${f3(i1 - f1)}e^{-(t - t_1)/${f3(t2v)}}$ A`, `$i_L = ${f3(i0)} + ${f3(i1 - i0)}e^{-(t - t_1)/${f3(t1v)}}$ A`], w: 'A fresh problem from $t_1$: start $i_L(t_1)$, end $i_L(\\infty)$, its own τ, and the clock shifted by $t_1$.', line: `<b>$i_L = ${f3(i0)} + ${f3(i1 - i0)}e^{-(t - ${f3(t1)})/${f3(t2v)}}$ A, $t \\ge t_1$</b>` },
  ];
  if (steps.some((s) => !s.o)) return null;
  return { title: 'Two switchings', again: true, fig, steps };
});

const LAB = { key: 'e100rl', title: 'RL circuits', plates: [
  { id: 'rise', title: 'The current rises', watch: RI_W, predict: RI_P, turn: RI_T },
  { id: 'decay', title: 'The switch opens', watch: DE_W, predict: DE_P, turn: DE_T },
  { id: 'tau', title: 'What τ does', watch: TA_W, predict: TA_P, turn: TA_T },
  { id: 'twice', title: 'Two switchings', watch: TW_W, predict: TW_P, turn: TW_T },
] };

/* ---- Exam problems: the paper's own wording and numbers first, then new numbers ---- */
/* Problem 2 · An inductor and an opening switch (exam-first-order, Nilsson 7.1) · 13 marks */
function p2fig(st, { I, R1, R2, R3, L, v, iL, i1, i3, Req, va, vb }, Lsub = null) {
  const dc = st === 'dc', on = st === 'given' || dc || st === 'sw0', after = st === 'off' || st === 'zero' || st === 'zeroV' || st === 'energy' || st === 'open' || st === 'sw1';
  const yT = 40, yB = 140;
  let s = wire([[24, 54], [24, yT], [96, yT]]) + wire([[150, yT], [184, yT]]) + wire([[250, yT], [300, yT], [300, 58]]) + wire([[300, 122], [300, yB], [24, yB], [24, 126]]);
  s += wire([[80, yT], [80, 58]]) + wire([[80, 122], [80, yB]]) + wire([[170, yT], [170, 58]]) + wire([[170, 122], [170, yB]]);
  s += isrc(24, 54, 126, I + ' A', { side: 1 });
  s += res(80, 58, 80, 122, sb('R', '1', ' ' + R1 + ' Ω'), { side: 1 });
  s += sw(96, yT, 150, yT, on, after ? 'open' : dc ? '' : 'opens at t = 0', { hot: st === 'off' || st === 'zero' || st === 'zeroV' || st === 'open' });
  s += txt(98, 22, '+', { size: 12, c: '#777' }) + txt(123, 22, sb('v', 'sw'), { size: 12, c: '#777', it: true }) + txt(148, 22, '−', { size: 13, c: '#777' });
  s += res(170, 58, 170, 122, sb('R', '3', ' ' + R3 + ' Ω'), { side: 1 });
  s += res(184, yT, 250, yT, sb('R', '2', ' ' + R2 + ' Ω'));
  s += node(80, yT) + node(80, yB) + node(170, yT) + node(170, yB) + txt(80, yT - 8, 'a', { size: 12, it: true }) + txt(170, yT - 8, 'b', { size: 12, it: true });
  if (Lsub === 'wire') s += wire([[300, 58], [300, 122]], { c: CO, w: 3.2 });
  else if (Lsub === 'open') s += txt(300, 95, '⋯', { size: 16, c: CO });
  else if (Lsub === 'isrc') s += isrc(300, 58, 122, '', { down: true, hot: true });
  else if (Lsub) s += ind(300, 58, 300, 122, '', { side: -1 });
  else if (dc) s += wire([[300, 58], [300, 122]], { c: CO, w: 3.2 }) + txt(288, 94, 'L = wire', { a: 'end', size: 12, c: CO });
  else if (st === 'zero' || st === 'zeroV') s += isrc(300, 58, 122, f3(iL) + ' A', { down: true, hot: true, side: -1 });
  else s += ind(300, 58, 300, 122, L + ' mH', { side: -1, e: st === 'energy' ? 1 : 0 });
  if (st === 'given' || st === 'energy') s += arr(316, 74, 316, 104, { c: CO, w: 1.6 }) + txt(322, 93, IL, { a: 'start', size: 12, c: CO, it: true });
  if (dc) {
    s += txt(92, 154, '↓ ' + f3(i1) + ' A', { a: 'start', size: 11, c: CO }) + txt(182, 154, '↓ ' + f3(i3) + ' A', { a: 'start', size: 11, c: CO }) + txt(306, 154, '↓ ' + f3(iL) + ' A', { a: 'start', size: 11, c: CO });
    s += txt(217, 64, 'v = ' + f3(v) + ' V', { size: 12, c: CO });
  }
  if (st === 'off') s += arr(352, 90, 320, 90, { c: CO, w: 1.8 }) + txt(352, 112, 'looks in', { a: 'end', size: 11, c: CO }) + txt(217, 64, sb('R', '2', ' + ') + sb('R', '3', ' = ' + f3(Req) + ' Ω'), { size: 12, c: CO });
  if (st === 'zeroV') s += txt(92, 154, sb('v', 'a', ' = ' + f3(va) + ' V'), { a: 'start', size: 11, c: CO }) + txt(182, 154, sb('v', 'b', ' = ' + f3(vb) + ' V'), { a: 'start', size: 11, c: CO });
  if (st === 'energy') s += txt(200, 156, '½Li² → heat in R₂ and R₃', { size: 12, c: CO });
  return svg(s, 360, 162, 'The circuit of Problem 2 in its present state');
}
function p2(fresh) {
  let P = { I: 12, R1: 6, R2: 4, R3: 12, L: 80 };
  if (fresh) P = retry(() => { const q = { I: pick([6, 8, 9, 10, 12, 15, 18]), R1: pick([3, 4, 6, 8, 12]), R2: pick([2, 3, 4, 6, 8]), R3: pick([4, 6, 8, 12, 16]), L: pick([20, 40, 50, 60, 80, 100]) }; const tau = q.L / (q.R2 + q.R3); return tau >= 1 && tau <= 20 && new Set([q.R1, q.R2, q.R3]).size === 3 ? q : null; });
  const { I, R1, R2, R3, L } = P, G = 1 / R1 + 1 / R3 + 1 / R2, v = I / G, iL = v / R2, i1 = v / R1, i3 = v / R3;
  const Req = R2 + R3, tau = L / Req, k = 1000 / tau, va = I * R1, vb = -R3 * iL, w0 = 0.5 * (L / 1000) * iL * iL, W2 = (w0 * R2) / Req, W3 = (w0 * R3) / Req;
  const F = { ...P, v, iL, i1, i3, Req, va, vb };
  const ks = f3(k), e = `e^{-${ks}t}`;
  const Z = { I: ['I', 4, 50, 40, 80], R1: ['R1', 62, 54, 50, 72], R3: ['R3', 152, 54, 56, 72], R2: ['R2', 180, 22, 76, 32], L: ['L', 280, 54, 42, 72] };
  const zones = Object.values(Z);
  const steps = [
    { use: 'dc', part: 'a', q: 'Closed a long time, so dc. One part acts as a plain wire now. Tap it.', tap: { zones, right: 'L', miss: { R1: ['dc', 'A resistor stays a resistor at dc.'], R2: ['dc', 'A resistor stays a resistor at dc.'], R3: ['dc', 'A resistor stays a resistor at dc.'], I: ['dc', 'The source keeps pushing its current.'] } }, w: 'At dc, $v_L = L\\,di/dt = 0$: the inductor is a wire.', gap: 'dc', state: 'given', after: 'dc' },
    { use: 'kcl', why: true, part: 'a', q: `Node voltage $v$ (top of $R_1$, $R_3$ and $R_2$):`, num: { v, u: 'V', miss: [[I * R1, null, `That is all ${I} A through $R_1$ alone. It splits three ways.`], [I / (1 / R1 + 1 / R3), 'dc', 'You left out the inductor branch: at dc L is a wire, so $R_2$ goes to ground and takes current too.'], [I * R2, null, `That is all ${I} A through $R_2$.`], [I * (R1 + R2 + R3), null, 'The three branches are side by side, not in series.']] }, w: 'One node equation, all three branches to ground.', line: `$v\\left(\\tfrac1{${R1}} + \\tfrac1{${R3}} + \\tfrac1{${R2}}\\right) = ${I} \\Rightarrow v = ${f3(v)}$ V`, gap: 'dc', state: 'dc' },
    { use: 'ohm', part: 'a', q: '$i_L(0^-)$ =', num: { v: iL, u: 'A', miss: [[i1, null, 'That is the current in $R_1$.'], [i3, null, 'That is the current in $R_3$.'], [I, 'dc', `Not all ${I} A: $R_1$ and $R_3$ take their share.`], [0, 'dc', 'At dc L is a wire: it carries current.']] }, w: '$v/R_2$, since L is a wire in series with $R_2$.', line: `$i_L(0^-) = ${m3(v)}/${R2} = ${f3(iL)}$ A, $i_{R1} = ${f3(i1)}$ A, $i_{R3} = ${f3(i3)}$ A`, gap: 'dc', state: 'dc' },
    { use: 'rth', part: 'b', q: 'The switch opens. Tap the resistor the inductor no longer sees.', tap: { zones, right: 'R1', miss: { R2: ['rth', '$R_2$ is still in the loop with L.'], R3: ['rth', '$R_3$ is still in the loop with L.'], I: ['rth', 'Tap a resistor.'], L: ['rth', 'Tap a resistor.'] } }, w: 'The open switch cuts off the source and $R_1$. L, $R_2$ and $R_3$ form one loop, in series.', line: `$R = R_2 + R_3 = ${f3(Req)}\\,\\Omega$ ($R_1$ is cut off)`, gap: 'rth', state: 'open', after: 'off' },
    { use: 'tau', why: true, part: 'b', q: '$\\tau$ =', num: { v: tau, u: 'ms', miss: [[L / (R1 + Req), 'rth', 'You kept $R_1$: the open switch cuts it off.'], [L / (R2 + par(R1, R3)), 'rth', '$R_2$ and $R_3$ are in series; $R_1$ is gone.'], [L * Req, 'tau', 'That is $L \\times R$. It is $L/R$.'], [(1000 * Req) / L, 'tau', 'That is $R/L$, the rate $1/\\tau$ in s⁻¹, not $\\tau$.'], [L / R2, 'rth', '$R_3$ is in the loop too.'], [L / R3, 'rth', '$R_2$ is in the loop too.']] }, w: '$L/R$ with $R = R_2 + R_3$.', line: `$\\tau = ${L}\\text{ mH}/${f3(Req)}\\,\\Omega = ${f3(tau)}$ ms, $1/\\tau = ${ks}\\text{ s}^{-1}$`, gap: 'tau', state: 'off' },
    { part: 'c', q: 'Before you write $i_L(t)$: what does L act as at each instant? Tap it on each drawing until it shows its stand-in.', swap: { panels: [['0-', 't = 0⁻ · closed long'], ['0+', 't = 0⁺ · just opened'], ['inf', 't → ∞ · open long']], items: [['L', 280, 54, 42, 72]], opts: { L: ['L', 'wire', 'open', 'isrc'] }, right: { '0-': { L: 'wire' }, '0+': { L: 'isrc' }, inf: { L: 'wire' } },
      miss: { '0-': { L: ['dc', 'Still an inductor: say what it acts as.'], open: ['dc', 'Open is a capacitor at dc. Nothing changes, so $v_L = 0$: a wire.'], isrc: ['dc', 'Long closed means dc: nothing is changing, so $v_L = 0$ and L is a wire.'] },
        '0+': { L: ['cont', 'Still an inductor: say what it acts as.'], wire: ['cont', 'A wire would let its current change at once. At $0^+$ it holds $i_L(0^-)$: a current source.'], open: ['cont', 'Open would stop its current at once, and $i_L$ cannot jump: a current source of $i_L(0^-)$.'] },
        inf: { L: ['dc', 'Still an inductor: say what it acts as.'], isrc: ['form', 'Only at the instant $0^+$. Long after, nothing changes: a wire again.'], open: ['dc', 'Long after, nothing changes, so $v_L = 0$: a wire (now carrying 0 A).'] } },
      draw: (p, sel) => p2fig(p === '0-' ? 'sw0' : 'sw1', F, sel.L) }, w: `At dc a wire; at $0^+$ a current source of ${f3(iL)} A; long after, a wire again, now carrying nothing.`, gap: 'cont', state: 'open' },
    { use: 'cont', why: true, part: 'c', q: '$i_L(0^+)$ =', num: { v: iL, u: 'A', miss: [[0, 'cont', 'It cannot drop to 0 at once: $i_L$ is continuous.'], [iL / 2, 'cont', 'It does not jump at all.']] }, w: 'Continuity: $i_L(0^+) = i_L(0^-)$. For this instant L is a current source.', gap: 'cont', state: 'open', after: 'zero' },
    { use: 'form', part: 'c', q: 'Sketch $i_L(t)$: drag its start, its end, and τ.', curve: { T: 5 * tau, lo: 0, hi: iL * 1.2, x0: iL, xf: 0, tau, u: 'A', lab: sb('i', 'L', ' (A)'), gaps: { x0: 'cont', xf: 'form', tau: 'tau' } }, w: 'Natural response: starts at $i_L(0^+)$, dies to 0, 63% of the way down at $\\tau$.', line: `$i_L(t) = ${f3(iL)}${e}$ A, $t \\ge 0$`, gap: 'form', state: 'zero' },
    { use: 'wire', part: 'd', q: '$v_{sw}(0^-)$ =', num: { v: 0, u: 'V', miss: [[v, null, 'That is the node voltage. A closed switch joins a and b: no voltage across it.']] }, w: 'A closed switch is a wire.', line: '$v_{sw}(0^-) = 0$', state: 'given' },
    { use: 'ohm', part: 'd', q: 'For $t > 0$, $v_a$ =', num: { v: va, u: 'V', miss: [[v, null, 'That was before. Now the source drives $R_1$ alone.'], [0, null, 'The source still pushes its current, through $R_1$.']] }, w: `${I} A through $R_1$ alone.`, line: `$v_a = ${I}(${R1}) = ${f3(va)}$ V`, state: 'zero' },
    { part: 'd', q: 'At $0^+$, mark which end of each part is higher (its + end). $i_L$ flows down through L.', pol: { items: [
      { id: 'R1', name: '$R_1$', a: [70, 70], b: [70, 116], zone: [60, 54, 52, 72], right: 'a', gap: 'sign', note: `The source pushes ${I} A down through $R_1$ from a, so its top is higher.` },
      { id: 'R3', name: '$R_3$', a: [160, 70], b: [160, 116], zone: [150, 62, 58, 64], right: 'b', gap: 'sign', note: '$i_L$ comes back up through $R_3$, in at the bottom, so the bottom is higher and $v_b < 0$.' },
      { id: 'R2', name: '$R_2$', a: [192, 58], b: [242, 58], zone: [180, 22, 76, 44], right: 'a', gap: 'sign', note: 'The current runs from b through $R_2$ towards L, so the b end is higher.' },
      { id: 'L', name: 'L', a: [287, 70], b: [287, 116], zone: [278, 54, 44, 72], right: 'b', gap: 'sign', note: 'At $0^+$ L drives the current out of its bottom end, like a source delivering, so the bottom is +.' }] }, w: 'Follow $i_L$ round the loop: it enters each resistor at its higher end, and leaves L at its + end.', gap: 'sign', state: 'zero' },
    { use: 'isrc', why: true, part: 'd', q: '$v_b(0^+)$ =', num: { v: vb, u: 'V', miss: [[-vb, 'jump', 'Sign: $i_L$ comes back up through $R_3$, so b sits below ground.'], [-R2 * iL, 'rth', '$v_b$ is across $R_3$, not $R_2$.'], [0, 'jump', '$v_b$ jumps at $0^+$: $R_3$ now carries $i_L$.'], [R2 * iL, 'jump', 'Across $R_3$, and with a minus.']] }, w: `$v_b = -R_3\\,i_L$.`, line: `$v_b = -${R3}\\,i_L = ${m3(vb)}${e}$ V`, gap: 'jump', state: 'zero', after: 'zeroV' },
    { use: 'kvl', part: 'd', q: '$v_{sw}(0^+) = v_a - v_b$ =', num: { v: va - vb, u: 'V', miss: [[va + vb, 'jump', '$v_b$ is negative: minus a negative adds.'], [va, null, 'Add the part from $v_b$.'], [-vb, null, 'Add $v_a$ too.']] }, w: `It is largest here; then $v_b$ dies away and $v_{sw}$ settles to ${f3(va)} V.`, line: `$v_{sw} = ${f3(va)} + ${f3(-vb)}${e}$ V: ${f3(va - vb)} V at $0^+$ (largest), ${f3(va)} V final`, gap: 'jump', state: 'zeroV' },
    { use: 'energy', part: 'e', q: 'Energy in L at $t = 0$:', num: { v: w0, u: 'J', miss: [[2 * w0, 'energy', 'You left out the ½.'], [(L / 1000) * iL, 'energy', 'The current is squared: $\\tfrac12Li^2$.'], [0.5 * L * iL * iL, 'energy', 'L in henries: mH ÷ 1000.'], [(L / 1000) * iL * iL, 'energy', 'You left out the ½.']] }, w: '$\\tfrac12Li^2$.', line: `$w(0) = \\tfrac12(${L / 1000})(${m3(iL)})^2 = ${f3(w0)}$ J`, gap: 'energy', state: 'energy' },
    { use: 'share', why: true, part: 'e', q: `Energy that ends in $R_3$ (${R3} Ω):`, num: { v: W3, u: 'J', miss: [[W2, 'energy', 'That is $R_2$’s share. In series the bigger R takes more.'], [w0 / 2, 'energy', 'Not half each: the same current, so shared by R.'], [w0, 'energy', '$R_2$ takes some too.']] }, w: `Series: share by R, ${R3}/${Req} of it.`, line: `<b>$W_{R2} = ${f3(W2)}$ J, $W_{R3} = ${f3(W3)}$ J, total ${f3(W2 + W3)} J = $w(0)$</b>`, gap: 'energy', state: 'energy' },
  ];
  return { marks: 13, fig: (st) => p2fig(st, F), steps,
    states: { given: 'As drawn', open: 't > 0 · the switch is open', dc: 't < 0 · dc: L is a wire', off: 't > 0 · look in from L', zero: 't = 0⁺ · L holds its current', zeroV: 't = 0⁺ · L holds its current', energy: 'Where the energy goes' },
    text: `The switch between nodes $a$ and $b$ has been closed for a long time and opens at $t = 0$. $v_{sw}$ is the voltage across the switch, $+$ on the $a$ side. ${I} A, $R_1 = ${R1}\\,\\Omega$, $R_2 = ${R2}\\,\\Omega$, $R_3 = ${R3}\\,\\Omega$, $L = ${L}$ mH.`,
    parts: [['a', 3, 'Find $i_L(0^-)$ and the currents in $R_1$ and $R_3$ at $t = 0^-$.'], ['b', 2, 'Find the time constant for $t > 0$.'], ['c', 2, 'Find $i_L(t)$ for $t \\ge 0$.'], ['d', 3, 'Find $v_{sw}(0^-)$, $v_{sw}(0^+)$ and $v_{sw}(t)$. When is it largest, and what does it settle to?'], ['e', 3, 'Energy dissipated in $R_2$ and in $R_3$ for $t > 0$. Check the total.']],
    trap: "$R_1$ is not in $\\tau$: once the switch opens, the inductor's loop no longer reaches it, yet the source still sets $v_a$ on the other side of the switch. That is why $v_{sw}$ is largest at $0^+$." };
}
/* The method sheet: what a step rests on. Exam steps name theirs in `use`; Say why and First moves tap it. */
LAB.sheet = [
  ['dc', 'At dc, L is a wire: $v_L = L\\,\\tfrac{di}{dt} = 0$'],
  ['kcl', 'Node equation (KCL)'],
  ['ohm', "Ohm's law: $i = v/R$"],
  ['wire', 'A closed switch is a wire: $v = 0$'],
  ['cont', '$i_L(0^+) = i_L(0^-)$'],
  ['isrc', 'At $0^+$, L acts as a current source'],
  ['rth', 'Look in from L, sources off: $R_{Th}$'],
  ['tau', '$\\tau = L/R_{Th}$'],
  ['form', '$x(t) = x_f + (x_0 - x_f)\\,e^{-t/\\tau}$'],
  ['kvl', 'KVL around a loop'],
  ['energy', '$w = \\tfrac12 L i^2$'],
  ['share', 'Series resistors share energy in proportion to R'],
];
LAB.exams = [{ id: 'p2', src: 'P2', title: 'An inductor and an opening switch', make: p2 }];
LAB.prefix = true; // typed answers also need their unit prefix (µ m · k)

/* ---- Gaps: the misunderstandings a wrong answer shows, and how to fill each one ---- */
const fig1 = (o) => svg(riseCirc({ ...o, vL: '' }), 360, 132);
const fig2 = (o) => svg(decayCirc(o), 360, 132);
const dcase = () => { const [Ra, Rb] = pick([[12, 6], [6, 3], [20, 5], [10, 10], [12, 4], [6, 6], [24, 8], [15, 10]]); return { V: pick([12, 18, 24, 30, 36, 48]), Rs: pick([2, 3, 4, 6, 8]), L: pick([10, 20, 40, 50, 80]), Ra, Rb }; };
const rcase = () => ({ V: pick([6, 9, 12, 18, 24, 36]), R: pick([2, 3, 4, 5, 6, 8, 10]), L: pick([10, 20, 30, 40, 60, 80]) });
LAB.gaps = {
  dc: { name: 'At dc, L is a wire', see: { plate: 'rise', from: R1dur - 1.2, to: R1dur },
    why: 'When the current has stopped changing, $v_L = L\\,di/dt = 0$. No voltage with current flowing: the inductor is a plain wire, and it shorts whatever sits beside it.',
    alt: 'Imagine the coil has finished "spinning up": nothing is changing any more, so it does nothing to the circuit. Replace it by a wire and solve the resistor circuit.',
    drill: () => pick([
      () => { const c = dcase(), i0 = c.V / c.Rs, Req = par(c.Ra, c.Rb); return { fig: fig2({ ...c, open: false }), q: 'Closed for a long time. The current in L is…', num: { v: i0, u: 'A', miss: [[c.V / (c.Rs + Req), 'dc', 'You left the two resistors in: L shorts them.'], [c.V / (c.Rs + c.Ra + c.Rb), 'dc', 'You put them in series: L shorts them.'], [0, 'dc', 'L is a wire, so current flows through it.']] }, w: `L is a wire, so the ${c.Ra} Ω and ${c.Rb} Ω are shorted: ${c.V}/${c.Rs}.` }; },
      () => { const c = rcase(); return { fig: fig1({ ...c, closed: true }), q: 'Long after the switch closed, $v_L$ =', num: { v: 0, u: 'V', miss: [[c.V, 'dc', 'That is right after the switch. Long after, nothing changes, so $v_L = 0$.']] }, w: 'Steady current, so $di/dt = 0$ and $v_L = 0$. All of the source is on R.' }; },
      () => { const c = dcase(); return { fig: fig2({ ...c, open: false }), q: `Closed for a long time. Current in the ${c.Ra} Ω?`, num: { v: 0, u: 'A', miss: [[(c.V / c.Rs) * c.Rb / (c.Ra + c.Rb), 'dc', 'That is after the switch opens. Now L is a wire across it.'], [c.V / (c.Rs + c.Ra), 'dc', 'L is a wire straight across it.']] }, w: 'L is a wire straight across it: no voltage, so no current.' }; },
    ])() },
  cont: { name: 'Inductor current cannot jump', see: { plate: 'decay', from: Dpre - 0.5, to: Dpre + 0.9 },
    why: 'The current in an inductor is continuous: $i_L(0^+) = i_L(0^-)$. A jump would need $di/dt$ infinite, so an infinite voltage. Find it before the switch, carry it across.',
    alt: 'Think of a heavy flywheel: it cannot stop or start in no time. Everything else in the circuit may change at once (currents in resistors, $v_L$); the inductor current may not.',
    drill: () => pick([
      () => { const c = dcase(), i0 = c.V / c.Rs; return { fig: fig2({ ...c, open: true }), q: `$i_L(0^-) = ${f3(i0)}$ A. The switch opens. $i_L(0^+)$ =`, num: { v: i0, u: 'A', miss: [[0, 'cont', 'It cannot drop to 0 at once.'], [i0 / 2, 'cont', 'It does not change at all at the switch.']] }, w: 'Same current, new path: it now goes up through the resistors.' }; },
      () => { const c = rcase(); return { fig: fig1({ ...c, closed: true }), q: 'The inductor was empty. Just after the switch closes, $i_L$ =', num: { v: 0, u: 'A', miss: [[c.V / c.R, 'cont', 'That is where it ends, not where it starts.']] }, w: 'It was 0 just before, so it is 0 just after. It grows from there.' }; },
      () => { const a = pick([2, 3, 4, 5, 6]), b = a + pick([2, 3, 4]); return { q: `Before the switch, $i_L = ${a}$ A. After it, the circuit would settle at ${b} A. Right after the switch, $i_L$ =`, num: { v: a, u: 'A', miss: [[b, 'cont', 'That is where it heads, not where it starts.'], [0, 'cont', 'It cannot drop to 0 at once.']] }, w: `It starts where it was, ${a} A, and heads for ${b} A.` }; },
    ])() },
  jump: { name: 'Inductor voltage jumps, and its sign', see: { plate: 'decay', from: Dpre - 0.2, to: Dpre + 1.2 },
    why: 'The voltage across L is not continuous. At $0^+$, treat L as a current source of $i_L(0^+)$ and find its voltage from the rest of the circuit. If the current comes back up through the resistors, $v_L$ is negative: L is delivering.',
    alt: 'Draw the arrow of $i_L$ going down through L. Follow it round: it climbs up through the resistor, so the top of the resistor (and of L) sits below the bottom. $v_L = -R\\,i_L$.',
    drill: () => pick([
      () => { const c = dcase(), i0 = c.V / c.Rs, Req = par(c.Ra, c.Rb), v0 = -Req * i0; return { fig: fig2({ ...c, open: true }), q: `$i_L(0^+) = ${f3(i0)}$ A goes up through ${c.Ra} Ω ∥ ${c.Rb} Ω. $v_L(0^+)$ =`, num: { v: v0, u: 'V', miss: [[-v0, 'jump', 'Sign: the current comes back up through the resistors.'], [0, 'jump', '$v_L$ jumps at the switch; only $i_L$ cannot.']] }, w: `$-${f3(Req)}\\times${f3(i0)}$: negative, and it jumped from 0.` }; },
      () => { const c = rcase(); return { fig: fig1({ ...c, closed: true }), q: 'Empty inductor, switch closes. $v_L(0^+)$ =', num: { v: c.V, u: 'V', miss: [[0, 'jump', 'That is long after. Right after, R has no current, so all of V is on L.']] }, w: 'No current yet, so nothing on R: the whole source is on L.' }; },
    ])() },
  rth: { name: 'R seen by L after the switch', fig: () => svg(thevCirc({ V: 24, R1: 6, R2: 3, R3: 2, L: 20, closed: true }), 360, 132),
    why: 'For $\\tau$, use the resistance L sees for $t > 0$: switch sources off (a voltage source becomes a wire, a current source a gap), stand at L’s terminals and combine what you meet. Anything a switch has cut off is not there.',
    alt: 'Walk out from one terminal of L, back to the other. Resistors you must pass one after another add; two routes side by side go in parallel. A resistor with a wire (a dead source) straight across it carries nothing.',
    drill: () => pick([
      () => { const [R1, R2] = pick([[6, 3], [4, 4], [12, 6], [10, 10], [3, 6], [20, 5]]), R3 = pick([1, 2, 3, 4, 5, 6]), Rt = R3 + par(R1, R2); return { fig: svg(thevCirc({ V: 12, R1, R2, R3, L: 20, closed: true }), 360, 132), q: '$R_{Th}$ seen by the inductor:', num: { v: Rt, u: 'Ω', miss: [[R1 + R2 + R3, 'rth', 'With the source a wire, $R_1$ and $R_2$ are side by side, not in series.'], [R3, 'rth', '$R_1 \\parallel R_2$ is still in the path.'], [par(R1, R2), 'rth', '$R_3$ is in series too.'], [R1 + R3, 'rth', '$R_2$ sits across: $R_1 \\parallel R_2$.']] }, w: `$${R1} \\parallel ${R2} + ${R3}$.` }; },
      () => { const c = dcase(), Req = par(c.Ra, c.Rb); return { fig: fig2({ ...c, open: true }), q: 'Switch open. Resistance L sees:', num: { v: Req, u: 'Ω', miss: [[c.Ra + c.Rb, 'rth', 'They are side by side across L, not in series.'], [c.Rs + Req, 'rth', 'The source branch is cut off by the switch.'], [c.Rs + c.Ra + c.Rb, 'rth', 'The source branch is cut off, and the two are in parallel.']] }, w: `The source branch is cut off; ${c.Ra} Ω and ${c.Rb} Ω are side by side.` }; },
    ])() },
  tau: { name: 'τ = L/R and the e⁻ⁿ numbers', see: { plate: 'tau', from: 0, to: Tdur },
    why: '$\\tau = L/R$: L on top (more inductance, slower), R underneath (more resistance, faster). mH over Ω gives ms. After $\\tau$ a response has gone 63% of the way, after $2\\tau$ 86%, $3\\tau$ 95%, $5\\tau$ done.',
    alt: 'Units check: $L$ in henries is V·s/A, $R$ is V/A, so $L/R$ is seconds. $RL$ or $R/L$ would not be a time. And $e^{-t/\\tau}$ written with t in seconds becomes $e^{-(1/\\tau)t}$: 5 ms gives $e^{-200t}$.',
    drill: () => pick([
      () => { const c = rcase(), tau = c.L / c.R; return { fig: fig1({ ...c, closed: true }), q: '$\\tau$ =', num: { v: tau, u: 'ms', miss: [[c.R * c.L, 'tau', 'That is $L \\times R$. It is $L/R$.'], [(1000 * c.R) / c.L, 'tau', 'That is $R/L$, the rate, not $\\tau$.']] }, w: `${c.L} mH / ${c.R} Ω.` }; },
      () => { const n = pick([1, 2, 3, 5]); return { q: `After ${n === 1 ? '' : n}$\\tau$, a rising $i_L$ has gone what percentage of the way?`, num: { v: 100 * (1 - Math.exp(-n)), u: '%', miss: [[100 * Math.exp(-n), 'tau', 'That is what is left, not how far it has gone.'], [50 * n, 'tau', 'It is not linear: $1 - e^{-n}$.']] }, w: `$1 - e^{-${n}}$.` }; },
      () => { const tau = pick([2, 4, 5, 8, 10, 20, 25]); return { q: `$\\tau = ${tau}$ ms. With t in seconds, $e^{-t/\\tau} = e^{-kt}$. k =`, num: { v: 1000 / tau, u: 's⁻¹', miss: [[tau, 'tau', 'That is $\\tau$ itself. The number in front of t is $1/\\tau$, in s⁻¹.'], [tau / 1000, 'tau', 'That is $\\tau$ in seconds. You need $1/\\tau$.']] }, w: `$1/\\tau = ${f3(1000 / tau)}\\text{ s}^{-1}$.`}; },
    ])() },
  form: { name: 'Writing x(t): start, end, τ', see: { plate: 'rise', from: R1pre, to: R1dur },
    why: '$x(t) = x_f + [x(0^+) - x_f]\\,e^{-t/\\tau}$. Three numbers and you are done: where it starts, where it ends, how fast.',
    alt: 'Check any answer by its two ends: put $t = 0$ and you must get the start; let $t \\to \\infty$ and you must get the end. $6e^{-200t}$ starts at 6 and ends at 0; $6(1 - e^{-200t})$ starts at 0 and ends at 6.',
    drill: () => { const x0 = pick([0, 2, 3, 4, 6]), xf = pick([0, 1, 5, 8, 10].filter((v) => v !== x0)), tau = pick([2, 4, 5, 10]);
      return { q: `$i_L(0^+) = ${x0}$ A, $i_L(\\infty) = ${xf}$ A, $\\tau = ${tau}$ ms. Drag the curve into place.`, curve: { T: 5 * tau, lo: 0, hi: Math.max(x0, xf) * 1.2, x0, xf, tau, u: 'A', lab: sb('i', 'L', ' (A)'), gaps: { x0: 'cont', xf: 'form', tau: 'tau' } }, w: `$i_L = ${xf} + (${x0} - ${xf})e^{-t/${tau}\\text{ ms}}$ A.` }; } },
  energy: { name: 'Energy ½Li² and how it is shared', see: { plate: 'decay', from: Dpre, to: Ddur },
    why: 'The inductor stores $w = \\tfrac12Li^2$. In a natural response all of it ends as heat in the resistors: in series they share in the ratio of R (same current), in parallel in the ratio of 1/R (same voltage).',
    alt: 'Series: same $i$, so $i^2R$ is biggest for the biggest R. Parallel: same $v$, so $v^2/R$ is biggest for the smallest R.',
    drill: () => pick([
      () => { const L = pick([20, 40, 50, 80, 100]), i = pick([2, 3, 4, 5, 6]), w = 0.5 * (L / 1000) * i * i; return { q: `${L} mH carrying ${i} A stores…`, num: { v: w, u: 'J', miss: [[2 * w, 'energy', 'You left out the ½.'], [(L / 1000) * i, 'energy', 'The current is squared.'], [0.5 * L * i * i, 'energy', 'L in henries: mH ÷ 1000.']] }, w: `$\\tfrac12(${L / 1000})(${i})^2$.` }; },
      () => { const a = pick([2, 3, 4, 6]), b = a * pick([2, 3]), W = pick([0.6, 1.2, 1.8, 2.4]); return { q: `${W} J ends in ${a} Ω and ${b} Ω in series. The ${b} Ω takes…`, num: { v: (W * b) / (a + b), u: 'J', miss: [[(W * a) / (a + b), 'energy', 'Reversed: in series the bigger R takes more.'], [W / 2, 'energy', 'Not half each: the same current, so by R.']] }, w: `Same current: share by R, ${b}/${a + b} of it.` }; },
      () => { const a = pick([3, 4, 6]), b = a * 2, W = pick([0.6, 0.9, 1.2, 1.8]); return { q: `${W} J ends in ${a} Ω and ${b} Ω in parallel. The ${a} Ω takes…`, num: { v: (W * b) / (a + b), u: 'J', miss: [[(W * a) / (a + b), 'energy', 'Reversed: in parallel the smaller R takes more.'], [W / 2, 'energy', 'Not half each: the same voltage, so by 1/R.']] }, w: `Same voltage: share by 1/R, so the smaller one takes more, ${b}/${a + b}.` }; },
    ])() },
  sign: { name: 'Which end is higher', fig: () => svg(decayCirc({ ...D, open: true, vL: '' }), 360, 132),
    why: 'Before any number, mark the + end of each part. A resistor’s + is where the current goes in. A part that delivers energy (a source, or L or C giving back what it stored) pushes the current out of its + end. Your sizes are usually right; this is where the sign goes.',
    alt: 'Put your finger on the current and walk with it. Through a resistor you go downhill, so the end you enter is higher. Through something delivering you climb, so the end you leave is higher.',
    drill: () => pick([
      () => { const c = dcase(); return { fig: fig2({ ...c, open: true }), q: 'The switch has just opened. $i_L$ still flows down through L. Mark the + end of each part.', pol: { items: [
        { id: 'L', name: 'L', a: [186, 50], b: [186, 98], zone: [150, 38, 44, 68], right: 'b', gap: 'sign', note: 'L is delivering now: it pushes the current out of its bottom end, so the bottom is +.' },
        { id: 'Ra', name: `${c.Ra} Ω`, a: [227, 50], b: [227, 98], zone: [218, 38, 34, 68], right: 'b', gap: 'sign', note: 'The current comes up through it, in at the bottom: the bottom is higher.' },
        { id: 'Rb', name: `${c.Rb} Ω`, a: [297, 50], b: [297, 98], zone: [288, 38, 34, 68], right: 'b', gap: 'sign', note: 'The current comes up through it, in at the bottom: the bottom is higher.' }] }, w: 'Up through both resistors, out of the bottom of L: $v_L$ is negative.' }; },
      () => { const c = rcase(); return { fig: fig1({ ...c, closed: true }), q: 'Just after the switch closes, current flows clockwise. Mark the + end of R and of L.', pol: { items: [
        { id: 'R', name: 'R', a: [150, 44], b: [196, 44], zone: [136, 14, 72, 38], right: 'a', gap: 'sign', note: 'The current enters R from the left: the left end is higher.' },
        { id: 'L', name: 'L', a: [246, 50], b: [246, 98], zone: [214, 38, 44, 68], right: 'a', gap: 'sign', note: 'L is storing energy: the current enters its top, so the top is +.' }] }, w: 'Both parts absorb now, so the current enters each at its + end.' }; },
    ])() },
  prefix: { name: 'Unit prefixes (m, µ, k)',
    why: 'Track the prefixes as you multiply: mH ÷ Ω = ms, kΩ × µF = ms, ½ × mH × A² = mJ. The right digits with the wrong prefix is out by 1000.',
    alt: 'Count powers of ten: milli 10⁻³, micro 10⁻⁶, kilo 10³. So kΩ × µF = 10³ × 10⁻⁶ s = 1 ms. Then ask if the size is sensible: a τ in these circuits is a few ms, not seconds.',
    drill: () => pick([
      () => { const L = pick([20, 40, 50, 80, 100]), R = pick([4, 5, 8, 10, 20]); return { q: `$L = ${L}$ mH, $R_{Th} = ${R}\\,\\Omega$. $\\tau$ =`, num: { v: L / R, u: 'ms', miss: [[L * R, 'tau', 'That is $L \\times R$. It is $L/R$.']] }, w: `mH ÷ Ω = ms: ${L}/${R}.` }; },
      () => { const R = pick([2, 5, 10, 20]), C = pick([1, 2, 5, 10]); return { q: `$R = ${R}$ kΩ, $C = ${C}$ µF. $\\tau = RC$ =`, num: { v: R * C, u: 'ms', miss: [] }, w: `kΩ × µF = 10³ × 10⁻⁶ s = ms: ${R * C} ms.` }; },
      () => { const L = pick([20, 40, 50, 80]), i = pick([100, 200, 300, 500]); return { q: `$L = ${L}$ mH carries ${i} mA. Energy $\\tfrac12Li^2$ =`, num: { v: 0.5 * L * (i / 1000) ** 2, u: 'mJ', miss: [[0.5 * L * i * i, 'energy', 'The current must be in amperes before you square it.']] }, w: `½ × ${L} mH × (${i / 1000} A)² = ${f3(0.5 * L * (i / 1000) ** 2)} mJ.` }; },
      () => { const L = pick([20, 40, 50]), r = pick([2, 3, 4, 5]); return { q: `$L = ${L}$ mH and $i_L$ rises at ${r} A/ms. $v_L = L\\,di/dt$ =`, num: { v: L * r, u: 'V', miss: [] }, w: `${L} × 10⁻³ H × ${r} × 10³ A/s = ${L * r} V.` }; },
    ])() },
  twice: { name: 'A second switching starts a new problem', see: { plate: 'twice', from: Spre, to: Sdur },
    why: 'At each switching time, take the value reached as the new start, find the new final value and the new $\\tau$ from the circuit after it, and shift the clock: $e^{-(t - t_1)/\\tau_2}$.',
    alt: 'Cut the time line at $t_1$ into two ordinary problems. The only link between them is $i_L(t_1)$, carried across like $i_L(0)$.',
    drill: () => pick([
      () => { const a = pick([2, 3]), b = pick([6, 8]), m = pick([1, 2]), i1 = b + (a - b) * Math.exp(-m); return { q: `$i_L = ${b} + (${a} - ${b})e^{-t/\\tau_1}$ until $t_1 = ${m}\\tau_1$, when the switch moves. $i_L(t_1^+)$ =`, num: { v: i1, u: 'A', miss: [[b, 'twice', 'It has not reached the end yet.'], [a, 'twice', 'That is where it started.'], [b * (1 - Math.exp(-m)), 'twice', 'That forgets it started at ' + a + ' A.']] }, w: `Evaluate the first piece at $t_1$: $e^{-${m}}$.` }; },
      () => { const L = pick([20, 30, 40, 60]), R1 = pick([2, 3, 4]), R2 = pick([2, 4, 6, 8]); return { fig: svg(twoCirc({ V: 12, R1, R2, L, shut: false }), 360, 150), q: `S shorted the ${R2} Ω until $t_1$, then opens. $\\tau_2$ after $t_1$ =`, num: { v: L / (R1 + R2), u: 'ms', miss: [[L / R1, 'twice', 'That was $\\tau_1$. After $t_1$ the circuit is different: both resistors.'], [L / R2, 'rth', 'Both resistors are in series now.']] }, w: 'New circuit, new τ: both resistors in series.' }; },
    ])() },
};
/* tag each question with the gap a wrong answer shows (index = step; g = per wrong option) */
const tag = (f, gs, gm = {}) => (...a) => { const P = f(...a); P.steps.forEach((s, i) => { if (gs[i]) s.gap = gs[i]; if (gm[i]) s.g = gm[i]; }); return P; };
const TAGS = {
  rise: [['cont', 'tau', 'dc', 'energy'], { 0: { 1: 'cont', 2: 'jump', 3: 'cont' } }, ['cont', 'dc', 'tau', 'form', 'form', 'jump', 'tau']],
  decay: [['dc', 'cont', 'rth', 'energy'], { 1: { 1: 'cont', 2: 'jump', 3: 'cont' } }, ['dc', 'cont', 'rth', 'tau', 'jump', null, 'energy']],
  tau: [['tau', 'dc', 'tau', 'tau', 'tau'], {}, ['rth', 'rth', 'tau', 'dc', 'tau']],
  twice: [['dc', 'cont', 'twice', 'twice', 'twice'], {}, ['dc', 'dc', 'tau', 'twice', 'twice', 'twice']],
};
LAB.plates.forEach((p) => { const [pg, pm, tg] = TAGS[p.id]; p.predict = tag(p.predict, pg, pm); p.turn = tag(p.turn, tg); });
LAB.exams[0].make = p2; // its steps carry their own gaps
