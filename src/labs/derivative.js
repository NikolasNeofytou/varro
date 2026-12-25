/* MATH-195 · The derivative (HW2 Ex 1–7). The secant swinging into the tangent, the power rule as the exponent coming
   down, the slope traced as a graph, the product rule as an area. Derivatives are typed and checked by value. */

/* ---- small text helpers: a term c·x^p as TeX and as typed text ---- */
const sup = (x, y, base, ex, { size = 30, c = '#111', op = 1, a = 'middle' } = {}) => `<text x="${N1(x)}" y="${N1(y)}" text-anchor="${a}" font-size="${size}" font-weight="800" fill="${c}" opacity="${op}">${base}${ex ? `<tspan dy="${-size * 0.42}" font-size="${size * 0.6}">${ex}</tspan>` : ''}</text>`;
const dpoly = (cs) => cs.slice(0, -1).map((c, i) => c * (cs.length - 1 - i));
const sgn = (v) => (v < 0 ? ' - ' : ' + ');

/* ---- 01 Secant to tangent (HW2 Ex 1) ---- */
const hOf = (t) => 2 * Math.pow(1 - Math.min(1, t / 7), 1.5) + 0.02;
function secFig(t) {
  const h = hOf(t), f = (x) => x * x, x1 = 1 + h, m = 2 + h;
  const G = gp({ xr: [-0.6, 3.4], yr: [-0.8, 10], xt: 1, yt: 2, fs: [{ f, c: '#111', w: 2.2 }, { f: (x) => 1 + m * (x - 1), c: '#1F4FE0', w: 2 }, ...(t >= 7 ? [{ f: (x) => 1 + 2 * (x - 1), c: '#1F4FE0', w: 2, dash: '6 4' }] : [])] });
  let s = G.s + line(G.X(1), G.Y(1), G.X(x1), G.Y(1), { c: '#777', dash: '3 3' }) + line(G.X(x1), G.Y(1), G.X(x1), G.Y(f(x1)), { c: '#777', dash: '3 3' });
  if (h > 0.25) s += txt((G.X(1) + G.X(x1)) / 2, G.Y(1) + 15, 'h', { size: 13, it: true, c: '#777' }) + txt(G.X(x1) + 6, (G.Y(1) + G.Y(f(x1))) / 2, 'f(1+h) − f(1)', { a: 'start', size: 11, c: '#777' });
  s += ball(G.X(1), G.Y(1), 7) + ball(G.X(x1), G.Y(f(x1)), 6, false);
  return svg(s, 360, 214, 'y = x²; a secant line through x = 1 and x = 1 + h turns into the tangent as h shrinks');
}
const SE_W = () => ({ dur: 8, draw: secFig, read: (t) => { const h = hOf(t); return [['h', fx(h, 3)], ['rise', fx(2 * h + h * h, 3)], ['slope = rise / h', fx(2 + h, 3)]]; },
  cap: (t) => (t < 6.5 ? 'Shrink h: the secant swings round. Its slope is (f(1+h) − f(1))/h = 2 + h.' : 'At h → 0 it is the tangent: slope 2. That is f′(1).') });
const SE_P = () => ({ title: 'Secant to tangent', scene: SE_W(), steps: [
  { q: 'Here $h = 1$. The slope of the secant, $\\dfrac{f(2) - f(1)}{1}$, is', num: { v: 3, miss: [[4, 'subf', '$f(2) = 4$, minus $f(1) = 1$: rise 3.']] }, w: '$4 - 1 = 3$.', at: 2.65 },
  { q: 'As $h \\to 0$, the slope heads for', num: { v: 2, miss: [[0, 'cancelh', 'Rise and run both shrink, but their ratio does not go to 0.']] }, w: '$2 + h \\to 2$: $f′(1) = 2$.', at: 2.65, to: 8 },
  { q: 'In $\\dfrac{(1 + h)^2 - 1}{h}$, put $h = 0$ straight in and you get', o: ['$\\tfrac00$: cancel the $h$ first', '0', '2'], g: { 1: 'cancelh', 2: 'cancelh' }, w: '$\\dfrac{2h + h^2}{h} = 2 + h$, then $h \\to 0$.', at: 8 },
] });
/* f(x) = c·x², c·x³, c/x², c/x: the difference, the quotient, the derivative */
const defCase = (kind, c) => {
  if (kind === 'sq') return { tex: `${c === 1 ? '' : c}x^2`, f: (x) => c * x * x, d: `${c}*(2x*h+h^2)`, q: `${c}*(2x+h)`, fp: `${2 * c}x`, fptex: `${2 * c}x`, dm: [[`${c}*(x+h)^2`, 'subf', 'Subtract $f(x)$.'], [`${c}*h^2`, 'square', '$(x + h)^2 = x^2 + 2xh + h^2$: the $2xh$ is the part that matters.']], qm: [[`${c}*(2x*h+h^2)`, 'cancelh', 'Divide every term by $h$.']], fm: [[`${c}x`, 'nminus1', 'Check: $\\tfrac{d}{dx}x^2 = 2x$.']] };
  if (kind === 'cu') return { tex: `${c === 1 ? '' : c}x^3`, f: (x) => c * x * x * x, d: `${c}*(3x^2*h+3x*h^2+h^3)`, q: `${c}*(3x^2+3x*h+h^2)`, fp: `${3 * c}x^2`, fptex: `${3 * c}x^2`, dm: [[`${c}*(x+h)^3`, 'subf', 'Subtract $f(x)$.'], [`${c}*h^3`, 'square', '$(x + h)^3 = x^3 + 3x^2h + 3xh^2 + h^3$.']], qm: [[`${c}*(3x^2*h+3x*h^2+h^3)`, 'cancelh', 'Divide every term by $h$.']], fm: [[`${3 * c}x^2+${3 * c}x`, 'cancelh', 'Every term with an $h$ goes to 0.']] };
  if (kind === 'r2') return { tex: `\\dfrac{${c}}{x^2}`, f: (x) => c / (x * x), d: `-${c}*h*(2x+h)/(x^2*(x+h)^2)`, q: `-${c}*(2x+h)/(x^2*(x+h)^2)`, fp: `-${2 * c}/x^3`, fptex: `-\\dfrac{${2 * c}}{x^3}`, dm: [[`${c}/(x+h)^2`, 'subf', 'Subtract $f(x)$.'], [`${c}/(x^2+h^2)-${c}/x^2`, 'square', '$(x + h)^2$ is not $x^2 + h^2$.']], qm: [[`-${c}*h*(2x+h)/(x^2*(x+h)^2)`, 'cancelh', 'Divide by $h$.']], fm: [[`-${2 * c}/x^4`, 'cancelh', '$\\dfrac{2x}{x^4} = \\dfrac{2}{x^3}$.'], [`-${2 * c}/x`, 'negpow', '$x^{-2} \\to -2x^{-3}$.']] };
  return { tex: `\\dfrac{${c}}{x}`, f: (x) => c / x, d: `-${c}*h/(x*(x+h))`, q: `-${c}/(x*(x+h))`, fp: `-${c}/x^2`, fptex: `-\\dfrac{${c}}{x^2}`, dm: [[`${c}/(x+h)`, 'subf', 'Subtract $f(x)$.']], qm: [[`-${c}*h/(x*(x+h))`, 'cancelh', 'Divide by $h$.']], fm: [[`${c}/x^2`, 'negpow', '$x^{-1} \\to -x^{-2}$: a minus sign.']] };
};
const defSteps = (D, part) => [
  { part, use: 'def', q: `$f(x) = ${D.tex}$. Work out $f(x + h) - f(x)$, simplified:`, expr: { f: D.d, vars: ['x', 'h'], lhs: '$f(x+h) - f(x) =$', miss: D.dm }, w: 'Expand $f(x + h)$, then subtract $f(x)$.', gap: 'subf', line: `$f(x+h) - f(x) = ${MX.tex(MX.parse(D.d, ['x', 'h']))}$` },
  { part, use: 'cancel', why: !!part, q: 'Divide by $h$ and cancel:', expr: { f: D.q, vars: ['x', 'h'], lhs: '$\\dfrac{f(x+h) - f(x)}{h} =$', miss: D.qm }, w: 'Every term had an $h$.', gap: 'cancelh', line: `$\\dfrac{f(x+h) - f(x)}{h} = ${MX.tex(MX.parse(D.q, ['x', 'h']))}$` },
  { part, use: 'lim', q: 'Now let $h \\to 0$:', expr: { f: D.fp, lhs: "$f'(x) =$", tex: D.fptex, miss: D.fm }, w: `$f'(x) = ${D.fptex}$.`, gap: 'cancelh', line: `<b>$f'(x) = ${D.fptex}$</b>` },
];
const SE_T = () => { const kind = pick(['sq', 'cu', 'r2', 'r1']), c = kind[0] === 'r' ? R(1, 4) : R(2, 7), D = defCase(kind, c);
  const fig = () => svg(gp({ xr: [0, 3], yr: kind[0] === 'r' ? [0, 2 * c] : [0, D.f(2.5)], xt: 1, yt: 0, fs: [{ f: D.f, c: '#111', w: 2.2 }] }).s, 360, 214);
  return { title: 'From the definition', again: true, fig, steps: defSteps(D, undefined).map((s) => ({ ...s, part: undefined })) }; };

