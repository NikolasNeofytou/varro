/* PHYS-150 · Lecture 2 · Motion along a straight line. Graphs drawn as the car drives, braking distances, free fall. */
/* a car: glass body, two wheels; (x, y) = front bumper on the road */
const car = (x, y, on = false) => box(x - 34, y - 20, 34, 15, { on }) + `<circle cx="${N1(x - 26)}" cy="${N1(y - 4)}" r="4" fill="#111"/><circle cx="${N1(x - 8)}" cy="${N1(y - 4)}" r="4" fill="#111"/>`;

/* ---- 01 Graphs: speed up, cruise, brake ---- */
const uf = (t) => (t < 3 ? 2 * t : t < 6 ? 6 : Math.max(0, 6 - 2 * (t - 6)));
const xf = (t) => (t < 3 ? t * t : t < 6 ? 9 + 6 * (t - 3) : 27 + 6 * (Math.min(t, 9) - 6) - (Math.min(t, 9) - 6) ** 2);
const af = (t) => (t < 3 ? 2 : t < 6 ? 0 : t < 9 ? -2 : 0);
function graphsFig(t) {
  const X = (x) => 50 + (x / 36) * 280;
  let s = ground(14, 346, 58) + car(X(xf(t)), 58, true);
  s += arr(X(xf(t)) - 17, 30, X(xf(t)) - 17 + uf(t) * 7, 30, { lab: uf(t) > 0.4 ? 'u' : '', dy: -2 });
  if (af(t)) s += arr(X(xf(t)) - 17, 20, X(xf(t)) - 17 + af(t) * 9, 20, { c: '#111', w: 1.8, lab: 'a', dy: -2 });
  for (let k = 0; k <= 36; k += 9) s += line(X(k), 58, X(k), 63, { c: '#999' }) + txt(X(k), 75, k + ' m', { size: 10, c: '#999', w: 700 });
  s += plot({ x: 24, y: 96, w: 140, h: 96, T: 9, f: xf, lo: 0, hi: 38, t, lab: 'x' });
  s += plot({ x: 204, y: 96, w: 140, h: 96, T: 9, f: uf, lo: 0, hi: 7.5, t, lab: 'u', area: true });
  return svg(s, 360, 214);
}
const GR_W = () => ({ dur: 9, draw: graphsFig, read: (t) => [['t', fx(t) + ' s'], ['x', rv(xf(t), 'm')], ['u', rv(uf(t), 'm/s')], ['a', rv(af(t), 'm/s²')]], cap: (t) => (t < 3 ? 'Speeding up: x–t curves up, u–t rises.' : t < 6 ? 'Constant speed: x–t straight, u–t flat.' : t < 9 ? 'Braking: x–t still rises but flattens.' : 'Shaded area under u–t = 36 m travelled.') });
const GR_P = () => { const W = GR_W(); return { title: 'Graphs', scene: W, steps: [
  { q: 'The car speeds up from rest. Its x–t graph…', o: ['curves upward', 'is a straight line', 'curves downward'], w: 'Steeper and steeper: the slope is the velocity, and it grows.', at: 0, to: 3 },
  { q: 'Now it cruises at 6 m/s. The u–t graph is…', o: ['flat', 'rising', 'at zero'], w: 'Constant velocity: no acceleration, so the u–t line has zero slope.', at: 3, to: 6 },
  { q: 'It brakes to a stop. The x–t graph…', o: ['still rises, flattening out', 'falls back down', 'drops to zero'], w: 'It still moves forward, just slower: x keeps growing, the slope shrinks to zero.', at: 6, to: 9 },
  { q: 'The shaded area under the u–t graph is…', o: ['the displacement, 36 m', 'the acceleration', 'the top speed'], w: '9 + 18 + 9 = 36 m: a triangle, a rectangle, a triangle.', at: 9 },
  { q: 'And the slope of the u–t graph is…', o: ['the acceleration', 'the displacement', 'the velocity'], w: 'Slope of x–t: velocity. Slope of u–t: acceleration. Area under u–t: displacement.', at: 9 },
] }; };
const GR_T = () => retry(() => {
  const U = pick([4, 6, 8, 10, 12, 15]), t1 = pick([2, 3, 4, 5]), t2 = pick([2, 3, 4, 5, 6]), t3 = pick([2, 3, 4, 6]), T = t1 + t2 + t3;
  const d1 = 0.5 * U * t1, d2 = U * t2, d3 = 0.5 * U * t3, D = d1 + d2 + d3;
  const f = (t) => (t < t1 ? (U * t) / t1 : t < t1 + t2 ? U : Math.max(0, U - (U * (t - t1 - t2)) / t3));
  const fig = (k) => { const area = k >= 2; const tt = k >= 5 ? T : k >= 3 ? t1 + t2 : k >= 2 ? t1 : T;
    let s = plot({ x: 40, y: 20, w: 290, h: 150, T, f, lo: 0, hi: U * 1.2, t: tt, lab: 'u (m/s)', area, ghost: true });
    if (!area) s += plot({ x: 40, y: 20, w: 290, h: 150, T, f, lo: 0, hi: U * 1.2, t: T, ghost: false });
    const X = (t) => 40 + (t / T) * 290, Yu = 20 + 150 - 150 / 1.2;
    s += txt(34, Yu + 4, String(U), { a: 'end', size: 12 }) + line(36, Yu, 40, Yu);
    for (const tk of [t1, t1 + t2, T]) s += line(X(tk), 170, X(tk), 175) + txt(X(tk), 188, tk + ' s', { size: 11, c: '#777' });
    return svg(s, 360, 196); };
  const steps = [
    { part: 'a', q: `From rest to ${U} m/s in ${t1} s. The acceleration is…`, o: nopts(U / t1, [U * t1, t1 / U, U / T], 'm/s²'), w: 'Slope of the u–t line: rise over run.', line: `$a_1 = \\dfrac{${U}}{${t1}} = ${f3(U / t1)}$ m/s²` },
    { part: 'b', q: 'Distance in that first stage:', o: nopts(d1, [U * t1, (U * t1 * t1) / 2, U / t1], 'm'), w: 'Area of the triangle: ½ · base · height.', line: `$\\Delta x_1 = \\tfrac12 (${t1})(${U}) = ${f3(d1)}$ m` },
    { part: 'c', q: `Then ${t2} s at ${U} m/s:`, o: nopts(d2, [d2 / 2, U + t2, U * (t1 + t2)], 'm'), w: 'A rectangle: speed × time.', line: `$\\Delta x_2 = (${U})(${t2}) = ${f3(d2)}$ m` },
    { part: 'd', q: `Then it stops in ${t3} s. The acceleration is…`, o: nopts(-U / t3, [U / t3, -t3 / U, -U * t3], 'm/s²'), w: 'The line slopes down: negative, it opposes the motion.', line: `$a_3 = \\dfrac{0 - ${U}}{${t3}} = ${f3(-U / t3).replace('−', '-')}$ m/s²` },
    { part: 'e', q: 'Total displacement:', o: nopts(D, [U * T, d1 + d2, D + d3], 'm'), w: 'The whole area under u–t.', line: `$\\Delta x = ${f3(d1)} + ${f3(d2)} + ${f3(d3)} = ${f3(D)}$ m` },
    { part: 'f', q: 'Average velocity over the whole trip:', o: nopts(D / T, [U / 2, U, D / t2], 'm/s'), w: 'Total displacement over total time. Not the average of the speeds.', line: `<b>$u_{av} = \\dfrac{${f3(D)}}{${T}} = ${f3(D / T)}$ m/s</b>` },
  ];
  if (steps.some((s) => !s.o)) return null;
  return { title: 'Read the u–t graph', again: true, fig, steps };
});

