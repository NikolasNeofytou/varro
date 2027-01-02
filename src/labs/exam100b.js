/* ECE-100 · Exam problems for the mock final (Nilsson & Riedel ch. 6–7): RC circuits, the integrator, RL circuits.
   See exam100a.js for how these are built. Ids: c RC, l RL. Units: kΩ, mA, V, µF, ms (kΩ × µF = ms), or Ω, A, mH, ms. */
const VC = sb('v', 'C'), P1 = (v) => (v < 0 ? `(${nt(v)})` : nt(v));

/* a source, a divider (node a) and a switch to R3: the start of most of these circuits */
const swFig = ({ V, R1, R2, R3, u, closed }) => {
  const T = 38, B = 142;
  return bat(52, T, B, V + ' V') + wire([[52, T], [60, T]]) + wire([[52, B], [308, B]]) + res(60, T, 128, T, R1 + ' ' + u) + wire([[128, T], [132, T]]) + res(132, T, 132, B, R2 + ' ' + u, { side: -1 }) + node(132, T) + node(132, B) + txt(132, T - 10, 'a', { size: 13, it: true })
    + sw(132, T, 188, T, closed, closed ? 'closed' : 't = 0', { hot: closed }) + res(188, T, 258, T, R3 + ' ' + u);
};

/* ---------- c1 · an RC timer that starts with a reversed charge ---------- */
function c1(fresh) {
  const fix = (q) => { q.Rt = par(q.R1, q.R2); q.Vt = (q.V * q.R2) / (q.R1 + q.R2); q.Rq = q.Rt + q.R3; q.tau = q.Rq * q.C; return q; };
  let P = fix({ V: 18, R1: 3, R2: 6, R3: 8, C: 2.5, V0: -3, trip: 6, T2: 40 });
  if (fresh) P = retry(() => { const [R1, R2] = pick([[3, 6], [6, 3], [4, 12], [12, 4], [5, 20], [20, 5], [6, 12], [10, 10], [4, 4], [12, 6], [6, 30], [10, 15]]), q = fix({ V: pick([12, 15, 16, 18, 20, 24, 30, 36]), R1, R2, R3: pick([2, 4, 5, 6, 8, 10, 12]), C: pick([0.5, 1, 2, 2.5, 4, 5]), V0: -R(1, 6), trip: R(3, 20), T2: 5 * R(3, 16) }); return clean(q.Vt, 0) && clean(q.tau, 0) && q.tau >= 4 && q.tau <= 80 && q.trip > 0.3 * q.Vt && q.trip < 0.85 * q.Vt && (q.Vt - q.V0) / q.Rq > 0.3 && Math.abs(q.T2 - q.tau * Math.log((q.Vt - q.V0) / (q.Vt - q.trip))) > 0.3 * q.T2 && Math.abs(q.Vt - (q.Rt * (q.Vt - q.V0)) / q.Rq) >= 0.1 * q.R2 && q.R3 !== q.Rt ? q : null; }, 8000);
  const { V, R1, R2, R3, C, V0, trip, T2, Rt, Vt, Rq, tau } = P, iC = (Vt - V0) / Rq, va = Vt - Rt * iC, i20 = V / (R1 + R2), i2p = va / R2, tz = tau * Math.log((Vt - V0) / Vt), tt = tau * Math.log((Vt - V0) / (Vt - trip)), it = (Vt - trip) / Rq, tau2 = (T2 * tau) / tt;
  const fig = (st = 'given') => {
    let s = swFig({ V, R1, R2, R3, u: 'kΩ', closed: st !== 'given' }) + wire([[258, 38], [308, 38]]) + cap(308, 38, 142, nn(C) + ' µF');
    s += txt(288, 80, '+', { size: 13, c: CO }) + txt(284, 95, VC, { size: 13, c: CO }) + txt(288, 111, '−', { size: 14, c: CO }) + iarr(268, 52, 294, 52, '') + txt(262, 60, sb('i', 'C'), { size: 12, c: CO, it: true, a: 'end' });
    if (st === 'zero') s += txt(284, 158, sb('v', 'C', ` = ${nn(V0)} V still`), { size: 12, c: CO });
    return svg(s, 376, 164, 'A source and a divider charging a capacitor through a switch');
  };
  const e = `e^{-t/${nt(tau)}}`;
  const steps = [
    ask('a', 'i20', `Current in the ${R2} kΩ at $t = 0^-$:`, i20, 'mA', { miss: [[V / R2, 'kcl', `The ${R1} kΩ is in series with it.`]], w: 'The switch is open: one loop.', line: `$i = ${V}/(${R1} + ${R2}) = ${f3(i20)}$ mA`, gap: 'kcl' }),
    ask('a', 'va0', '$v_a(0^-)$ =', Vt, 'V', { miss: [[V - Vt, 'kcl', `That is across the ${R1} kΩ.`]], w: 'The divider.', line: `$v_a(0^-) = ${nt(Vt)}$ V`, gap: 'kcl' }),
    ask('b', 'Rq', 'Resistance the capacitor sees for $t > 0$:', Rq, 'kΩ', { miss: [[R3, 'rctau', 'Look back past a: two more resistors, side by side.'], [R1 + R2 + R3, 'rctau', `Source off: the ${R1} and ${R2} kΩ are in parallel.`], [R1 + R3, 'rctau', `The ${R2} kΩ counts too.`], [Rt, 'rctau', `Add the ${R3} kΩ in series.`]], w: 'Source off, look in from C.', line: `$R = ${R3} + ${R1} \\parallel ${R2} = ${nt(Rq)}$ kΩ`, gap: 'rctau', state: 'on' }),
    ask('b', 'tau', '$\\tau$ =', tau, 'ms', { miss: [[Rq / C, 'rctau', '$\\tau = RC$, a product.'], [R3 * C, 'rctau', 'Use the whole resistance C sees.']], w: 'kΩ × µF = ms.', line: `$\\tau = ${nt(Rq)} \\times ${nt(C)} = ${nt(tau)}$ ms`, gap: 'rctau', state: 'on' }),
    ask('b', 'vf', '$v_C(\\infty)$ =', Vt, 'V', { miss: [[V, 'rc3', 'C is open at dc: no current from a, so it sits at the divider voltage.'], [0, 'rc3', 'It charges.']], w: `C open: no drop on the ${R3} kΩ.`, line: `$v_C(\\infty) = ${nt(Vt)}$ V`, gap: 'rc3', state: 'on' }),
    { part: 'c', k: 'crv', q: 'Sketch $v_C(t)$: drag its start, its end, and τ.', curve: { T: 5 * tau, lo: Math.min(V0 * 1.6, -0.25 * Vt), hi: Vt * 1.2, x0: V0, xf: Vt, tau, u: 'V', lab: sb('v', 'C', ' (V)'), gaps: { x0: 'rc3', xf: 'rc3', tau: 'rctau' } }, w: 'It starts below zero: $v_C$ cannot jump.', line: `$v_C(t) = ${nt(Vt)} - ${nt(Vt - V0)}${e}$ V (t in ms)`, gap: 'rc3', state: 'on' },
    ask('c', 'iC', '$i_C(0^+)$ =', iC, 'mA', { miss: [[Vt / Rq, 'rc3', `C starts at $${V0}$ V, not 0: it helps the source.`], [(Vt + V0) / Rq, 'sign', `$${nt(Vt)} - (${V0})$: minus a negative adds.`], [0, 'rjump', 'It was 0 before. $i_C$ can jump.'], [(Vt - V0) / R3, 'rctau', 'With $V_{Th}$ goes the whole $R_{Th}$.']], w: '$(V_{Th} - v_C)/R$ with $v_C$ still at its old value.', line: `$i_C(0^+) = (${nt(Vt)} + ${-V0})/${nt(Rq)} = ${f3(iC)}$ mA, so $i_C = ${f3(iC)}${e}$ mA`, gap: 'rc3', state: 'zero' }),
    ask('c', 'vap', '$v_a(0^+)$ =', va, 'V', { miss: [[Vt, 'rjump', 'That was before. Now a also feeds the capacitor.'], [V0, 'rjump', `The ${R3} kΩ is between them.`]], w: `$V_{Th} - R_{Th}i_C = ${nt(Vt)} - ${nt(Rt)}(${f3(iC)})$.`, line: `$v_a(0^+) = ${nt(Vt)} - ${nt(Rt)}(${f3(iC)}) = ${m3(va)}$ V`, gap: 'rjump', state: 'zero' }),
    ask('c', 'i2p', `Current in the ${R2} kΩ at $0^+$:`, i2p, 'mA', { miss: [[i20, 'rjump', 'Resistor currents can jump. Use the new $v_a$.']], w: `$v_a(0^+)/${R2}$.`, line: `$${m3(va)}/${R2} = ${m3(i2p)}$ mA: it jumps from ${f3(i20)}, and $i_C$ jumps from 0. $v_C$ does not`, gap: 'rjump', state: 'zero' }),
    ask('d', 'tz', '$v_C$ passes zero at', tz, 'ms', { miss: [[tau * Math.log(Vt / -V0), 'when', `Solve $${nt(Vt - V0)}${e} = ${nt(Vt)}$.`]], w: `$${nt(Vt - V0)}${e} = ${nt(Vt)}$.`, line: `$t = ${nt(tau)}\\ln\\dfrac{${nt(Vt - V0)}}{${nt(Vt)}} = ${f3(tz)}$ ms`, gap: 'when', state: 'on' }),
    ask('d', 'tt', `and reaches ${trip} V at`, tt, 'ms', { miss: [[tau * Math.log(Vt / (Vt - trip)), 'rc3', 'That starts from 0 V. It starts lower.'], [tau * Math.log((Vt - V0) / trip), 'when', `What is left to go is ${nt(Vt)} − ${trip}.`], [tt - tz, 'when', 'From $t = 0$, not from the zero.']], w: `$${nt(Vt - V0)}${e} = ${nt(Vt)} - ${trip}$.`, line: `$t = ${nt(tau)}\\ln\\dfrac{${nt(Vt - V0)}}{${nt(Vt - trip)}} = ${f3(tt)}$ ms`, gap: 'when', state: 'on' }),
    ask('d', 'it', '$i_C$ at that moment:', it, 'mA', { miss: [[trip / Rq, 'when', 'The voltage across R is what is left: $V_{Th} - v_C$.']], w: `$(${nt(Vt)} - ${trip})/${nt(Rq)}$.`, line: `$i_C = ${nt(Vt - trip)}/${nt(Rq)} = ${f3(it)}$ mA`, gap: 'when', state: 'on' }),
    ask('e', 'tau2', `To trip at ${T2} ms instead, $\\tau$ must be`, tau2, 'ms', { miss: [[T2, 'when', 'The trip comes at $\\tau\\ln(…)$, and the logarithm has not changed.']], w: 'Same start, end and level: the same logarithm.', line: `$\\tau' = ${T2}/\\ln(${nt(Vt - V0)}/${nt(Vt - trip)}) = ${f3(tau2)}$ ms`, gap: 'when', state: 'on' }),
    ask('e', 'C2', 'so C =', tau2 / Rq, 'µF', { miss: [[tau2 * Rq, 'rctau', '$C = \\tau/R$.'], [tau2 / R3, 'rctau', 'Use the whole R.']], w: 'ms ÷ kΩ = µF.', line: `<b>$C = ${f3(tau2)}/${nt(Rq)} = ${f3(tau2 / Rq)}$ µF</b>`, gap: 'rctau', state: 'on' }),
  ];
  return { P, marks: 14, fig, steps, states: { on: 't > 0', zero: 't = 0⁺ · C holds its voltage' },
    text: `The switch has been open for a long time and closes at $t = 0$. The capacitor was charged the other way round earlier: $v_C(0^-) = ${V0}$ V with the polarity marked. $i_C$ flows through the ${R3} kΩ into its + plate. A comparator (not drawn, it takes no current) trips when $v_C$ reaches +${trip} V.`,
    parts: [['a', 2, `Find the current in the ${R2} kΩ and $v_a$ at $t = 0^-$.`], ['b', 3, 'For $t > 0$ find the resistance the capacitor sees, $\\tau$ and $v_C(\\infty)$.'], ['c', 4, `Find $v_C(t)$ and $i_C(t)$ for $t \\ge 0$. Find $v_a$ and the current in the ${R2} kΩ at $0^+$. What jumps at $t = 0$?`], ['d', 3, 'When does $v_C$ pass through zero? When does the comparator trip, and what is $i_C$ then?'], ['e', 2, `Everything else kept, what capacitance makes it trip at ${T2} ms?`]],
    trap: `The start is $${V0}$ V, not 0 and not $+${-V0}$ V. That sign runs through $i_C(0^+)$ and both times.` };
}

