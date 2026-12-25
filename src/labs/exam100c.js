/* ECE-100 · Exam problems for the mock final (Nilsson & Riedel ch. 8): RLC circuits, forwards and backwards.
   See exam100a.js for how these are built. Ids: r step responses, q from the response back to the circuit.
   Notation as in rlc.js: series α = R/2L, parallel α = 1/2RC, ω0 = 1/√LC. L in mH and C in µF on the figure, H and F in the working. */
const IR = sb('i', 'R'), VC = sb('v', 'C');
const E6 = (c) => `${nt(c)}\\times10^{-6}`; // µF as farads, in TeX
const sg = (v) => (v < 0 ? ' - ' : ' + ') + nt(Math.abs(v)); // a signed term after another

/* ---------- r1 · a series RLC with a charged capacitor, driven to a new value ---------- */
function r1(fresh) {
  const fix = (q) => { q.C = 1e9 / (q.w0 * q.w0 * q.L); q.R = (2 * q.L * q.a) / 1000; q.Rs = q.R * q.k; q.v0 = (q.V * q.k) / (1 + q.k); return q; };
  let P = fix({ V: 45, w0: 500, a: 300, wd: 400, L: 500, k: 0.5 });
  if (fresh) P = retry(() => { const [w0, a, wd] = pick([[500, 300, 400], [500, 400, 300], [1000, 600, 800], [1000, 800, 600], [250, 150, 200], [2000, 1200, 1600]]), q = fix({ V: pick([12, 15, 18, 20, 24, 30, 36, 40, 45, 48, 60]), w0, a, wd, L: pick([50, 100, 125, 200, 250, 400, 500, 800]), k: pick([0.25, 0.5, 1, 1.5, 2, 3]) }); return clean(q.C, 1) && q.C >= 0.5 && q.C <= 100 && clean(q.R, 0) && q.R >= 30 && q.R <= 800 && clean(q.Rs, 0) && clean(q.v0, 1) && q.V - q.v0 >= 4 && clean((1000 * q.V) / (q.R + q.Rs), 1) ? q : null; }, 40000);
  const { V, w0, a, wd, L, C, R: Rr, Rs, v0 } = P, Lh = L / 1000, Cf = C * 1e-6, i0 = (1000 * V) / (Rr + Rs), vL = V - v0, d0 = vL / Lh, B1 = v0 - V, B2 = (a * B1) / wd, tp = Math.PI / wd, vm = V + vL * Math.exp(-a * tp), Rc = 2 * Lh * w0;
  const fig = (st = 'given') => {
    const T = 38, B = 142, open = st !== 'given', c = open ? '#B5B5B5' : ink;
    let s = bat(52, T, B, V + ' V') + wire([[52, T], [60, T]]) + res(60, T, 136, T, Rr + ' Ω') + wire([[136, T], [186, T]]) + ind(186, T, 256, T, '') + txt(221, T - 14, L + ' mH', { size: 12 }) + wire([[256, T], [312, T]]) + cap(312, T, B, nn(C) + ' µF') + wire([[52, B], [312, B]]);
    s += res(150, T, 150, 98, Rs + ' Ω', { dead: open }) + line(150, 98, 150, 108, { c, w: 1.6 }) + line(150, 132, 150, B, { c, w: 1.6 }) + `<circle cx="150" cy="110" r="2.6" fill="#fff" stroke="${c}" stroke-width="1.3"/><circle cx="150" cy="131" r="2.6" fill="#fff" stroke="${c}" stroke-width="1.3"/>`;
    s += (open ? line(150, 131, 166, 114, { c: CO, w: 2.4 }) : line(150, 131, 151, 113, { w: 2.4 })) + txt(172, 126, open ? 'open' : 'opens at t = 0', { a: 'start', size: 11, c: open ? CO : '#777' }) + node(150, T) + node(150, B);
    s += txt(292, 80, '+', { size: 13, c: CO }) + txt(290, 95, VC, { size: 13, c: CO, a: 'end' }) + txt(292, 111, '−', { size: 14, c: CO }) + iarr(268, 52, 294, 52, '') + txt(281, 66, 'i', { size: 13, c: CO, it: true });
    if (st === 'zero') s += txt(210, 158, sb('v', 'C', ` = ${nn(v0)} V, i = 0`), { size: 12, c: CO });
    return svg(s, 380, 164, 'A source feeding an inductor and a capacitor in series, with a resistor switched out');
  };
  const steps = [
    ask('a', 'is', `Current from the source at $t = 0^-$:`, i0, 'mA', { miss: [[(1000 * V) / Rr, 'kcl', `The ${Rs} Ω is in the loop too.`], [0, 'final', `C blocks its own branch, not the ${Rs} Ω.`]], w: 'dc: C is open, so nothing flows in L. One loop is left.', line: `dc, C open: $${V}/(${Rr} + ${Rs}) = ${nt(i0)}$ mA`, gap: 'final' }),
    ask('a', 'v0', '$v_C(0^+)$ =', v0, 'V', { miss: [[V, 'final', `The ${Rr} Ω carries current before the switch opens, so it drops some.`], [V - v0, 'final', `That is across the ${Rr} Ω.`], [0, 'cont', 'It has been connected for a long time.']], w: `It had the voltage of the ${Rs} Ω, and it cannot jump.`, line: `$v_C(0^+) = v_C(0^-) = ${V}\\cdot\\dfrac{${Rs}}{${Rr + Rs}} = ${nt(v0)}$ V`, gap: 'cont' }),
    ask('a', 'i0', '$i(0^+)$, in the inductor:', 0, 'mA', { miss: [[i0, 'cont', `That was in the ${Rr} Ω. The inductor is in series with C: no dc current.`]], w: 'It was 0 before: C is open at dc.', line: '$i(0^+) = i(0^-) = 0$', gap: 'cont' }),
    ask('a', 'iR', `Current in the ${Rr} Ω at $0^+$:`, 0, 'mA', { miss: [[i0, 'rjump', `That was before. The ${Rs} Ω is gone, so now it is in series with L.`]], w: 'Now it is in series with L, so it has the current of L.', line: `The ${Rr} Ω jumps from ${nt(i0)} mA to 0: it is in series with L now`, gap: 'rjump', state: 'zero' }),
    ask('b', 'vL', '$v_L(0^+)$, + on the left:', vL, 'V', { miss: [[0, 'deriv', 'No current is not the same as no voltage. Go round the loop.'], [V, 'deriv', `C already holds ${nt(v0)} V.`], [-vL, 'sign', 'The source is higher than C: the left end is +.']], w: `KVL with $i = 0$: ${V} − 0 − $v_L$ − ${nt(v0)} = 0.`, line: `$v_L(0^+) = ${V} - 0 - ${nt(v0)} = ${nt(vL)}$ V`, gap: 'deriv', state: 'zero' }),
    ask('b', 'di', '$di/dt(0^+)$ =', d0, 'A/s', { miss: [[vL * Lh, 'deriv', 'It is $v_L/L$.'], [vL / L, 'prefix', 'L in henries.'], [V / Lh, 'deriv', 'Use $v_L(0^+)$, not the source.']], w: '$v_L/L$.', line: `$\\dfrac{di}{dt}(0^+) = \\dfrac{${nt(vL)}}{${nt(Lh)}} = ${nt(d0)}$ A/s`, gap: 'deriv', state: 'zero' }),
    ask('b', 'dv', '$dv_C/dt(0^+)$ =', 0, 'V/s', { miss: [[(vL / Rr) / Cf, 'deriv', 'That would be an RC circuit. Here L holds the current at 0.']], w: '$i/C$, and $i(0^+) = 0$.', line: '$\\dfrac{dv_C}{dt}(0^+) = \\dfrac{i(0^+)}{C} = 0$', gap: 'deriv', state: 'zero' }),
    ask('c', 'a', '$\\alpha$ =', a, 's⁻¹', { miss: [[2 * a, 'alpha', 'You left out the 2.'], [1 / (2 * Rr * Cf), 'alpha', 'That is the parallel formula.'], [(Rr + Rs) / (2 * Lh), 'alpha', `The ${Rs} Ω is out for $t > 0$.`], [Rr / (2 * L), 'prefix', 'L in henries.']], w: 'Series: $R/2L$.', line: `$\\alpha = \\dfrac{${Rr}}{2(${nt(Lh)})} = ${nt(a)}$ s⁻¹`, gap: 'alpha', state: 'after' }),
    ask('c', 'w0', '$\\omega_0$ =', w0, 'rad/s', { miss: [[w0 * w0, 'roots', 'That is $1/LC$: take the root.'], [1 / Math.sqrt(L * C), 'prefix', 'L in H, C in F.']], w: '$1/\\sqrt{LC}$.', line: `$\\omega_0 = 1/\\sqrt{${nt(Lh)} \\cdot ${E6(C)}} = ${nt(w0)}$ rad/s`, gap: 'roots', state: 'after' }),
    ask('c', 'wd', 'Underdamped, so $\\omega_d$ =', wd, 'rad/s', { miss: [[w0 - a, 'roots', 'Square first.'], [Math.hypot(w0, a), 'roots', 'Minus under the root.']], w: '$\\sqrt{\\omega_0^2 - \\alpha^2}$.', line: `$\\alpha < \\omega_0$: underdamped, $\\omega_d = \\sqrt{${nt(w0)}^2 - ${nt(a)}^2} = ${nt(wd)}$ rad/s`, gap: 'roots', state: 'after' }),
    ask('d', 'vf', `$v_C = V_f + e^{-${nt(a)}t}(B_1\\cos ${nt(wd)}t + B_2\\sin ${nt(wd)}t)$. $V_f$ =`, V, 'V', { miss: [[v0, 'final', 'That is the start.'], [0, 'final', 'The source stays on.']], w: 'dc again: C open, no current, no drop on R.', line: `$V_f = ${V}$ V`, gap: 'final', state: 'after' }),
    ask('d', 'B1', '$B_1$ =', B1, 'V', { miss: [[v0, 'consts', `$v_C(0) = V_f + B_1$: take off the final value.`], [-B1, 'consts', `$${nt(v0)} = ${V} + B_1$.`]], w: `$${nt(v0)} = ${V} + B_1$.`, line: `$B_1 = ${nt(v0)} - ${V} = ${nt(B1)}$ V`, gap: 'consts', state: 'after' }),
    ask('d', 'B2', '$B_2$ =', B2, 'V', { miss: [[0, 'consts', 'The slope is 0, but $-\\alpha B_1$ is not: $B_2$ cancels it.'], [-B2, 'consts', '$-\\alpha B_1 + \\omega_dB_2 = 0$ gives $B_2 = \\alpha B_1/\\omega_d$.'], [(wd * B1) / a, 'consts', 'Upside down.']], w: '$-\\alpha B_1 + \\omega_dB_2 = 0$.', line: `$B_2 = \\dfrac{${nt(a)}(${nt(B1)})}{${nt(wd)}} = ${nt(B2)}$ V, so $v_C = ${V} - e^{-${nt(a)}t}(${nt(-B1)}\\cos ${nt(wd)}t + ${nt(-B2)}\\sin ${nt(wd)}t)$ V`, gap: 'consts', state: 'after' }),
    ask('e', 'tp', '$v_C$ is largest at', 1000 * tp, 'ms', { miss: [[(500 * Math.PI) / wd, 'consts', '$i = 0$ again after half a swing, not a quarter.'], [(1000 * Math.PI) / w0, 'roots', 'It swings at $\\omega_d$, not $\\omega_0$.'], [(2000 * Math.PI) / wd, 'scope', 'That is a whole period: the peak is at half.']], w: '$dv_C/dt = i/C = 0$ next at $\\omega_dt = \\pi$.', line: `$t = \\pi/${nt(wd)} = ${f3(1000 * tp)}$ ms`, gap: 'consts', state: 'after' }),
    ask('e', 'vm', 'and there it is', vm, 'V', { miss: [[V, 'consts', 'It goes past the final value.'], [V + vL, 'consts', 'The swing has shrunk by $e^{-\\alpha t}$.'], [V * (1 + Math.exp(-a * tp)), 'consts', `The swing starts from ${nt(vL)} V, not ${V} V: C was not empty.`]], w: `$V_f - B_1e^{-\\alpha\\pi/\\omega_d}$: the cosine is −1.`, line: `$v_{C,max} = ${V} + ${nt(vL)}e^{-${nt(a)}\\pi/${nt(wd)}} = ${f3(vm)}$ V`, gap: 'consts', state: 'after' }),
    ask('e', 'Rc', `Which R in place of the ${Rr} Ω gives critical damping?`, Rc, 'Ω', { miss: [[Rc / 2, 'alpha', '$R/2L = \\omega_0$: you left out the 2.'], [1 / (2 * w0 * Cf), 'alpha', 'That is the parallel formula.']], w: '$\\alpha = \\omega_0$, so $R = 2L\\omega_0$.', line: `<b>$R = 2(${nt(Lh)})(${nt(w0)}) = ${nt(Rc)}$ Ω</b>`, gap: 'case', state: 'after' }),
  ];
  return { P, marks: 16, fig, steps, states: { zero: 't = 0⁺', after: 't > 0 · series RLC' },
    text: `The switch has been closed for a long time and opens at $t = 0$, which takes the ${Rs} Ω out. $i$ is the current through the inductor into the + plate of C.`,
    parts: [['a', 4, `Find the source current at $0^-$. At $0^+$ find $v_C$, $i$ and the current in the ${Rr} Ω.`], ['b', 3, 'At $0^+$ find $v_L$, $di/dt$ and $dv_C/dt$.'], ['c', 3, 'For $t > 0$ find α, ω₀ and ω<sub>d</sub>. Which case is it?'], ['d', 3, 'Find $v_C(t)$ for $t \\ge 0$.'], ['e', 3, `When is $v_C$ largest, and how large? Which resistor in place of the ${Rr} Ω would give critical damping?`]],
    trap: `C starts at ${nt(v0)} V, so $B_1 = ${nt(v0)} - ${V}$, and the overshoot is a fraction of that ${nt(vL)} V step, not of ${V} V.` };
}