/* ---- 02 Braking: same a, twice the speed ---- */
const BA = 5, U1 = 10, U2 = 20;
const bx = (u0, t) => { const ts = Math.min(t, u0 / BA); return u0 * ts - 0.5 * BA * ts * ts; };
const bu = (u0, t) => Math.max(0, u0 - BA * t);
function brakeFig(t, showB = true) {
  const X = (x) => 44 + x * 6.6;
  let s = '';
  for (const [u0, y, nm] of [[U1, 78, 'A'], [U2, 168, 'B']]) {
    if (nm === 'B' && !showB) continue;
    s += ground(14, 346, y) + txt(18, y - 26, nm, { a: 'start', size: 15 });
    for (let k = 0; k <= Math.floor(t / 0.5 + 1e-6); k++) { const xx = X(bx(u0, k * 0.5)); s += line(xx, y, xx, y + 8, { c: '#1F4FE0', w: 2 }); }
    const xx = X(bx(u0, t)); s += car(xx + 0, y, true);
    if (bu(u0, t) > 0) s += arr(xx - 17, y - 30, xx - 17 + bu(u0, t) * 3, y - 30, { lab: 'u', dy: -2 });
    if (bu(u0, t) <= 0) s += txt(xx - 17, y - 30, f3(bx(u0, t)) + ' m', { size: 13, c: '#1F4FE0' });
  }
  return svg(s, 360, 200);
}
const BR_W = () => ({ dur: 4.4, draw: (t) => brakeFig(t), read: (t) => [['t', fx(t) + ' s'], ['u A', rv(bu(U1, t), 'm/s')], ['u B', rv(bu(U2, t), 'm/s')]], cap: (t) => (t < 2 ? 'Same brakes, a = −5 m/s². Marks every 0.5 s.' : t < 4 ? 'A stops in 10 m. B is still going.' : 'Twice the speed: four times the distance, twice the time.') });
const BR_P = () => { const W = BR_W(); return { title: 'Braking', scene: W, steps: [
  { q: 'A mark drops every 0.5 s. As A brakes, the gaps between marks…', o: ['shrink', 'stay equal', 'grow'], w: 'Less distance in each equal time: it is slowing down.', at: 0, to: 2.05 },
  { q: 'B moves at twice A’s speed, with the same brakes. B stops in…', o: ['4× the distance', '2× the distance', 'the same distance'], w: '$\\Delta x = u_0^2/2|a|$: double $u_0$, four times $\\Delta x$. 40 m against 10 m.', at: 2.05, to: 4.4 },
  { q: '…and it takes…', o: ['2× the time', '4× the time', 'the same time'], w: '$t = u_0/|a|$: linear in $u_0$. 4 s against 2 s.', at: 4.4 },
  { q: 'Speed and stopping distance given; time not given, not asked. Use…', o: ['$u^2 = u_0^2 + 2a(x - x_0)$', '$x = x_0 + u_0t + \\tfrac12at^2$', '$u = u_0 + at$'], w: 'Pick the equation that leaves out the one quantity you neither know nor want: here t.', at: 4.4 },
] }; };
const BR_T = () => retry(() => {
  const u0 = R(10, 30), d = R(Math.ceil((u0 * u0) / 16), Math.floor((u0 * u0) / 6)); const a = -(u0 * u0) / (2 * d), t = u0 / -a;
  const k = pick([1.5, 2, 3]);
  const fig = (s) => svg(ground(14, 346, 120) + car(80, 120, true) + arr(63, 90, 63 + 60, 90, { lab: 'u₀', dy: -2 }) + line(80, 140, 330, 140, { c: '#999', dash: '3 3' }) + txt(205, 156, `${d} m to stop`, { size: 12, c: '#777' }) + line(330, 110, 330, 146, { c: '#999' }), 360, 170);
  const steps = [
    { part: 'a', q: `A car at ${u0} m/s brakes and stops in ${d} m. Which equation?`, o: ['$u^2 = u_0^2 + 2a\\Delta x$', '$u = u_0 + at$', '$\\Delta x = u_0t + \\tfrac12at^2$'], w: 'No time given, none asked: the equation without t.', line: `$0 = ${u0}^2 + 2a(${d})$` },
    { part: 'b', q: 'The acceleration:', o: nopts(a, [-a, -u0 / (2 * d), -(u0 * u0) / d], 'm/s²'), w: 'Negative: it points against the motion.', line: `$a = -\\dfrac{${u0}^2}{2(${d})} = ${f3(a).replace('−', '-')}$ m/s²` },
    { part: 'c', q: 'How long does it take to stop?', o: nopts(t, [d / u0, (4 * d) / u0, u0 / (2 * -a)], 's'), w: '$u = u_0 + at$ with $u = 0$. Or: average speed $u_0/2$ over $d$.', line: `$t = \\dfrac{${u0}}{${f3(-a)}} = ${f3(t)}$ s` },
    { part: 'd', q: 'Its speed halfway, after the first half of the distance:', o: nopts(u0 / Math.SQRT2, [u0 / 2, u0 / 4, 0.75 * u0], 'm/s'), w: '$u^2 = u_0^2 + 2a\\frac{d}{2} = \\frac{u_0^2}{2}$, so $u = u_0/\\sqrt2$, more than half: it spends less time in the first half.', line: `$u_{1/2} = ${u0}/\\sqrt2 = ${f3(u0 / Math.SQRT2)}$ m/s` },
    { part: 'e', q: `Same brakes, but starting at ${k}× the speed. Stopping distance:`, o: nopts(k * k * d, [k * d, 2 * k * d, d + k], 'm'), w: `Distance goes with $u_0^2$: ${k * k}× as far.`, line: `<b>$\\Delta x = ${k}^2 \\cdot ${d} = ${f3(k * k * d)}$ m</b>` },
  ];
  if (steps.some((s) => !s.o)) return null;
  return { title: 'Stopping distance', again: true, fig, steps };
});