/* ---------- c2 · two capacitors in series ---------- */
function c2(fresh) {
  const fix = (q) => { q.Rt = par(q.R1, q.R2); q.Vt = (q.V * q.R2) / (q.R1 + q.R2); q.Rq = q.Rt + q.R3; q.Ce = par(q.C1, q.C2); q.tau = q.Rq * q.Ce; q.Q = q.Ce * (q.Vt - q.V1); q.v1f = q.V1 + q.Q / q.C1; q.v2f = q.Q / q.C2; return q; };
  let P = fix({ V: 30, R1: 6, R2: 12, R3: 5, C1: 4, C2: 12, V1: 2, lev: 3 });
  if (fresh) P = retry(() => { const [R1, R2] = pick([[3, 6], [6, 3], [4, 12], [12, 4], [5, 20], [6, 12], [10, 10], [12, 6], [10, 15], [4, 4]]), [C1, C2] = pick([[3, 6], [6, 3], [4, 12], [12, 4], [5, 20], [10, 15], [6, 12], [12, 6], [2, 3]]), q = fix({ V: pick([12, 15, 18, 20, 24, 27, 30, 36]), R1, R2, R3: pick([2, 3, 4, 5, 6, 8]), C1, C2, V1: R(1, 6), lev: R(1, 8) }); return clean(q.Vt, 0) && clean(q.Ce, 1) && clean(q.tau, 1) && clean(q.v1f, 2) && clean(q.v2f, 2) && q.Vt > q.V1 + 5 && q.lev > 0.3 * q.v2f && q.lev < 0.85 * q.v2f ? q : null; }, 20000);
  const { V, R1, R2, R3, C1, C2, V1, lev, Rt, Vt, Rq, Ce, tau, Q, v1f, v2f } = P, i0 = (Vt - V1) / Rq, va = Vt - Rt * i0, w0 = 0.5 * C1 * V1 * V1, wf = 0.5 * C1 * v1f ** 2 + 0.5 * C2 * v2f ** 2, tl = tau * Math.log(v2f / (v2f - lev));
  const fig = (st = 'given') => {
    let s = swFig({ V, R1, R2, R3, u: 'kΩ', closed: st !== 'given' }) + wire([[258, 38], [308, 38]]) + cap(308, 38, 90, C1 + ' µF') + cap(308, 90, 142, C2 + ' µF');
    for (const [y, n] of [[64, '1'], [116, '2']]) s += txt(288, y - 7, '+', { size: 11, c: CO }) + txt(280, y + 4, sb('v', n, st === 'end' ? ` = ${nn(n === '1' ? v1f : v2f)} V` : ''), { size: 12, c: CO, a: 'end' }) + txt(288, y + 14, '−', { size: 12, c: CO });
    if (st !== 'end') s += iarr(210, 56, 236, 56, '') + txt(223, 71, 'i', { size: 12, c: CO, it: true });
    return svg(s, 376, 158, 'A divider charging two capacitors in series through a switch');
  };
  const e = `e^{-t/${nt(tau)}}`;
  const steps = [
    ask('a', 'Ce', 'The two capacitors act as one of', Ce, 'µF', { miss: [[C1 + C2, 'comb', 'Capacitors in series combine like resistors in parallel.']], w: '$C_1C_2/(C_1 + C_2)$ in series.', line: `$C = \\dfrac{${C1} \\cdot ${C2}}{${C1 + C2}} = ${nt(Ce)}$ µF`, gap: 'comb' }),
    ask('a', 'v0', 'The voltage across the pair at $t = 0^+$:', V1, 'V', { miss: [[0, 'rc3', `$C_1$ holds its ${V1} V.`], [Vt, 'rc3', 'That is where it ends.']], w: `$${V1} + 0$: neither can jump.`, line: `$v(0^+) = ${V1} + 0 = ${V1}$ V`, gap: 'rc3' }),
    ask('a', 'Rq', 'The resistance the pair sees for $t > 0$:', Rq, 'kΩ', { miss: [[R3, 'rctau', 'Look back past a as well.'], [R1 + R2 + R3, 'rctau', 'Source off: the divider’s two resistors are in parallel.'], [Rt, 'rctau', `Add the ${R3} kΩ.`]], w: `$${R3} + ${R1} \\parallel ${R2}$.`, line: `$V_{Th} = ${nt(Vt)}$ V, $R = ${nt(Rt)} + ${R3} = ${nt(Rq)}$ kΩ`, gap: 'rctau', state: 'on' }),
    ask('a', 'tau', '$\\tau$ =', tau, 'ms', { miss: [[Rq * (C1 + C2), 'comb', 'Use the series value of C.'], [Rq * C1, 'comb', 'Both capacitors are in the loop.']], w: 'kΩ × µF = ms.', line: `$\\tau = ${nt(Rq)} \\times ${nt(Ce)} = ${nt(tau)}$ ms`, gap: 'rctau', state: 'on' }),
    ask('b', 'i0', '$i(0^+)$ =', i0, 'mA', { miss: [[Vt / Rq, 'rc3', `The pair already holds ${V1} V against the source.`], [(Vt + V1) / Rq, 'sign', `The ${V1} V works against the source.`]], w: `$(${nt(Vt)} - ${V1})/${nt(Rq)}$.`, line: `$i(t) = \\dfrac{${nt(Vt)} - ${V1}}{${nt(Rq)}}${e} = ${f3(i0)}${e}$ mA`, gap: 'rc3', state: 'on' }),
    ask('b', 'va', '$v_a(0^+)$ =', va, 'V', { miss: [[Vt, 'rjump', 'That is with no current drawn from a.']], w: '$V_{Th} - R_{Th}i$.', line: `$v_a(0^+) = ${nt(Vt)} - ${nt(Rt)}(${f3(i0)}) = ${f3(va)}$ V`, gap: 'rjump', state: 'on' }),
    ask('b', 'i2p', `Current in the ${R2} kΩ at $0^+$:`, va / R2, 'mA', { miss: [[Vt / R2, 'rjump', 'That was before the switch. It jumps.']], w: `$v_a/${R2}$.`, line: `${R2} kΩ: $${f3(Vt / R2)}$ mA before, $${f3(va / R2)}$ mA after`, gap: 'rjump', state: 'on' }),
    ask('c', 'Q', 'Total charge that flows onto each capacitor, in µC:', Q, 'µC', { miss: [[Ce * Vt, 'comb', `Only the change counts: from ${V1} V to ${nt(Vt)} V.`], [C1 * (Vt - V1), 'comb', 'Use the series value.']], w: 'mA × ms = µC: $i(0^+)\\tau$, or $C\\,\\Delta v$ for the pair.', line: `$q = ${nt(Ce)}(${nt(Vt)} - ${V1}) = ${nt(Q)}$ µC, the same on both`, gap: 'comb', state: 'on' }),
    ask('c', 'v1f', '$v_1(\\infty)$ =', v1f, 'V', { miss: [[Q / C1, 'comb', `Add the ${V1} V it started with.`], [(Vt * C2) / (C1 + C2), 'comb', 'That divider only holds if both start empty.']], w: `$${V1} + q/C_1$.`, line: `$v_1 = ${nt(v1f)} - ${nt(Q / C1)}${e}$ V, ending at ${nt(v1f)} V`, gap: 'comb', state: 'on' }),
    ask('c', 'v2f', '$v_2(\\infty)$ =', v2f, 'V', { miss: [[(Vt * C1) / (C1 + C2), 'comb', 'That divider only holds if both start empty.'], [Vt - Q / C1, 'comb', `$C_1$ also has its first ${V1} V.`]], w: `$q/C_2$. Check: the two add to ${nt(Vt)} V.`, line: `$v_2 = ${nt(v2f)}(1 - ${e})$ V, ending at ${nt(v2f)} V`, gap: 'comb', state: 'on', after: 'end' }),
    { part: 'c', k: 'mc', q: `Why don’t they simply split the ${nt(Vt)} V in the ratio $C_2 : C_1$?`, o: [`$C_1$ began with ${V1} V: only the change splits that way`, `The resistors keep part of the ${nt(Vt)} V`, 'The larger capacitor takes the larger share of the voltage'], w: 'The same charge gives $q/C$ on each, on top of what was there.', line: `Only the change of ${nt(Vt - V1)} V splits as $C_2 : C_1$`, gap: 'comb', state: 'end' },
    ask('d', 'tl', `$v_2$ reaches ${lev} V at`, tl, 'ms', { miss: [[tau * Math.log(v2f / lev), 'when', `What is left is ${nt(v2f)} − ${lev}.`]], w: `$${nt(v2f)}(1 - ${e}) = ${lev}$.`, line: `$t = ${nt(tau)}\\ln\\dfrac{${nt(v2f)}}{${nt(v2f - lev)}} = ${f3(tl)}$ ms`, gap: 'when', state: 'end' }),
    ask('d', 'w0', 'Energy stored at $t = 0$:', w0, 'µJ', { miss: [[2 * w0, 'energy', 'You left out the ½.'], [0.5 * Ce * V1 * V1, 'comb', `All of it is in $C_1$ alone: use ${C1} µF.`]], w: '$\\tfrac12C_1v_1^2$. µF × V² = µJ.', line: `$w(0) = \\tfrac12(${C1})(${V1})^2 = ${nt(w0)}$ µJ`, gap: 'energy', state: 'end' }),
    ask('d', 'wf', 'and at the end:', wf, 'µJ', { miss: [[0.5 * Ce * Vt * Vt, 'comb', 'The series value misses what was there from the start. Add the two capacitors.'], [2 * wf, 'energy', 'You left out the ½.']], w: 'Each capacitor on its own.', line: `<b>$w(\\infty) = \\tfrac12(${C1})(${nt(v1f)})^2 + \\tfrac12(${C2})(${nt(v2f)})^2 = ${f3(wf)}$ µJ</b>`, gap: 'energy', state: 'end' }),
  ];
  return { P, marks: 14, fig, steps, states: { on: 't > 0', end: 't → ∞' },
    text: `The switch has been open for a long time and closes at $t = 0$. Before that $C_1 = ${C1}$ µF was charged on its own to $v_1(0^-) = ${V1}$ V, and $C_2 = ${C2}$ µF is empty. $i$ flows through the ${R3} kΩ into the top plate of $C_1$.`,
    parts: [['a', 4, 'Find the capacitance of the pair, its voltage at $t = 0^+$, the resistance it sees and the time constant.'], ['b', 3, `Find $i(t)$ for $t \\ge 0$, and $v_a$ and the current in the ${R2} kΩ at $0^+$.`], ['c', 4, 'How much charge flows? Find $v_1(t)$ and $v_2(t)$ and their final values. Why are they not a plain capacitive divider?'], ['d', 3, `When does $v_2$ reach ${lev} V? Find the energy stored at $t = 0$ and as $t \\to \\infty$.`]],
    trap: 'Series capacitors get the same charge, not the same voltage. What was there before stays and is added on.' };
}