/* ---------- r2 · a parallel RLC with a step in its current source ---------- */
const OVER = [[1000, 800, 600, [[2.5, 200, 625], [1.25, 400, 1250], [5, 100, 312.5]]], [500, 400, 300, [[10, 100, 625], [5, 200, 1250], [25, 40, 250], [12.5, 80, 500]]], [1250, 1000, 750, [[2, 200, 500], [4, 100, 250], [1, 400, 1000]]], [2500, 2000, 1500, [[1, 200, 250], [2, 100, 125], [0.5, 400, 500]]]];
function r2(fresh) {
  let P = { I1: 20, I2: 30, a: 1000, w0: 800, C: 2.5, R: 200, L: 625 };
  if (fresh) P = retry(() => { const [a, w0, , set] = pick(OVER), [C, Rr, L] = pick(set), I2 = pick([12, 15, 18, 24, 30, 36, 45, 60]), I1 = 5 * R(1, 10); return L * (I1 + I2) ** 2 >= 1.2e5 ? { I1, I2, a, w0, C, R: Rr, L } : null; });
  const { I1, I2, a, w0, C, R: Rr, L } = P, If = I1 + I2, Cf = C * 1e-6, Lh = L / 1000, D = Math.sqrt(a * a - w0 * w0), s1 = -a + D, s2 = -a - D, A1 = (I2 * s2) / (s1 - s2), A2 = (-I2 * s1) / (s1 - s2);
  const dv = I2 / 1000 / Cf, V = I2 / 1000 / (Cf * (s1 - s2)), t1 = Math.log(s2 / s1) / (s1 - s2), v1 = V * (Math.exp(s1 * t1) - Math.exp(s2 * t1)), W = 0.5 * Lh * (If / 1000) ** 2 * 1000;
  const fig = (st = 'given') => {
    const T = 34, B = 138;
    let s = isrc(56, T, B, sb('i', 's'), { side: -1 }) + wire([[56, T], [316, T]]) + wire([[56, B], [316, B]]) + res(142, T, 142, B, Rr + ' Ω') + ind(232, T, 232, B, nn(L) + ' mH') + cap(316, T, B, nn(C) + ' µF', { side: 1 }) + [142, 232].map((x) => node(x, T) + node(x, B)).join('');
    s += [[128, sb('i', 'R')], [214, sb('i', 'L')], [296, sb('i', 'C')]].map(([x, l]) => arr(x, 42, x, 62, { c: CO, w: 1.6 }) + txt(x - 5, 57, l, { a: 'end', size: 12, c: CO, it: true })).join('');
    s += txt(332, 60, '+', { size: 12, c: CO }) + txt(332, 118, '−', { size: 13, c: CO }) + txt(348, 118, 'v', { size: 13, c: CO, it: true });
    s += txt(56, 158, st === 'given' ? `${I1} mA` : `${If} mA`, { size: 12, c: CO });
    return svg(s, 380, 164, 'A current source feeding a resistor, an inductor and a capacitor in parallel');
  };
  const e1 = `e^{${nt(s1)}t}`, e2 = `e^{${nt(s2)}t}`;
  const steps = [
    ask('a', 'iL', '$i_L(0^+)$ =', I1, 'mA', { miss: [[0, 'final', 'It has been on for a long time: L is a wire and takes it all.'], [If, 'cont', '$i_L$ cannot jump.']], w: `Before: L is a wire and takes all ${I1} mA. It cannot jump.`, line: `dc: L is a wire, $i_L(0^+) = i_L(0^-) = ${I1}$ mA`, gap: 'cont' }),
    ask('a', 'v', '$v(0^+)$ =', 0, 'V', { miss: [[(I1 / 1000) * Rr, 'final', 'L shorts R at dc.'], [(If / 1000) * Rr, 'cont', '$v$ is the capacitor voltage: it cannot jump.']], w: 'L was a wire across all of them, and $v_C$ cannot jump.', line: '$v(0^+) = v(0^-) = 0$', gap: 'cont' }),
    ask('a', 'iR', '$i_R(0^+)$ =', 0, 'mA', { miss: [[I2, 'cont', '$i_R = v/R$, and $v$ is still 0.']], w: '$v/R$.', line: '$i_R(0^+) = 0/R = 0$', gap: 'cont', state: 'after' }),
    ask('a', 'iC', '$i_C(0^+)$ =', I2, 'mA', { miss: [[If, 'deriv', `L is already taking ${I1} mA.`], [0, 'rjump', 'It was 0. $i_C$ can jump.']], w: `KCL: $${If} - ${I1} - 0$.`, line: `KCL: $i_C(0^+) = ${If} - ${I1} - 0 = ${I2}$ mA`, gap: 'deriv', state: 'after' }),
    ask('b', 'dv', '$dv/dt(0^+)$ =', dv, 'V/s', { miss: [[I2 / C, 'prefix', 'mA over µF is 1000 V/s.'], [If / 1000 / Cf, 'deriv', 'Use $i_C$, not the whole source.']], w: '$i_C/C$.', line: `$\\dfrac{dv}{dt}(0^+) = \\dfrac{${nt(I2 / 1000)}}{${E6(C)}} = ${nt(dv)}$ V/s`, gap: 'deriv', state: 'after' }),
    ask('b', 'di', '$di_L/dt(0^+)$ =', 0, 'A/s', { miss: [[I2 / 1000 / Lh, 'deriv', 'It is $v/L$, and $v(0^+) = 0$.']], w: '$v/L$.', line: '$\\dfrac{di_L}{dt}(0^+) = \\dfrac{v(0^+)}{L} = 0$', gap: 'deriv', state: 'after' }),
    ask('c', 'a', '$\\alpha$ =', a, 's⁻¹', { miss: [[2 * a, 'alpha', 'You left out the 2.'], [Rr / (2 * Lh), 'alpha', 'That is the series formula. In parallel $\\alpha = 1/2RC$.']], w: 'Parallel: $1/2RC$.', line: `$\\alpha = \\dfrac1{2(${Rr})(${E6(C)})} = ${nt(a)}$ s⁻¹`, gap: 'alpha', state: 'after' }),
    ask('c', 'w0', '$\\omega_0$ =', w0, 'rad/s', { miss: [[w0 * w0, 'roots', 'That is $1/LC$: take the root.'], [1 / Math.sqrt(L * C), 'prefix', 'L in H, C in F.']], w: '$1/\\sqrt{LC}$.', line: `$\\omega_0 = 1/\\sqrt{${nt(Lh)} \\cdot ${E6(C)}} = ${nt(w0)}$ rad/s: $\\alpha > \\omega_0$, overdamped`, gap: 'roots', state: 'after' }),
    ask('c', 's1', 'The root nearer zero, $s_1$ =', s1, 's⁻¹', { miss: [[-s1, 'roots', 'Both roots are negative: the response dies out.'], [s2, 'roots', 'That is the other one.'], [-a + Math.hypot(a, w0), 'roots', 'Minus under the root: $\\alpha^2 - \\omega_0^2$.']], w: '$-\\alpha + \\sqrt{\\alpha^2 - \\omega_0^2}$.', line: `$s_1 = -${nt(a)} + ${nt(D)} = ${nt(s1)}$ s⁻¹`, gap: 'roots', state: 'after' }),
    ask('c', 's2', 'and $s_2$ =', s2, 's⁻¹', { miss: [[-s2, 'roots', 'Negative too.']], w: '$-\\alpha - \\sqrt{\\alpha^2 - \\omega_0^2}$.', line: `$s_2 = -${nt(a)} - ${nt(D)} = ${nt(s2)}$ s⁻¹`, gap: 'roots', state: 'after' }),
    ask('d', 'If', `$i_L = I_f + A_1${e1} + A_2${e2}$. $I_f$ =`, If, 'mA', { miss: [[I2, 'final', `The whole source, not the step: L takes all ${If} mA at dc.`], [I1, 'final', 'That is the start.']], w: 'dc: L a wire.', line: `$I_f = ${If}$ mA`, gap: 'final', state: 'after' }),
    ask('d', 'A1', '$A_1$ =', A1, 'mA', { miss: [[-A1, 'consts', `$A_1 + A_2 = ${I1} - ${If}$: negative.`], [A2, 'consts', 'That is $A_2$.'], [(I1 * -s2) / (s1 - s2), 'consts', `Take off the final value first: $A_1 + A_2 = ${I1} - ${If}$.`]], w: `$A_1 + A_2 = ${-I2}$ and $${nt(s1)}A_1 ${sg(s2)}A_2 = 0$.`, line: `$A_1 + A_2 = ${I1} - ${If}$ and $${nt(s1)}A_1${sg(s2)}A_2 = 0 \\Rightarrow A_1 = ${nt(A1)}$ mA`, gap: 'consts', state: 'after' }),
    ask('d', 'A2', '$A_2$ =', A2, 'mA', { miss: [[-A2, 'consts', `Check: $A_1 + A_2 = ${-I2}$.`]], w: `$${-I2} - A_1$.`, line: `$A_2 = ${nt(A2)}$ mA: $i_L = ${If} - ${nt(-A1)}${e1} + ${nt(A2)}${e2}$ mA`, gap: 'consts', state: 'after' }),
    ask('e', 't1', '$v$ is largest at', 1000 * t1, 'ms', { miss: [[1000 / a, 'consts', 'That is only for critical damping. Set $dv/dt = 0$.'], [(1000 * Math.log(s2 / s1)) / a, 'consts', 'Divide by $s_1 - s_2$.']], w: `$v = L\\,di_L/dt = ${nt(V)}(${e1} - ${e2})$ V. Its slope is 0 when $${nt(-s1)}${e1} = ${nt(-s2)}${e2}$.`, line: `$v = L\\dfrac{di_L}{dt} = ${f3(V)}(${e1} - ${e2})$ V, largest at $t = \\dfrac{\\ln(${nt(-s2)}/${nt(-s1)})}{${nt(s1 - s2)}} = ${f3(1000 * t1)}$ ms`, gap: 'consts', state: 'after' }),
    ask('e', 'v1', 'and there it is', v1, 'V', { miss: [[V, 'consts', 'Both exponentials have moved by then: put the time in.'], [(I2 / 1000) * Rr, 'consts', 'L and C take part of the current too.']], w: 'Put that time into $v(t)$.', line: `$v_{max} = ${f3(v1)}$ V`, gap: 'consts', state: 'after' }),
    ask('e', 'W', 'Energy stored in the circuit as $t \\to \\infty$:', W, 'mJ', { miss: [[2 * W, 'energy', 'You left out the ½.'], [0.5 * Lh * (I2 / 1000) ** 2 * 1000, 'final', `The final current is ${If} mA.`], [0, 'energy', 'C is empty, but L still carries the source current.']], w: 'All in L: $\\tfrac12LI_f^2$. C is at 0 V.', line: `<b>$w = \\tfrac12(${nt(Lh)})(${nt(If / 1000)})^2 = ${f3(W)}$ mJ, all in L</b>`, gap: 'energy', state: 'after' }),
  ];
  return { P, marks: 16, fig, steps, states: { after: `t > 0 · the source gives ${If} mA` },
    text: `The current source has given $i_s = ${I1}$ mA for a long time. At $t = 0$ it steps up to ${If} mA and stays there. $v$ is the voltage across all three elements, + at the top; $i_R$, $i_L$ and $i_C$ flow down.`,
    parts: [['a', 4, 'Find $i_L$, $v$, $i_R$ and $i_C$ at $t = 0^+$.'], ['b', 2, 'Find $dv/dt$ and $di_L/dt$ at $0^+$.'], ['c', 4, 'Find α, ω₀ and the two roots. Which case is it?'], ['d', 3, 'Find $i_L(t)$ for $t \\ge 0$.'], ['e', 3, 'When is $v$ largest, and how large? How much energy is stored as $t \\to \\infty$?']],
    trap: 'In parallel $\\alpha = 1/2RC$. And at the first instant the whole step goes into C: L cannot change its current, and R has no voltage yet.' };
}