/* ---- 02 The power rule (HW2 Ex 2–6) ---- */
const CARDS = [
  { a: ['4x', '7'], c: ['28x', '6'], k: '7', cap: '4x⁷: the 7 comes down and multiplies, then 7 − 1 = 6.' },
  { a: ['√x', ''], b: ['x', '1/2'], c: ['½x', '−1/2'], k: '½', cap: 'A root is a power first: √x = x^(1/2). Then ½ comes down, ½ − 1 = −½.' },
  { a: ['1/x', '7'], b: ['x', '−7'], c: ['−7x', '−8'], k: '−7', cap: 'Over x⁷ means x^(−7). −7 comes down, and −7 − 1 = −8 (more negative).' },
  { a: ['π', '3'], c: ['0', ''], k: '', cap: 'π³ is just a number (about 31). No x in it: the derivative is 0.' },
];
function powFig(t) {
  const k = Math.floor(t / 3.2) % 4, p = t - 3.2 * Math.floor(t / 3.2), C = CARDS[k], y1 = 62, y2 = 112, y3 = 176;
  const o1 = clamp(p / 0.5, 0, 1), o2 = C.b ? clamp((p - 0.6) / 0.5, 0, 1) : 0, o3 = clamp((p - 2.1) / 0.5, 0, 1);
  let s = sup(180, y1, C.a[0], C.a[1], { op: o1 });
  if (C.b) s += txt(180, y1 + 26, '=', { size: 16, c: '#999' }) + sup(180, y2, C.b[0], C.b[1], { op: o2 });
  s += line(120, y3 - 44, 240, y3 - 44, { c: '#E3E3E3' }) + txt(100, y3 - 8, 'd/dx', { a: 'end', size: 15, c: '#777', it: true });
  if (C.k) { const fy = C.b ? y2 : y1, sx = 196, sy = fy - 22, ex = 146, ey = y3 - 10, q = ease(clamp((p - 1.2) / 0.9, 0, 1)); if (p > 1.1 && p < 2.4) { const bx = lerp(sx, ex, q), by = lerp(sy, ey, q) - Math.sin(Math.PI * q) * 30; s += ball(bx, by, 13) + txt(bx, by + 4.5, C.k, { size: 11, c: '#fff' }); } }
  s += sup(180, y3, C.c[0], C.c[1], { op: o3, c: '#1F4FE0', size: 34 });
  return svg(s, 360, 200, 'The power rule: the exponent comes down in front and the power drops by one');
}
const PW_W = () => ({ dur: 12.8, draw: powFig, cap: (t) => CARDS[Math.floor(t / 3.2) % 4].cap });
const PW_P = () => ({ title: 'The power rule', scene: PW_W(), steps: [
  { q: 'HW2 Ex 2(c): $\\dfrac{d}{dx}\\left(3x^8 + 2x - 1\\right)$ =', expr: { f: '24x^7+2', miss: [['24x^8+2', 'nminus1', 'Lower the power by one: 8 → 7.'], ['24x^7+2-1', 'const', 'The −1 is a constant: its derivative is 0.'], ['8x^7+2', 'nminus1', 'Times the coefficient too: 3 · 8.'], ['24x^7+2x', 'nminus1', '$2x = 2x^1$ gives $2x^0 = 2$.']] }, w: '$24x^7 + 2$.', at: 0 },
  { q: 'HW2 Ex 2(d): $\\dfrac{d}{dx}\\pi^3$ =', num: { v: 0, miss: [[3 * Math.PI * Math.PI, 'const', '$\\pi^3$ is a number (about 31): its derivative is 0.']] }, w: 'No $x$: 0.', at: 9.6, to: 12.8 },
  { q: 'HW2 Ex 2(f): $\\dfrac{d}{dx}\\left(x^{-3} + \\dfrac{1}{x^7}\\right)$ =', expr: { f: '-3x^-4-7x^-8', miss: [['-3x^-2-7x^-6', 'negpow', '$-3 - 1 = -4$: from a negative, one lower is more negative.'], ['-3x^-4+7x^-6', 'rewrite', '$\\dfrac{1}{x^7} = x^{-7}$ first, then the rule.'], ['-3x^-4-7x^-6', 'negpow', '$-7 - 1 = -8$.']] }, w: '$-3x^{-4} - 7x^{-8}$.', at: 6.4, to: 9.6 },
  { q: 'HW2 Ex 2(g): $\\dfrac{d}{dx}\\left(-3x^{-8} + 2\\sqrt{x}\\right)$ =', expr: { f: '24x^-9+x^(-1/2)', miss: [['24x^-7+x^(-1/2)', 'negpow', '$-8 - 1 = -9$.'], ['24x^-9+2x^(-1/2)', 'rewrite', '$2\\sqrt x = 2x^{1/2}$; times $\\tfrac12$ gives $x^{-1/2}$.'], ['-24x^-9+x^(-1/2)', 'negpow', '$(-3)(-8) = +24$.'], ['24x^-9+x^(1/2)', 'rewrite', '$\\tfrac12 - 1 = -\\tfrac12$.']] }, w: '$24x^{-9} + \\dfrac{1}{\\sqrt x}$.', at: 3.2, to: 6.4 },
] });
const PW_T = () => { const a = pick([2, 3, 4, 5, -2]), n = R(2, 6), b = pick([1, 2, 3, 4]), m = R(1, 4), c = pick([2, 4, 6, -2]), d = pick([-7, -1, 3, 5, 9]);
  const ftex = `${a < 0 ? '-' : ''}${Math.abs(a)}x^{${n}} + \\dfrac{${b}}{x^{${m}}} ${c < 0 ? '-' : '+'} ${Math.abs(c)}\\sqrt{x} ${d < 0 ? '-' : '+'} ${Math.abs(d)}`;
  const f1 = `${a * n}x^(${n - 1}) - ${b * m}x^(${-m - 1}) + ${c / 2}x^(-1/2)`;
  const f1tex = `${a * n}x^{${n - 1}} - ${b * m}x^{${-m - 1}} ${c < 0 ? '-' : '+'} ${Math.abs(c / 2)}x^{-\\frac12}`;
  const f2 = `${a * n * (n - 1)}x^(${n - 2}) + ${b * m * (m + 1)}x^(${-m - 2}) - ${c / 4}x^(-3/2)`;
  const f2tex = `${a * n * (n - 1)}${n - 2 ? `x^{${n - 2}}` : ''} + ${b * m * (m + 1)}x^{${-m - 2}} ${c < 0 ? '+' : '-'} ${Math.abs(c / 4)}x^{-\\frac32}`;
  const v1 = a * n - b * m + c / 2;
  return { title: 'Power rule, then again', again: true, steps: [
    { q: `$f(x) = ${ftex}$. Differentiate.`, expr: { f: f1, lhs: "$f'(x) =$", tex: f1tex, miss: [[`${a * n}x^(${n}) - ${b * m}x^(${-m - 1}) + ${c / 2}x^(-1/2)`, 'nminus1', `Lower the power: ${n} → ${n - 1}.`], [`${a * n}x^(${n - 1}) - ${b * m}x^(${-m + 1}) + ${c / 2}x^(-1/2)`, 'negpow', `$-${m} - 1 = -${m + 1}$.`], [`${a * n}x^(${n - 1}) + ${b * m}x^(${-m - 1}) + ${c / 2}x^(-1/2)`, 'negpow', `$\\dfrac{${b}}{x^{${m}}} = ${b}x^{-${m}}$: the ${-m} brings a minus sign down.`], [`${a * n}x^(${n - 1}) - ${b * m}x^(${-m - 1}) + ${c}x^(-1/2)`, 'rewrite', `$${c}\\sqrt x = ${c}x^{1/2}$: times $\\tfrac12$.`], [`${f1} + ${d}`, 'const', `The ${d} is a constant: it goes.`]] }, w: 'Write each term as $x$ to a power, then the rule.', line: `$f'(x) = ${f1tex}$` },
    { q: 'Differentiate again (HW2 Ex 4).', expr: { f: f2, lhs: "$f''(x) =$", tex: f2tex, miss: [[f1, 'nminus1', 'That is $f\'$ again.']] }, w: 'Same rule on $f\'$.', line: `$f''(x) = ${f2tex}$` },
    { q: "$f'(1)$ =", num: { v: v1, keys: true, miss: [[v1 + d, 'const', 'The constant has gone from $f\'$.'], [a * n + b * m + c / 2, 'negpow', 'The middle term is negative.']].filter(([v]) => Math.abs(v - v1) > 1e-9) }, w: 'Put $x = 1$ into $f\'$: every power of 1 is 1.', line: `<b>$f'(1) = ${f3(v1).replace('−', '-')}$</b>` },
  ] }; };