/* ---- 03 Free fall: up off a cliff, and down past it ---- */
const FU = 14.7, FH = 25, FT = (FU + Math.sqrt(FU * FU + 2 * g * FH)) / g;
const fy = (t) => FU * t - 0.5 * g * t * t, fu = (t) => FU - g * t;
function fallFig(t) {
  const Y = (y) => 24 + (11.1 - y) * 4.1, bxp = (tt) => 112 + tt * 4;
  let s = `<path d="M10 ${N1(Y(0))}H96V${N1(Y(-FH))}" fill="none" stroke="#111" stroke-width="1.4"/>` + ground(96, 200, Y(-FH));
  for (let x = 14; x < 96; x += 9) s += line(x, Y(0) + 1, x - 6, Y(0) + 7, { c: '#C9C9C9', w: 1 });
  s += line(82, Y(0), 82, Y(-FH), { c: '#999', dash: '3 3' }) + txt(76, (Y(0) + Y(-FH)) / 2, '25 m', { a: 'end', size: 11, c: '#777' });
  for (let k = 0; k * 0.35 < t - 0.01; k++) s += `<circle cx="${N1(bxp(k * 0.35))}" cy="${N1(Y(fy(k * 0.35)))}" r="5" fill="#1F4FE0" fill-opacity=".14"/>`;
  const tt = Math.min(t, FT), y = fy(tt), u = fu(tt), xx = bxp(tt);
  s += ball(xx, Y(y), 8);
  if (Math.abs(u) > 0.4) s += arr(xx + 14, Y(y), xx + 14, Y(y) - u * 2.4, { lab: 'u', dx: 8 });
  s += arr(xx - 14, Y(y) - 2, xx - 14, Y(y) + 22, { c: '#111', w: 1.8, lab: 'g', dx: -8 });
  s += plot({ x: 220, y: 30, w: 126, h: 160, T: FT, f: fu, lo: -27, hi: 16, t: tt, lab: 'u' });
  return svg(s, 360, 200);
}
const FA_W = () => ({ dur: FT, draw: fallFig, read: (t) => [['t', fx(Math.min(t, FT)) + ' s'], ['y', rv(fy(Math.min(t, FT)), 'm')], ['u', rv(fu(Math.min(t, FT)), 'm/s')], ['a', '−9.80 m/s²']], cap: (t) => (Math.abs(t - 1.5) < 0.15 ? 'Top: u = 0, but a is still −9.8 m/s².' : t < 1.5 ? 'Going up, slowing down.' : Math.abs(t - 3) < 0.18 ? 'Back past the edge: 14.7 m/s, now downward.' : t < 3 ? 'Coming down, speeding up.' : t < FT - 0.05 ? 'Still a = −9.8 m/s², all the way.' : 'Ground: 26.6 m/s.') });
const FA_P = () => { const W = FA_W(); return { title: 'Free fall', scene: W, steps: [
  { q: 'Thrown up at 14.7 m/s. At the very top, the acceleration is…', o: ['9.8 m/s², down', 'zero', '9.8 m/s², up'], w: 'Only u is zero at the top. Gravity never switches off: the u–t line keeps its slope.', at: 0, to: 1.5 },
  { q: 'As it falls past the cliff edge again, its speed is…', o: ['14.7 m/s, the launch speed', 'zero', 'more than 14.7 m/s'], w: 'Same height, same speed, opposite direction (no air).', at: 1.5, to: 3.0 },
  { q: 'Time up to the top compared with the time back down to the edge:', o: ['equal, 1.5 s each', 'up is longer', 'down is longer'], w: 'The motion is symmetric about the top.', at: 3.0, to: FT },
  { q: 'For the whole flight, which one equation finds the time to the ground?', o: ['$y = u_0t - \\tfrac12gt^2$ with $y = -25$ m', '$y = -\\tfrac12gt^2$ with $y = -25$ m', '$t = u_0/g$'], w: 'One stage is enough: put y = −25 m (below the start) and solve the quadratic. Take the positive root.', at: FT },
] }; };
const FA_T = () => retry(() => {
  const u0 = R(8, 20), h = R(10, 40);
  const tt = u0 / g, H = (u0 * u0) / (2 * g), uf_ = Math.sqrt(u0 * u0 + 2 * g * h), T = (u0 + uf_) / g;
  const fig = () => svg(`<path d="M10 70H130V180" fill="none" stroke="#111" stroke-width="1.4"/>` + ground(130, 346, 180) + ball(150, 62, 8) + arr(166, 62, 166, 22, { lab: 'u₀', dx: 10 }) + line(118, 70, 118, 180, { c: '#999', dash: '3 3' }) + txt(112, 130, h + ' m', { a: 'end', size: 12, c: '#777' }), 360, 196);
  const steps = [
    { part: 'a', q: `A stone is thrown straight up at ${u0} m/s from the edge of a ${h} m cliff. Time to the top:`, o: nopts(tt, [u0 * g, u0 / (2 * g), (2 * u0) / g], 's'), w: '$u = u_0 - gt$ with $u = 0$.', line: `$t_{top} = ${u0}/9.8 = ${f3(tt)}$ s` },
    { part: 'b', q: 'Highest point above the cliff edge:', o: nopts(H, [(u0 * u0) / g, u0 / (2 * g), H + h], 'm'), w: '$0 = u_0^2 - 2gy$: no time needed.', line: `$y_{max} = \\dfrac{${u0}^2}{2(9.8)} = ${f3(H)}$ m` },
    { part: 'c', q: 'Speed when it hits the ground below:', o: nopts(uf_, [Math.sqrt(2 * g * h), u0 + Math.sqrt(2 * g * h), Math.sqrt(Math.abs(u0 * u0 - 2 * g * h))], 'm/s'), w: `$u^2 = u_0^2 + 2g(${h})$: the throw's speed comes back, plus the cliff.`, line: `$u = \\sqrt{${u0}^2 + 2(9.8)(${h})} = ${f3(uf_)}$ m/s` },
    { part: 'd', q: 'Total time in the air:', o: nopts(T, [Math.sqrt((2 * h) / g), (uf_ - u0) / g, tt + Math.sqrt((2 * h) / g)], 's'), w: 'From $u = u_0 - gt$ with $u = -' + f3(uf_) + '$ m/s (down), or the positive root of $-' + h + ' = ' + u0 + 't - 4.9t^2$.', line: `<b>$t = \\dfrac{${u0} + ${f3(uf_)}}{9.8} = ${f3(T)}$ s</b>` },
  ];
  if (steps.some((s) => !s.o)) return null;
  const yh = Math.ceil((uf_ * 1.2) / 5) * 5, tv = 0.24 * yh;
  steps.push({ part: 'e', q: 'Draw its velocity from the throw to the ground (up is +).', gap: 'freefall', sketch: { x: [0, T], y: [-yh, yh], f: (t) => u0 - g * t, xl: 't (s)', yl: 'u (m/s)', checks: [
    [`It starts at +${u0} m/s.`, (u) => Math.abs(u[0] - u0) < tv],
    [`It passes zero once, at the top (${f3(tt)} s).`, (u, xs) => { const z = SK.zeros(u, xs); return z.length === 1 && Math.abs(z[0] - tt) < 0.13 * T; }],
    [`It ends at −${f3(uf_)} m/s: faster than it left.`, (u) => Math.abs(u[u.length - 1] + uf_) < tv],
    ['It is one straight line: the slope is −9.8 all the way, even at the top.', (u, xs) => SK.straight(u, xs, -1)],
  ] }, w: `One straight line of slope −9.8: +${u0} m/s at the throw, 0 at the top, −${f3(uf_)} m/s at the ground.`, line: '$u$–$t$: one straight line, slope $-9.8$' });
  steps.push({ q: TW + 'The stone is twice as heavy. Its time in the air is…', o: ['the same', 'half as long', 'twice as long'], w: 'Mass is in none of these equations: with no air, every stone falls with the same $g$.', gap: 'freefall' });
  return { title: 'Up off a cliff', again: true, fig, steps };
});