/* ---------- q1 · from a measured v(t) back to R, L and the first instant ---------- */
function q1(fresh) {
  const fix = (q) => { q.a = (q.p + q.q) / 2; q.w0 = Math.sqrt(q.p * q.q); q.R = 1e6 / (2 * q.a * q.C); q.L = 1e9 / (q.p * q.q * q.C); q.v0 = q.A1 + q.A2; q.dv = -q.p * q.A1 - q.q * q.A2; q.iC = (q.C * q.dv) / 1000; q.iR = (1000 * q.v0) / q.R; q.iL = -q.iC - q.iR; return q; };
  let P = fix({ p: 200, q: 800, A1: -8, A2: 20, C: 25 });
  if (fresh) P = retry(() => { const [p, q_] = pick([[200, 800], [100, 400], [400, 1600], [500, 2000], [250, 1000], [100, 900], [200, 1800]]), A1 = -R(2, 12), q = fix({ p, q: q_, A1, A2: -A1 + R(3, 20), C: pick([1, 2, 2.5, 4, 5, 10, 12.5, 20, 25, 40, 50]) }); return clean(q.R, 1) && q.R >= 20 && q.R <= 2000 && clean(q.L, 1) && q.L >= 20 && q.L <= 2500 && clean(q.iC, 1) && clean(q.iR, 1) && q.L * q.iL * q.iL >= 1e5 && q.C * q.v0 * q.v0 >= 200 && Math.abs(q.iL - q.iR) > 0.05 * q.iR && -q.iC < 2000 ? q : null; }, 40000);
  const { p, q, A1, A2, C, a, w0, R: Rr, L, v0, dv, iC, iR, iL } = P, Cf = C * 1e-6, Lh = L / 1000, t0 = (1000 * Math.log(-A2 / A1)) / (q - p), wC = 0.5 * Cf * v0 * v0 * 1000, wL = 0.5 * Lh * (iL / 1000) ** 2 * 1000, Rc = 1e6 / (2 * w0 * C), R2 = 1.25 * Rc, wd = 0.6 * w0;
  const fig = (st = 'given') => {
    const T = 30, B = 134, f = st !== 'given';
    let s = wire([[84, T], [264, T]]) + wire([[84, B], [264, B]]) + res(84, T, 84, B, f ? nn(Rr) + ' Ω' : 'R', { side: -1 }) + ind(174, T, 174, B, f ? nn(L) + ' mH' : 'L') + cap(264, T, B, nn(C) + ' µF', { side: 1 }) + node(174, T) + node(174, B);
    s += [[70, sb('i', 'R')], [156, sb('i', 'L')], [244, sb('i', 'C')]].map(([x, l]) => arr(x, 38, x, 58, { c: CO, w: 1.6 }) + txt(x - 5, 53, l, { a: 'end', size: 12, c: CO, it: true })).join('');
    s += txt(280, 54, '+', { size: 12, c: CO }) + txt(280, 116, '−', { size: 13, c: CO }) + txt(298, 116, 'v', { size: 13, c: CO, it: true });
    return svg(s, 360, 146, 'A resistor, an inductor and a capacitor in parallel, with nothing driving them');
  };
  const steps = [
    { part: 'a', k: 'mc', q: 'Which case is it?', o: ['Overdamped', 'Underdamped', 'Critically damped'], w: 'Two different real exponentials: two real roots.', line: 'Two real roots, $s_1 = -' + p + '$ and $s_2 = -' + q + '$: overdamped', gap: 'case' },
    ask('a', 'a', '$\\alpha$ =', a, 's⁻¹', { miss: [[p + q, 'back', '$s_1 + s_2 = -2\\alpha$: halve it.'], [(q - p) / 2, 'back', 'That is $\\sqrt{\\alpha^2 - \\omega_0^2}$. α is the middle of the two.'], [-a, 'back', 'α is positive.']], w: 'The middle of the two roots: $s_1 + s_2 = -2\\alpha$.', line: `$\\alpha = (${p} + ${q})/2 = ${nt(a)}$ s⁻¹`, gap: 'back' }),
    ask('a', 'w0', '$\\omega_0$ =', w0, 'rad/s', { miss: [[p * q, 'back', 'That is $\\omega_0^2$.'], [(q - p) / 2, 'back', 'That is $\\sqrt{\\alpha^2 - \\omega_0^2}$.']], w: '$s_1s_2 = \\omega_0^2$.', line: `$\\omega_0 = \\sqrt{${p} \\cdot ${q}} = ${nt(w0)}$ rad/s`, gap: 'back' }),
    ask('b', 'R', '$R$ =', Rr, 'Ω', { miss: [[2 * Rr, 'alpha', 'You left out the 2.'], [2 * Lh * a, 'alpha', 'That is the series formula.']], w: 'Parallel: $\\alpha = 1/2RC$.', line: `$R = \\dfrac1{2(${nt(a)})(${E6(C)})} = ${nt(Rr)}$ Ω`, gap: 'back' }),
    ask('b', 'L', '$L$ =', L, 'mH', { miss: [[1000 / (w0 * Cf), 'back', '$\\omega_0$ squared.'], [Lh, 'prefix', 'In mH.']], w: '$1/(\\omega_0^2C)$.', line: `$L = \\dfrac1{${nt(w0)}^2(${E6(C)})} = ${nt(Lh)}$ H = ${nt(L)} mH`, gap: 'back', after: 'solved' }),
    ask('c', 'v0', '$v(0)$ =', v0, 'V', { miss: [[A2 - A1, 'consts', 'Keep the minus in front of the first term.']], w: 'Both exponentials are 1.', line: `$v(0) = ${nt(A1)} + ${nt(A2)} = ${nt(v0)}$ V`, gap: 'consts', state: 'solved' }),
    ask('c', 'dv', '$dv/dt(0)$ =', dv, 'V/s', { miss: [[-dv, 'sign', 'Each term brings down its own negative root.'], [p * A1 - q * A2, 'sign', 'The first term: minus times minus.'], [-a * v0, 'consts', 'Differentiate each term on its own.']], w: `$(-${p})(${A1}) + (-${q})(${A2})$.`, line: `$\\dfrac{dv}{dt}(0) = (-${p})(${A1}) + (-${q})(${A2}) = ${nt(dv)}$ V/s`, gap: 'deriv', state: 'solved' }),
    ask('c', 'iC', '$i_C(0)$ =', iC, 'mA', { miss: [[-iC, 'sign', '$C$ times a negative slope.']], w: '$C\\,dv/dt$.', line: `$i_C(0) = ${E6(C)} \\cdot (${nt(dv)}) = ${nt(iC)}$ mA`, gap: 'deriv', state: 'solved' }),
    ask('c', 'iR', '$i_R(0)$ =', iR, 'mA', { miss: [[-iR, 'sign', '$v$ is positive.']], w: '$v/R$.', line: `$i_R(0) = ${nt(v0)}/${nt(Rr)} = ${nt(iR)}$ mA`, gap: 'deriv', state: 'solved' }),
    ask('c', 'iL', '$i_L(0)$ =', iL, 'mA', { miss: [[-iL, 'kcl', '$i_R + i_L + i_C = 0$: watch the signs.'], [-iC + iR, 'kcl', 'All three leave the top node: they add to 0.'], [v0 / Lh, 'deriv', '$v/L$ is the slope of $i_L$, not $i_L$. Use KCL.']], w: 'KCL at the top: the three add to 0.', line: `$i_L(0) = -(${nt(iC)}) - ${nt(iR)} = ${nt(iL)}$ mA`, gap: 'kcl', state: 'solved' }),
    ask('d', 't0', '$v$ passes through zero at', t0, 'ms', { miss: [[(1000 * Math.log(-A2 / A1)) / (q + p), 'back', `Divide by $${q} - ${p}$.`]], w: `$${nt(-A1)}e^{-${p}t} = ${nt(A2)}e^{-${q}t}$, so $e^{${q - p}t} = ${nt(A2)}/${nt(-A1)}$.`, line: `$e^{${q - p}t} = ${nt(A2)}/${nt(-A1)} \\Rightarrow t = \\ln(${f3(-A2 / A1)})/${q - p} = ${f3(t0)}$ ms`, gap: 'back', state: 'solved' }),
    ask('d', 'wC', 'Energy in C at $t = 0$:', wC, 'mJ', { miss: [[2 * wC, 'energy', 'You left out the ½.']], w: '$\\tfrac12Cv^2$.', line: `$w_C(0) = \\tfrac12(${E6(C)})(${nt(v0)})^2 = ${f3(wC)}$ mJ`, gap: 'energy', state: 'solved' }),
    ask('d', 'wL', 'and in L:', wL, 'mJ', { miss: [[2 * wL, 'energy', 'You left out the ½.'], [0, 'energy', '$i_L(0)$ is not 0.']], w: '$\\tfrac12Li_L^2$.', line: `$w_L(0) = \\tfrac12(${nt(Lh)})(${nt(iL / 1000)})^2 = ${f3(wL)}$ mJ`, gap: 'energy', state: 'solved' }),
    ask('e', 'Rc', 'Same L and C. Which R makes it critically damped?', Rc, 'Ω', { miss: [[2 * Lh * w0, 'alpha', 'That is for a series circuit.'], [2 * Rc, 'alpha', 'You left out the 2.']], w: '$1/2RC = \\omega_0$.', line: `$R = \\dfrac1{2(${nt(w0)})(${E6(C)})} = ${f3(Rc)}$ Ω`, gap: 'case', state: 'given' }),
    ask('e', 'wd', `With $R = ${nt(R2)}$ Ω instead, $\\omega_d$ =`, wd, 'rad/s', { miss: [[0.8 * w0, 'roots', 'That is the new α.'], [Math.sqrt(w0 * w0 + 0.64 * w0 * w0), 'roots', 'Minus under the root.'], [w0, 'roots', 'That is $\\omega_0$: L and C have not changed.']], w: 'A larger R in parallel damps less: α is now below $\\omega_0$.', line: `<b>$\\alpha = ${nt(0.8 * w0)} < \\omega_0$: underdamped, $\\omega_d = \\sqrt{${nt(w0)}^2 - ${nt(0.8 * w0)}^2} = ${nt(wd)}$ rad/s</b>`, gap: 'roots', state: 'given' }),
  ];
  P.R2 = R2;
  return { P, marks: 15, fig, steps, states: { solved: 'With R and L found' },
    text: `For $t \\ge 0$ nothing drives this circuit, and the voltage was measured as $v(t) = ${A1}e^{-${p}t} + ${A2}e^{-${q}t}$ V ($t$ in seconds). $C = ${nt(C)}$ µF; $R$ and $L$ are not known. The three currents flow down, and $v$ is + at the top.`,
    parts: [['a', 3, 'Which case is it? Find α and ω₀.'], ['b', 2, 'Find $R$ and $L$.'], ['c', 5, 'Find $v(0)$, $dv/dt(0)$, and the three currents at $t = 0$.'], ['d', 3, 'When does $v$ pass through zero? How much energy is in C and in L at $t = 0$?'], ['e', 2, `Which $R$ would make it critically damped? With $R = ${nt(R2)}$ Ω, find $\\omega_d$.`]],
    trap: 'Read the roots off the exponents: their sum gives $2\\alpha$ and their product $\\omega_0^2$. In parallel, a larger R damps less.' };
}