/* ---- 03 The slope, everywhere ---- */
const fC = (x) => x * x * x - 3 * x, dC = (x) => 3 * x * x - 3;
function slopeFig(t) {
  const xb = -2.2 + 4.4 * Math.min(1, t / 8), m = dC(xb), y0 = fC(xb);
  const A = gp({ x: 30, y: 6, w: 318, h: 104, xr: [-2.4, 2.4], yr: [-4, 4], xt: 1, yt: 2, yl: 'f', fs: [{ f: fC, c: '#111', w: 2.2 }, { f: (x) => y0 + m * (x - xb), a: xb - 0.6, b: xb + 0.6, c: '#1F4FE0', w: 2.4 }], beads: [[xb, y0]] });
  const B = gp({ x: 30, y: 122, w: 318, h: 84, xr: [-2.4, 2.4], yr: [-4, 12], xt: 0, yt: 4, yl: "f′", fs: [{ f: dC, c: '#1F4FE0', w: 1.4, op: 0.25 }, { f: dC, b: xb, c: '#1F4FE0', w: 2.4 }], beads: [[xb, m]] });
  return svg(A.s + B.s, 360, 214, 'Top: y = x³ − 3x with its tangent sliding along. Bottom: the slope f′ traced as it goes');
}
const SL_W = () => ({ dur: 9, draw: slopeFig, read: (t) => { const xb = -2.2 + 4.4 * Math.min(1, t / 8); return [['x', fx(xb, 2)], ['f(x)', fx(fC(xb), 2)], ["slope f′(x)", fx(dC(xb), 2)]]; },
  cap: (t) => { const xb = -2.2 + 4.4 * Math.min(1, t / 8), m = dC(xb); return Math.abs(m) < 0.5 ? 'Flat: the slope is 0. f′ crosses zero.' : m > 0 ? 'Going up: the slope is positive, f′ above the axis.' : 'Going down: the slope is negative, f′ below the axis.'; } });