/* ---------- c3 · an op-amp integrator, switched, running into a rail ---------- */
function c3(fresh) {
  const fix = (q) => { q.tau = q.R * q.C; q.s1 = -q.Va / q.tau; q.s2 = q.Vb / q.tau; q.v1 = q.V0 + q.s1 * q.t1; return q; };
  let P = fix({ Va: 2, Vb: 3, R: 10, C: 0.5, V0: 4, t1: 20, rail: 12, dt: 5 });
  if (fresh) P = retry(() => { const q = fix({ Va: R(1, 5), Vb: R(1, 6), R: pick([5, 10, 20, 25, 40, 50, 100]), C: pick([0.1, 0.2, 0.25, 0.5, 1, 2]), V0: R(1, 6), t1: 5 * R(2, 12), rail: pick([10, 12, 15]), dt: 5 * R(1, 8) }); return q.Va !== q.Vb && clean(q.tau, 1) && q.tau >= 2 && q.Va / q.R >= 0.05 && clean(q.s1, 2) && clean(q.s2, 2) && clean(q.v1, 1) && q.v1 < -2 && q.v1 > -0.9 * q.rail && q.dt < 0.8 * (-q.v1 / q.s2) && -q.s1 >= 0.05 && q.s2 >= 0.05 && q.t1 - q.V0 / -q.s1 > 2 && (q.Va * q.t1) / (q.V0 + q.rail) / q.R >= 0.05 ? q : null; }, 40000);
  const { Va, Vb, R: Rr, C, V0, t1, rail, dt, tau, s1, s2, v1 } = P, tz = V0 / -s1, v2 = v1 + s2 * dt, tz2 = t1 - v1 / s2, tr = t1 + (rail - v1) / s2, tm = (V0 + rail) / -s1, tau2 = (Va * t1) / (V0 + rail);
  const fig = (st = 'given') => {
    if (st === 'plot') {
      const X = (t) => 44 + (t / (tr * 1.15)) * 300, Y = (v) => 82 - (v / (rail * 1.15)) * 62;
      return svg(line(44, 14, 44, 150) + line(44, 82, 350, 82) + line(44, Y(rail), 350, Y(rail), { c: '#9A9A9A', dash: '4 3' }) + line(44, Y(-rail), 350, Y(-rail), { c: '#9A9A9A', dash: '4 3' }) + txt(39, Y(rail) + 4, '+' + rail, { a: 'end', size: 11, c: '#777' }) + txt(39, Y(-rail) + 4, '−' + rail, { a: 'end', size: 11, c: '#777' })
        + wire([[X(0), Y(V0)], [X(t1), Y(v1)], [X(tr), Y(rail)], [X(tr * 1.12), Y(rail)]], { c: CO, w: 2.6 }) + line(X(t1), 77, X(t1), 87) + txt(X(t1), 72, nn(t1) + ' ms', { size: 11, c: '#777' }) + txt(50, 14, sb('v', 'o', ' (V)'), { a: 'start', size: 12, it: true }) + txt(350, 97, 't', { a: 'end', size: 12, it: true, c: '#777' }), 360, 160, 'The output against time');
    }
    const up = st !== 'down', thr = (y) => `<circle cx="72" cy="${y}" r="2.6" fill="#fff" stroke="${ink}" stroke-width="1.3"/>`;
    let s = term(46, 46, Va + ' V', { a: 'end', dx: -7 }) + term(46, 110, '−' + Vb + ' V', { a: 'end', dx: -7 }) + wire([[49, 46], [69, 46]]) + wire([[49, 110], [69, 110]]) + thr(46) + thr(110);
    s += line(96, 78, 74, up ? 48 : 108, { w: 2.4, c: up ? ink : CO }) + node(96, 78) + txt(46, 136, `moves down at ${nn(t1)} ms`, { size: 11, c: '#777', a: 'start' }) + res(96, 78, 172, 78, Rr + ' kΩ');
    s += wire([[172, 78], [206, 78]]) + opamp(206, 90) + wire([[206, 102], [194, 102], [194, 114]]) + gnd(194, 114) + node(184, 78) + wire([[184, 78], [184, 36], [226, 36]]) + line(226, 23, 226, 49, { c: CO, w: 2.6 }) + line(234, 23, 234, 49, { c: CO, w: 2.6 }) + wire([[234, 36], [282, 36], [282, 90], [252, 90]]) + node(282, 90) + wire([[282, 90], [313, 90]]);
    s += txt(230, 14, nn(C) + ' µF', { size: 12 }) + txt(217, 52, '−', { size: 13, c: CO }) + txt(243, 52, '+', { size: 12, c: CO }) + (up ? txt(290, 56, nn(V0) + ' V at t = 0', { size: 11, c: CO, a: 'start' }) : '') + term(316, 90, sb('v', 'o'), { dx: 9 });
    return svg(s, 368, 146, 'An op-amp integrator whose input is switched between two voltages');
  };
  const steps = [
    ask('a', 'i', `Current through the ${Rr} kΩ for $0 \\le t < ${t1}$ ms:`, Va / Rr, 'mA', { miss: [[(Va - V0) / Rr, 'vn', 'The − input sits at 0 V, whatever the capacitor holds.']], w: '$v_n = v_p = 0$.', line: `$i = ${Va}/${Rr} = ${nt(Va / Rr)}$ mA, all of it into C`, gap: 'vn' }),
    ask('a', 'v0', '$v_o(0)$ =', V0, 'V', { miss: [[-V0, 'opsign', 'The + plate is on the output side, and the other plate is at 0 V.'], [0, 'integ', 'The capacitor already holds a voltage.']], w: 'The output sits one capacitor voltage above 0 V.', line: `$v_o(0) = 0 + ${V0} = ${V0}$ V`, gap: 'integ' }),
    ask('a', 's1', 'How fast does $v_o$ change? (V per ms, with its sign)', s1, 'V/ms', { miss: [[-s1, 'opsign', 'The current flows towards the output, so the output goes down.'], [-Va * tau, 'integ', 'Divide by RC.'], [s1 * 1000, 'prefix', 'kΩ × µF = ms: this is per second.'], [s1 / 1000, 'prefix', 'kΩ × µF = ms.']], w: `$-v_{in}/RC$, with $RC = ${nt(tau)}$ ms.`, line: `$\\dfrac{dv_o}{dt} = -\\dfrac{${Va}}{${nt(tau)}\\text{ ms}} = ${nt(s1)}$ V/ms`, gap: 'integ' }),
    ask('b', 'v1', `$v_o$ at $t = ${t1}$ ms:`, v1, 'V', { miss: [[s1 * t1, 'integ', `It starts from ${V0} V.`], [V0 - s1 * t1, 'opsign', 'It goes down.']], w: `$${V0} + (${nt(s1)})(${t1})$.`, line: `$v_o(${t1}) = ${V0} - ${nt(-s1)}(${t1}) = ${nt(v1)}$ V`, gap: 'integ' }),
    ask('b', 'tz', 'When does it first pass through zero?', tz, 'ms', { w: `$${V0}/${nt(-s1)}$.`, line: `$v_o = 0$ at $t = ${V0}/${nt(-s1)} = ${f3(tz)}$ ms`, gap: 'integ' }),
    ask('b', 'q', `Charge that has gone through the resistor by ${t1} ms:`, (Va / Rr) * t1, 'µC', { miss: [[(Va / Rr) * t1 / 1000, 'prefix', 'mA × ms = µC.']], w: `mA × ms = µC. Over C it is the change in $v_o$: ${f3(V0 - v1)} V.`, line: `$q = ${nt(Va / Rr)}(${t1}) = ${nt((Va / Rr) * t1)}$ µC, and $q/C = ${nt(V0 - v1)}$ V, the change in $v_o$`, gap: 'integ' }),
    ask('c', 's2', `After ${t1} ms the input is −${Vb} V. Now $v_o$ changes at`, s2, 'V/ms', { miss: [[-s2, 'opsign', 'Minus times minus: the output climbs.'], [s2 + s1, 'integ', 'Only the new input counts now.']], w: `$-(-${Vb})/${nt(tau)}$.`, line: `$\\dfrac{dv_o}{dt} = +\\dfrac{${Vb}}{${nt(tau)}} = ${nt(s2)}$ V/ms`, gap: 'opsign', state: 'down' }),
    ask('c', 'v2', `$v_o$ at $t = ${t1 + dt}$ ms:`, v2, 'V', { miss: [[s2 * dt, 'integ', `It starts from the $${nt(v1)}$ V it had: $v_C$ cannot jump.`], [v1 + s2 * (t1 + dt), 'integ', `Only ${dt} ms have passed since the switch.`], [V0 + s2 * dt, 'integ', `It starts from $${nt(v1)}$ V.`]], w: `$${nt(v1)} + ${nt(s2)}(${dt})$: the capacitor carries the old value across.`, line: `$v_o(${t1 + dt}) = ${nt(v1)} + ${nt(s2)}(${dt}) = ${nt(v2)}$ V`, gap: 'integ', state: 'down' }),
    ask('c', 'tz2', 'When does it pass zero again? (from $t = 0$)', tz2, 'ms', { miss: [[-v1 / s2, 'integ', `Add the ${t1} ms already gone.`]], w: `$${t1} + ${nt(-v1)}/${nt(s2)}$.`, line: `$t = ${t1} + ${nt(-v1)}/${nt(s2)} = ${f3(tz2)}$ ms`, gap: 'integ', state: 'down' }),
    ask('d', 'tr', 'When does the output saturate?', tr, 'ms', { miss: [[tr - t1, 'integ', `Add the ${t1} ms.`], [t1 + rail / s2, 'integ', `It climbs from $${nt(v1)}$ V, not from 0.`]], w: `From $${nt(v1)}$ V up to +${rail} V.`, line: `$t = ${t1} + \\dfrac{${rail} + ${nt(-v1)}}{${nt(s2)}} = ${f3(tr)}$ ms`, gap: 'rail', state: 'down', after: 'plot' }),
    ask('d', 'vs', '$v_o$ long after that:', rail, 'V', { miss: [[-rail, 'rail', 'It was climbing.']], w: 'It stays on the rail as long as the input stays negative.', line: `Then $v_o = +${rail}$ V`, gap: 'rail', state: 'plot' }),
    ask('e', 'tm', `If the switch had stayed at ${Va} V, the output would have saturated at`, tm, 'ms', { miss: [[rail / -s1, 'integ', `It starts at +${V0} V, so it has further to go.`], [(rail - V0) / -s1, 'rail', `It goes down: from +${V0} V to −${rail} V.`]], w: `From +${V0} V down to −${rail} V.`, line: `$t = (${V0} + ${rail})/${nt(-s1)} = ${f3(tm)}$ ms`, gap: 'rail' }),
    ask('e', 'rc2', `The smallest $RC$ for which it just reaches the rail at ${t1} ms:`, tau2, 'ms', { miss: [[(Va * t1) / rail, 'integ', `The total fall is ${V0 + rail} V.`]], w: `$${Va} \\cdot ${t1}/RC = ${V0 + rail}$.`, line: `$RC = ${Va}(${t1})/${V0 + rail} = ${f3(tau2)}$ ms`, gap: 'integ' }),
    ask('e', 'c2', `so with ${Rr} kΩ, C =`, tau2 / Rr, 'µF', { miss: [[tau2 * Rr, 'rctau', '$C = \\tau/R$.']], w: 'ms ÷ kΩ = µF.', line: `<b>$C = ${f3(tau2)}/${Rr} = ${f3(tau2 / Rr)}$ µF</b>`, gap: 'rctau' }),
  ];
  return { P, marks: 14, fig, steps, states: { down: `t > ${t1} ms`, plot: 'The whole output' },
    text: `The op amp is ideal, with rails of ±${rail} V. At $t = 0$ the capacitor holds ${V0} V, with its + plate on the output side, and the input is ${Va} V. At $t = ${t1}$ ms the switch moves the input to −${Vb} V, where it stays.`,
    parts: [['a', 3, `Find the current through the ${Rr} kΩ, $v_o(0)$ and the rate at which $v_o$ changes.`], ['b', 3, `Find $v_o$ at ${t1} ms and when it passes through zero. Check with the charge that has flowed.`], ['c', 3, `For $t > ${t1}$ ms find the new rate, $v_o$ at ${t1 + dt} ms and when it passes through zero again.`], ['d', 2, 'When does the output saturate, and what is $v_o$ after that?'], ['e', 3, `If the switch had not moved, when would the output have saturated? What is the smallest C that keeps the output linear up to ${t1} ms?`]],
    trap: 'At the switch the slope jumps, the output does not: the capacitor carries its voltage across.' };
}