/* ---------- q2 · a critically damped current read off a plot ---------- */
function q2(fresh) {
  const fix = (q) => { q.a = 1000 / q.tp; q.R = (2 * q.L) / q.tp; q.C = (q.tp * q.tp * 1000) / q.L; q.D = (1000 * q.V0) / q.L; q.ip = (q.D * q.tp) / Math.E; return q; };
  let P = fix({ tp: 4, L: 500, V0: 20 });
  if (fresh) P = retry(() => { const q = fix({ tp: pick([1, 2, 2.5, 4, 5, 8, 10]), L: pick([50, 100, 125, 200, 250, 400, 500, 800, 1000]), V0: pick([5, 8, 10, 12, 15, 16, 20, 24, 25, 30, 40, 50]) }); return clean(q.R, 0) && q.R >= 40 && q.R <= 1000 && clean(q.C, 1) && q.C >= 1 && q.C <= 200 && clean(q.D, 1) && q.ip >= 15 && q.ip <= 900 && q.C * q.V0 * q.V0 >= 400 && q.a !== q.V0 ? q : null; }, 20000);
  const { tp, L, V0, a, R: Rr, C, D, ip } = P, Lh = L / 1000, Cf = C * 1e-6, vp = (2 * V0) / Math.E, w0 = 0.5 * Cf * V0 * V0 * 1000, wp = 0.5 * Cf * vp * vp * 1000 + 0.5 * Lh * (ip / 1000) ** 2 * 1000, wd2 = (Math.sqrt(3) / 2) * a;
  P.ip3 = +ip.toPrecision(3);
  const fig = (st = 'given') => {
    const f = st !== 'given';
    let s = wire([[60, 60], [60, 34], [76, 34]]) + cap(60, 34, 116, f ? nn(C) + ' µF' : 'C', { side: -1 }) + txt(76, 66, '+', { size: 12, c: CO }) + txt(84, 80, VC, { size: 12, c: CO, a: 'start' }) + txt(76, 96, '−', { size: 13, c: CO });
    s += sw(60, 34, 124, 34, f, f ? '' : 't = 0', { hot: false }) + res(124, 34, 208, 34, f ? nn(Rr) + ' Ω' : 'R') + wire([[208, 34], [290, 34]]) + ind(290, 34, 290, 116, L + ' mH') + wire([[60, 116], [290, 116]]) + iarr(228, 48, 256, 48, '') + txt(242, 64, 'i', { size: 13, c: CO, it: true });
    const X = (t) => 52 + (t / (5 * tp)) * 290, Y = (v) => 254 - (v / (ip * 1.2)) * 96;
    for (let k = 0; k <= 5; k++) s += line(X(k * tp), 156, X(k * tp), 254, { c: k ? '#DADADA' : ink, w: 1 }) + txt(X(k * tp), 268, nn(k * tp), { size: 11, c: '#777' });
    s += line(52, 254, 346, 254, { w: 1 }) + line(52, Y(ip), X(tp), Y(ip), { c: '#9A9A9A', dash: '4 3' }) + txt(47, Y(ip) + 4, nn(P.ip3), { a: 'end', size: 11, c: '#777' });
    let d = ''; for (let k = 0; k <= 100; k++) { const t = (k / 100) * 5 * tp; d += (k ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(ip * Math.E * (t / tp) * Math.exp(-t / tp)).toFixed(1); }
    s += `<path d="${d}" fill="none" stroke="${CO}" stroke-width="2.4" stroke-linejoin="round"/>` + txt(58, 150, 'i (mA)', { a: 'start', size: 12, it: true }) + txt(352, 284, 't (ms)', { a: 'end', size: 11, it: true, c: '#777' });
    return svg(s, 376, 290, 'A charged capacitor closed onto a resistor and an inductor, and the measured current');
  };
  const steps = [
    ask('a', 'tp', 'Read off the plot: $i$ peaks at', tp, 'ms', { w: 'The peak sits on a grid line.', line: `From the plot: $t_p = ${nt(tp)}$ ms`, gap: 'scope' }),
    ask('a', 'a', '$\\alpha$ =', a, 's⁻¹', { miss: [[1 / tp, 'prefix', 't in seconds.'], [Math.PI / (tp / 1000), 'back', 'It does not swing. Set $di/dt = 0$ for $Dte^{-\\alpha t}$.']], w: '$i = Dte^{-\\alpha t}$: the slope is 0 at $t = 1/\\alpha$.', line: `$\\dfrac{di}{dt} = De^{-\\alpha t}(1 - \\alpha t) = 0 \\Rightarrow \\alpha = 1/t_p = ${nt(a)}$ s⁻¹`, gap: 'back' }),
    ask('a', 'w0', '$\\omega_0$ =', a, 'rad/s', { miss: [[0, 'case', 'That is $\\omega_d$.'], [a * a, 'roots', 'That is $\\omega_0^2$.']], w: 'Critically damped means $\\omega_0 = \\alpha$.', line: `Critical: $\\omega_0 = \\alpha = ${nt(a)}$ rad/s`, gap: 'case' }),
    ask('b', 'R', '$R$ =', Rr, 'Ω', { miss: [[Rr / 2, 'alpha', '$R = 2L\\alpha$: you left out the 2.']], w: 'Series: $\\alpha = R/2L$.', line: `$R = 2(${nt(Lh)})(${nt(a)}) = ${nt(Rr)}$ Ω`, gap: 'back' }),
    ask('b', 'C', '$C$ =', C, 'µF', { miss: [[1e6 / (a * Lh), 'back', '$\\omega_0$ squared.']], w: '$1/(\\omega_0^2L)$.', line: `$C = \\dfrac1{${nt(a)}^2(${nt(Lh)})} = ${nt(C)}$ µF`, gap: 'back', after: 'solved' }),
    ask('c', 'D', '$i = Dte^{-\\alpha t}$. $D$ =', D, 'A/s', { miss: [[D / Math.E, 'consts', 'At the peak $e^{-\\alpha t} = e^{-1}$: multiply by e.'], [1000 * D, 'prefix', 'i in amperes, t in seconds.']], w: '$i_{max} = Dt_pe^{-1}$.', line: `$D = \\dfrac{e\\,i_{max}}{t_p} = \\dfrac{e(${nt(P.ip3 / 1000)})}{${nt(tp / 1000)}} = ${nt(D)}$ A/s`, gap: 'consts', state: 'solved' }),
    ask('c', 'vR', 'Voltage on R at $0^+$:', 0, 'V', { miss: [[V0, 'cont', 'That needs a current, and $i(0^+) = 0$.']], w: '$Ri(0^+)$.', line: '$Ri(0^+) = 0$', gap: 'cont', state: 'solved' }),
    ask('c', 'V0', 'so $v_C(0)$ =', V0, 'V', { miss: [[(ip / 1000) * Rr, 'deriv', 'That is the drop on R at the peak.'], [0, 'deriv', 'Something pushes the current up: $v_C = v_L$ at the start.']], w: '$v_C(0) = v_L(0^+) = L\\,di/dt(0) = LD$.', line: `$v_C(0) = L\\dfrac{di}{dt}(0^+) = LD = ${nt(Lh)}(${nt(D)}) = ${nt(V0)}$ V`, gap: 'deriv', state: 'solved' }),
    ask('d', 'vp', '$v_C$ at the moment of the peak:', vp, 'V', { miss: [[V0, 'consts', 'It has been emptying since 0.'], [V0 / Math.E, 'consts', 'KVL at the peak: $v_L = 0$, so $v_C = Ri_{max}$.'], [0, 'deriv', '$v_L$ is 0 there, not $v_C$.']], w: 'At the peak $di/dt = 0$, so $v_L = 0$ and $v_C = Ri_{max}$.', line: `At the peak $v_L = 0$: $v_C = Ri_{max} = ${nt(Rr)}(${nt(P.ip3 / 1000)}) = ${f3(vp)}$ V`, gap: 'deriv', state: 'solved' }),
    ask('d', 'w0', 'Energy stored at $t = 0$:', w0, 'mJ', { miss: [[2 * w0, 'energy', 'You left out the ½.']], w: '$\\tfrac12Cv_C(0)^2$: no current yet.', line: `$w(0) = \\tfrac12(${E6(C)})(${nt(V0)})^2 = ${f3(w0)}$ mJ`, gap: 'energy', state: 'solved' }),
    ask('d', 'wp', 'Energy still stored at the peak:', wp, 'mJ', { miss: [[0.5 * Cf * vp * vp * 1000, 'energy', 'L has some too.'], [0.5 * Lh * (ip / 1000) ** 2 * 1000, 'energy', 'C has some too.']], w: 'C and L together.', line: `$w(t_p) = \\tfrac12Cv_C^2 + \\tfrac12Li_{max}^2 = ${f3(wp)}$ mJ`, gap: 'energy', state: 'solved' }),
    ask('d', 'wR', 'So R has turned into heat:', w0 - wp, 'mJ', { miss: [[wp, 'energy', 'That is what is left.'], [w0, 'energy', 'Not all of it yet.']], w: 'The difference.', line: `Heat in R: $${f3(w0)} - ${f3(wp)} = ${f3(w0 - wp)}$ mJ`, gap: 'energy', state: 'solved' }),
    ask('e', 'a2', 'R is halved. The new α =', a / 2, 's⁻¹', { miss: [[2 * a, 'alpha', 'Series: α goes with R.'], [a, 'alpha', 'α depends on R.']], w: '$R/2L$.', line: `$\\alpha' = ${nt(a / 2)}$ s⁻¹ $< \\omega_0$: underdamped`, gap: 'alpha', state: 'solved' }),
    ask('e', 'wd2', '$\\omega_d$ =', wd2, 'rad/s', { miss: [[a / 2, 'roots', 'Square first.'], [Math.hypot(a, a / 2), 'roots', 'Minus under the root.']], w: '$\\sqrt{\\omega_0^2 - \\alpha\'^2}$; $\\omega_0$ has not changed.', line: `$\\omega_d = \\sqrt{${nt(a)}^2 - ${nt(a / 2)}^2} = ${f3(wd2)}$ rad/s`, gap: 'roots', state: 'solved' }),
    ask('e', 'tz', '$i$ first comes back to zero at', (1000 * Math.PI) / wd2, 'ms', { miss: [[(2000 * Math.PI) / wd2, 'scope', 'That is a whole period. A sine is back at 0 after half.'], [(500 * Math.PI) / wd2, 'scope', 'That is a quarter.'], [(1000 * Math.PI) / a, 'roots', 'It swings at $\\omega_d$, not $\\omega_0$.']], w: `$i = B_2e^{-\\alpha't}\\sin\\omega_dt$ is 0 at $\\omega_dt = \\pi$.`, line: `<b>$t = \\pi/\\omega_d = ${f3((1000 * Math.PI) / wd2)}$ ms</b>`, gap: 'consts', state: 'solved' }),
  ];
  return { P, marks: 15, fig, steps, states: { solved: 'With R and C found' },
    text: `C is charged and the inductor is at rest. The switch closes at $t = 0$, and the current is measured (plot): it is critically damped, with a peak of ${nn(P.ip3)} mA. $L = ${L}$ mH; $R$, $C$ and the starting voltage are not known.`,
    parts: [['a', 3, 'Read when the current peaks. Find α and ω₀.'], ['b', 2, 'Find $R$ and $C$.'], ['c', 3, 'Find $D$ in $i = Dte^{-\\alpha t}$, and from it the starting voltage $v_C(0)$.'], ['d', 4, 'Find $v_C$ at the moment of the peak, the energy stored at $t = 0$ and at the peak, and the heat in R up to then.'], ['e', 3, 'R is halved. Find the new α and $\\omega_d$. When does the current first come back to zero?']],
    trap: 'At the current peak $v_L = 0$, so $v_C = Ri$ there. The capacitor is far from empty: L keeps the current going after the peak.' };
}

const LAB = { key: 'e100xc', title: 'Exam problems', plates: [], prefix: true, exams: [
  { id: 'r1', src: 'Ch 8', title: 'A series RLC from a charged capacitor', make: r1 },
  { id: 'r2', src: 'Ch 8', title: 'A step into a parallel RLC', make: r2 },
  { id: 'q1', src: 'Ch 8', title: 'From v(t) back to the circuit', make: q1 },
  { id: 'q2', src: 'Ch 8', title: 'Reading a critically damped current', make: q2 },
] };

LAB.gaps = {
  back: { name: 'From the response back to R, L and C',
    why: 'The exponents are the roots. $s_1 + s_2 = -2\\alpha$ and $s_1s_2 = \\omega_0^2$. For $Dte^{-\\alpha t}$ the peak is at $1/\\alpha$. Then $\\alpha$ gives R (series $R/2L$, parallel $1/2RC$) and $\\omega_0^2 = 1/LC$ gives the last one.',
    alt: 'α sits in the middle of the two roots. $\\omega_0$ is always smaller than α here: if yours is not, you mixed up sum and product.',
    drill: () => { const [p, q] = pick([[200, 800], [100, 400], [100, 900], [400, 1600], [500, 2000], [200, 1800]]), w0 = Math.sqrt(p * q); return pick([
      { q: `$v = A_1e^{-${p}t} + A_2e^{-${q}t}$. $\\alpha$ =`, num: { v: (p + q) / 2, u: 's⁻¹', miss: [[p + q, 'back', 'Halve it.'], [(q - p) / 2, 'back', 'The middle, not the half-distance.']] }, w: `$(${p} + ${q})/2$.`, gap: 'back' },
      { q: `$v = A_1e^{-${p}t} + A_2e^{-${q}t}$. $\\omega_0$ =`, num: { v: w0, u: 'rad/s', miss: [[p * q, 'back', 'Take the root.'], [(p + q) / 2, 'back', 'That is α.']] }, w: `$\\sqrt{${p} \\cdot ${q}}$.`, gap: 'back' },
      { q: `Critically damped, $i = Dte^{-\\alpha t}$ with its peak at 5 ms. $\\alpha$ =`, num: { v: 200, u: 's⁻¹', miss: [[0.2, 'prefix', 't in seconds.']] }, w: '$1/t_p$.', gap: 'back' }]); } },
};