const SL_P = () => ({ title: 'The slope, everywhere', scene: SL_W(), steps: [
  { q: 'At the top of the hill ($x = -1$), the slope $f\'(-1)$ is', num: { v: 0, miss: [[2, 'slope', 'That is the height $f(-1)$, not the slope.']] }, w: 'Flat: slope 0.', at: 2.6 },
  { q: 'Between $x = -1$ and $x = 1$ the curve goes down, so $f\'$ there is', o: ['negative', 'positive', 'zero'], g: { 1: 'slope', 2: 'slope' }, w: 'Downhill: negative slope. Watch $f\'$ dip below the axis.', at: 2.6, to: 6.4 },
  { q: 'Drag the tangent at $x = 1.5$:', slope: { f: fC, x0: 1.5, xr: [-2.4, 2.4], yr: [-4, 4], m: dC(1.5), lab: 'y = x³ − 3x', gaps: { sign: 'slope', size: 'slope' } }, w: `$f'(1.5) = 3(1.5)^2 - 3 = ${f3(dC(1.5))}$.`, at: 6.4 },
] });
const SL_T = () => { const quad = Math.random() < 0.6, a = pick([1, -1, 2, -2, 3]), b = R(-3, 3), c = R(-2, 2), p = pick([-3, -2, 1]);
  const f = quad ? (x) => a * x * x + b * x + c : (x) => x * x * x + p * x, df = quad ? (x) => 2 * a * x + b : (x) => 3 * x * x + p, x0 = pick([-1.5, -1, 0.5, 1, 2]), m = df(x0);
  const xs = Array.from({ length: 61 }, (_, i) => x0 - 3 + i / 10).map(f), lo = Math.min(...xs), hi = Math.max(...xs), pad = (hi - lo) * 0.12 + 0.5;
  const ftex = quad ? polyTeX([a, b, c]) : polyTeX([1, 0, p, 0]);
  const fptex = quad ? polyTeX([2 * a, b]) : polyTeX([3, 0, p]);
  const steps = [
    { q: `$f(x) = ${ftex}$. Drag the tangent at $x = ${x0}$:`, slope: { f, x0, xr: [x0 - 3, x0 + 3], yr: [lo - pad, hi + pad], m, gaps: { sign: 'slope', size: 'slope' } }, w: `The slope there is ${f3(m)}.` },
    { q: 'Now by the rule.', expr: { f: quad ? `${2 * a}x+(${b})` : `3x^2+(${p})`, lhs: "$f'(x) =$", tex: fptex, miss: quad ? [[`${2 * a}x^2+(${b})`, 'nminus1', 'Lower the power: $x^2 \\to 2x$.'], ...(c ? [[`${2 * a}x+(${b + c})`, 'const', 'The constant goes.']] : [])] : [[`3x^3+(${p})`, 'nminus1', 'Lower the power.']] }, w: 'Power rule, term by term.', line: `$f'(x) = ${fptex}$` },
    { q: `$f'(${x0})$ =`, num: { v: m, keys: true, miss: [[f(x0), 'slope', 'That is the height $f$, not the slope $f\'$.']].filter(([v]) => Math.abs(v - m) > 1e-9) }, w: 'Matches the tangent you dragged.', line: `<b>slope at $x = ${x0}$: $${f3(m).replace('−', '-')}$</b>` },
  ];
  if (quad) steps.push({ q: "Where is the curve flat ($f'(x) = 0$)? $x$ =", num: { v: -b / (2 * a), keys: true, miss: [[b / (2 * a), 'slope', 'Solve $2ax + b = 0$: $x = -\\tfrac{b}{2a}$.']].filter(([v]) => Math.abs(v + b / (2 * a)) > 1e-9) }, w: 'The bottom (or top) of the parabola.', line: `flat at $x = ${frac(-b * 2, 4 * a) || 0}$` });
  { // Sketch it: f above, draw f′ under it
    const xr = quad ? [x0 - 3, x0 + 3] : [-2.2, 2.2], v = quad ? -b / (2 * a) : null, r = !quad && p < 0 ? Math.sqrt(-p / 3) : null;
    const ys = Array.from({ length: 45 }, (_, i) => xr[0] + ((xr[1] - xr[0]) * i) / 44), fy = ys.map(f), dy = ys.map(df).concat([0]);
    const dl = Math.min(...dy), dh = Math.max(...dy), dp = (dh - dl) * 0.12 + 0.5, flat = quad ? (v > xr[0] + 0.3 && v < xr[1] - 0.3 ? [v] : []) : r ? [-r, r] : [];
    const up = (x) => (df(x) > 0 ? 'climbs' : 'falls');
    const checks = quad ? [
      flat.length ? [`It is zero where $f$ is flat, at $x = ${f3(v)}$.`, (u, xs) => { const z = SK.zeros(u, xs); return z.length === 1 && Math.abs(z[0] - v) < 0.45; }] : ['It is never zero here: $f$ has no flat point in view.', (u, xs) => SK.zeros(u, xs).length === 0 && u[0] * df(xr[0]) > 0],
      [`It is ${df(xr[0]) > 0 ? 'positive' : 'negative'} on the left, where $f$ ${up(xr[0])}.`, (u) => u[1] * df(xr[0]) > 0],
      [`It is a straight line going ${a > 0 ? 'up' : 'down'}: the slope of a parabola changes steadily.`, (u, xs) => SK.straight(u, xs, a > 0 ? 1 : -1)],
    ] : [
      r ? [`It is zero where $f$ is flat, at $x = \\pm${f3(r)}$.`, (u, xs) => { const z = SK.zeros(u, xs); return z.length === 2 && Math.abs(z[0] + r) < 0.4 && Math.abs(z[1] - r) < 0.4; }] : ['It is never zero: $f$ climbs everywhere.', (u) => Math.min(...u) > 0],
      r ? ['It is negative in between, where $f$ falls.', (u, xs) => SK.at(u, xs, 0) < 0.3 * p] : ['It is positive everywhere.', (u) => Math.min(...u) > 0],
      ['It is lowest at $x = 0$ and rises on both sides.', (u, xs) => Math.abs(xs[u.indexOf(Math.min(...u))]) < 0.55 && u[1] > SK.at(u, xs, 0) + 3 && u[u.length - 2] > SK.at(u, xs, 0) + 3],
    ];
    steps.push({ q: "Now draw $f'$ under $f$.", gap: 'slope', sketch: { x: xr, y: [dl - dp, dh + dp], f: df, xl: 'x', yl: "f′(x)", over: { f, y: [Math.min(...fy) - 0.4, Math.max(...fy) + 0.4], label: 'f(x)', marks: flat }, checks }, w: `$f'(x) = ${fptex}$: zero where $f$ is flat, positive where it climbs, negative where it falls.` });
  }
  steps.push({ q: TW + "Add 5 to $f$. Its derivative…", o: ['stays the same', 'goes up by 5', 'is 5 times larger'], w: 'Adding a constant lifts the whole graph. Its slope changes nowhere.' });
  return { title: 'Slope by eye, then by rule', again: true, steps };
};