/* ---------- l1 · two inductors in parallel ---------- */
function l1(fresh) {
  const fix = (q) => { q.Vt = (q.V * q.R2) / (q.R1 + q.R2); q.Rt = par(q.R1, q.R2); q.Rq = q.Rt + q.R3; q.Le = par(q.L1, q.L2); q.tau = q.Le / q.Rq; q.If = q.Vt / q.Rq; return q; };
  let P = fix({ V: 60, R1: 10, R2: 15, R3: 10, L1: 40, L2: 60, lev: 2 });
  if (fresh) P = retry(() => { const [R1, R2] = pick([[10, 15], [15, 10], [6, 12], [12, 6], [20, 5], [5, 20], [20, 20], [12, 4], [4, 12], [30, 20], [10, 10], [30, 60]]), [L1, L2] = pick([[40, 60], [60, 40], [30, 60], [60, 30], [20, 80], [80, 20], [20, 30], [45, 90], [90, 45], [100, 150], [120, 60], [60, 180]]), q = fix({ V: pick([12, 20, 24, 30, 36, 40, 48, 50, 60, 72, 90]), R1, R2, R3: pick([2, 4, 5, 6, 8, 10, 12, 14]), L1, L2, lev: R(2, 16) / 4 }); return clean(q.Vt, 0) && clean(q.If, 2) && q.If >= 0.8 && clean(q.tau, 2) && q.tau >= 0.5 && q.tau <= 12 && q.lev > 0.35 * q.If && q.lev < 0.92 * q.If ? q : null; }, 20000);
  const { V, R1, R2, R3, L1, L2, lev, Vt, Rt, Rq, Le, tau, If } = P, i1 = (If * L2) / (L1 + L2), i2 = (If * L1) / (L1 + L2), ta = tau * Math.log(If / (If - lev)), vaf = Vt - Rt * If, W = 0.5 * Le * If * If;
  const fig = (st = 'given') => {
    let s = swFig({ V, R1, R2, R3, u: 'Ω', closed: st !== 'given' }) + wire([[258, 38], [350, 38]]) + wire([[308, 142], [350, 142]]) + ind(276, 38, 276, 142, '', { side: -1 }) + ind(350, 38, 350, 142, '', { side: -1 }) + node(276, 38) + node(276, 142);
    s += txt(262, 124, L1 + ' mH', { size: 12, a: 'end' }) + txt(337, 124, L2 + ' mH', { size: 12, a: 'end' });
    s += [[276, '1', i1], [350, '2', i2]].map(([x, n, v]) => arr(x - 21, 54, x - 21, 78, { c: CO, w: 1.6 }) + txt(x - 28, 72, sb('i', n), { a: 'end', size: 12, c: CO, it: true }) + (st === 'end' ? txt(x, 158, nn(+v.toPrecision(3)) + ' A', { size: 12, c: CO }) : '')).join('');
    return svg(s, 380, 164, 'A divider switched onto two inductors in parallel');
  };
  const e = `e^{-t/${nt(tau)}}`;
  const steps = [
    ask('a', 'i20', `Current in the ${R2} Ω at $t = 0^-$:`, V / (R1 + R2), 'A', { miss: [[V / R2, 'kcl', `The ${R1} Ω is in series.`]], w: 'One loop: the switch is open.', line: `$${V}/(${R1} + ${R2}) = ${f3(V / (R1 + R2))}$ A`, gap: 'kcl' }),
    ask('a', 'Vt', 'Seen from a, $V_{Th}$ =', Vt, 'V', { miss: [[V - Vt, 'thev', `That is across the ${R1} Ω.`], [V, 'thev', 'The divider.']], w: 'The divider, open.', line: `$V_{Th} = ${V}\\cdot\\dfrac{${R2}}{${R1 + R2}} = ${nt(Vt)}$ V`, gap: 'thev' }),
    ask('a', 'Rt', 'and $R_{Th}$ =', Rt, 'Ω', { miss: [[R1 + R2, 'thev', 'Source off: side by side.'], [Rt + R3, 'thev', `Seen from a, before the ${R3} Ω.`]], w: `$${R1} \\parallel ${R2}$.`, line: `$R_{Th} = ${nt(Rt)}$ Ω`, gap: 'thev' }),
    ask('b', 'Le', 'The two inductors act as one of', Le, 'mH', { miss: [[L1 + L2, 'comb', 'Side by side, inductors combine like parallel resistors.']], w: '$L_1L_2/(L_1 + L_2)$ in parallel.', line: `$L = \\dfrac{${L1} \\cdot ${L2}}{${L1 + L2}} = ${nt(Le)}$ mH`, gap: 'comb', state: 'on' }),
    ask('b', 'tau', '$\\tau$ =', tau, 'ms', { miss: [[Le * Rq, 'tau', 'That is $L \\times R$. It is $L/R$.'], [(L1 + L2) / Rq, 'comb', 'Use the parallel value of L.'], [Le / R3, 'rth', 'Add the $R_{Th}$ of the divider.'], [Le / (R1 + R2 + R3), 'rth', `The divider counts as $${R1} \\parallel ${R2}$.`]], w: `mH ÷ Ω = ms, with $R = ${nt(Rt)} + ${R3}$.`, line: `$\\tau = ${nt(Le)}/${nt(Rq)} = ${nt(tau)}$ ms`, gap: 'tau', state: 'on' }),
    ask('b', 'If', `$i(\\infty)$, the current through the ${R3} Ω:`, If, 'A', { miss: [[V / (R1 + R3), 'dc', `The ${R2} Ω still takes some: use the Thévenin circuit.`], [Vt / R3, 'load', 'Add $R_{Th}$.']], w: 'At dc both inductors are wires.', line: `$i(t) = ${nt(If)}(1 - ${e})$ A (t in ms)`, gap: 'form', state: 'on' }),
    ask('c', 'v0', 'Voltage across the inductors at $0^+$:', Vt, 'V', { miss: [[0, 'jump', 'That is long after. At $0^+$ no current flows, so the resistors drop nothing.'], [V, 'jump', `With no current through the switch, a sits at ${nt(Vt)} V.`]], w: 'No current yet, so no drop: all of $V_{Th}$.', line: `$v(t) = ${nt(Vt)}${e}$ V`, gap: 'jump', state: 'on' }),
    { part: 'c', k: 'crv', q: 'Sketch the total current $i(t)$: drag its start, its end, and τ.', curve: { T: 5 * tau, lo: 0, hi: If * 1.2, x0: 0, xf: If, tau, u: 'A', lab: 'i (A)', gaps: { x0: 'cont', xf: 'form', tau: 'tau' } }, w: 'From 0, 63% of the way at τ.', gap: 'form', state: 'on' },
    ask('c', 'i1', `$i_1(\\infty)$, in the ${L1} mH:`, i1, 'A', { miss: [[i2, 'comb', 'The other way round: same voltage, so the smaller L builds current faster.'], [If / 2, 'comb', 'Only equal inductors share equally.']], w: 'Both have the same $v$, and $i = \\frac1L\\int v\\,dt$: the split is the inverse of L.', line: `$i_1 = ${nt(If)}\\cdot\\dfrac{${L2}}{${L1 + L2}}(1 - ${e}) \\to ${f3(i1)}$ A`, gap: 'comb', state: 'on' }),
    ask('c', 'i2', `$i_2(\\infty)$, in the ${L2} mH:`, i2, 'A', { miss: [[i1, 'comb', 'That is $i_1$.']], w: 'The rest.', line: `$i_2 \\to ${f3(i2)}$ A: the smaller inductor ends with more`, gap: 'comb', state: 'on', after: 'end' }),
    ask('d', 'ta', `$i$ reaches ${nt(lev)} A at`, ta, 'ms', { miss: [[tau * Math.log(If / lev), 'when', `What is left is ${nt(If)} − ${nt(lev)}.`]], w: `$${e} = 1 - ${nt(lev)}/${nt(If)}$.`, line: `$t = ${nt(tau)}\\ln\\dfrac{${nt(If)}}{${nt(If - lev)}} = ${f3(ta)}$ ms`, gap: 'when', state: 'end' }),
    ask('d', 'i2f', `Current in the ${R2} Ω as $t \\to \\infty$:`, vaf / R2, 'A', { miss: [[V / (R1 + R2), 'dc', 'That was before the switch closed.'], [0, 'dc', `The ${R3} Ω is still between a and the shorted inductors.`]], w: `$v_a = ${nt(Vt)} - ${nt(Rt)}(${nt(If)}) = ${f3(vaf)}$ V.`, line: `$v_a = ${f3(vaf)}$ V, so ${f3(vaf / R2)} A`, gap: 'dc', state: 'end' }),
    ask('e', 'W', 'Total energy stored as $t \\to \\infty$:', W, 'mJ', { miss: [[2 * W, 'energy', 'You left out the ½.'], [0.5 * (L1 + L2) * If * If, 'comb', 'Use the parallel value of L.']], w: 'mH × A² = mJ. Adding the two inductors gives the same.', line: `<b>$w = \\tfrac12(${nt(Le)})(${nt(If)})^2 = ${f3(W)}$ mJ</b>, the same as $\\tfrac12L_1i_1^2 + \\tfrac12L_2i_2^2$`, gap: 'energy', state: 'end' }),
  ];
  return { P, marks: 13, fig, steps, states: { on: 't > 0', end: 't → ∞ · both are wires' },
    text: `The switch has been open for a long time and closes at $t = 0$; neither inductor carries current before that. $i_1$ flows down through the ${L1} mH, $i_2$ down through the ${L2} mH, and $i = i_1 + i_2$.`,
    parts: [['a', 3, `Find the current in the ${R2} Ω at $t = 0^-$, and the Thévenin equivalent seen from node $a$ (source, ${R1} Ω and ${R2} Ω).`], ['b', 3, 'Find the equivalent inductance, the time constant and $i(t)$ for $t \\ge 0$.'], ['c', 4, 'Find the voltage across the inductors, and $i_1$ and $i_2$ as $t \\to \\infty$. Which inductor ends with more current?'], ['d', 2, `When does $i$ reach ${nt(lev)} A? What is the current in the ${R2} Ω as $t \\to \\infty$?`], ['e', 1, 'Find the total energy stored as $t \\to \\infty$.']],
    trap: 'Parallel inductors combine like parallel resistors, and the smaller one takes the larger current.' };
}