const LAB = { key: 'p150line', title: 'Straight line', plates: [
  { id: 'graphs', title: 'x–t and u–t graphs', watch: GR_W, predict: GR_P, turn: GR_T },
  { id: 'brake', title: 'Braking distance', watch: BR_W, predict: BR_P, turn: BR_T },
  { id: 'fall', title: 'Free fall', watch: FA_W, predict: FA_P, turn: FA_T },
] };

/* ---- 13 Dec 2026, lecture-by-lecture research: sketch u–t before the equations, gaps named, and an exam problem
   (mock midterm Q2, the rocket with an engine and then free fall). ---- */
LAB.gaps = pgaps(['slope', 'freefall', 'not']);
LAB.sheet = psheet(['k1', 'k2', 'k3', 'graph']);
dress(LAB, { graphs: ['slope', 'slope'], brake: ['not', 'not'], fall: ['freefall', 'freefall'] }, {
  graphs: () => ({ nofig: true, q: 'From rest the car speeds up at 2 m/s² for 3 s, cruises until 6 s, then brakes at 2 m/s² to a stop. Sketch its u–t graph first.', graph: { T: 10, lo: 0, hi: 8, lab: 'u (m/s)', tl: 't (s)', pts: [[0, 0, 'fix'], [3, 6, 'y', 'At 3 s', 'slope'], [6, 6, 'y', 'At 6 s', 'slope'], [9, 0, 'xy', 'The stop', 'slope']] }, w: 'Slope 2 up to 6 m/s, flat, slope −2 down to 0 at 9 s.' }),
});
function rocket(fresh) {
  const A = fresh ? pick([10, 12, 15, 20]) : 15, t1 = fresh ? pick([3, 4, 5]) : 4, u1 = A * t1, h1 = 0.5 * A * t1 * t1, hm = h1 + (u1 * u1) / (2 * g), tt = t1 + u1 / g, tf = Math.sqrt((2 * hm) / g), tot = tt + tf, us = Math.sqrt(2 * g * hm);
  const fig = (st) => xsvg(ground(14, 346, 196) + `<path d="M176 ${st === 'top' ? 40 : st === 'burn' ? 110 : 160}l4 -18l4 18z" fill="#1F4FE0"/>` + `<rect x="176" y="${st === 'top' ? 40 : st === 'burn' ? 110 : 160}" width="8" height="26" fill="url(#gpane)" stroke="#1F4FE0"/>` + (st === 'burn' ? `<path d="M178 ${136}l2 14l2 -14z" fill="#C9C9C9"/>` : '') + txt(200, 186, 'launch pad', { a: 'start', size: 11, c: '#777' }));
  return { marks: 14, text: `A model rocket is launched straight up from rest. Its engine gives it a constant upward acceleration of ${A}.0 m/s² for ${t1}.00 s; then the engine stops and it is in free fall. Ignore air resistance.`,
    parts: [['a', 4, 'Find its height and velocity when the engine stops.'], ['b', 3, 'Find its maximum height.'], ['c', 2, 'How long after launch does it reach the maximum height?'], ['d', 5, 'Find the total time in the air, and its speed just before it hits the ground.']],
    fig, states: { burn: 'engine on', top: 'free fall' }, trap: 'The engine stopping does not stop the rocket: it keeps rising at $' + u1 + '$ m/s and slows with $a = -9.8$ m/s². And the fall starts from the top, not from where the engine stopped.',
    steps: [
      { part: 'a', use: 'k2', state: 'burn', q: 'Height when the engine stops =', num: { v: h1, u: 'm', miss: [[A * t1 * t1, 'not', 'The ½ in $\\tfrac12at^2$ is missing.'], [u1, 'slope', 'That is its speed then.']] }, w: 'From rest: $y = \\tfrac12at^2$.', line: `$y_1 = \\tfrac12(${A})(${t1})^2 = ${f3(h1)}$ m`, gap: 'not' },
      { part: 'a', use: 'k1', state: 'burn', q: 'Velocity when the engine stops =', num: { v: u1, u: 'm/s', miss: [[u1 - g * t1, 'freefall', 'While the engine runs, a = ' + A + ' m/s² up (it already includes gravity).']] }, w: '$u = at$.', line: `$u_1 = (${A})(${t1}) = ${u1}$ m/s`, gap: 'freefall' },
      { part: 'b', use: 'graph', state: 'top', q: 'Sketch u–t from launch to the top.', graph: { T: Math.ceil(tt * 1.15), lo: 0, hi: Math.ceil((u1 * 1.2) / 10) * 10, lab: 'u (m/s)', tl: 't (s)', pts: [[0, 0, 'fix'], [t1, u1, 'y', 'Engine off', 'slope'], [tt, 0, 'xy', 'The top', 'freefall']], area: true }, w: `Up with slope ${A} to ${u1} m/s at ${t1} s, then down with slope −9.8 to 0. The shaded area is the height.`, gap: 'freefall' },
      { part: 'b', use: 'k3', why: true, state: 'top', q: 'Maximum height =', num: { v: hm, u: 'm', miss: [[(u1 * u1) / (2 * g), 'freefall', 'That is only the climb after the engine stops: add the ' + f3(h1) + ' m.'], [h1 + (u1 * u1) / (2 * A), 'freefall', 'After the engine stops, a = −9.8, not −' + A + '.'], [h1, 'freefall', 'It keeps rising after the engine stops.']] }, w: '$0 = u_1^2 - 2g\\Delta y$, then add $y_1$.', line: `$y_{max} = ${f3(h1)} + \\dfrac{${u1}^2}{2(9.8)} = ${f3(hm)}$ m`, gap: 'freefall' },
      { part: 'c', use: 'k1', state: 'top', q: 'Time from launch to the top =', num: { v: tt, u: 's', miss: [[t1, 'freefall', 'It is still rising when the engine stops.'], [u1 / g, 'freefall', 'That is only the coast: add the ' + t1 + ' s of burn.']] }, w: '$0 = u_1 - 9.8t$, plus the burn.', line: `$t_{top} = ${t1} + ${u1}/9.8 = ${f3(tt)}$ s`, gap: 'freefall' },
      { part: 'd', use: 'k2', state: 'top', q: 'Total time in the air =', num: { v: tot, u: 's', miss: [[2 * tt, 'freefall', 'Not symmetric: the way up had an engine. Fall from the top: $y_{max} = \\tfrac12gt^2$.'], [tf, 'freefall', 'That is the fall alone: add the time to the top.']] }, w: 'Fall from rest at the top.', line: `$t_{fall} = \\sqrt{2(${f3(hm)})/9.8} = ${f3(tf)}$ s, total $${f3(tot)}$ s`, gap: 'freefall' },
      { part: 'd', use: 'k3', state: 'top', q: 'Speed just before it hits the ground =', num: { v: us, u: 'm/s', miss: [[u1, 'freefall', 'It falls from higher than where the engine stopped, so it lands faster.']] }, w: '$u^2 = 2gy_{max}$.', line: `$u = \\sqrt{2(9.8)(${f3(hm)})} = ${f3(us)}$ m/s`, gap: 'freefall' },
    ] };
}
LAB.exams = [{ id: 'rocket', src: 'MM Q2', title: 'A rocket: engine, then free fall', make: rocket }];