/* ---- 04 Product and quotient (HW2 Ex 7) ---- */
function areaFig(t) {
  const s = ease(Math.min(1, t / 7)), u = 150, v = 92, du = 70 * (1 - s) + 3, dv = 48 * (1 - s) + 2, x0 = 50, y0 = 172;
  let g = `<rect x="${x0}" y="${y0 - v}" width="${u}" height="${v}" fill="url(#gpane)" stroke="#1F4FE0" stroke-opacity=".45" filter="url(#gsh)"/>`;
  g += `<rect x="${x0}" y="${N1(y0 - v - dv)}" width="${u}" height="${N1(dv)}" fill="#1F4FE0" fill-opacity=".28" stroke="#1F4FE0" stroke-width="1"/>`;
  g += `<rect x="${x0 + u}" y="${y0 - v}" width="${N1(du)}" height="${v}" fill="#1F4FE0" fill-opacity=".28" stroke="#1F4FE0" stroke-width="1"/>`;
  g += `<rect x="${x0 + u}" y="${N1(y0 - v - dv)}" width="${N1(du)}" height="${N1(dv)}" fill="#BDBDBD" stroke="#999" stroke-width="1"/>`;
  g += txt(x0 + u / 2, y0 - v / 2 + 5, 'u · v', { size: 15 }) + txt(x0 + u / 2, y0 + 16, 'u', { size: 13, it: true }) + txt(x0 - 10, y0 - v / 2 + 4, 'v', { size: 13, it: true, a: 'end' });
  if (dv > 14) g += txt(x0 + u / 2, y0 - v - dv / 2 + 5, 'u · Δv', { size: 13, c: '#14389F' });
  if (du > 30) g += txt(x0 + u + du / 2, y0 - v / 2 + 5, 'v · Δu', { size: 13, c: '#14389F' });
  if (du > 30 && dv > 14) g += txt(x0 + u + du / 2, y0 - v - dv / 2 + 5, 'Δu·Δv', { size: 11, c: '#555' });
  return svg(g, 360, 200, 'Area model of the product rule: u by v grows by two strips and a small corner');
}
const PQ_W = () => ({ dur: 8, draw: areaFig, read: (t) => { const s = ease(Math.min(1, t / 7)), du = (70 * (1 - s) + 3) / 50, dv = (48 * (1 - s) + 2) / 50; return [['Δu', fx(du, 2)], ['u·Δv + v·Δu', fx(3 * dv + 1.92 * du, 2)], ['Δu·Δv', fx(du * dv, 3)]]; },
  cap: (t) => (t < 4 ? 'Grow u and v a little: the new area is two strips and a corner.' : 'Shrink the change: the corner vanishes first. (uv)′ = u′v + uv′, two strips, not u′v′.') });
const PQ_P = () => ({ title: 'Product and quotient', scene: PQ_W(), steps: [
  { q: 'Is $\\dfrac{d}{dx}\\left(x^2 \\cdot x^3\\right) = 2x \\cdot 3x^2$?', o: ['No: it is $5x^4$', 'Yes'], gap: 'prod', w: '$x^2 \\cdot x^3 = x^5 \\to 5x^4$. $2x\\cdot3x^2 = 6x^3$ is $u\'v\'$, the corner, which is not it.', at: 0, to: 8 },
  { q: 'HW2 Ex 7(b): $f(x) = (3x^2 + 6)\\left(2x - \\tfrac14\\right)$. $f\'(x)$ =', expr: { f: '18x^2-3/2x+12', lhs: "$f'(x) =$", tex: '18x^2 - \\tfrac32x + 12', miss: [['12x', 'prod', 'That is $u\'v\'$. Use $u\'v + uv\'$.'], ['6x(2x-1/4)', 'prod', 'Add $uv\' = (3x^2 + 6)\\cdot 2$.']] }, w: '$6x\\left(2x - \\tfrac14\\right) + 2\\left(3x^2 + 6\\right)$.', at: 8 },
  { q: 'HW2 Ex 7(c): $f(x) = \\dfrac{3x + 4}{x^2 + 1}$. $f\'(x)$ =', expr: { f: '(3-8x-3x^2)/(x^2+1)^2', lhs: "$f'(x) =$", tex: '\\dfrac{3 - 8x - 3x^2}{(x^2 + 1)^2}', miss: [['(3x^2+8x-3)/(x^2+1)^2', 'qorder', 'Order: $u\'v - uv\'$, the top’s derivative first.'], ['(3-8x-3x^2)/(x^2+1)', 'qsquare', 'The bottom is squared.'], ['3/(2x)', 'prod', 'That is $u\'/v\'$.']] }, w: '$\\dfrac{3(x^2 + 1) - (3x + 4)(2x)}{(x^2 + 1)^2}$.', at: 8 },
] });
const pqCase = (quot) => { const u = quot ? [R(1, 4), R(-5, 5)] : [pick([1, 2, 3]), 0, R(-6, 6)], v = quot ? [1, 0, pick([1, 2, 3, 5, -5])] : [R(1, 4), R(-4, 4)];
  const U = polyTxt(u), V = polyTxt(v), Up = polyTxt(dpoly(u)), Vp = polyTxt(dpoly(v));
  const f = quot ? `((${Up})*(${V})-(${U})*(${Vp}))/(${V})^2` : `(${Up})*(${V})+(${U})*(${Vp})`;
  const miss = quot ? [[`((${U})*(${Vp})-(${Up})*(${V}))/(${V})^2`, 'qorder', 'Order: $u\'v - uv\'$.'], [`((${Up})*(${V})-(${U})*(${Vp}))/(${V})`, 'qsquare', 'The bottom is squared.'], [`(${Up})/(${Vp})`, 'prod', "That is $u'/v'$."], [`((${Up})*(${V})+(${U})*(${Vp}))/(${V})^2`, 'qorder', 'A minus on top, not a plus.']] : [[`(${Up})*(${Vp})`, 'prod', "That is $u'v'$."], [`(${Up})*(${V})`, 'prod', "Add $uv'$ too."]];
  return { u, v, U, V, Up, Vp, f, miss, tex: quot ? `\\dfrac{${polyTeX(u)}}{${polyTeX(v)}}` : `\\left(${polyTeX(u)}\\right)\\left(${polyTeX(v)}\\right)`, ftex: quot ? `\\dfrac{(${polyTeX(dpoly(u))})(${polyTeX(v)}) - (${polyTeX(u)})(${polyTeX(dpoly(v))})}{(${polyTeX(v)})^2}` : `(${polyTeX(dpoly(u))})(${polyTeX(v)}) + (${polyTeX(u)})(${polyTeX(dpoly(v))})` };
};
const pqSteps = (C, part, quot) => [
  { part, use: 'parts', q: `$f(x) = ${C.tex}$. Take $u = ${polyTeX(C.u)}$. Find $u'$.`, expr: { f: C.Up, lhs: "$u' =$", miss: [[C.U, 'nminus1', "That is $u$ itself."]] }, w: 'Power rule.', gap: 'nminus1', line: `$u = ${polyTeX(C.u)}$, $u' = ${polyTeX(dpoly(C.u))}$` },
  { part, use: 'parts', q: `And $v = ${polyTeX(C.v)}$. Find $v'$.`, expr: { f: C.Vp, lhs: "$v' =$", miss: [[C.V, 'nminus1', "That is $v$ itself."]] }, w: 'Power rule.', gap: 'nminus1', line: `$v = ${polyTeX(C.v)}$, $v' = ${polyTeX(dpoly(C.v))}$` },
  { part, use: quot ? 'quot' : 'prod', why: !!part, q: `Put them together.`, expr: { f: C.f, lhs: "$f'(x) =$", tex: C.ftex, miss: C.miss }, w: quot ? "$\\dfrac{u'v - uv'}{v^2}$." : "$u'v + uv'$.", gap: quot ? 'qorder' : 'prod', line: `<b>$f'(x) = ${C.ftex}$</b>` },
];
const PQ_T = () => { const quot = Math.random() < 0.5, C = pqCase(quot); return { title: quot ? 'Quotient rule' : 'Product rule', again: true, steps: pqSteps(C, undefined, quot).map((s) => ({ ...s, part: undefined })) }; };

