/* PHYS-150 · Lecture 7 · Potential energy and energy conservation. Energy bars that trade K for U on a track,
   friction as W_other (heat), a spring launcher. Sheet: K1 + U1 (+ W_other) = K2 + U2, W_el, ΔK + ΔU + ΔU_int = 0. */
/* a stacked bar: parts [[value, kind]] bottom up, with a label */
function stack(x, base, parts, max, hmax, lab, bw = 26) {
  let y = base, s = '';
  for (const [v, kind] of parts) { const h = (Math.max(0, v) / max) * hmax; if (h > 0.3) s += `<rect x="${N1(x)}" y="${N1(y - h)}" width="${bw}" height="${N1(h)}" fill="${kind === 'heat' ? '#CFCFCF' : kind === 'pane' ? 'url(#gpane)' : '#1F4FE0'}" stroke="#1F4FE0" stroke-opacity="${kind === 'heat' ? 0 : 0.5}"/>`; y -= h; }
  return s + txt(x + bw / 2, base + 15, lab, { size: 12, it: true });
}
/* a scene on a profile y(x): integrate the motion once, then look it up by t */
function onTrack(y, dy, x0, xEnd, decel = () => 0, u0 = 0) {
  const dt = 0.002, rows = [[0, x0, u0]]; let x = x0, u = u0, t = 0, Etop = 0.5 * u0 * u0 + g * y(x0);
  let heat = 0;
  while (x < xEnd && t < 30) {
    const sl = Math.sqrt(1 + dy(x) ** 2), a = decel(x);
    if (a) { u = Math.max(0, u - a * dt); heat += a * u * dt; if (u === 0) break; }
    else u = Math.sqrt(Math.max(0.0004, 2 * (Etop - heat - g * y(x))));
    x += (u / sl) * dt; t += dt; rows.push([t, x, u]);
  }
  const T = t;
  const at = (tt) => { const r = rows[Math.min(rows.length - 1, Math.max(0, Math.round(tt / dt)))]; return { x: r[1], u: r[2] }; };
  return { T, at };
}