/* ---------- l2 · pulling in a relay, and doing it faster ---------- */
function l2(fresh) {
  const fix = (q) => { q.Vt = (q.V * q.Rb) / (q.R1 + q.Rb); q.Rt = par(q.R1, q.Rb); q.Rq = q.Rt + q.Rw; q.tau = q.L / q.Rq; q.If = (1000 * q.Vt) / q.Rq; q.Rx = (1000 * q.V) / q.If - q.Rw; return q; };
  let P = fix({ V: 36, R1: 120, Rb: 360, Rw: 60, L: 525, ip: 135 });
  if (fresh) P = retry(() => { const [R1, Rb] = pick([[120, 360], [100, 400], [60, 120], [120, 60], [60, 180], [40, 120], [80, 240], [100, 100], [150, 300], [50, 200]]), q = fix({ V: pick([12, 15, 18, 20, 24, 30, 36, 40, 45, 48]), R1, Rb, Rw: pick([20, 30, 40, 50, 60, 70, 80, 100]), L: pick([200, 240, 300, 400, 450, 480, 500, 525, 600, 750, 800, 900]), ip: 5 * R(6, 50) }); return clean(q.Vt, 1) && clean(q.If, 0) && q.If >= 50 && q.If <= 400 && clean(q.tau, 2) && q.tau >= 1.5 && q.tau <= 9 && q.ip > 0.5 * q.If && q.ip < 0.92 * q.If && q.Rx > 1.25 * q.Rt && clean(q.Rx, 0) ? q : null; }, 40000);
  const { V, R1, Rb, Rw, L, ip, Vt, Rt, Rq, tau, If, Rx } = P, i0 = (1000 * V) / (R1 + Rb), vaf = Vt - (Rt * If) / 1000, tp = tau * Math.log(If / (If - ip)), tau2 = L / (Rx + Rw), tp2 = tau2 * Math.log(If / (If - ip));
  const fig = (st = 'given') => {
    const T = 38, B = 142, fast = st === 'fast', on = st !== 'given';
    let s = bat(52, T, B, V + ' V') + sw(52, T, 108, T, on, on ? 'closed' : 't = 0', { hot: on }) + res(108, T, 184, T, fast ? sb('R', 'x') : R1 + ' Ω') + wire([[184, T], [296, T], [296, 42]]) + wire([[52, B], [296, B]]) + txt(188, T - 10, 'a', { size: 13, it: true });
    if (!fast) s += res(188, T, 188, B, Rb + ' Ω', { side: -1 }) + node(188, T) + node(188, B);
    s += `<rect x="238" y="28" width="132" height="124" fill="none" stroke="#9A9A9A" stroke-width="1.2" stroke-dasharray="4 4"/>` + txt(304, 20, 'relay coil', { size: 11, c: '#777' }) + ind(296, 42, 296, 92, '', { side: -1, e: st === 'end' ? 0.8 : 0 }) + txt(312, 72, L + ' mH', { size: 12, a: 'start' }) + res(296, 92, 296, B, Rw + ' Ω') + arr(268, 54, 268, 80, { c: CO, w: 1.6 }) + txt(262, 72, IL, { size: 12, c: CO, it: true, a: 'end' });
    return svg(s, 380, 160, 'A relay coil switched on through a resistor, with another resistor beside it');
  };
  const e = `e^{-t/${nt(tau)}}`;
  const steps = [
    ask('a', 'i0', `Current in the ${R1} Ω at $0^+$:`, i0, 'mA', { miss: [[(1000 * V) / R1, 'cont', `It goes on through the ${Rb} Ω: both are in the loop.`], [0, 'rjump', 'Only the coil is stuck at 0.'], [i0 / 1000, 'prefix', 'In mA.']], w: 'The coil is an open circuit at $0^+$: one loop.', line: `$i_L(0^+) = 0$, so $${V}/${R1 + Rb} = ${f3(i0)}$ mA in both resistors`, gap: 'cont', state: 'on' }),
    ask('a', 'va', '$v_a(0^+)$ =', Vt, 'V', { miss: [[V, 'jump', `The ${R1} Ω drops some.`]], w: 'The divider.', line: `$v_a(0^+) = ${nt(Vt)}$ V`, gap: 'jump', state: 'on' }),
    ask('a', 'vL', 'Voltage across the inductance alone at $0^+$:', Vt, 'V', { miss: [[V, 'jump', `Node a is at ${nt(Vt)} V.`], [0, 'jump', 'No current is not the same as no voltage.'], [Vt - (Rw * i0) / 1000, 'cont', 'No current in the winding yet, so no drop on it.']], w: `No current in the ${Rw} Ω, so no drop on it.`, line: `$v_L(0^+) = v_a = ${nt(Vt)}$ V`, gap: 'jump', state: 'on' }),
    ask('b', 'Rq', 'Resistance the inductance sees:', Rq, 'Ω', { miss: [[Rw, 'rth', 'Look back past a too.'], [Rt, 'rth', 'Add the winding.'], [R1 + Rb + Rw, 'rth', 'Source off: the two are in parallel.'], [R1 + Rw, 'rth', `The ${Rb} Ω counts too.`]], w: 'Source off.', line: `$R = ${Rw} + ${R1} \\parallel ${Rb} = ${nt(Rq)}$ Ω`, gap: 'rth', state: 'on' }),
    ask('b', 'tau', '$\\tau$ =', tau, 'ms', { miss: [[L / Rw, 'rth', 'Not the winding alone.'], [(1000 * Rq) / L, 'tau', 'That is $R/L$.']], w: 'mH ÷ Ω = ms.', line: `$\\tau = ${L}/${nt(Rq)} = ${nt(tau)}$ ms`, gap: 'tau', state: 'on' }),
    ask('b', 'If', '$i_L(\\infty)$ =', If, 'mA', { miss: [[(1000 * V) / (R1 + Rw), 'dc', `The ${Rb} Ω still takes some.`], [(1000 * Vt) / Rw, 'load', 'Add $R_{Th}$.']], w: '$V_{Th}/R$ with L a wire.', line: `$i_L(t) = ${nt(If)}(1 - ${e})$ mA (t in ms)`, gap: 'form', state: 'on' }),
    ask('c', 'vLt', '$v_L$ at $t = \\tau$:', Vt * Math.exp(-1), 'V', { miss: [[Vt * (1 - Math.exp(-1)), 'form', '$v_L$ falls: 37% is left after one τ.']], w: `$v_L = ${nt(Vt)}${e}$.`, line: `$v_L(t) = ${nt(Vt)}${e}$ V, ${f3(Vt * Math.exp(-1))} V at τ`, gap: 'form', state: 'on' }),
    ask('c', 'vaf', '$v_a(\\infty)$ =', vaf, 'V', { miss: [[0, 'dc', 'L is a wire, but the winding is still there.'], [Vt, 'dc', 'That was with no coil current.']], w: `${nt(If)} mA in the ${Rw} Ω winding.`, line: `$v_a(\\infty) = ${Rw} \\times ${nt(If / 1000)} = ${f3(vaf)}$ V`, gap: 'dc', state: 'end' }),
    ask('c', 'ibf', `Current in the ${Rb} Ω as $t \\to \\infty$:`, (1000 * vaf) / Rb, 'mA', { miss: [[i0, 'dc', 'That was at $0^+$.']], w: '$v_a/R$.', line: `$${f3(vaf)}/${Rb} = ${f3((1000 * vaf) / Rb)}$ mA`, gap: 'dc', state: 'end' }),
    ask('d', 'tp', 'The relay pulls in at', tp, 'ms', { miss: [[tau * Math.log(If / ip), 'when', `What is left is ${nt(If)} − ${ip}.`]], w: `$${nt(If)}(1 - ${e}) = ${ip}$.`, line: `$t = ${nt(tau)}\\ln\\dfrac{${nt(If)}}{${nt(If - ip)}} = ${f3(tp)}$ ms`, gap: 'when', state: 'end' }),
    ask('e', 'Rx', '$R_x$ =', Rx, 'Ω', { miss: [[Rx + Rw, 'rth', 'Take off the winding.'], [Rt, 'rth', `The source is now the full ${V} V.`]], w: `$${V}/(R_x + ${Rw}) = ${nt(If)}$ mA.`, line: `$R_x = ${V}/${nt(If / 1000)} - ${Rw} = ${nt(Rx)}$ Ω`, gap: 'rth', state: 'fast' }),
    ask('e', 'tau2', 'The new $\\tau$ =', tau2, 'ms', { miss: [[L / Rx, 'rth', 'Add the winding.'], [tau, 'tau', 'The resistance has changed.']], w: `$${L}/${nt(Rx + Rw)}$.`, line: `$\\tau' = ${L}/${nt(Rx + Rw)} = ${f3(tau2)}$ ms`, gap: 'tau', state: 'fast' }),
    ask('e', 'tp2', 'The new pull-in time:', tp2, 'ms', { miss: [[tp, 'when', 'τ is shorter now.']], w: 'Same fraction, so the same logarithm.', line: `<b>$t' = ${f3(tau2)}\\ln\\dfrac{${nt(If)}}{${nt(If - ip)}} = ${f3(tp2)}$ ms, faster than ${f3(tp)} ms</b>`, gap: 'when', state: 'fast' }),
  ];
  return { P, marks: 13, fig, steps, states: { on: 't > 0', end: 't → ∞ · L is a wire', fast: 'The faster circuit' },
    text: `The relay coil is an inductance of ${L} mH in series with its winding resistance of ${Rw} Ω. The switch has been open for a long time and closes at $t = 0$. The relay pulls in when the coil current $i_L$ reaches ${ip} mA.`,
    parts: [['a', 3, `At $t = 0^+$ find the current in the ${R1} Ω, $v_a$ and the voltage across the inductance.`], ['b', 3, 'Find the resistance the inductance sees, the time constant and $i_L(t)$.'], ['c', 3, `Find $v_L(t)$, and $v_a$ and the current in the ${Rb} Ω as $t \\to \\infty$.`], ['d', 1, 'When does the relay pull in?'], ['e', 3, `To pull in faster, the ${Rb} Ω is removed and the ${R1} Ω is replaced by $R_x$, chosen so the final coil current is the same. Find $R_x$, the new time constant and the new pull-in time.`]],
    trap: `At $0^+$ the coil has no current but it does have a voltage: ${nt(Vt)} V, what the divider gives, not ${V} V.` };
}

