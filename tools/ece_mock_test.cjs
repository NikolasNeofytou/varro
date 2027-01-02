#!/usr/bin/env node
/* Checks the ECE-100 mock final's answers a second way. Each problem in src/labs/exam100a/b/c.js works its answers out by
   the formulas the course teaches; here the same circuit, built from the problem's numbers (X.P), is solved from the
   parts up: node equations for the resistive ones, and small time steps (RK4) for the ones with C and L. Every typed
   answer (step.k) must agree, every equation must hold for the solved values, no text may show NaN or undefined, and no
   figure may show an answer before it is given.
     node tools/ece_mock_test.cjs [papers per problem, default 60] [id ...] [--scan] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src', 'labs'), rd = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const SCAN = process.argv.includes('--scan'), args = process.argv.slice(2).filter((a) => a !== '--scan'), N = +args[0] || 60, only = args.slice(1); // --scan: many papers, only looking for answers too small to type

/* ---- a circuit solver: node 0 is ground; every element runs from a to b ---- */
function solve(els) {
  const nodes = Math.max(...els.flatMap((e) => [e.a, e.b, e.c || 0, e.d || 0])), ex = els.filter((e) => 'VEO'.includes(e.t)), n = nodes + ex.length;
  const M = Array.from({ length: n }, () => new Float64Array(n + 1)), add = (r, c, v) => { if (r && c) M[r - 1][c - 1] += v; }, rhs = (r, v) => { if (r) M[r - 1][n] += v; };
  for (const e of els) {
    if (e.t === 'R') { add(e.a, e.a, 1 / e.v); add(e.b, e.b, 1 / e.v); add(e.a, e.b, -1 / e.v); add(e.b, e.a, -1 / e.v); }
    if (e.t === 'I') { rhs(e.a, -e.v); rhs(e.b, e.v); }
    if (e.t === 'G') { add(e.a, e.c, e.v); add(e.a, e.d, -e.v); add(e.b, e.c, -e.v); add(e.b, e.d, e.v); } // current v·(vc − vd) from a to b
  }
  ex.forEach((e, k) => { // V: va − vb = v; E: va − vb = v(vc − vd); O: ideal op amp, output a, inputs c and d
    const j = nodes + k + 1; add(e.a, j, 1); add(e.b, j, -1);
    if (e.t === 'O') { add(j, e.c, 1); add(j, e.d, -1); } else { add(j, e.a, 1); add(j, e.b, -1); if (e.t === 'V') M[j - 1][n] = e.v; else { add(j, e.c, -e.v); add(j, e.d, e.v); } }
  });
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-14) throw new Error('singular circuit'); [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c && M[r][c]) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = M.map((r, i) => r[n] / r[i]), v = (k) => (k ? x[k - 1] : 0), by = (nm) => els.find((e) => e.n === nm);
  const cur = (e) => (e.t === 'R' ? (v(e.a) - v(e.b)) / e.v : e.t === 'I' ? e.v : e.t === 'G' ? e.v * (v(e.c) - v(e.d)) : x[nodes + ex.indexOf(e)]);
  return { v, i: (nm) => cur(by(nm)), p: (nm) => { const e = by(nm); return (v(e.a) - v(e.b)) * cur(e); }, pR: () => els.filter((e) => e.t === 'R').reduce((s, e) => s + (v(e.a) - v(e.b)) * cur(e), 0) };
}
const Rs = (a, b, v, n) => ({ t: 'R', a, b, v, n }), V = (a, b, v, n) => ({ t: 'V', a, b, v, n }), I = (a, b, v, n) => ({ t: 'I', a, b, v, n }), O = (a, c, d, n) => ({ t: 'O', a, b: 0, c, d, n }), C = (a, b, v, n) => ({ t: 'C', a, b, v, n }), L = (a, b, v, n) => ({ t: 'L', a, b, v, n });
const dc = (els) => solve(els.map((e) => (e.t === 'C' ? { ...e, t: 'I', v: 0 } : e.t === 'L' ? { ...e, t: 'V', v: 0 } : e)));
/* at an instant: each C a source of its voltage, each L a source of its current */
const at = (els, x) => { let k = 0; return solve(els.map((e) => (e.t === 'C' ? { ...e, t: 'V', v: x[k++] } : e.t === 'L' ? { ...e, t: 'I', v: x[k++] } : e))); };
const rate = (els, x) => { const s = at(els, x); return els.filter((e) => 'CL'.includes(e.t)).map((e) => (e.t === 'C' ? s.i(e.n) : s.v(e.a) - s.v(e.b)) / e.v); };
function run(els, x0, T, probe, n = 6000) {
  const m = x0.length, z = x0.map(() => 0), b = rate(els, z), A = x0.map((_, j) => rate(els, z.map((_, k) => +(k === j))).map((v, i) => v - b[i])); // A[j][i]
  const f = (x) => b.map((bi, i) => { let s = bi; for (let j = 0; j < m; j++) s += A[j][i] * x[j]; return s; }), h = T / n, ax = (x, k, s) => x.map((v, i) => v + s * k[i]);
  const y0 = probe(at(els, z)), Y = x0.map((_, j) => probe(at(els, z.map((_, k) => +(k === j)))) - y0), out = (x) => x.reduce((s, v, j) => s + v * Y[j], y0);
  let x = x0.slice(); const y = [out(x)], xs = [x];
  for (let k = 0; k < n; k++) { const a = f(x), c = f(ax(x, a, h / 2)), d = f(ax(x, c, h / 2)), g = f(ax(x, d, h)); x = x.map((v, i) => v + (h / 6) * (a[i] + 2 * c[i] + 2 * d[i] + g[i])); y.push(out(x)); xs.push(x); }
  return { y, h, xs, end: y[n], at: (t) => { const q = Math.min(n - 1e-9, t / h), k = Math.floor(q); return y[k] + (q - k) * (y[k + 1] - y[k]); },
    cross: (lev) => { for (let k = 1; k <= n; k++) if ((y[k - 1] - lev) * (y[k] - lev) <= 0 && y[k] !== y[k - 1] && (k > 1 || Math.abs(y[0] - lev) > 1e-9 * Math.max(1, Math.abs(lev)))) return h * (k - 1 + (lev - y[k - 1]) / (y[k] - y[k - 1])); return NaN; },
    peak: () => { let k = 1; while (k < n && Math.abs(y[k + 1]) >= Math.abs(y[k])) k++; const p = y[k - 1], q = y[k], r = y[k + 1], d = (0.5 * (p - r)) / (p - 2 * q + r); return [h * (k + d), q - 0.25 * (p - r) * d]; }, top: () => { let k = 1; while (k < n && y[k + 1] >= y[k]) k++; const p = y[k - 1], q = y[k], r = y[k + 1], d = (0.5 * (p - r)) / (p - 2 * q + r); return [h * (k + d), q - 0.25 * (p - r) * d]; } };
}
const pos = (x) => Math.max(0, x);
/* solve g(x) = 0 between a and b */
const root = (g, a, b) => { let fa = g(a); for (let k = 0; k < 200; k++) { const m = (a + b) / 2, fm = g(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } return (a + b) / 2; };

/* ---- the sixteen circuits: P -> { k: value }, plus $ = values for the equations (one set, or several) ---- */
const CK = {
  m1(P) {
    const s = solve([V(1, 0, P.Vs, 's'), Rs(1, 2, P.Ra, 'a'), Rs(2, 0, P.Rb, 'b'), Rs(2, 3, P.Rc, 'c'), { t: 'E', a: 3, b: 0, c: 2, d: 0, v: P.k, n: 'd' }, Rs(3, 4, P.Rd, 'D'), Rs(4, 5, P.Re, 'E'), V(5, 0, P.V2, '2')]);
    const i1 = s.i('a'), i2 = s.i('c'), i3 = s.i('D'), ps = -s.p('s'), p2 = s.p('2'), pd = s.p('d');
    return { i1, i2, i3, vx: s.v(2), ps, p2, pd, pR: s.pR(), pT: ps + pos(-p2) + pos(-pd), $: [{ i_1: i1, i_2: i2, i_3: i3, v_x: s.v(2) }] };
  },
  m2(P) {
    const s = solve([I(0, 1, P.Is, 'I'), Rs(1, 0, P.R1, '1'), { t: 'E', a: 2, b: 1, c: 3, d: 0, v: P.r / P.Rx, n: 'd' }, Rs(2, 0, P.R2, '2'), Rs(2, 3, P.R3, '3'), Rs(3, 0, P.Rx, 'x'), Rs(4, 3, P.R4, '4'), V(4, 0, P.Vs, 'V')]);
    return { v1: s.v(1), v2: s.v(2), v3: s.v(3), ix: s.i('x'), id: -s.i('d'), pd: s.p('d'), pI: s.p('I'), pV: s.p('V'), pR: s.pR(), sum: s.pR() + s.p('d') + s.p('I') + s.p('V'), $: [{ v_1: s.v(1), v_2: s.v(2), v_3: s.v(3) }] };
  },
  t1(P) {
    const c = (...m) => [V(1, 0, P.Vs), Rs(1, 2, P.R1), I(0, 2, P.I), ...m], r2 = Rs(2, 0, P.R2, '2'), t = solve(c(r2)), sh = solve(c(r2, V(2, 0, 0, 'sc'))).i('sc');
    const m = solve(c(r2, Rs(2, 0, P.Rv, 'm'))), am = solve(c(Rs(2, 3, P.R2), Rs(3, 0, P.Ra, 'm'))).i('m'), v = t.v(2), op = solve(c()).v(2), os = solve(c(V(2, 0, 0, 'sc'))).i('sc');
    const Rm = root((r) => solve(c(r2, Rs(2, 0, r))).v(2) / v - 1 + P.tol / 100, 1, 1e5);
    return { v, i2: t.i('2'), in: solve([V(1, 0, P.Vs), Rs(1, 2, P.R1), V(2, 0, 0, 's')]).i('s'), Rt: v / sh, vt: v, vr: m.v(2), ev: 100 * (m.v(2) / v - 1), im: m.i('m'), Rm, ratio: (Rm * sh) / v, VB: op, RB: op / os, ia: am, ea: 100 * (am / t.i('2') - 1) };
  },
  t2(P) {
    const c = (on, ...m) => solve([V(1, 0, on * P.Vs), Rs(1, 2, P.R1), Rs(2, 0, P.R2, 'x'), Rs(3, 2, P.R3, '3'), { t: 'G', a: 0, b: 3, c: 2, d: 0, v: P.b / P.R2 }, ...m]);
    const o = c(1), t = c(0, I(0, 3, 1)), l = c(1, Rs(3, 0, P.RL, 'L')), pw = (r) => { const q = c(1, Rs(3, 0, r, 'L')); return q.p('L'); }, sc = c(1, V(3, 0, 0, 's')).i('s');
    let lo = 0.01, hi = 200; for (let k = 0; k < 200; k++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (pw(a) < pw(b)) lo = a; else hi = b; }
    return { vn: o.v(2), ix: o.i('x'), v3: o.v(3) - o.v(2), Vt: o.v(3), vt1: t.v(2), i31: t.i('3'), Rt: t.v(3), iL: l.i('L'), vL: l.v(3), pL: l.p('L'), Rmax: lo, pm: pw(lo), isc: sc };
  },
  o1(P) { // V, kΩ, mA; i_s in µA. A: − input 1, output 2; B: − input 3, output 4
    const c = (is, sat) => solve([I(0, 1, is / 1000), Rs(1, 0, 1000, 'p'), Rs(1, 2, P.Ra), O(2, 0, 1, 'A'), Rs(2, 3, P.R1), Rs(5, 3, P.R2), V(5, 0, P.Vr), Rs(4, 3, P.Rf, 'f'), Rs(4, 0, P.RL), sat ? V(4, 0, sat) : O(4, 0, 3, 'B')]);
    const g = c(P.is), h = c(P.is2, P.rail), lim = (n, r) => root((i) => c(i).v(n) - r, -1e4, 1e4), k = (i) => ({ i_s: i, v_a: c(i).v(2), v_o: c(i).v(4), one: 1 });
    if (c(P.is2).v(4) <= P.rail || Math.abs(c(P.is2).v(2)) >= P.rail || Math.abs(g.v(4)) >= P.rail) throw new Error('o1: wrong region');
    if (Math.abs(lim(2, P.rail)) <= Math.max(P.hi, -P.lo)) throw new Error('o1: A saturates first');
    return { iRp: 1000 * g.i('p'), va: g.v(2), vo: g.v(4), if: g.i('f'), io: -g.i('B'), hi: lim(4, P.rail), lo: lim(4, -P.rail), lim: Math.abs(lim(2, P.rail)), va2: h.v(2), vo2: P.rail, vn: h.v(3), $: [k(5), k(17), k(-9)] };
  },
  o2(P) {
    const c = (vs, RL, sat) => solve([V(1, 0, vs), Rs(1, 2, P.R1), V(3, 0, P.Vb), Rs(3, 2, P.R2), Rs(2, 4, RL, 'L'), Rs(4, 0, P.Rm, 'm'), sat ? V(4, 0, sat, 'A') : O(4, 0, 2, 'A')]), g = c(P.vs, P.RL), Rm = root((r) => c(P.vs, r).v(4) + P.rail, 0.01, 1e4), s = c(P.vs, P.RL2, -P.rail), k = (v) => ({ v_s: v, i_L: c(v, P.RL).i('L'), v_o: c(v, P.RL).v(4), one: 1 });
    if (c(P.vs, P.RL2).v(4) >= -P.rail || Math.abs(g.v(4)) >= P.rail) throw new Error('o2: wrong region');
    if (Math.abs(c(P.vs, 2 * P.RL).i('L') - g.i('L')) > 1e-9) throw new Error('o2: i_L depends on R_L');
    return { iL: g.i('L'), vo: g.v(4), im: g.i('m'), io: -g.i('A'), RLm: Rm, iom: -c(P.vs, Rm).i('A'), hi: root((v) => c(v, P.RL).v(4) + P.rail, -1e3, 1e3), lo: root((v) => c(v, P.RL).v(4) - P.rail, -1e3, 1e3), vos: -P.rail, vn: s.v(2), ir: s.i('L'), $: [k(1), k(-3), k(4)] };
  },
  o3(P) {
    const c = (v1, Rf, sat) => solve([V(1, 0, v1), Rs(1, 3, P.R1), V(2, 0, P.v2), Rs(2, 3, P.R2), Rs(3, 0, P.R3), Rs(4, 0, P.Rg, 'g'), Rs(5, 4, Rf), Rs(5, 0, P.RL), sat ? V(5, 0, sat, 'A') : O(5, 3, 4, 'A')]), g = c(P.v1, P.Rf), top = root((v) => c(v, P.Rf).v(5) - P.rail, -1e3, 1e3), rf = root((r) => c(P.v1, r).v(5) - P.rail, 0.001, 1e4), s = c(P.v1, P.Rf2, P.rail);
    if (c(P.v1, P.Rf2).v(5) <= P.rail || g.v(5) >= P.rail) throw new Error('o3: wrong region');
    return { vp: g.v(3), vn: g.v(4), ig: g.i('g'), vo: g.v(5), G: g.v(5) / g.v(3), io: -g.i('A'), vpm: c(top, P.Rf).v(3), hi: top, lo: root((v) => c(v, P.Rf).v(5) + P.rail, -1e3, 1e3), Rfm: rf, iom: -c(P.v1, rf).i('A'), vos: P.rail, vns: s.v(4), igs: s.i('g') };
  },
  c1(P) {
    const pre = solve([V(1, 0, P.V), Rs(1, 2, P.R1), Rs(2, 0, P.R2, '2')]), c = (Cv) => [V(1, 0, P.V), Rs(1, 2, P.R1), Rs(2, 0, P.R2, '2'), Rs(2, 3, P.R3), C(3, 0, Cv, 'C')], z = at(c(P.C), [P.V0]), T = 14 * (P.R1 + P.R2 + P.R3) * P.C, r = run(c(P.C), [P.V0], T, (s) => s.v(3)), i = run(c(P.C), [P.V0], T, (s) => s.i('C')), end = dc(c(P.C));
    const Rq = solve([Rs(1, 0, 1e-9), Rs(1, 2, P.R1), Rs(2, 0, P.R2), Rs(2, 3, P.R3), I(0, 3, 1)]).v(3), tau = r.cross(end.v(3) + (P.V0 - end.v(3)) / Math.E), tt = r.cross(P.trip), C2 = P.C * (P.T2 / tt), r2 = run(c(C2), [P.V0], T * (C2 / P.C), (s) => s.v(3));
    return { i20: pre.i('2'), va0: pre.v(2), Rq, tau, vf: end.v(3), iC: z.i('C'), vap: z.v(2), i2p: z.i('2'), tz: r.cross(0), tt, it: i.at(tt), tau2: Math.abs(r2.cross(P.trip) - P.T2) < 0.01 * P.T2 ? C2 * Rq : NaN, C2, crv: { x0: P.V0, xf: end.v(3), tau } };
  },
  c2(P) {
    const pre = solve([V(1, 0, P.V), Rs(1, 2, P.R1), Rs(2, 0, P.R2, '2')]), c = [V(1, 0, P.V), Rs(1, 2, P.R1), Rs(2, 0, P.R2, '2'), Rs(2, 3, P.R3, '3'), C(3, 4, P.C1, 'A'), C(4, 0, P.C2, 'B')], x0 = [P.V1, 0], z = at(c, x0), T = 14 * (P.R1 + P.R2 + P.R3) * Math.min(P.C1, P.C2), i = run(c, x0, T, (s) => s.i('3')), v2 = run(c, x0, T, (s) => s.v(4)), v = v2.xs[6000];
    const Q = i.y.reduce((s, y, k) => s + y * (k === 0 || k === 6000 ? 0.5 : 1), 0) * i.h, tau = i.cross(i.y[0] / Math.E), E = (x) => 0.5 * P.C1 * x[0] ** 2 + 0.5 * P.C2 * x[1] ** 2;
    if (!pre) throw 0;
    return { Ce: Q / (z.v(3), v[0] + v[1] - P.V1), v0: z.v(3), Rq: solve([Rs(1, 0, 1e-9), Rs(1, 2, P.R1), Rs(2, 0, P.R2), Rs(2, 3, P.R3), I(0, 3, 1)]).v(3), tau, i0: z.i('3'), va: z.v(2), i2p: z.i('2'), Q, v1f: v[0], v2f: v[1], tl: v2.cross(P.lev), w0: E(x0), wf: E(v) };
  },
  c3(P) { // the capacitor from the output (3) to the − input (2)
    const c = (vin) => [V(1, 0, vin), Rs(1, 2, P.R, 'R'), C(3, 2, P.C, 'C'), O(3, 0, 2, 'A')], T = 40 * P.t1 + 2000, a = run(c(P.Va), [P.V0], P.t1, (s) => s.v(3), 400), b = run(c(-P.Vb), a.xs[400], T, (s) => s.v(3), 400), q = run(c(P.Va), [P.V0], T, (s) => s.v(3), 400), A = at(c(P.Va), [P.V0]);
    const tm = q.cross(-P.rail);
    return { i: A.i('R'), v0: A.v(3), s1: rate(c(P.Va), [P.V0])[0], v1: a.end, tz: a.cross(0), q: A.i('R') * P.t1, s2: rate(c(-P.Vb), [a.end])[0], v2: b.at(P.dt), tz2: P.t1 + b.cross(0), tr: P.t1 + b.cross(P.rail), vs: P.rail, tm, rc2: (P.R * P.C * P.t1) / tm, c2: (P.C * P.t1) / tm };
  },
  l1(P) {
    const pre = solve([V(1, 0, P.V), Rs(1, 2, P.R1), Rs(2, 0, P.R2, '2')]), c = [V(1, 0, P.V), Rs(1, 2, P.R1), Rs(2, 0, P.R2, '2'), Rs(2, 3, P.R3, '3'), L(3, 0, P.L1, 'A'), L(3, 0, P.L2, 'B')], z = at(c, [0, 0]), T = (30 * Math.min(P.L1, P.L2)) / P.R3 / 2, i = run(c, [0, 0], T, (s) => s.i('3')), x = i.xs[6000], f = at(c, x), tau = i.cross(i.end * (1 - 1 / Math.E));
    const sc = solve([V(1, 0, P.V), Rs(1, 2, P.R1), Rs(2, 0, P.R2), V(2, 0, 0, 's')]).i('s'), Req = pre.v(2) / sc + P.R3;
    return { i20: pre.i('2'), Vt: pre.v(2), Rt: pre.v(2) / sc, Le: tau * Req, tau, If: i.end, v0: z.v(3), i1: x[0], i2: x[1], ta: i.cross(P.lev), i2f: f.i('2'), W: 0.5 * P.L1 * x[0] ** 2 + 0.5 * P.L2 * x[1] ** 2, crv: { x0: 0, xf: i.end, tau } };
  },
  l2(P) {
    const c = [V(1, 0, P.V), Rs(1, 2, P.R1, '1'), Rs(2, 0, P.Rb, 'b'), L(2, 3, P.L, 'L'), Rs(3, 0, P.Rw)], z = at(c, [0]), T = (14 * P.L) / P.Rw, i = run(c, [0], T, (s) => 1000 * s.i('L')), vl = run(c, [0], T, (s) => s.v(2) - s.v(3)), f = dc(c), tau = i.cross(1000 * f.i('L') * (1 - 1 / Math.E));
    const Rx = root((r) => dc([V(1, 0, P.V), Rs(1, 2, r), L(2, 3, P.L, 'L'), Rs(3, 0, P.Rw)]).i('L') - f.i('L'), 0.1, 1e5), q = run([V(1, 0, P.V), Rs(1, 2, Rx), L(2, 3, P.L, 'L'), Rs(3, 0, P.Rw)], [0], T, (s) => 1000 * s.i('L'));
    return { i0: 1000 * z.i('1'), va: z.v(2), vL: z.v(2) - z.v(3), Rq: P.L / tau, tau, If: 1000 * f.i('L'), vLt: vl.at(tau), vaf: f.v(2), ibf: 1000 * f.i('b'), tp: i.cross(P.ip), Rx, tau2: q.cross(1000 * f.i('L') * (1 - 1 / Math.E)), tp2: q.cross(P.ip) };
  },
  r1(P) { // SI units
    const Lh = P.L / 1000, Cf = P.C * 1e-6, c = (sh, r = P.R) => [V(1, 0, P.V, 'V'), Rs(1, 2, r, 'R'), ...(sh ? [Rs(2, 0, P.Rs)] : []), L(2, 3, Lh, 'L'), C(3, 0, Cf, 'C')], pre = dc(c(1)), x0 = [pre.i('L'), pre.v(3)], z = at(c(0), x0), d = rate(c(0), x0), T = 12 / P.a, v = run(c(0), x0, T, (s) => s.v(3), 12000), [tp, vm] = v.top(), nat = eig(c(0));
    const Rc = root((r) => eig(c(0, r)).D, 0.1, 1e5), vf = dc(c(0)).v(3), wd = nat.wd, B1 = x0[1] - vf;
    return { is: -1000 * pre.i('V'), v0: x0[1], i0: 1000 * x0[0], iR: 1000 * z.i('R'), vL: z.v(2) - z.v(3), di: d[0], dv: d[1], a: nat.a, w0: nat.w0, wd, vf, B1, B2: fitB2(v, vf, B1, nat), tp: 1000 * tp, vm, Rc };
  },
  r2(P) {
    const Lh = P.L / 1000, Cf = P.C * 1e-6, c = (i) => [I(0, 1, i / 1000), Rs(1, 0, P.R, 'R'), L(1, 0, Lh, 'L'), C(1, 0, Cf, 'C')], If = P.I1 + P.I2, pre = dc(c(P.I1)), x0 = [pre.i('L'), pre.v(1)], z = at(c(If), x0), d = rate(c(If), x0), nat = eig(c(If)), T = 16 / -nat.s1, v = run(c(If), x0, T, (s) => s.v(1), 20000), i = run(c(If), x0, T, (s) => 1000 * s.i('L'), 20000), [t1, v1] = v.peak(), f = dc(c(If)).i('L');
    const e = (s, t) => Math.exp(s * t), t = 1 / nat.a, det = e(nat.s1, t) - e(nat.s2, t), A = i.y[0] - 1000 * f, A1 = (i.at(t) - 1000 * f - A * e(nat.s2, t)) / det;
    return { iL: 1000 * x0[0], v: x0[1], iR: 1000 * z.i('R'), iC: 1000 * z.i('C'), dv: d[1], di: d[0], a: nat.a, w0: nat.w0, s1: nat.s1, s2: nat.s2, If: 1000 * f, A1, A2: A - A1, t1: 1000 * t1, v1, W: 500 * Lh * f * f };
  },
  q1(P) { // put the found R and L back and see that the measured v(t) comes out
    const Lh = P.L / 1000, Cf = P.C * 1e-6, c = (r) => [Rs(1, 0, r, 'R'), L(1, 0, Lh, 'L'), C(1, 0, Cf, 'C')], x0 = [P.iL / 1000, P.v0], z = at(c(P.R), x0), nat = eig(c(P.R)), v = run(c(P.R), x0, 10 / P.p, (s) => s.v(1), 12000), m = (t) => P.A1 * Math.exp(-P.p * t) + P.A2 * Math.exp(-P.q * t), S = Math.abs(P.A1) + P.A2;
    for (const t of [0, 0.2, 0.5, 1, 2, 4]) if (Math.abs(v.at(t / P.p) - m(t / P.p)) > 2e-4 * S) throw new Error('q1: R, L and i_L(0) do not give back v(t)');
    return { a: nat.a, w0: nat.w0, R: P.R, L: P.L, v0: v.y[0], dv: rate(c(P.R), x0)[1], iC: 1000 * z.i('C'), iR: 1000 * z.i('R'), iL: P.iL, t0: 1000 * v.cross(0), wC: 500 * Cf * P.v0 ** 2, wL: 500 * Lh * (P.iL / 1000) ** 2, Rc: root((r) => eig(c(r)).D, 0.1, 1e6), wd: eig(c(P.R2)).wd };
  },
  q2(P) { // the found R, C and V0 must give the plotted peak
    const Lh = P.L / 1000, Cf = P.C * 1e-6, c = (r) => [L(1, 2, Lh, 'L'), Rs(3, 1, r, 'R'), C(3, 2, Cf, 'C'), Rs(2, 0, 1)], x0 = [0, P.V0], T = (8 * P.tp) / 1000, i = run(c(P.R), x0, T, (s) => 1000 * s.i('L')), [tp, ip] = i.peak(), vC = run(c(P.R), x0, T, (s) => s.v(3) - s.v(2)).at(tp), z = at(c(P.R), x0), h = eig(c(P.R / 2)), k = run(c(P.R / 2), x0, T, (s) => 1000 * s.i('L')), w = (v, q) => 500 * Cf * v * v + 500 * Lh * (q / 1000) ** 2;
    if (Math.abs(ip - P.ip3) > 0.006 * ip) throw new Error('q2: the plotted peak is not this circuit’s');
    const heat = i.y.slice(0, Math.round(tp / i.h) + 1).reduce((s, y, j, a) => s + (y / 1000) ** 2 * (j === 0 || j === a.length - 1 ? 0.5 : 1), 0) * i.h * P.R * 1000;
    return { tp: 1000 * tp, a: eig(c(P.R)).a, w0: null, R: P.R, C: P.C, D: rate(c(P.R), x0)[0], vR: z.v(3) - z.v(1), V0: P.V0, vp: vC, wp: w(vC, ip), wR: heat, a2: h.a, wd2: h.wd, tz: 1000 * k.cross(0), w0s: { a: eig(c(P.R)).w0, d: w(P.V0, 0) } };
  },
};
/* α, ω0 and the roots of a two-state circuit, from its own matrix */
function eig(els) { const b = rate(els, [0, 0]), c = [0, 1].map((j) => rate(els, [+(j === 0), +(j === 1)]).map((v, i) => v - b[i])), tr = c[0][0] + c[1][1], det = c[0][0] * c[1][1] - c[1][0] * c[0][1], a = -tr / 2, D = a * a - det; return { a, w0: Math.sqrt(det), D, wd: Math.sqrt(-D), s1: -a + Math.sqrt(D), s2: -a - Math.sqrt(D) }; }
function fitB2(v, vf, B1, n) { const t = Math.PI / 2 / n.wd; return (v.at(t) - vf) * Math.exp(n.a * t); } // the cosine is 0 there

/* ---- load the problems as the build does ---- */
const pre = ['common.js', 'phys.js', 'circ.js', 'eqn.js'].map(rd).join('\n'), store = {}, el = () => ({ style: {}, classList: { add() {}, remove() {} }, addEventListener() {}, setAttribute() {}, appendChild() {} });
const box = vm.createContext({ console, Math, localStorage: { getItem: () => null, setItem() {} }, document: { getElementById: el, querySelector: el, querySelectorAll: () => [], createElement: el, addEventListener() {}, documentElement: el(), body: el(), head: el() }, matchMedia: () => ({ matches: false, addEventListener() {} }), location: { hash: '', pathname: '', search: '' }, navigator: {}, addEventListener() {}, store });
box.window = box;
const LABS = ['exam100a.js', 'exam100b.js', 'exam100c.js'].map((f) => vm.runInContext(`(() => {\n${pre}\n${rd(f)}\nLAB.eqTeX = eqTeX; return LAB;\n})()`, box, { filename: f }));
const READ = new Set(['t1/RB', 'r1/vf', 'q2/tp']); // answers that are a given value or a reading, so the figure does show them
let bad = 0, checked = 0; const fail = (m) => { if (bad++ < 40) console.log('✗ ' + m); };
const gaps = Object.assign({}, ...LABS.map((l) => l.gaps)), known = new Set([...Object.keys(gaps), ...['rl.js', 'rlc.js'].flatMap((f) => [...rd(f).split('LAB.gaps = {')[1].matchAll(/^ {2}(\w+): \{ name/gm)].map((m) => m[1]))]);
for (const E of LABS.flatMap((l) => l.exams)) {
  if (only.length && !only.includes(E.id)) continue;
  const seen = new Set(), leaks = {};
  for (let n = 0; n < N; n++) {
    const X = E.make(n > 0), P = X.P, id = `${E.id}#${n}`; seen.add(JSON.stringify(P)); let W;
    if (SCAN) { for (const s of X.steps) if (s.num && s.num.v && Math.abs(s.num.v) < 0.0499) fail(`${id} ${s.part}/${s.k}: ${s.num.v} is too small to type to three figures`); continue; }
    try { W = CK[E.id](P); } catch (e) { fail(`${id}: ${e.message} ${JSON.stringify(P)}`); continue; }
    if (X.parts.reduce((s, p) => s + p[1], 0) !== X.marks) fail(`${id}: the parts do not add to ${X.marks} marks`);
    for (const s of X.steps) {
      const w = `${id} ${s.part}/${s.k}`;
      if (!X.parts.some((p) => p[0] === s.part)) fail(w + ': no such part');
      if (s.gap && !known.has(s.gap)) fail(w + ': unknown gap ' + s.gap);
      for (const m of (s.num && s.num.miss) || []) if (m[1] && !known.has(m[1])) fail(w + ': unknown gap ' + m[1]);
      if (s.num) {
        let t = W[s.k]; if (E.id === 'q2' && s.k === 'w0') t = W.w0s[s.part];
        if (t === undefined) { fail(w + ': nothing to compare with'); continue; }
        if (Math.abs(s.num.v - t) > 0.003 * Math.abs(t) + 2e-4) fail(`${w}: the page says ${s.num.v}, the circuit gives ${t}  ${JSON.stringify(P)}`);
        if (s.num.v && Math.abs(s.num.v) < 0.0499) fail(`${w}: ${s.num.v} is too small to type to three figures`);
        checked++;
      } else if (s.eqn) {
        for (const x of W.$) { const q = s.eqn.vars.reduce((a, v, j) => a + s.eqn.row[j] * (v ? x[v] : 1), 0), r = s.eqn.lhs ? x[s.eqn.lhs] : s.eqn.row[s.eqn.vars.length], S = s.eqn.vars.reduce((a, v, j) => a + Math.abs(s.eqn.row[j] * (v ? x[v] : 1)), 1); if (!(Math.abs(q - r) < 1e-6 * S)) fail(`${w}: the equation does not hold (${q} against ${r})  ${JSON.stringify(P)}`); }
        if (s.eqn.row.some((c) => Math.abs(c - +c.toPrecision(4)) > 1e-9 * Math.abs(c))) fail(`${w}: an equation number needs more than four figures: ${s.eqn.row}`);
        checked++;
      } else if (s.curve) { for (const c of ['x0', 'xf', 'tau']) if (Math.abs(s.curve[c] - W.crv[c]) > 0.003 * Math.abs(W.crv[c]) + 1e-6) fail(`${w}: curve ${c}`); checked++; }
    }
    /* a figure must not show an answer before it is given. Numbers can match by chance, so a step only fails on most papers */
    const toks = (h) => new Set(h.replace(/−/g, '-').replace(/<(?!text|\/text|tspan|\/tspan)[^>]*>|aria-label="[^"]*"/g, ' ').replace(/<[^>]*>/g, ' ').match(/-?\d+(\.\d+)?/g) || []), said = toks(X.text + X.parts.map((p) => p[2]).join(' '));
    X.steps.forEach((s, k) => {
      if (!s.num || READ.has(`${E.id}/${s.k}`)) return; const v = s.num.v, forms = [v, +v.toPrecision(3), +v.toPrecision(4)].map(String);
      for (const [st, j] of [['given', k], ...X.steps.slice(0, k + 1).map((q, j) => [q.state, j])]) if (forms.some((f) => toks(X.fig(st)).has(f) && !said.has(f))) { const key = `${s.part}/${s.k} in the ${st || 'first'} figure`; (leaks[key] = leaks[key] || new Set()).add(n); }
    });
    const all = JSON.stringify([X.text, X.parts, X.trap, X.states, X.steps]) + ['given', ...Object.keys(X.states)].map((st) => X.fig(st)).join('');
    const j = all.match(/.{30}(NaN|undefined|Infinity|--|\+ -|\(-?\d+\.\d{6,}).{20}/); if (j) fail(`${id}: odd text "${j[0]}"`);
  }
  for (const [k, on] of Object.entries(leaks)) if (on.size > N / 2) fail(`${E.id}: the answer to ${k} is already drawn`);
  console.log(`${E.id.padEnd(3)} ${N} papers, ${seen.size} different · ${E.title}`);
}
for (const [g, G] of Object.entries(gaps)) for (let n = 0; n < 60; n++) { const d = G.drill(), v = d.num && d.num.v; if (d.num && (!isFinite(v) || (d.num.miss || []).some((m) => Math.abs(m[0] - v) < Math.max(0.021 * Math.abs(v), 0.006)))) { fail(`gap ${g}: a slip equals the answer (${v}) ${d.q}`); break; } }
console.log(bad ? `${bad} problems` : `${checked} answers agree with the circuits`); process.exit(bad ? 1 : 0);