/* ---- 01 A smooth track ---- */
const TY = (x) => (x < 10 ? 2.5 * (1 + Math.cos((Math.PI * x) / 10)) : x < 20 ? 1.5 * (1 - Math.cos((2 * Math.PI * (x - 10)) / 10)) : 0);
const TD = (x) => (x < 10 ? -2.5 * (Math.PI / 10) * Math.sin((Math.PI * x) / 10) : x < 20 ? 1.5 * ((2 * Math.PI) / 10) * Math.sin((2 * Math.PI * (x - 10)) / 10) : 0);
const TRK = onTrack(TY, TD, 0.25, 28);
const TX = (x) => 18 + x * 11.6, TYp = (y) => 124 - y * 18;
const tTo = (xx) => { for (let t = 0; t < TRK.T; t += 0.01) if (TRK.at(t).x >= xx) return t; return TRK.T; };
const T_BOT = tTo(10), T_HILL = tTo(15), T_END = TRK.T;
function trackFig(t) {
  const { x, u } = TRK.at(t), y = TY(x), K = 0.5 * u * u, U = g * y, E = g * TY(0.25);
  let p = ''; for (let k = 0; k <= 140; k++) { const xx = (28 * k) / 140; p += (k ? 'L' : 'M') + N1(TX(xx)) + ' ' + N1(TYp(TY(xx))); }
  let s = `<path d="${p}L${N1(TX(28))} 128L${N1(TX(0))} 128Z" fill="#F4F6FD"/><path d="${p}" fill="none" stroke="#111" stroke-width="1.6"/>`;
  s += txt(TX(0) + 4, TYp(5) - 8, '5 m', { a: 'start', size: 11, c: '#777' }) + txt(TX(15), TYp(3) - 10, '3 m', { size: 11, c: '#777' });
  const n = [-TD(x), 1], nl = Math.hypot(...n); s += ball(TX(x) + (n[0] / nl) * 8, TYp(y) - (n[1] / nl) * 8, 8);
  s += line(110, 216, 300, 216, { w: 1 });
  s += stack(130, 216, [[K, 'on']], E, 56, 'K') + stack(180, 216, [[U, 'pane']], E, 56, 'U') + stack(240, 216, [[U, 'pane'], [K, 'on']], E, 56, 'K + U');
  return svg(s, 360, 236);
}
const TR_W = () => ({ dur: T_END, draw: trackFig, read: (t) => { const { x, u } = TRK.at(t); return [['u', rv(u, 'm/s')], ['K', rv(0.5 * u * u, 'J')], ['U', rv(g * TY(x), 'J')]]; }, cap: () => '1 kg, no friction: K + U stays 49.0 J.' });
const TR_P = () => { const W = TR_W(); return { title: 'Energy on a track', scene: W, steps: [
  { q: 'Released from 5 m. Its speed at the lowest point depends on…', o: ['only the height dropped', 'the shape of the track', 'the mass'], w: '$mgh = \\tfrac12mu^2$: the mass cancels and the shape never enters. $u = \\sqrt{2(9.8)(5)} = 9.90$ m/s.', at: 0, to: T_BOT },
  { q: 'The hill is 3 m, lower than the 5 m start. At its top the bead…', o: ['still moves', 'stops', 'rolls back'], w: 'It still has $mg(5 - 3) = 19.6$ J of K there: $u = 6.26$ m/s.', at: T_BOT, to: T_HILL },
  { q: 'On the flat at the end (height 0), its speed is…', o: ['9.90 m/s, as at the first dip', '6.26 m/s', 'zero'], w: 'Same height, same U, so same K. The hill on the way changed nothing.', at: T_HILL, to: T_END },
  { q: 'Could it get over a 6 m hill?', o: ['no: K would have to be negative', 'yes, if it goes fast enough at the dip', 'yes, always'], w: 'With no friction and starting at rest, it can never rise above its starting height.', at: T_END },
] }; };
const TR_T = () => retry(() => {
  const m = pick([0.5, 1, 2, 5, 20, 50]), h1 = pick([4, 5, 6, 8, 10, 12, 15]), h2 = pick([1, 2, 3, 4, 5, 6, 8].filter((v) => v < h1 - 0.5));
  const uA = Math.sqrt(2 * g * h1), uB = Math.sqrt(2 * g * (h1 - h2)), KB = m * g * (h1 - h2), u0 = pick([3, 4, 5, 6]), hmax = h1 + (u0 * u0) / (2 * g);
  const fig = () => svg(`<path d="M20 40C80 40 90 170 150 170S230 ${N1(170 - (h2 / h1) * 130)} 260 ${N1(170 - (h2 / h1) * 130)}S310 170 340 170" fill="none" stroke="#111" stroke-width="1.6"/>` + ball(28, 32, 8) + txt(20, 24, `A, ${h1} m`, { a: 'start', size: 11, c: '#777' }) + txt(150, 186, 'bottom', { size: 11, c: '#777' }) + txt(260, 170 - (h2 / h1) * 130 - 14, `B, ${h2} m`, { size: 11, c: '#777' }), 360, 196);
  const steps = [
    { part: 'a', q: `A ${m} kg cart starts from rest at A, ${h1} m up a smooth track. Speed at the bottom:`, o: nopts(uA, [2 * g * h1, Math.sqrt(g * h1), g * h1], 'm/s'), w: '$K_1 + U_1 = K_2 + U_2$: $mgh_1 = \\tfrac12mu^2$.', line: `$u = \\sqrt{2(9.8)(${h1})} = ${f3(uA)}$ m/s` },
    { part: 'b', q: `Speed at B, ${h2} m up:`, o: nopts(uB, [Math.sqrt(2 * g * h2), uA - Math.sqrt(2 * g * h2), Math.sqrt(2 * g * (h1 + h2))], 'm/s'), w: 'Only the drop from A to B counts.', line: `$u_B = \\sqrt{2(9.8)(${h1} - ${h2})} = ${f3(uB)}$ m/s` },
    { part: 'c', q: 'Its kinetic energy at B:', o: nopts(KB, [m * g * h1, m * g * h2, 0.5 * m * uB], 'J'), w: '$K_B = mg(h_1 - h_2)$.', line: `$K_B = (${m})(9.8)(${h1 - h2}) = ${f3(KB)}$ J` },
    { part: 'd', q: `Pushed off A at ${u0} m/s instead, the highest point it could reach:`, o: nopts(hmax, [h1, h1 + u0 / (2 * g), (u0 * u0) / (2 * g)], 'm'), w: 'Now $K_1 \\neq 0$: $\\tfrac12u_0^2 + gh_1 = gh$.', line: `<b>$h = ${h1} + \\dfrac{${u0}^2}{2(9.8)} = ${f3(hmax)}$ m</b>` },
  ];
  if (steps.some((s) => !s.o)) return null;
  steps.push({ q: TW + 'The same track, a block twice as heavy. Its speed at each point is…', o: ['the same', 'half', '$\\sqrt2$ times larger'], w: 'On a smooth track $mgh = \\tfrac12mu^2$, and $m$ cancels.' });
  return { title: 'Smooth track', again: true, fig, steps };
});

