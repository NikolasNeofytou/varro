/* Shared helpers for the labs: numbers, sets, option checks, small SVG figures. */
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle(a).slice(0, n).sort((x, y) => x - y);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/* sets as sorted arrays */
const S = {
  u: (a, b) => [...new Set([...a, ...b])].sort((x, y) => x - y),
  i: (a, b) => a.filter((x) => b.includes(x)),
  d: (a, b) => a.filter((x) => !b.includes(x)),
  x: (a, b) => S.u(S.d(a, b), S.d(b, a)),
  eq: (a, b) => a.length === b.length && a.every((x, k) => x === b[k]),
};
const setTeX = (a) => (a.length ? `\\{${a.join(',\\,')}\\}` : '\\varnothing');
const set$ = (a) => `$${setTeX(a)}$`;
/* options: the right one first, then distinct wrong ones; returns null if not enough distinct */
function opts(right, wrongs, n = 3, key = (v) => JSON.stringify(v)) {
  const seen = new Set([key(right)]); const out = [right];
  for (const w of wrongs) { if (w === undefined || w === null) continue; const k = key(w); if (seen.has(k)) continue; seen.add(k); out.push(w); if (out.length === n) break; }
  return out.length >= 2 ? out : null;
}
/* retry a generator until it returns a value (generators return null when an instance is unsuitable) */
function retry(f, tries = 400) { for (let t = 0; t < tries; t++) { const v = f(); if (v) return v; } throw new Error('generator gave up'); }
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
/* a fraction p/q as TeX, reduced, sign in front */
function frac(p, q) { if (q < 0) { p = -p; q = -q; } const g = gcd(p, q) || 1; p /= g; q /= g; if (q === 1) return `${p}`; return `${p < 0 ? '-' : ''}\\tfrac{${Math.abs(p)}}{${q}}`; }
/* Three-set Venn diagram. regions: keys 'A','B','C','AB','AC','BC','ABC','out' -> label text; shade: set of keys */
const VENN = { A: [100, 92], B: [160, 92], C: [130, 144] };
const VPOS = { A: [76, 78], B: [184, 78], C: [130, 178], AB: [130, 66], AC: [96, 132], BC: [164, 132], ABC: [130, 108], out: [234, 194] };
function venn({ labels = {}, shade = [], cur = null, names = ['A', 'B', 'C'], U = 'U' } = {}) {
  const r = 52;
  // shading: draw each region as the circle intersection via clip paths and masks
  const has = (k) => shade.includes(k);
  let defs = `<clipPath id="vA"><circle cx="${VENN.A[0]}" cy="${VENN.A[1]}" r="${r}"/></clipPath><clipPath id="vB"><circle cx="${VENN.B[0]}" cy="${VENN.B[1]}" r="${r}"/></clipPath><clipPath id="vC"><circle cx="${VENN.C[0]}" cy="${VENN.C[1]}" r="${r}"/></clipPath>`;
  const inside = { A: 'A', B: 'B', C: 'C' };
  defs += ['A', 'B', 'C'].map((k) => `<mask id="m${k}"><rect x="0" y="0" width="260" height="210" fill="white"/><circle cx="${VENN[k][0]}" cy="${VENN[k][1]}" r="${r}" fill="black"/></mask>`).join('');
  let fills = '';
  const region = (k) => { // a region is an intersection of some circles minus the others
    const inS = k === 'out' ? [] : k.split(''); const outS = ['A', 'B', 'C'].filter((x) => !inS.includes(x));
    let el = `<rect x="6" y="6" width="248" height="198"/>`;
    for (const o of outS) el = `<g mask="url(#m${o})">${el}</g>`;
    for (const i of inS) el = `<g clip-path="url(#v${i})">${el}</g>`;
    return el;
  };
  for (const k of ['A', 'B', 'C', 'AB', 'AC', 'BC', 'ABC', 'out']) {
    const on = has(k), c = cur === k;
    fills += `<g class="fill" fill="${c ? 'var(--cur)' : 'var(--acc)'}" fill-opacity="${on ? 0.3 : c ? 0.9 : 0}">${region(k)}</g>`;
  }
  // glass: each set is a faintly tinted disc with a soft shadow; shaded regions are deeper glass; a sheen sits on top
  const discs = ['A', 'B', 'C'].map((k) => `<circle cx="${VENN[k][0]}" cy="${VENN[k][1]}" r="${r}" fill="#1F4FE0" fill-opacity=".05" filter="url(#gsoft)"/>`).join('');
  let s = `<svg viewBox="0 0 260 210" role="img" aria-label="Venn diagram of ${names.join(', ')}"><defs>${defs}</defs>${discs}${fills}`;
  s += `<rect x="6" y="6" width="248" height="198" rx="10" fill="none" stroke="var(--ink)" stroke-opacity=".35" stroke-width="1.2"/>`;
  for (const k of ['A', 'B', 'C']) s += `<circle cx="${VENN[k][0]}" cy="${VENN[k][1]}" r="${r}" fill="url(#gsheen)" opacity=".7"/><circle cx="${VENN[k][0]}" cy="${VENN[k][1]}" r="${r - 1.6}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.6"/><circle cx="${VENN[k][0]}" cy="${VENN[k][1]}" r="${r}" fill="none" stroke="#1F4FE0" stroke-opacity=".75" stroke-width="1.3"/>`;
  s += `<text x="16" y="24" font-style="italic" font-size="15" fill="var(--mut)">${U}</text>`;
  s += `<text x="38" y="44" font-style="italic" font-size="17">${names[0]}</text><text x="212" y="44" font-style="italic" font-size="17">${names[1]}</text><text x="190" y="196" font-style="italic" font-size="17">${names[2]}</text>`;
  for (const [k, t] of Object.entries(labels)) { if (t === '' || t === undefined) continue; const [x, y] = VPOS[k]; s += `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="${String(t).length > 8 ? 11 : 14}" font-weight="700" fill="var(--ink)">${t}</text>`; }
  return s + '</svg>';
}
/* digraph on points; edges [[u,v,cls]]; pos {id:[x,y]}; loops drawn above */
function digraph({ pos, edges, w = 260, h = 200, bip = false }) {
  const mk = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="var(--ink)"/></marker><marker id="ahb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="var(--acc)"/></marker></defs>`;
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Arrow diagram">${mk}`;
  const pairs = new Set(edges.map(([u, v]) => u + '>' + v));
  for (const [u, v, cls] of edges) {
    const blue = cls === 'new'; const col = blue ? 'var(--acc)' : 'var(--ink)'; const m = blue ? 'ahb' : 'ah'; const sw = blue ? 2.4 : 1.3;
    const [x1, y1] = pos[u], [x2, y2] = pos[v];
    if (u === v) { s += `<path d="M${x1 - 6} ${y1 - 8}C${x1 - 22} ${y1 - 38} ${x1 + 22} ${y1 - 38} ${x1 + 6} ${y1 - 9}" fill="none" stroke="${col}" stroke-width="${sw}" marker-end="url(#${m})"/>`; continue; }
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); const ux = dx / L, uy = dy / L; const r0 = bip ? 14 : 12;
    const two = !bip && pairs.has(v + '>' + u); const off = two ? 6 : 0; const nx = -uy * off, ny = ux * off;
    s += `<path d="M${(x1 + ux * r0 + nx).toFixed(1)} ${(y1 + uy * r0 + ny).toFixed(1)}L${(x2 - ux * r0 + nx).toFixed(1)} ${(y2 - uy * r0 + ny).toFixed(1)}" fill="none" stroke="${col}" stroke-width="${sw}" marker-end="url(#${m})"/>`;
  }
  for (const [id, [x, y]] of Object.entries(pos)) s += `<circle cx="${x}" cy="${y}" r="10" fill="var(--card)" stroke="var(--ink)" stroke-width="1.3"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-style="italic">${id}</text>`;
  return s + '</svg>';
}

/* What if? (25 Dec 2026): the tag on a twist, the last step of a Your turn: one given changes, what happens to the answer */
const TW = '<span class="twist">What if?</span> ';