const LAB = { key: 'e100xb', title: 'Exam problems', plates: [], prefix: true, exams: [
  { id: 'c1', src: 'Ch 7', title: 'An RC timer with a reversed charge', make: c1 },
  { id: 'c2', src: 'Ch 7', title: 'Two capacitors in series', make: c2 },
  { id: 'c3', src: 'Ch 7', title: 'An integrator that runs into a rail', make: c3 },
  { id: 'l1', src: 'Ch 7', title: 'Two inductors in parallel', make: l1 },
  { id: 'l2', src: 'Ch 7', title: 'Pulling in a relay, faster', make: l2 },
] };

/* ---- Gaps (kcl, thev, load, vn, opsign, rail are in exam100a.js; dc, cont, jump, rth, tau, form, energy, sign, prefix in rl.js) ---- */
LAB.gaps = {
  integ: { name: 'The integrator: slope and start',
    why: 'A constant input gives a straight line: $v_o(t) = v_o(0) - \\dfrac{v_{in}}{RC}t$. Three things: where it starts, the slope, how long. When the input changes, the slope changes and the output carries on from where it is.',
    alt: 'The current $v_{in}/R$ pours into C at a steady rate, like water into a straight glass: the level moves evenly. kΩ × µF = ms.',
    drill: () => { const v = R(1, 4), RC = pick([5, 10, 20]), v0 = pick([-3, -2, 2, 3, 5]), t = RC * pick([1, 2, 3]); return { q: `$RC = ${RC}$ ms, input ${v} V, $v_o(0) = ${v0}$ V. $v_o$ after ${t} ms:`, num: { v: v0 - (v * t) / RC, u: 'V', miss: [[(-v * t) / RC, 'integ', 'Add where it started.'], [v0 + (v * t) / RC, 'opsign', 'Inverting: it goes down.']] }, w: `$${v0} - ${v}(${t}/${RC})$.`, gap: 'integ' }; } },
  rctau: { name: 'τ = RC with the R that C sees',
    why: 'Switch the sources off, stand at the capacitor and look back. That whole resistance goes into $\\tau = RC$. kΩ × µF = ms.',
    alt: 'Through a divider, C sees its two resistors in parallel, plus whatever is in series after them.',
    drill: () => { const [R1, R2] = pick([[3, 6], [4, 12], [10, 10], [5, 20]]), R3 = pick([2, 4, 5]), C = pick([1, 2, 5]); return { q: `A divider of ${R1} kΩ and ${R2} kΩ feeds C = ${C} µF through ${R3} kΩ. $\\tau$ =`, num: { v: (par(R1, R2) + R3) * C, u: 'ms', miss: [[R3 * C, 'rctau', 'Look back past the divider too.'], [(R1 + R2 + R3) * C, 'rctau', 'The divider’s two are in parallel.']] }, w: `$(${nt(par(R1, R2))} + ${R3}) \\times ${C}$.`, gap: 'rctau' }; } },
  rc3: { name: 'Three numbers: start, end, τ',
    why: '$v_C(t) = v_\\infty + (v_0 - v_\\infty)e^{-t/\\tau}$. The start comes from before the switch, because $v_C$ cannot jump. The end comes from the dc circuit with C open.',
    alt: 'Check with $t = 0$: you must get the start back, with its sign.',
    drill: () => { const a = pick([-6, -4, -2, 2, 4]), b = pick([8, 10, 12, 20]), Rr = pick([2, 4, 5, 10]); return { q: `C holds $${a}$ V when it is switched onto ${b} V through ${Rr} kΩ. $i_C(0^+)$ =`, num: { v: (b - a) / Rr, u: 'mA', miss: [[b / Rr, 'rc3', 'It does not start at 0 V.'], [(b + a) / Rr, 'sign', 'End minus start.']] }, w: `$(${b} - ${P1(a)})/${Rr}$.`, gap: 'rc3' }; } },
  rjump: { name: 'What jumps at t = 0⁺',
    why: '$v_C$ and $i_L$ carry across the switch. Everything else is worked out again at $0^+$: resistor currents, node voltages, $i_C$ and $v_L$ may all jump.',
    alt: 'Draw the circuit at $0^+$ with the capacitor as a battery holding its old voltage, and solve it from scratch.',
    drill: () => { const v = pick([6, 9, 12]), Rr = pick([2, 3, 6]); return { q: `$v_C(0^-) = ${v}$ V, and nothing flows in a ${Rr} kΩ. At $t = 0$ a switch puts it straight across C. Its current at $0^+$:`, num: { v: v / Rr, u: 'mA', miss: [[0, 'rjump', 'A resistor’s current can jump.']] }, w: `C still holds ${v} V.`, gap: 'rjump' }; } },
  comb: { name: 'L and C in series and in parallel',
    why: 'Inductors combine like resistors. Capacitors the other way round: in parallel they add, in series $C_1C_2/(C_1 + C_2)$. Series capacitors take the same charge; parallel inductors share current as the inverse of L.',
    alt: 'Two capacitors side by side are one with bigger plates, so they add. In a row, the gap is bigger, so they make less.',
    drill: () => { const [a, b] = pick([[3, 6], [4, 12], [10, 15], [20, 30], [6, 12]]), k = pick(['C', 'L']), s = pick(['series', 'parallel']), add = (k === 'L') === (s === 'series'), u = k === 'C' ? 'µF' : 'mH'; return { q: `${a} ${u} and ${b} ${u} in ${s}:`, num: { v: add ? a + b : par(a, b), u, miss: [[add ? par(a, b) : a + b, 'comb', k === 'C' ? 'Capacitors go the other way from resistors.' : 'Inductors go like resistors.']] }, w: add ? 'They add.' : 'Product over sum.', gap: 'comb' }; } },
  when: { name: 'Solving for the time',
    why: 'Put the target into $x_\\infty + (x_0 - x_\\infty)e^{-t/\\tau}$. The exponential is (what is left to go)/(the whole change), so $t = \\tau\\ln\\dfrac{\\text{whole change}}{\\text{what is left}}$.',
    alt: 'Halfway takes $\\tau\\ln2 = 0.69\\tau$, whatever the numbers. Use it to check the size of your answer.',
    drill: () => { const tau = pick([2, 5, 10, 20]), e = pick([10, 12, 20]), x = pick([0.25, 0.6, 0.75]) * e; return { q: `From 0 V to ${e} V with $\\tau = ${tau}$ ms. It reaches ${nt(x)} V at`, num: { v: tau * Math.log(e / (e - x)), u: 'ms', miss: [[tau * Math.log(e / x), 'when', `What is left is ${nt(e - x)} V.`], [(tau * x) / e, 'when', 'It is not a straight line.']] }, w: `$${tau}\\ln(${e}/${nt(e - x)})$.`, gap: 'when' }; } },
};