/* ---- 02 Friction: W_other turns into heat ---- */
const FMU = 0.4;
const RY = (x) => (x < 8 ? 2.5 * (1 + Math.cos((Math.PI * x) / 8)) : 0);
const RD = (x) => (x < 8 ? -2.5 * (Math.PI / 8) * Math.sin((Math.PI * x) / 8) : 0);
const RTK = onTrack(RY, RD, 0.25, 30, (x) => (x >= 8 ? FMU * g : 0));
const RX = (x) => 18 + x * 15, RYp = (y) => 124 - y * 18;
const R_BOT = (() => { for (let t = 0; t < RTK.T; t += 0.01) if (RTK.at(t).x >= 8) return t; return RTK.T; })();
function roughFig(t) {
  const { x, u } = RTK.at(t), y = RY(x), K = 0.5 * u * u, U = g * y, E = g * RY(0.25), H = Math.max(0, E - K - U);
  let p = ''; for (let k = 0; k <= 100; k++) { const xx = (21.5 * k) / 100; p += (k ? 'L' : 'M') + N1(RX(xx)) + ' ' + N1(RYp(RY(xx))); }
  let s = `<path d="${p}L${N1(RX(21.5))} 128L${N1(RX(0))} 128Z" fill="#F4F6FD"/><path d="${p}" fill="none" stroke="#111" stroke-width="1.6"/>`;
  for (let xx = 8.3; xx < 21.5; xx += 0.6) s += line(RX(xx), 124, RX(xx) - 3, 129, { c: '#999', w: 1 });
  s += txt(RX(14.5), 144, 'rough, μₖ = 0.40', { size: 11, c: '#777' }) + txt(RX(0) + 4, RYp(5) - 8, '5 m', { a: 'start', size: 11, c: '#777' });
  const bw = 26, bh = 18, ang = Math.atan(-RD(x)) / DEG; s += box(RX(x) - bw / 2, RYp(y) - bh, bw, bh, { rot: ang, cx: RX(x), cy: RYp(y) });
  s += line(90, 220, 320, 220, { w: 1 });
  s += stack(104, 220, [[K, 'on']], E, 56, 'K') + stack(148, 220, [[U, 'pane']], E, 56, 'U') + stack(192, 220, [[H, 'heat']], E, 56, 'heat') + stack(256, 220, [[U, 'pane'], [K, 'on'], [H, 'heat']], E, 56, 'total');
  return svg(s, 360, 240);
}
const RO_W = () => ({ dur: RTK.T + 0.3, draw: roughFig, read: (t) => { const { x, u } = RTK.at(t); return [['u', rv(u, 'm/s')], ['K', rv(0.5 * u * u, 'J')], ['U', rv(g * RY(x), 'J')], ['heat', rv(Math.max(0, g * RY(0.25) - 0.5 * u * u - g * RY(x)), 'J')]]; }, cap: (t) => (t < R_BOT ? 'Smooth ramp: U becomes K.' : RTK.at(t).u > 0.05 ? 'Rough floor: K becomes heat. W_other = −μₖmgd.' : 'Stopped after 12.5 m = h/μₖ. The total never changed.') });
const RO_P = () => { const W = RO_W(); return { title: 'Friction', scene: W, steps: [
  { q: 'Down a smooth 5 m ramp. At the bottom, u =', o: ['$\\sqrt{2gh}$ = 9.90 m/s', '$gh$ = 49 m/s', '$2gh$ = 98 m/s'], w: 'All of U became K.', at: 0, to: R_BOT },
  { q: 'On the rough floor, its energy goes into…', o: ['heat in the floor and block', 'U', 'nowhere: it is destroyed'], w: '$\\Delta K + \\Delta U + \\Delta U_{int} = 0$: nothing is lost, it is turned into internal energy.', at: R_BOT, to: RTK.T + 0.3 },
  { q: 'It stops after $d = h/\\mu_k$. From twice the height it slides…', o: ['twice as far', '4× as far', 'the same distance'], w: '$mgh = \\mu_kmgd$: d is in proportion to h.', at: RTK.T + 0.3 },
  { q: 'With friction, the sheet line to use is…', o: ['$K_1 + U_1 + W_{other} = K_2 + U_2$', '$K_1 + U_1 = K_2 + U_2$', '$W = Fs\\cos\\varphi$ alone'], w: '$W_{other}$ is the work of every force that is not gravity or a spring: here $-\\mu_kmgd$.', at: RTK.T + 0.3 },
] }; };
const RO_T = () => retry(() => {
  const m = pick([1, 2, 3, 5, 10]), h = pick([2, 3, 4, 5, 6, 8]), mu = pick([0.2, 0.25, 0.3, 0.4, 0.5]), Wr = -pick([10, 15, 20, 25, 30]) / 100 * m * g * h;
  const u = Math.sqrt(2 * g * h), d = h / mu, u2 = Math.sqrt((2 * (m * g * h + Wr)) / m), d2 = (m * g * h + Wr) / (mu * m * g);
  const fig = () => svg(`<path d="M20 40C70 40 90 140 140 140H340" fill="none" stroke="#111" stroke-width="1.6"/>` + box(20, 22, 24, 18, { lab: '' }) + txt(14, 92, h + ' m', { a: 'start', size: 12, c: '#777' }) + txt(240, 158, `rough, μₖ = ${mu}`, { size: 12, c: '#777' }), 360, 170);
  const steps = [
    { part: 'a', q: `A ${m} kg block slides from rest down a smooth curved ramp ${h} m high. Speed at the bottom:`, o: nopts(u, [g * h, Math.sqrt(g * h), 2 * g * h], 'm/s'), w: '$mgh = \\tfrac12mu^2$.', line: `$u = \\sqrt{2(9.8)(${h})} = ${f3(u)}$ m/s` },
    { part: 'b', q: `Then a rough floor, $\\mu_k = ${mu}$. Over a distance d, $W_{other}$ =`, o: ['$-\\mu_kmgd$', '$+\\mu_kmgd$', '$-mgd$'], w: 'Friction, against the motion, with $N = mg$.', line: '$W_{other} = -\\mu_kmgd$' },
    { part: 'c', q: 'How far does it slide before stopping?', o: nopts(d, [mu * h, h / (2 * mu), (u * u) / (mu * g)], 'm'), w: '$K_1 + U_1 + W_{other} = K_2 + U_2$ from the top to the stop: $mgh - \\mu_kmgd = 0$.', line: `$d = h/\\mu_k = ${f3(d)}$ m` },
    { part: 'd', q: `Now the ramp is rough too: friction on it does ${f3(Wr)} J. Speed at the bottom:`, o: nopts(u2, [u, Math.sqrt((2 * (m * g * h - Wr)) / m), Math.sqrt(2 * (g * h + Wr))], 'm/s'), w: '$mgh + W_{other} = \\tfrac12mu^2$, with $W_{other} \\lt 0$.', line: `$u = \\sqrt{2(${f3(m * g * h)} ${'-'} ${f3(-Wr)})/${m}} = ${f3(u2)}$ m/s` },
    { part: 'e', q: 'And now it slides on the floor for…', o: nopts(d2, [d, d - d2, d2 * 2], 'm'), w: 'Less energy reaches the floor.', line: `<b>$d = \\dfrac{${f3(m * g * h + Wr)}}{${mu}(${m})(9.8)} = ${f3(d2)}$ m</b>` },
  ];
  if (steps.some((s) => !s.o)) return null;
  return { title: 'Ramp and rough floor', again: true, fig, steps };
});

