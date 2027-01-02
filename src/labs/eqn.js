/* Set up the equation (25 Dec 2026): an answer kind for the PHYS engine, used by the ECE-100 exam problems. The learner
   types the numbers of a mesh, node or KCL equation, as the paper asks ("tidy to whole numbers"), instead of picking one.
     eqn: { vars: ['i_1', 'i_2'], row: [6, -2, 18] }                 6 i_1 - 2 i_2 = 18; any multiple of the row is right
     eqn: { lhs: 'v_o', vars: ['i_s', ''], row: [0.2, -2] }          v_o = 0.2 i_s - 2; exact ('' is the constant term)
     hint: what to look at when more than one number is off; signGap: the gap a lone wrong sign shows
   An empty box counts as 0. When all but one number fit, the feedback names that one: its sign, its size, or missing. */
const eqTeX = (E) => {
  const n = E.vars.length; let s = '';
  E.vars.forEach((v, j) => { const c = E.row[j]; if (Math.abs(c) < 1e-12) return; const a = Math.abs(c), t = v && Math.abs(a - 1) < 1e-9 ? v : nt(a) + (v ? '\\,' + v : ''); s += (s ? (c < 0 ? ' - ' : ' + ') : c < 0 ? '-' : '') + t; });
  return (E.lhs ? E.lhs + ' = ' : '') + (s || '0') + (E.lhs ? '' : ' = ' + nt(E.row[n]));
};
(window.KINDS = window.KINDS || {}).eqn = {
  html: (st) => {
    const E = st.eqn, n = E.vars.length, box = (j, nm) => `<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-j="${j}" aria-label="${nm}">`;
    const terms = E.vars.map((v, j) => `<label>${j ? '+ ' : ''}${box(j, v ? 'Number in front of ' + v.replace('_', ' ') : 'Constant term')}${v ? ` $${v}$` : ''}</label>`).join('');
    return `<div class="eqf">${E.lhs ? `<span>$${E.lhs}$ =</span>` : ''}${terms}${E.lhs ? '' : `<label>= ${box(n, 'Right-hand side')}</label>`}</div><p class="hint">Minus signs go in the boxes. An empty box is 0.${E.lhs ? '' : ' Any multiple is fine.'}</p><div class="eqb"><button type="button" class="pmb" aria-label="Change the sign">±</button><button type="button" class="chkc">Check</button></div>`;
  },
  bind(st, h) {
    const E = st.eqn, n = E.vars.length, app = document.getElementById('app'), ins = [...app.querySelectorAll('.eqf input')], btn = app.querySelector('.chkc'), pm = app.querySelector('.eqb .pmb');
    let done = false, cur = ins[0];
    const val = (s) => { s = s.trim().replace(/[−–]/g, '-').replace(/(\d),(\d)/g, '$1.$2'); if (s === '') return 0; if (s === '-') return -1; try { return MX.val(s); } catch (e) { return NaN; } };
    const near = (a, b) => Math.abs(a - b) <= Math.max(0.015 * Math.abs(b), 1e-9);
    const show = (vals) => { ins.forEach((i, j) => { i.value = nt(vals[j]); i.disabled = true; i.classList.remove('off'); i.classList.add('right'); }); btn.disabled = true; };
    const name = (j) => (j === n ? 'the right-hand side' : E.vars[j] ? `the number in front of $${E.vars[j]}$` : 'the constant term');
    const check = () => {
      if (done) return;
      const x = ins.map((i) => val(i.value));
      if (x.some((v) => !isFinite(v)) || x.every((v) => v === 0)) { const fb = document.getElementById('fb'); fb.className = 'fb no'; fb.innerHTML = 'Type a number in each box (a fraction like 1/4 is fine).'; return; }
      // compare with the row scaled to fit; the best scale is the one that leaves the fewest numbers off
      const ks = E.lhs ? [1] : E.row.map((r, j) => (r && x[j] ? x[j] / r : 0)).filter(Boolean);
      let bad = E.row.map((r, j) => j), k = 1;
      for (const q of ks) { const b = E.row.map((r, j) => j).filter((j) => (E.row[j] ? !near(x[j], q * E.row[j]) : Math.abs(x[j]) > 1e-9)); if (b.length < bad.length) { bad = b; k = q; } }
      if (!bad.length) { done = true; ins.forEach((i) => { i.disabled = true; i.classList.remove('off'); i.classList.add('right'); }); btn.disabled = true; return h.ok('✓ Right.'); }
      ins.forEach((i, j) => i.classList.toggle('off', bad.length === 1 && j === bad[0]));
      const j = bad[0];
      // with two numbers only, one of them being off can't be told apart: say so
      if (bad.length === 1 && (E.lhs || E.row.filter(Boolean).length > 2)) {
        if (near(x[j], -k * E.row[j])) h.no(E.signGap || st.gap, `Only ${name(j)} is off: right size, wrong sign.`);
        else h.no(st.gap, `All fits but ${name(j)}${x[j] === 0 ? ': that term is missing.' : '.'}${E.hint ? ' ' + E.hint : ''}`);
      } else h.no(st.gap, E.hint || 'More than one number is off. Take the terms one at a time.');
      if (h.tries() >= 2) { done = true; show(E.row); h.give(`<b>It is $${eqTeX(E)}$.</b>`); }
    };
    ins.forEach((i) => { i.onfocus = () => (cur = i); i.onkeydown = (e) => { if (e.key !== 'Enter') return; e.preventDefault(); const nx = ins[ins.indexOf(i) + 1]; nx ? nx.focus() : check(); }; });
    pm.onclick = () => { if (done) return; const t = cur.value.trim(); cur.value = /^[-−]/.test(t) ? t.slice(1) : '-' + t; cur.focus({ preventScroll: true }); };
    btn.onclick = check;
    window.LAB_SOLVE = () => { ins.forEach((i, j) => (i.value = nt(E.row[j]))); check(); };
    window.LAB_WRONG = () => { ins.forEach((i, j) => (i.value = String(3 + 4 * j * j))); check(); };
    if (!window.LAB_FAST) setTimeout(() => ins[0].focus({ preventScroll: true }), 50);
  },
};