const LAB = { key: 'm195der', title: 'The derivative', plates: [
  { id: 'secant', title: 'Secant to tangent', watch: SE_W, predict: SE_P, turn: SE_T },
  { id: 'power', title: 'The power rule', watch: PW_W, predict: PW_P, turn: PW_T },
  { id: 'slope', title: 'The slope, everywhere', watch: SL_W, predict: SL_P, turn: SL_T },
  { id: 'pq', title: 'Product and quotient', watch: PQ_W, predict: PQ_P, turn: PQ_T },
] };

/* ---- Exams: HW2 Ex 1 (from the definition) and Ex 7 (product and quotient), 3 marks a part ---- */
function hw2d(fresh) {
  const ca = fresh ? R(2, 5) : 2, cb = fresh ? R(1, 4) : 1, cc = fresh ? pick([3, 4, 5, 6, 7]) : 5;
  const D = { a: defCase('cu', ca), b: defCase('r2', cb), c: defCase('sq', cc) };
  const fig = (st) => { const k = st[0], Dk = D[k], done = st.length > 1; const fp = MX.fn(Dk.fp); const m = fp({ x: 1 }), y1 = Dk.f(1);
    return svg(gp({ xr: [0, 2.6], yr: k === 'b' ? [0, 4 * cb] : [0, Dk.f(2.2)], xt: 1, yt: 0, fs: [{ f: Dk.f, c: '#111', w: 2.2 }, ...(done ? [{ f: (x) => y1 + m * (x - 1), c: '#1F4FE0', w: 2, dash: '6 4' }] : [])], beads: [[1, y1]] }).s + (done ? txt(350, 24, `slope at 1: ${f3(m)}`, { a: 'end', size: 12, c: '#1F4FE0' }) : ''), 360, 214, 'The graph of this part’s function, with its tangent at x = 1 once found'); };
  const steps = ['a', 'b', 'c'].flatMap((k) => defSteps(D[k], k).map((s, i) => ({ ...s, state: k, after: i === 2 ? k + '+' : undefined })));
  return { marks: 9, fig, steps, states: { a: '(a)', 'a+': '(a) tangent at x = 1', b: '(b)', 'b+': '(b) tangent at x = 1', c: '(c)', 'c+': '(c) tangent at x = 1' },
    text: "Use the definition $f'(x) = \\lim_{h \\to 0} \\dfrac{f(x+h) - f(x)}{h}$ to find $f'(x)$.",
    parts: [['a', 3, `$f(x) = ${D.a.tex}$`], ['b', 3, `$f(x) = ${D.b.tex}$`], ['c', 3, `$f(x) = ${D.c.tex}$`]],
    trap: 'Setting $h = 0$ before cancelling gives $\\tfrac00$. Every term of $f(x+h) - f(x)$ has an $h$: divide it out first, then let $h \\to 0$.' };
}
function hw2pq(fresh) {
  let B, Cq, Dq;
  if (!fresh) {
    const mk = (u, v, quot) => { const C = pqCase(quot); const U = polyTxt(u), V = polyTxt(v), Up = polyTxt(dpoly(u)), Vp = polyTxt(dpoly(v)); return { ...C, u, v, U, V, Up, Vp, f: quot ? `((${Up})*(${V})-(${U})*(${Vp}))/(${V})^2` : `(${Up})*(${V})+(${U})*(${Vp})`, miss: quot ? [[`((${U})*(${Vp})-(${Up})*(${V}))/(${V})^2`, 'qorder', "Order: $u'v - uv'$."], [`((${Up})*(${V})-(${U})*(${Vp}))/(${V})`, 'qsquare', 'The bottom is squared.'], [`(${Up})/(${Vp})`, 'prod', "That is $u'/v'$."]] : [[`(${Up})*(${Vp})`, 'prod', "That is $u'v'$."], [`(${Up})*(${V})`, 'prod', "Add $uv'$ too."]], tex: quot ? `\\dfrac{${polyTeX(u)}}{${polyTeX(v)}}` : `\\left(${polyTeX(u)}\\right)\\left(${polyTeX(v)}\\right)`, ftex: quot ? `\\dfrac{(${polyTeX(dpoly(u))})(${polyTeX(v)}) - (${polyTeX(u)})(${polyTeX(dpoly(v))})}{(${polyTeX(v)})^2}` : `(${polyTeX(dpoly(u))})(${polyTeX(v)}) + (${polyTeX(u)})(${polyTeX(dpoly(v))})` }; };
    B = mk([3, 0, 6], [2, -0.25], false); Cq = mk([3, 4], [1, 0, 1], true); Dq = mk([1, 0, 0, 0], [3, -4], true);
    B.tex = '\\left(3x^2 + 6\\right)\\left(2x - \\tfrac14\\right)'; B.ftex = '6x\\left(2x - \\tfrac14\\right) + 2\\left(3x^2 + 6\\right) = 18x^2 - \\tfrac32x + 12';
    Cq.ftex = '\\dfrac{3(x^2 + 1) - (3x + 4)(2x)}{(x^2 + 1)^2} = \\dfrac{3 - 8x - 3x^2}{(x^2 + 1)^2}'; Dq.ftex = '\\dfrac{3x^2(3x - 4) - 3x^3}{(3x - 4)^2} = \\dfrac{6x^2(x - 2)}{(3x - 4)^2}';
  } else { B = pqCase(false); Cq = pqCase(true); Dq = pqCase(true); }
  const P = { b: [B, false], c: [Cq, true], d: [Dq, true] };
  const fig = (st) => { const k = st[0], [C] = P[k], done = st.length > 1, f = MX.fn(C.tex ? `(${C.U})${P[k][1] ? '/' : '*'}(${C.V})` : '0'), fp = MX.fn(C.f); const fy = (x) => f({ x }), dy = (x) => fp({ x }); const ys = Array.from({ length: 41 }, (_, i) => fy(-2 + i / 10)).filter(isFinite), lo = Math.min(...ys), hi = Math.max(...ys), pd = (hi - lo) * 0.15 + 1;
    return svg(gp({ xr: [-2, 2], yr: [Math.max(lo - pd, -30), Math.min(hi + pd, 30)], xt: 1, yt: 0, fs: [{ f: fy, c: '#111', w: 2.2 }, ...(done ? [{ f: dy, c: '#1F4FE0', w: 2, dash: '6 4' }] : [])] }).s + (done ? txt(350, 24, "dashed: f′", { a: 'end', size: 12, c: '#1F4FE0' }) : ''), 360, 214, 'The graph of this part’s function; its derivative dashed once found'); };
  const steps = ['b', 'c', 'd'].flatMap((k) => pqSteps(P[k][0], k, P[k][1]).map((s, i) => ({ ...s, state: k, after: i === 2 ? k + '+' : undefined })));
  return { marks: 9, fig, steps, states: { b: '(b)', 'b+': "(b) f′ dashed", c: '(c)', 'c+': "(c) f′ dashed", d: '(d)', 'd+': "(d) f′ dashed" },
    text: "Find $f'(x)$.", parts: [['b', 3, `$f(x) = ${B.tex}$`], ['c', 3, `$f(x) = ${Cq.tex}$`], ['d', 3, `$f(x) = ${Dq.tex}$`]],
    trap: "The quotient rule's order matters: $u'v - uv'$, top’s derivative first, and the whole bottom squared. $(uv)' \\ne u'v'$." };
}
LAB.sheet = [
  ['def', "$f'(x) = \\lim_{h \\to 0} \\dfrac{f(x+h) - f(x)}{h}$: expand, subtract"],
  ['cancel', 'Divide by $h$ before letting $h \\to 0$'],
  ['lim', 'Let $h \\to 0$: terms with $h$ vanish'],
  ['parts', "Name $u$ and $v$; find $u'$ and $v'$ by the power rule"],
  ['prod', "$(uv)' = u'v + uv'$"],
  ['quot', "$\\left(\\dfrac uv\\right)' = \\dfrac{u'v - uv'}{v^2}$"],
];
LAB.exams = [{ id: 'hw2d', src: 'HW2·1', title: 'From the definition', make: hw2d }, { id: 'hw2pq', src: 'HW2·7', title: 'Product and quotient', make: hw2pq }];