/* ---- 03 Spring launcher, straight up ---- */
const LK = 400, LM = 0.5, LX = 0.2, LUe = 0.5 * LK * LX * LX;
const lstep = (s, dt) => { const a = -g + (s.y < 0 ? (-LK * s.y) / LM : 0); const u = s.u + a * dt; return { y: s.y + u * dt, u }; };
const LT = (() => { let s = { y: -LX, u: 0 }, t = 0, up = false; while (t < 5) { s = lstep(s, 0.0005); t += 0.0005; if (s.u > 0) up = true; if (up && s.u < 0 && s.y <= -LX + 1e-4) break; } return t; })();
const LSIM = sim(lstep, { y: -LX, u: 0 }, LT, 0.0005);
const LTOP = (() => { let best = 0, bt = 0; for (let t = 0; t < LT; t += 0.002) { const y = LSIM(t).y; if (y > best) { best = y; bt = t; } } return bt; })();
const LLEAVE = (() => { for (let t = 0; t < LT; t += 0.0005) if (LSIM(t).y >= 0) return t; return 0; })();
const vspring = (x, y1, y2, n = 9, amp = 9) => { const L = y2 - y1; let d = `M${x} ${N1(y1)}`; for (let k = 0; k < n; k++) d += `L${N1(x + (k % 2 ? amp : -amp))} ${N1(y1 + (L * (k + 0.5)) / n)}`; d += `L${x} ${N1(y2)}`; return `<path d="${d}" fill="none" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/>`; };
function launchFig(t) {
  const { y, u } = LSIM(Math.min(t, LT)), Y = (yy) => 200 - (yy + 0.45) * 92, cx = 90;
  const top = Math.min(0, y);
  let s = ground(30, 150, 200) + vspring(cx, 200, Y(top)) + line(cx - 16, Y(top), cx + 16, Y(top), { w: 2.4 });
  s += line(cx + 28, Y(0), cx + 44, Y(0), { c: '#999' }) + txt(cx + 48, Y(0) + 4, 'natural length', { a: 'start', size: 10, c: '#999', w: 700 });
  s += ball(cx, Y(y) - 10, 10);
  if (Math.abs(u) > 0.3) s += arr(cx + 22, Y(y) - 10, cx + 22, Y(y) - 10 - u * 6, { lab: 'u', dx: 8 });
  const Ue = y < 0 ? 0.5 * LK * y * y : 0, K = 0.5 * LM * u * u, Ug = LM * g * (y + LX);
  s += line(206, 190, 346, 190, { w: 1 }) + stack(214, 190, [[Ue, 'pane']], LUe, 120, 'U el') + stack(256, 190, [[K, 'on']], LUe, 120, 'K') + stack(298, 190, [[Ug, 'pane']], LUe, 120, 'U grav');
  return svg(s, 360, 210);
}
const LA_W = () => ({ dur: LT, speed: 0.35, draw: launchFig, read: (t) => { const { y, u } = LSIM(Math.min(t, LT)); return [['height', rv(y + LX, 'm')], ['u', rv(u, 'm/s')]]; }, cap: (t) => (t < LLEAVE ? 'The spring’s ½kx² turns into K and U.' : Math.abs(t - LTOP) < 0.06 ? 'Top: all 8.00 J is gravitational U. 1.63 m up.' : 'Free flight: K and U trade, the sum stays 8.00 J.') });
const LA_P = () => { const W = LA_W(); return { title: 'Spring launcher', scene: W, steps: [
  { q: 'k = 400 N/m pressed 0.20 m: 8.0 J stored. At the top of the flight, the 8.0 J is…', o: ['all gravitational U', 'all kinetic', 'back in the spring'], w: 'At the top u = 0 and the spring is far below: $\\tfrac12kx^2 = mgh$, h = 1.63 m above the start.', at: 0, to: LTOP },
  { q: 'Press it twice as far. The height gained is about…', o: ['4× as much', '2× as much', 'the same'], w: '$\\tfrac12kx^2$: double x, four times the energy, four times the height (measured from the start).', at: LTOP },
  { q: 'Where is the ball fastest?', o: ['a little before it leaves the spring', 'at full compression', 'at the top'], w: 'It speeds up while the spring pushes harder than gravity pulls; fastest where $kx = mg$, just below natural length.', at: LTOP, to: LT },
] }; };
const LA_T = () => retry(() => {
  const k = pick([200, 300, 400, 500, 600, 800, 1000]), x = pick([0.05, 0.08, 0.1, 0.12, 0.15, 0.2]), m = pick([0.05, 0.1, 0.2, 0.25, 0.5]);
  const Ue = 0.5 * k * x * x, h = Ue / (m * g), u = Math.sqrt((2 * (Ue - m * g * x)) / m);
  if (Ue <= m * g * x * 1.2) return null;
  const fig = () => svg(ground(30, 150, 180) + vspring(90, 180, 120) + line(74, 120, 106, 120, { w: 2.4 }) + ball(90, 110, 10) + txt(120, 124, `pressed ${x} m`, { a: 'start', size: 12, c: '#777' }), 360, 196);
  const steps = [
    { part: 'a', q: `A ${m} kg ball sits on a spring, k = ${k} N/m, pressed down ${x} m. Energy stored:`, o: nopts(Ue, [k * x, k * x * x, 0.5 * k * x], 'J'), w: '$U_{el} = \\tfrac12kx^2$.', line: `$U_{el} = \\tfrac12(${k})(${x})^2 = ${f3(Ue)}$ J` },
    { part: 'b', q: 'How high above its starting point does it go?', o: nopts(h, [h - x, Ue / m, (2 * Ue) / (m * g)], 'm'), w: 'Point 1: pressed, at rest. Point 2: the top, at rest. $\\tfrac12kx^2 = mgh$.', line: `$h = \\dfrac{${f3(Ue)}}{(${m})(9.8)} = ${f3(h)}$ m` },
    { part: 'c', q: 'Its speed as it passes the spring’s natural length:', o: nopts(u, [Math.sqrt((2 * Ue) / m), Math.sqrt((2 * (Ue + m * g * x)) / m), Math.sqrt(Ue / m)], 'm/s'), w: 'It has risen x by then: $\\tfrac12kx^2 = \\tfrac12mu^2 + mgx$.', line: `<b>$u = \\sqrt{2(${f3(Ue)} - ${f3(m * g * x)})/${m}} = ${f3(u)}$ m/s</b>` },
  ];
  if (steps.some((s) => !s.o)) return null;
  return { title: 'Launch it up', again: true, fig, steps };
});

const LAB = { key: 'p150energy', title: 'Energy conservation', plates: [
  { id: 'track', title: 'Energy on a track', watch: TR_W, predict: TR_P, turn: TR_T },
  { id: 'rough', title: 'Friction and heat', watch: RO_W, predict: RO_P, turn: RO_T },
  { id: 'launch', title: 'Spring launcher', watch: LA_W, predict: LA_P, turn: LA_T },
] };

/* ---- 13 Dec 2026, lecture-by-lecture research: fill the energy bars before the equation, gaps named, and an
   exam problem (mock final Q5, a roller coaster round a loop). ---- */
LAB.gaps = pgaps(['mass', 'zero', 'wother', 'wel', 'looptop', 'centri']);
LAB.sheet = psheet(['en', 'enw', 'uel', 'arad', 'fbd']);
dress(LAB, { track: ['mass', 'zero'], rough: ['wother', 'wother'], launch: ['wel', 'wel'] }, {
  track: () => ({ nofig: true, q: 'The cart starts at rest 5 m up, rolls to the bottom (0 m), then over a 3 m hill. Smooth track. Fill the bars first (one block = mg × 1 m).', bars: { groups: [['start', 0, 1], ['bottom', 2, 3], ['hill top', 4, 5]], cols: [{ lab: 'U', v: 5, fixed: true }, { lab: 'K', v: 0, fixed: true }, { lab: 'U', v: 0, gap: 'zero', name: 'U at the bottom' }, { lab: 'K', v: 5, gap: 'mass', name: 'K at the bottom' }, { lab: 'U', v: 3, gap: 'zero', name: 'U on the hill' }, { lab: 'K', v: 2, gap: 'mass', name: 'K on the hill' }], max: 6 }, w: 'The total stays at 5 blocks: U turns into K and back.' }),
  rough: () => ({ nofig: true, q: 'From rest down the smooth 5 m ramp, then across the rough floor until it stops. Fill the bars first (one block = mg × 1 m).', bars: { groups: [['top', 0, 1], ['', 2, 2], ['stopped', 3, 4]], cols: [{ lab: 'U₁', v: 5, fixed: true }, { lab: 'K₁', v: 0, fixed: true }, { lab: 'W_oth', v: -5, gap: 'wother', name: 'Friction work' }, { lab: 'U₂', v: 0, gap: 'zero' }, { lab: 'K₂', v: 0, gap: 'wother' }], min: -6, max: 6 }, w: 'All 5 blocks end as heat: $W_{other} = -5$ blocks.' }),
});
function loop(fresh) {
  const m = fresh ? pick([250, 300, 350, 400]) : 350, Rr = fresh ? pick([6, 8, 10]) : 8, h = fresh ? Math.round(Rr * pick([2.8, 3, 3.2])) : 25, Wf = fresh ? -pick([1.2, 1.5, 1.8]) * 1e4 : -1.8e4;
  const uC2 = 2 * g * (h - 2 * Rr), uC = Math.sqrt(uC2), NC = m * (uC2 / Rr - g), uB2 = 2 * g * h, NB = m * (g + uB2 / Rr), hmin = 2.5 * Rr, hmin2 = 2.5 * Rr - Wf / (m * g), bl = h / 5;
  const fig = () => xsvg(ground(10, 350, 196) + `<path d="M20 ${N1(196 - h * 5.6)}C70 ${N1(196 - h * 5.6)} 110 196 170 196H230" fill="none" stroke="#111" stroke-width="1.6"/>` + `<circle cx="230" cy="${N1(196 - Rr * 5.6)}" r="${N1(Rr * 5.6)}" fill="none" stroke="#111" stroke-width="1.6"/>` + txt(14, 196 - h * 5.6 - 8, 'A', { a: 'start', size: 12 }) + txt(230, 210, 'B', { size: 12 }) + txt(230, 196 - Rr * 11.2 - 6, 'C', { size: 12 }) + txt(40, 150, 'h', { size: 12, it: true }) + txt(250, 196 - Rr * 5.6, 'R', { size: 12, it: true }), 216);
  return { marks: 18, text: `A ${m} kg roller-coaster car is released from rest at A, a height $h$ above the bottom B of a vertical loop of radius R = ${Rr}.00 m. C is the top of the loop. In (a)–(d) the track is frictionless.`,
    parts: [['a', 3, `For h = ${h}.0 m, find the speed at C.`], ['b', 4, 'Find the normal force on the car at C.'], ['c', 3, 'Find the normal force at B, just inside the loop.'], ['d', 4, 'What is the smallest h from which the car still gets round?'], ['e', 4, `Friction does ${f3(Wf)} J of work between A and C. What is the smallest h now?`]],
    fig, states: {}, trap: 'The energy equation gives the speed; only the circle equation gives N. At the top, N and mg both point down, to the centre.',
    steps: [
      { part: 'a', use: 'en', q: `Fill the bars for A and C (one block = mg × ${f3(bl)} m).`, bars: { groups: [['A', 0, 1], ['C', 2, 3]], cols: [{ lab: 'U', v: 5, fixed: true }, { lab: 'K', v: 0, fixed: true }, { lab: 'U', v: (2 * Rr) / bl, gap: 'zero', name: 'U at C' }, { lab: 'K', v: (h - 2 * Rr) / bl, gap: 'zero', name: 'K at C' }], max: 6 }, w: 'C is 2R above B; only the drop from A to C becomes K.', gap: 'zero' },
      { part: 'a', use: 'en', why: true, q: 'Speed at C =', num: { v: uC, u: 'm/s', miss: [[Math.sqrt(uB2), 'zero', 'That is at B. C is 2R higher.'], [Math.sqrt(2 * g * (h - Rr)), 'zero', 'The top is 2R above the bottom.']] }, w: '$mgh = mg(2R) + \\tfrac12mu_C^2$.', line: `$u_C = \\sqrt{2(9.8)(${h} - ${2 * Rr})} = ${f3(uC)}$ m/s`, gap: 'zero' },
      { part: 'b', use: 'fbd', q: 'The free-body diagram at C:', fbd: { ...FBX.looptop(), forces: [F_W(), { id: 'n', name: 'Normal force', lab: 'N', dir: 270, gap: 'looptop', why: 'Upside down, the track pushes the car down, towards the centre.', tol: 15 }], decoys: [D_CENTRI, D_MOTION] }, w: 'Weight and N, both down.', gap: 'looptop' },
      { part: 'b', use: 'arad', why: true, q: 'N at C =', num: { v: NC, u: 'N', miss: [[m * (uC2 / Rr + g), 'looptop', 'At the top N and mg point the same way: $N = mu^2/R - mg$.'], [(m * uC2) / Rr, 'looptop', 'Gravity is part of the inward force: subtract mg.']] }, w: '$N + mg = mu_C^2/R$.', line: `$N_C = ${m}\\left(\\dfrac{${f3(uC2)}}{${Rr}} - 9.8\\right) = ${f3(NC)}$ N $= ${f3(NC / (m * g))}\\,mg$`, gap: 'looptop' },
      { part: 'c', use: 'arad', q: 'N at B =', num: { v: NB, u: 'N', miss: [[(m * uB2) / Rr, 'centri', 'At the bottom N must hold the car up as well: $N - mg = mu^2/R$.'], [m * (uB2 / Rr - g), 'centri', 'At the bottom N points up and mg down: add mg.']] }, w: '$N - mg = mu_B^2/R$ with $u_B^2 = 2gh$.', line: `$N_B = ${m}\\left(9.8 + \\dfrac{${f3(uB2)}}{${Rr}}\\right) = ${f3(NB)}$ N`, gap: 'centri' },
      { part: 'd', use: 'arad', q: 'Smallest h =', num: { v: hmin, u: 'm', miss: [[2 * Rr, 'looptop', 'At exactly 2R it would arrive at C with no speed and fall. It needs $u_C^2 \\ge gR$.'], [3 * Rr, 'looptop', 'With N = 0 at C: $u_C^2 = gR$, so $h = 2R + R/2$.']] }, w: 'N = 0 at C: $u_C^2 = gR$, then $h = 2R + R/2$.', line: `$h_{min} = 2.5R = ${f3(hmin)}$ m`, gap: 'looptop' },
      { part: 'e', use: 'enw', why: true, q: 'Smallest h with the friction work =', num: { v: hmin2, u: 'm', miss: [[hmin, 'wother', 'Friction takes ' + f3(-Wf) + ' J out: start higher.'], [2.5 * Rr + Wf / (m * g), 'wother', '$W_{other}$ is negative, so it raises the height needed.']] }, w: '$mgh + W_{other} = mg(2R) + \\tfrac12mgR$.', line: `$h = 2.5R + \\dfrac{${f3(-Wf)}}{(${m})(9.8)} = ${f3(hmin2)}$ m${h < hmin2 ? ` (so from ${h} m it leaves the track)` : ''}`, gap: 'wother' },
    ] };
}
LAB.exams = [{ id: 'loop', src: 'MF Q5', title: 'A roller coaster round a loop', make: loop }];