LAB.gaps = {
  cancelh: { name: 'Cancel h before h → 0', see: { plate: 'secant', from: 0, to: 8 },
    why: 'In $\\dfrac{f(x+h) - f(x)}{h}$, putting $h = 0$ at once gives $\\tfrac00$. Every term on top has an $h$: divide it out first. Only then let $h \\to 0$, and terms still holding $h$ vanish.',
    alt: 'Think of the secant: its slope is a fraction rise/run that is fine for every $h \\ne 0$. Simplify that fraction, then slide $h$ to 0.',
    drill: () => { const c = R(2, 6), D = defCase(pick(['sq', 'cu']), c); return { q: `$\\dfrac{f(x+h) - f(x)}{h} = ${MX.tex(MX.parse(D.q, ['x', 'h']))}$. Let $h \\to 0$:`, expr: { f: D.fp, lhs: "$f'(x) =$", miss: [['0', 'cancelh', 'The terms without $h$ stay.']] }, w: 'Drop every term with an $h$.' }; } },
  subf: { name: 'Subtract f(x) in the definition', see: { plate: 'secant', from: 0, to: 3 },
    why: 'The top of the definition is the rise: $f(x + h) - f(x)$, the height at $x + h$ minus the height at $x$. Without the subtraction there is no rise.',
    alt: 'After subtracting, every surviving term must contain $h$. If a term with no $h$ is left, $f(x)$ was not subtracted.',
    drill: () => { const c = R(2, 6), D = defCase('sq', c); return { q: `$f(x) = ${D.tex}$. $f(x + h) - f(x)$ =`, expr: { f: D.d, vars: ['x', 'h'], miss: D.dm }, w: `$${c}(2xh + h^2)$.` }; } },
  square: { name: '(x + h)² is not x² + h²', fig: () => { const s = 140, a = 100, b = 40; return svg(`<rect x="60" y="30" width="${a}" height="${a}" fill="url(#gpane)" stroke="#1F4FE0" stroke-opacity=".5"/><rect x="${60 + a}" y="30" width="${b}" height="${a}" fill="#1F4FE0" fill-opacity=".25" stroke="#1F4FE0"/><rect x="60" y="${30 + a}" width="${a}" height="${b}" fill="#1F4FE0" fill-opacity=".25" stroke="#1F4FE0"/><rect x="${60 + a}" y="${30 + a}" width="${b}" height="${b}" fill="#BDBDBD" stroke="#999"/>` + txt(110, 85, 'x²', { size: 16 }) + txt(180, 85, 'xh', { size: 13 }) + txt(110, 155, 'xh', { size: 13 }) + txt(180, 155, 'h²', { size: 13 }) + txt(290, 100, '(x + h)² = x² + 2xh + h²', { size: 13, c: '#1F4FE0' }), 360, 200, 'A square of side x + h split into x², two xh strips and h²'); },
    why: '$(x + h)^2 = x^2 + 2xh + h^2$. The $2xh$ is exactly the part that becomes the derivative; dropping it loses everything.',
    alt: 'Check with numbers: $(3 + 1)^2 = 16$, while $3^2 + 1^2 = 10$.',
    drill: () => { const n = pick([2, 3]); return { q: `Expand $(x + h)^{${n}}$:`, expr: { f: n === 2 ? 'x^2+2x*h+h^2' : 'x^3+3x^2*h+3x*h^2+h^3', vars: ['x', 'h'], miss: [[n === 2 ? 'x^2+h^2' : 'x^3+h^3', 'square', 'The cross terms are missing.']] }, w: n === 2 ? '$x^2 + 2xh + h^2$.' : '$x^3 + 3x^2h + 3xh^2 + h^3$.' }; } },
  nminus1: { name: 'Bring the power down, then lower it by 1', see: { plate: 'power', from: 0, to: 3.2 },
    why: '$\\dfrac{d}{dx}\\,ax^n = a\\,n\\,x^{n-1}$: the power multiplies the coefficient, and the new power is one less.',
    alt: 'Check with $x^2 \\to 2x$: the 2 came down and $2 - 1 = 1$.',
    drill: () => { const a = R(2, 7), n = R(2, 9); return { q: `$\\dfrac{d}{dx}\\,${a}x^{${n}}$ =`, expr: { f: `${a * n}x^${n - 1}`, miss: [[`${a * n}x^${n}`, 'nminus1', 'Lower the power.'], [`${n}x^${n - 1}`, 'nminus1', `Times the ${a} as well.`], [`${a}x^${n - 1}`, 'nminus1', `The ${n} comes down.`]] }, w: `$${a * n}x^{${n - 1}}$.` }; } },
  const: { name: 'A number has derivative 0', see: { plate: 'power', from: 9.6, to: 12.8 },
    why: 'A constant does not change, so its slope is 0. That includes $\\pi^3$, $-\\sqrt7$, $e^2$: no $x$, no change.',
    alt: 'The graph of $y = 5$ is a flat line: slope 0 everywhere.',
    drill: () => { const k = pick(['+ \\pi^2', '- \\sqrt{7}', '+ \\sqrt{3}', '+ \\pi^3', '- 7']), a = R(2, 6); return { q: `$\\dfrac{d}{dx}\\left(${a}x ${k}\\right)$ =`, num: { v: a, miss: [[0, 'const', `The ${a}x does change.`]] }, w: `The ${a}x gives ${a}; the constant gives 0.` }; } },
  negpow: { name: 'Lowering a negative power: −3 → −4', see: { plate: 'power', from: 6.4, to: 9.6 },
    why: 'One lower than $-3$ is $-4$ (further from 0), not $-2$. And the negative power comes down as a minus sign: $x^{-3} \\to -3x^{-4}$.',
    alt: 'On the number line, minus 1 always means one step left: $-3 \\to -4$.',
    drill: () => { const m = R(1, 6), b = R(1, 5); return { q: `$\\dfrac{d}{dx}\\,\\dfrac{${b}}{x^{${m}}}$ =`, expr: { f: `${-b * m}x^(${-m - 1})`, miss: [[`${-b * m}x^(${-m + 1})`, 'negpow', `$-${m} - 1 = -${m + 1}$.`], [`${b * m}x^(${-m - 1})`, 'negpow', 'The negative power brings a minus sign.']] }, w: `$${b}x^{-${m}} \\to ${-b * m}x^{-${m + 1}}$.` }; } },
  rewrite: { name: 'Roots and fractions as powers first', see: { plate: 'power', from: 3.2, to: 9.6 },
    why: 'The power rule only reads powers. Rewrite first: $\\sqrt x = x^{1/2}$, $\\sqrt[3]x = x^{1/3}$, $\\dfrac{1}{x^7} = x^{-7}$, $\\dfrac{1}{\\sqrt x} = x^{-1/2}$.',
    alt: 'Say it aloud: "root" means "to the half", "one over" means "negative power".',
    drill: () => { const c = pick([2, 4, 6, 3]), r = pick([2, 3]); return { q: `$\\dfrac{d}{dx}\\,${c}${r === 2 ? '\\sqrt{x}' : '\\sqrt[3]{x}'}$ =`, expr: { f: `${c / r}x^(${1 / r - 1})`, miss: [[`${c}x^(${1 / r - 1})`, 'rewrite', `Times $\\tfrac1${r}$ too.`], [`${c / r}x^(${1 / r})`, 'rewrite', `$\\tfrac1${r} - 1$ is negative.`]] }, w: `$${c}x^{1/${r}} \\to \\tfrac{${c}}{${r}}x^{1/${r} - 1}$.` }; } },
  slope: { name: "f′ is the slope: up +, flat 0, down −", see: { plate: 'slope', from: 0, to: 9 },
    why: "$f'(a)$ is the slope of the tangent at $a$, not the height $f(a)$. Going up: positive. Flat (a top or bottom): 0. Going down: negative.",
    alt: 'Walk along the curve left to right: uphill, $f′ > 0$; downhill, $f′ < 0$.',
    drill: () => { const x0 = pick([-1.8, -1.2, 0, 0.6, 1.6]); return { q: `Drag the tangent to $y = x^3 - 3x$ at $x = ${x0}$:`, slope: { f: fC, x0, xr: [-2.4, 2.4], yr: [-4, 4], m: dC(x0), gaps: { sign: 'slope', size: 'slope' } }, w: `$f'(${x0}) = ${f3(dC(x0))}$.` }; } },
  prod: { name: "(uv)′ is not u′v′", see: { plate: 'pq', from: 0, to: 8 },
    why: "$(uv)' = u'v + uv'$: change one factor at a time and add. $u'v'$ is the tiny corner in the picture, which vanishes.",
    alt: 'Test with $x \\cdot x = x^2$: the answer is $2x$, but $u\'v\' = 1 \\cdot 1 = 1$.',
    drill: () => { const C = pqCase(false); return { q: `$f(x) = ${C.tex}$. $f'(x)$ =`, expr: { f: C.f, miss: C.miss }, w: `$${C.ftex}$.` }; } },
  qorder: { name: "Quotient: u′v − uv′, in that order", see: { plate: 'pq', from: 4, to: 8 },
    why: "$\\left(\\dfrac uv\\right)' = \\dfrac{u'v - uv'}{v^2}$. Swapping the two on top flips the sign of the whole answer.",
    alt: '"Low d-high minus high d-low, over low squared." Low is the bottom $v$, high the top $u$.',
    drill: () => { const C = pqCase(true); return { q: `$f(x) = ${C.tex}$. $f'(x)$ =`, expr: { f: C.f, miss: C.miss }, w: `$${C.ftex}$.` }; } },
  qsquare: { name: 'Quotient: the bottom is squared', see: { plate: 'pq', from: 4, to: 8 },
    why: 'The quotient rule divides by $v^2$, the whole bottom squared.',
    alt: 'Check with $\\dfrac1x = x^{-1} \\to -x^{-2} = -\\dfrac{1}{x^2}$: the quotient rule gives $\\dfrac{0\\cdot x - 1\\cdot 1}{x^2}$, the same.',
    drill: () => { const C = pqCase(true); return { q: `$f(x) = ${C.tex}$. $f'(x)$ =`, expr: { f: C.f, miss: C.miss }, w: `$${C.ftex}$.` }; } },
};
const tagD = (f, gs) => (...a) => { const P = f(...a); P.steps.forEach((s, i) => { if (gs[i] && !s.gap) s.gap = gs[i]; }); return P; };
const TAGS = { secant: [['subf', 'cancelh', 'cancelh'], []], power: [['nminus1', 'const', 'negpow', 'rewrite'], ['nminus1', 'nminus1', 'negpow']], slope: [['slope', 'slope', 'slope'], ['slope', 'nminus1', 'slope', 'slope']], pq: [['prod', 'prod', 'qorder'], []] };
LAB.plates.forEach((p) => { const [pg, tg] = TAGS[p.id]; p.predict = tagD(p.predict, pg); p.turn = tagD(p.turn, tg); });
