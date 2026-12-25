/* Varro's daily sprint (Dec 2026): 60 seconds of true or false, one card at a time. Swipe right for true, left for
   false (or the two buttons, or the arrow keys). The deck is dealt from the date and the chosen courses, so everyone
   with the same courses gets the same cards in the same order that day, and a new deck tomorrow.
   VSPRINT.page(el, base) is sprint/; VSPRINT.home(el, base) is the row on the home page.
   Kept on the device in 'stoa:sprint' = { c: [courses], days: { yyyymmdd: [right, answered] }, best }. The first run
   of a day is the one that counts; later runs are practice. Nothing is sent anywhere but anonymous counts
   (sprint/start/<courses>, sprint/done/<courses>/<right>-of-<answered>, share/sprint).
   A shared link carries the courses, the day and the sender's score: ?c=math-101+ece-100&d=20261225&s=14.
   Cards: D[course] is a list of [statement, 1 true / 0 false, why] and of makers (r) => the same, r a seeded random,
   so numbers change from day to day and the truth of a numbered card is worked out here, never typed in.
   Trying things: ?day=20270105 deals another day, ?secs=5 shortens the clock (such runs are not kept or shared). */
(() => {
  const K = 'stoa:sprint', SECS = 60;
  const COURSES = [['math-101', 'MATH-101'], ['ece-100', 'ECE-100'], ['math-195', 'MATH-195'], ['comp-113', 'COMP-113'], ['phys-150', 'PHYS-150']];
  const CODE = (c) => (COURSES.find((x) => x[0] === c) || [c, c])[1];
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1)), pk = (r, a) => a[Math.floor(r() * a.length)], coin = (r) => r() < 0.5;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  /* a numbered claim: the right value or a wrong one, by a coin */
  const num = (r, right, wrongs, text, why) => { const w = wrongs.filter((x) => x !== right), t = coin(r) || !w.length; return [text(t ? right : pk(r, w)), t ? 1 : 0, why]; };
  const c = (s) => `<code>${s}</code>`;

  const D = {
    'math-101': [
      ['$p\\to q$ is false only when $p$ is true and $q$ is false.', 1, 'A true premise with a false conclusion is the only way to break it.'],
      ['$p\\to q$ means the same as $q\\to p$.', 0, 'That is the converse. The contrapositive $\\lnot q\\to\\lnot p$ is the equivalent one.'],
      ['$p\\to q$ means the same as $\\lnot q\\to\\lnot p$.', 1, 'The contrapositive is always equivalent.'],
      ['$p\\to q\\equiv\\lnot p\\lor q$', 1, 'Both are false only when $p$ is true and $q$ is false.'],
      ['$\\lnot(p\\land q)\\equiv\\lnot p\\lor\\lnot q$', 1, 'De Morgan: the sign flips.'],
      ['$\\lnot(p\\lor q)\\equiv\\lnot p\\lor\\lnot q$', 0, 'De Morgan flips the sign: $\\lnot p\\land\\lnot q$.'],
      ['$p\\lor\\lnot p$ is a tautology.', 1, 'One of $p$, $\\lnot p$ is always true.'],
      ['$p\\land\\lnot p$ is a tautology.', 0, 'It is never true: a contradiction.'],
      ['$\\lnot\\forall x\\,P(x)\\equiv\\exists x\\,\\lnot P(x)$', 1, 'Not all: there is one that fails.'],
      ['$\\lnot\\exists x\\,P(x)\\equiv\\exists x\\,\\lnot P(x)$', 0, 'It is $\\forall x\\,\\lnot P(x)$: none of them does.'],
      ['$A\\cap B\\subseteq A$ for all sets.', 1, 'Everything in both is in $A$.'],
      ['$A\\subseteq A\\cap B$ for all sets.', 0, 'It is the other way round: $A\\cap B\\subseteq A$.'],
      ['$|A\\cup B|=|A|+|B|-|A\\cap B|$', 1, 'The overlap was counted twice.'],
      ['$|A\\times B|=|A|+|B|$', 0, 'Pairs multiply: $|A|\\cdot|B|$.'],
      ['$\\varnothing\\subseteq A$ for every set $A$.', 1, 'There is no element of $\\varnothing$ that could be missing from $A$.'],
      ['The empty set is an element of every set.', 0, 'It is a subset of every set, not an element.'],
      ['A relation can be symmetric and antisymmetric at once.', 1, 'For example only loops: no arrow between different dots at all.'],
      ['An equivalence relation is reflexive, symmetric and transitive.', 1, 'R, S, T.'],
      ['A partial order is reflexive, symmetric and transitive.', 0, 'Antisymmetric, not symmetric: R, A, T.'],
      ['A one-to-one function can send two inputs to the same output.', 0, 'One-to-one means different inputs give different outputs.'],
      ['Onto means every element of the codomain is hit.', 1, 'Nothing in $B$ is left out.'],
      ['A function with an inverse must be one-to-one and onto.', 1, 'A bijection: each output comes from exactly one input.'],
      ['A connected graph has an Euler circuit exactly when every degree is even.', 1, 'Every visit to a vertex uses one edge in and one out.'],
      ['The degrees of a graph always add up to an even number.', 1, 'Every edge is counted twice.'],
      ['A graph can have exactly one vertex of odd degree.', 0, 'The degrees add up to an even number, so odd degrees come in pairs.'],
      ['To prove $p\\to q$ by contrapositive, assume $\\lnot q$ and show $\\lnot p$.', 1, 'That proves $\\lnot q\\to\\lnot p$, which is equivalent.'],
      ['A proof by contradiction starts by assuming the statement is true.', 0, 'It assumes the statement is false and reaches something impossible.'],
      ['One example is enough to prove a “for all” statement.', 0, 'One example can only disprove one: a counterexample.'],
      ['One counterexample is enough to disprove a “for all” statement.', 1, 'It shows a case where it fails.'],
      ['The sum of two odd numbers is odd.', 0, '$(2a+1)+(2b+1)=2(a+b+1)$, even.'],
      ['The product of two odd numbers is odd.', 1, '$(2a+1)(2b+1)=2(2ab+a+b)+1$.'],
      ['Among 13 people, two share a birth month.', 1, 'Pigeonhole: 13 people, 12 months.'],
      ['Among 12 people, two must share a birth month.', 0, 'They could have one month each.'],
      ['In induction, the step assumes the claim for $n=k$ and proves it for $n=k+1$.', 1, 'One case carries to the next.'],
      ['An induction proof does not need a base case.', 0, 'Without it nothing starts the chain.'],
      (r) => { const n = ri(r, 4, 9), v = (n * (n - 1)) / 2; return num(r, v, [n * (n - 1), v + n, v - 1], (x) => `$K_{${n}}$ has $${x}$ edges.`, `$\\frac{${n}\\cdot${n - 1}}{2}=${v}$.`); },
      (r) => { const n = ri(r, 5, 12); return num(r, n - 1, [n, n + 1], (x) => `A tree with ${n} vertices has ${x} edges.`, `A tree with $n$ vertices has $n-1$ edges: ${n - 1}.`); },
      (r) => { const [a, b] = pk(r, [[48, 18], [35, 14], [56, 21], [45, 27], [60, 24], [84, 36], [39, 26], [72, 30]]), g = gcd(a, b); return num(r, g, [g + 1, g - 1, g * 2].filter((x) => x > 1), (x) => `$\\gcd(${a},${b})=${x}$`, `Euclid: $${a}=${Math.floor(a / b)}\\cdot${b}+${a % b}$, and so on down to $${g}$.`); },
      (r) => { const n = ri(r, 3, 6), v = 2 ** n; return num(r, v, [v - 1, 2 * n], (x) => `A set with ${n} elements has ${x} subsets.`, `$2^{${n}}=${v}$, the empty set and the whole set included.`); },
      (r) => { const [d, e] = pk(r, [[[2, 2, 2], 3], [[3, 3, 2, 2], 5], [[1, 2, 1], 2], [[3, 3, 3, 3], 6], [[2, 2, 2, 2, 2], 5], [[4, 1, 1, 1, 1], 4]]); return num(r, e, [2 * e], (x) => `A graph with degrees ${d.join(', ')} has ${x} edges.`, `The degrees add up to ${2 * e}, twice the number of edges.`); },
      (r) => { const [d, t] = pk(r, [[[2, 2, 2, 2], 1], [[3, 3, 2, 2], 0], [[4, 2, 2, 2, 2], 1], [[3, 3, 3, 3], 0], [[4, 4, 2, 2, 2, 2], 1], [[1, 2, 2, 1], 0]]); return [`A connected graph with degrees ${d.join(', ')} has an Euler circuit.`, t, t ? 'Every degree is even.' : 'It has odd degrees.']; },
      (r) => { const m = ri(r, 3, 9), a = ri(r, 20, 99), v = a % m; return num(r, v, [(v + 1) % m, (v + m - 1) % m], (x) => `$${a}\\bmod${m}=${x}$`, `$${a}=${Math.floor(a / m)}\\cdot${m}+${v}$.`); },
      (r) => { const n = ri(r, 5, 12), v = (n * (n + 1)) / 2; return num(r, v, [v - n, v + n], (x) => `$1+2+\\dots+${n}=${x}$`, `$\\frac{${n}\\cdot${n + 1}}{2}=${v}$.`); },
      (r) => { const a = ri(r, 2, 4), b = ri(r, 2, 4), v = 2 ** (a * b); return num(r, a * b, [a + b], (x) => `If $|A|=${a}$ and $|B|=${b}$, then $A\\times B$ has ${x} pairs.`, `$${a}\\cdot${b}=${a * b}$ pairs (and so $2^{${a * b}}=${v}$ relations).`); },
    ],
    'ece-100': [
      ['The current through an inductor cannot jump.', 1, 'A jump would need infinite voltage: $v=L\\,di/dt$.'],
      ['The voltage across a capacitor can change instantly.', 0, 'A jump would need infinite current: $i=C\\,dv/dt$.'],
      ['The voltage across an inductor can jump.', 1, 'Only its current is continuous.'],
      ['The current through a capacitor can jump.', 1, 'Only its voltage is continuous.'],
      ['In DC steady state an inductor acts like a short circuit.', 1, '$di/dt=0$, so $v=0$.'],
      ['In DC steady state a capacitor acts like a short circuit.', 0, 'An open circuit: $dv/dt=0$, so $i=0$.'],
      ['In DC steady state a capacitor acts like an open circuit.', 1, '$dv/dt=0$, so $i=0$.'],
      ['In DC steady state an inductor acts like an open circuit.', 0, 'A short circuit: $di/dt=0$, so $v=0$.'],
      ['For an RL circuit, $\\tau=L/R$.', 1, '$R$ is underneath.'],
      ['For an RC circuit, $\\tau=R/C$.', 0, '$\\tau=RC$.'],
      ['After one time constant, a decaying current is at about 37% of its start.', 1, '$e^{-1}\\approx0.37$.'],
      ['After one time constant, a decaying current is at half its start.', 0, '$e^{-1}\\approx0.37$, not $0.5$.'],
      ['After $5\\tau$ a first-order transient is practically over.', 1, '$e^{-5}$ is under 1%.'],
      ['The currents into a node add up to zero.', 1, 'KCL.'],
      ['The voltages around a closed loop add up to zero.', 1, 'KVL.'],
      ['Resistors in parallel have the same voltage.', 1, 'They share both nodes.'],
      ['Resistors in series have the same voltage.', 0, 'The same current. They share the voltage in proportion to $R$.'],
      ['In a voltage divider, the larger resistor takes the larger share.', 1, '$v_k=\\frac{R_k}{R_1+R_2}v$.'],
      ['In a current divider, the larger resistor takes the larger share.', 0, 'Current prefers the smaller resistor.'],
      ['A Thévenin equivalent is a voltage source in series with a resistor.', 1, '$V_{Th}$ in series with $R_{Th}$.'],
      ['A Norton equivalent is a current source in series with a resistor.', 0, 'In parallel with it.'],
      ['$V_{Th}=I_N R_{Th}$', 1, 'Source transformation between the two equivalents.'],
      ['To find $R_{Th}$ with only independent sources, switch them off: voltage sources become shorts.', 1, 'And current sources become open circuits.'],
      ['Switching off a current source means replacing it with a short circuit.', 0, 'An open circuit: zero current.'],
      ['An underdamped RLC response oscillates.', 1, 'Complex roots: a decaying sinusoid.'],
      ['Critically damped means $\\alpha=\\omega_0$.', 1, 'One repeated real root.'],
      ['An overdamped circuit has two complex roots.', 0, 'Two different real roots.'],
      ['For a series RLC circuit, $\\alpha=\\dfrac{R}{2L}$.', 1, 'For the parallel circuit it is $\\frac{1}{2RC}$.'],
      ['$\\omega_0=\\dfrac{1}{\\sqrt{LC}}$', 1, 'The same for series and parallel RLC.'],
      ['The damped frequency is $\\omega_d=\\sqrt{\\omega_0^2-\\alpha^2}$.', 1, 'It is real only when $\\alpha<\\omega_0$.'],
      ['The energy stored in an inductor is $\\tfrac12Li^2$.', 1, 'And $\\tfrac12Cv^2$ in a capacitor.'],
      ['The energy stored in a capacitor is $\\tfrac12Cv$.', 0, '$\\tfrac12Cv^2$.'],
      ['A second-order circuit needs two initial conditions.', 1, 'Usually $x(0^+)$ and $dx/dt(0^+)$.'],
      (r) => { const R = pk(r, [2, 4, 5, 10]), t = pk(r, [1, 2, 4, 5]), L = R * t; return num(r, t, [t * 2, L * R], (x) => `$L=${L}\\ \\text{mH}$, $R=${R}\\ \\Omega$: $\\tau=${x}\\ \\text{ms}$`, `$\\tau=L/R=${L}/${R}=${t}$ ms.`); },
      (r) => { const R = pk(r, [1, 2, 5, 10]), C = pk(r, [2, 3, 4]), t = R * C; return num(r, t, [t * 2, t + R], (x) => `$R=${R}\\ \\text{k}\\Omega$, $C=${C}\\ \\mu\\text{F}$: $\\tau=${x}\\ \\text{ms}$`, `$\\tau=RC=${R}\\cdot${C}=${t}$ ms.`); },
      (r) => { const [a, b, p] = pk(r, [[6, 3, 2], [12, 6, 4], [20, 5, 4], [30, 6, 5], [12, 4, 3], [10, 10, 5]]); return num(r, p, [a + b], (x) => `$${a}\\ \\Omega$ in parallel with $${b}\\ \\Omega$ is $${x}\\ \\Omega$.`, `$\\frac{${a}\\cdot${b}}{${a}+${b}}=${p}$. Parallel is always less than the smaller one.`); },
      (r) => { const I = ri(r, 2, 5), R = pk(r, [2, 3, 4]), V = I * R; return num(r, V, [V + R, I + R], (x) => `$${I}\\ \\text{mA}$ through $${R}\\ \\text{k}\\Omega$ gives $${x}\\ \\text{V}$.`, `$v=iR=${I}\\cdot${R}=${V}$ V (mA times k$\\Omega$ is V).`); },
      (r) => { const V = pk(r, [6, 10, 12]), I = pk(r, [3, 4, 5]); return num(r, V * I, [V + I, V * I * 2], (x) => `A source of $${V}\\ \\text{V}$ delivering $${I}\\ \\text{A}$ supplies $${x}\\ \\text{W}$.`, `$p=vi=${V * I}$ W.`); },
      (r) => { const a = ri(r, 2, 9), w = coin(r) ? a : ri(r, 2, 9), k = a > w ? 0 : a === w ? 1 : 2, names = ['overdamped', 'critically damped', 'underdamped'], say = coin(r) ? k : pk(r, [0, 1, 2].filter((x) => x !== k)); return [`$\\alpha=${a}$, $\\omega_0=${w}$: ${names[say]}.`, say === k ? 1 : 0, `$\\alpha${['>', '=', '<'][k]}\\omega_0$ is ${names[k]}.`]; },
      (r) => { const V = pk(r, [12, 24, 36]), [a, b] = pk(r, [[1, 3], [1, 1], [2, 1], [3, 1]]), v = (V * b) / (a + b); return num(r, v, [(V * a) / (a + b), V - v + 1], (x) => `$${V}\\ \\text{V}$ across $${a}\\ \\text{k}\\Omega$ and $${b}\\ \\text{k}\\Omega$ in series: the $${b}\\ \\text{k}\\Omega$ has $${x}\\ \\text{V}$.`, `$${V}\\cdot\\frac{${b}}{${a}+${b}}=${v}$ V.`); },
    ],
    'math-195': [
      ['$\\dfrac{d}{dx}\\sin x=\\cos x$', 1, 'And the derivative of $\\cos x$ is $-\\sin x$.'],
      ['$\\dfrac{d}{dx}\\cos x=\\sin x$', 0, 'It is $-\\sin x$.'],
      ['$\\dfrac{d}{dx}e^{x}=e^{x}$', 1, 'It is its own derivative.'],
      ['$\\dfrac{d}{dx}\\ln x=\\dfrac1x$', 1, 'For $x>0$.'],
      ['$(fg)\'=f\'g\'$', 0, 'Product rule: $f\'g+fg\'$.'],
      ['$(f+g)\'=f\'+g\'$', 1, 'Sums differentiate term by term.'],
      ['$\\left(\\dfrac fg\\right)\'=\\dfrac{f\'g-fg\'}{g^2}$', 1, 'The quotient rule.'],
      ['$\\dfrac{d}{dx}\\sqrt x=\\dfrac{1}{2\\sqrt x}$', 1, '$x^{1/2}$ becomes $\\tfrac12x^{-1/2}$.'],
      ['$\\dfrac{d}{dx}\\dfrac1x=\\dfrac{1}{x^2}$', 0, 'It is $-\\dfrac{1}{x^2}$.'],
      ['The derivative of a constant is $0$.', 1, 'A flat line has no slope.'],
      ['Differentiable at $a$ means continuous at $a$.', 1, 'A function cannot have a tangent where it breaks.'],
      ['Continuous at $a$ means differentiable at $a$.', 0, '$|x|$ is continuous at $0$ but has a corner there.'],
      ['$|x|$ is differentiable at $x=0$.', 0, 'The slope is $-1$ from the left and $+1$ from the right.'],
      ['$\\displaystyle\\lim_{x\\to0}\\frac{\\sin x}{x}=1$', 1, 'One of the two limits to know by heart.'],
      ['$\\displaystyle\\lim_{x\\to0}\\frac1x=\\infty$', 0, 'It does not exist: $-\\infty$ from the left, $+\\infty$ from the right.'],
      ['$\\displaystyle\\lim_{x\\to0}\\frac{1}{x^2}=\\infty$', 1, 'Both sides go up.'],
      ['$\\displaystyle\\lim_{x\\to\\infty}\\frac1x=0$', 1, 'The fraction shrinks towards zero.'],
      ['If $f(a)$ is not defined, $\\displaystyle\\lim_{x\\to a}f(x)$ cannot exist.', 0, 'The limit only looks near $a$, never at $a$.'],
      ['A limit exists exactly when the two one-sided limits exist and are equal.', 1, 'Left and right must agree.'],
      ['$f$ is continuous at $a$ when $\\displaystyle\\lim_{x\\to a}f(x)=f(a)$.', 1, 'The limit exists, the value exists, and they match.'],
      ['Every polynomial is continuous everywhere.', 1, 'No breaks, no holes.'],
      ['$\\tan x$ is continuous everywhere.', 0, 'It breaks where $\\cos x=0$.'],
      ['If $f\'(x)>0$ on an interval, $f$ is increasing there.', 1, 'Positive slope: the graph climbs.'],
      ['If $f\'(a)=0$ then $f$ has a maximum or minimum at $a$.', 0, '$x^3$ has $f\'(0)=0$ and neither.'],
      ['$f\'(a)$ is the slope of the tangent at $x=a$.', 1, 'The limit of the slopes of secants.'],
      ['$f\'(a)=\\displaystyle\\lim_{h\\to0}\\frac{f(a+h)-f(a)}{h}$', 1, 'The definition.'],
      ['A continuous function on $[a,b]$ takes every value between $f(a)$ and $f(b)$.', 1, 'The intermediate value theorem.'],
      (r) => { const n = ri(r, 2, 7), ok = `${n}x^{${n - 1}}`.replace('^{1}', ''); const w = pk(r, [`${n}x^{${n}}`, `x^{${n - 1}}`.replace('^{1}', '')]), t = coin(r); return [`$\\dfrac{d}{dx}x^{${n}}=${t ? ok : w}$`, t ? 1 : 0, `Power rule: $${ok}$.`]; },
      (r) => { const a = ri(r, 2, 5), b = ri(r, 2, 9), k = ri(r, 1, 9), ok = `${2 * a}x+${b}`, w = pk(r, [`${2 * a}x+${b + k}`, `${a}x+${b}`]), t = coin(r); return [`$\\dfrac{d}{dx}\\left(${a}x^2+${b}x+${k}\\right)=${t ? ok : w}$`, t ? 1 : 0, `Term by term: $${ok}$. The constant disappears.`]; },
      (r) => { const a = ri(r, 2, 6), b = ri(r, 1, 9), v = a * a + b; return num(r, v, [2 * a + b, v + a], (x) => `$\\displaystyle\\lim_{x\\to${a}}\\left(x^2+${b}\\right)=${x}$`, `A polynomial: put $x=${a}$. $${a * a}+${b}=${v}$.`); },
      (r) => { const a = ri(r, 2, 7); return num(r, 2 * a, [0, a], (x) => `$\\displaystyle\\lim_{x\\to${a}}\\frac{x^2-${a * a}}{x-${a}}=${x}$`, `Factor: $\\frac{(x-${a})(x+${a})}{x-${a}}=x+${a}\\to${2 * a}$.`); },
      (r) => { const b = ri(r, 2, 4), k = ri(r, 2, 4), a = b * k, m = ri(r, 1, 9); return num(r, k, [0, a], (x) => `$\\displaystyle\\lim_{x\\to\\infty}\\frac{${a}x^2+${m}}{${b}x^2+x}=${x}$`, `Same degree top and bottom: the ratio of the leading numbers, $${a}/${b}=${k}$.`); },
      (r) => { const a = ri(r, 2, 6); return num(r, 2 * a, [a * a, a], (x) => `The tangent to $y=x^2$ at $x=${a}$ has slope $${x}$.`, `$y'=2x$, so $2\\cdot${a}=${2 * a}$.`); },
      (r) => { const k = ri(r, 2, 6), t = coin(r), f = pk(r, [['e^{' + k + 'x}', 'e^{' + k + 'x}'], ['\\sin(' + k + 'x)', '\\cos(' + k + 'x)']]); return [`$\\dfrac{d}{dx}${f[0]}=${t ? k : ''}${f[1]}$`, t ? 1 : 0, `Chain rule: the inside's derivative, $${k}$, comes out in front.`]; },
    ],
    'comp-113': [
      [`${c('*p')} is the value stored at the address in ${c('p')}.`, 1, 'The star follows the pointer.'],
      [`${c('&x')} is the address of ${c('x')}.`, 1, 'What a pointer stores.'],
      [`${c('a[2]')} is the same as ${c('*(a + 2)')}.`, 1, 'Indexing is pointer arithmetic.'],
      ['An array name used alone gives the address of its first element.', 1, `${c('a')} is ${c('&a[0]')}.`],
      [`${c('int *p;')} makes ${c('p')} point at a valid int.`, 0, 'It points nowhere known until you give it an address.'],
      ['A recursive function needs a base case to stop.', 1, 'Otherwise it calls itself for ever.'],
      ['Every recursive call gets its own copy of the local variables.', 1, 'Each call has its own frame on the stack.'],
      [`A struct member is reached with a dot: ${c('s.x')}.`, 1, `And ${c('p->x')} through a pointer.`],
      [`If ${c('p')} points to a struct, ${c('p.x')} reads its member.`, 0, `Through a pointer it is ${c('p->x')}.`],
      [`${c('=')} compares two values.`, 0, `${c('=')} assigns. ${c('==')} compares.`],
      [`${c('&&')} means “or”.`, 0, `${c('&&')} is and, ${c('||')} is or.`],
      [`A ${c('void')} function returns an int.`, 0, 'It returns nothing.'],
      ['An array passed to a function is copied.', 0, 'The function gets the address, so it can change the original.'],
      [`A reference parameter ${c('int &x')} lets the function change the caller's variable.`, 1, 'It is another name for the same variable.'],
      [`A parameter ${c('int x')} lets the function change the caller's variable.`, 0, 'Passed by value: the function works on a copy.'],
      [`${c('ifstream')} is for reading a file.`, 1, `${c('ofstream')} writes.`],
      [`${c('ofstream')} is for reading a file.`, 0, `It writes. ${c('ifstream')} reads.`],
      [`A ${c('while')} loop can run zero times.`, 1, 'The test comes first.'],
      [`A ${c('do … while')} loop always runs at least once.`, 1, 'The test comes after the body.'],
      [`${c('break')} leaves the loop.`, 1, `${c('continue')} only skips to the next round.`],
      [`${c('continue')} leaves the loop.`, 0, `It skips to the next round. ${c('break')} leaves.`],
      [`${c("'a'")} is a char and ${c('"a"')} is a string.`, 1, 'Single quotes for one character.'],
      [`${c('delete')} frees memory made by ${c('new')}.`, 1, `And ${c('delete[]')} for arrays.`],
      [`In ${c('m[i][j]')}, ${c('i')} is the row.`, 1, 'Row first, then column.'],
      ['A function must be declared before the line that calls it.', 1, 'A prototype above is enough.'],
      (r) => { const n = ri(r, 4, 12); return num(r, n - 1, [n], (x) => `${c(`int a[${n}];`)} The last valid index is ${x}.`, `Indexes run 0 to ${n - 1}.`); },
      (r) => { const b = ri(r, 2, 4), q = ri(r, 2, 5), a = b * q + ri(r, 1, b - 1); return num(r, q, [q + 1], (x) => `${c(`int x = ${a} / ${b};`)} stores ${x}.`, `Integer division drops the remainder: ${q}.`); },
      (r) => { const b = ri(r, 3, 6), q = ri(r, 2, 5), m = ri(r, 1, b - 1), a = b * q + m; return num(r, m, [q].filter((x) => x !== m), (x) => `${c(`${a} % ${b}`)} is ${x}.`, `${a} = ${q} × ${b} + ${m}: the remainder is ${m}.`); },
      (r) => { const n = ri(r, 4, 10), le = coin(r), runs = le ? n + 1 : n; return num(r, runs, [le ? n : n + 1], (x) => `${c(`for (int i = 0; i ${le ? '<=' : '<'} ${n}; i++)`)} runs ${x} times.`, `i goes 0 to ${le ? n : n - 1}: ${runs} values.`); },
      (r) => { const x = ri(r, 2, 5), y = x + ri(r, 2, 4), z = y + ri(r, 2, 4), t = coin(r); return [`${c(`int a[] = {${x}, ${y}, ${z}}; int *p = a;`)}<br>${c(t ? '*(p + 1)' : '*p + 1')} is ${y}.`, t ? 1 : 0, t ? 'p + 1 points at the second element.' : `${c('*p + 1')} reads the first element, then adds one: ${x + 1}.`]; },
      (r) => { const n = ri(r, 3, 5), v = [0, 1, 2, 6, 24, 120][n]; return num(r, v, [v + n, n * n], (x) => `${c('int f(int n) { if (n <= 1) return 1; return n * f(n - 1); }')}<br>${c(`f(${n})`)} returns ${x}.`, `${Array.from({ length: n }, (_, i) => n - i).join(' × ')} = ${v}.`); },
      (r) => { const a = ri(r, 2, 4), b = ri(r, 3, 5); return num(r, a * b, [a + b], (x) => `${c(`int m[${a}][${b}];`)} holds ${x} ints.`, `${a} rows of ${b}: ${a * b}.`); },
      (r) => { const a = ri(r, 3, 9), pre = coin(r), v = pre ? a + 1 : a; return num(r, v, [pre ? a : a + 1], (x) => `${c(`int x = ${a}; int y = ${pre ? '++x' : 'x++'};`)} Now ${c('y')} is ${x}.`, pre ? 'Prefix: add first, then use.' : 'Postfix: use the old value, then add.'); },
    ],
    'phys-150': [
      ['At the top of a throw straight up, the acceleration is zero.', 0, 'The velocity is zero there. The acceleration is still $9.8$ downward.'],
      ['At the top of a throw straight up, the velocity is zero.', 1, 'For an instant, before it comes back down.'],
      ['Doubling the speed doubles the kinetic energy.', 0, '$\\tfrac12mu^2$: twice the speed, four times the energy.'],
      ['Doubling the speed doubles the momentum.', 1, '$p=mu$.'],
      ['In a perfectly inelastic collision momentum is conserved.', 1, 'In every collision with no outside force.'],
      ['In a perfectly inelastic collision kinetic energy is conserved.', 0, 'The bodies stick together and kinetic energy is lost.'],
      ['In an elastic collision kinetic energy is conserved.', 1, 'That is what elastic means.'],
      ['A force at right angles to the motion does no work.', 1, '$W=Fd\\cos90^\\circ=0$.'],
      ['With no air resistance, a projectile keeps its horizontal velocity.', 1, 'Gravity only acts vertically.'],
      ['With no air resistance, a projectile keeps its vertical velocity.', 0, 'It changes by $9.8\\ \\text{m/s}$ every second.'],
      ['With no air resistance, a heavier ball falls faster.', 0, 'Every mass falls with the same $g$.'],
      ['The two forces of an action and reaction pair act on the same body.', 0, 'On two different bodies, so they never cancel.'],
      ['If the net force is zero, the velocity is constant.', 1, 'Newton’s first law.'],
      ['If the net force is zero, the body must be at rest.', 0, 'It can move at constant velocity.'],
      ['Kinetic friction does negative work on a sliding block.', 1, 'It points against the motion.'],
      ['On an incline at angle $\\theta$, the normal force is $mg$.', 0, 'It is $mg\\cos\\theta$.'],
      ['Kinetic friction is $f_k=\\mu_kN$.', 1, 'Proportional to the normal force.'],
      ['The net work on a body equals its change in kinetic energy.', 1, 'The work and energy theorem.'],
      ['Impulse equals the change in momentum.', 1, '$F\\Delta t=\\Delta p$.'],
      ['The slope of a position and time graph is the velocity.', 1, 'Rate of change of position.'],
      ['The slope of a velocity and time graph is the acceleration.', 1, 'Rate of change of velocity.'],
      ['The area under a velocity and time graph is the acceleration.', 0, 'It is the displacement.'],
      ['The dot product of two perpendicular vectors is zero.', 1, '$AB\\cos90^\\circ=0$.'],
      ['Mechanical energy is conserved when friction acts.', 0, 'Friction turns some of it into heat.'],
      ['At the same speed, $30^\\circ$ and $60^\\circ$ launches land at the same distance.', 1, '$\\sin2\\theta$ is the same for both.'],
      ['On level ground the range is greatest at $45^\\circ$.', 1, '$\\sin2\\theta=1$.'],
      ['Speed is a vector.', 0, 'Speed is the size of the velocity: a scalar.'],
      (r) => { const t = pk(r, [1, 3, 4, 5]), v = +(9.8 * t).toFixed(1); return num(r, v, [+(4.9 * t * t).toFixed(1)], (x) => `Dropped from rest, after $${t}\\ \\text{s}$ the speed is $${x}\\ \\text{m/s}$.`, `$u=gt=9.8\\cdot${t}=${v}$.`); },
      (r) => { const t = pk(r, [1, 3, 4]), h = +(4.9 * t * t).toFixed(1); return num(r, h, [+(9.8 * t).toFixed(1)], (x) => `Dropped from rest, in $${t}\\ \\text{s}$ a ball falls $${x}\\ \\text{m}$.`, `$h=\\tfrac12gt^2=4.9\\cdot${t * t}=${h}$.`); },
      (r) => { const m = pk(r, [2, 4, 6]), u = ri(r, 3, 6), v = (m * u * u) / 2; return num(r, v, [m * u * u, (m * u) / 2], (x) => `$${m}\\ \\text{kg}$ at $${u}\\ \\text{m/s}$ has kinetic energy $${x}\\ \\text{J}$.`, `$\\tfrac12\\cdot${m}\\cdot${u}^2=${v}$.`); },
      (r) => { const m = ri(r, 2, 6), u = ri(r, 3, 7); return num(r, m * u, [(m * u * u) / 2, m + u].filter((x) => x !== m * u), (x) => `$${m}\\ \\text{kg}$ at $${u}\\ \\text{m/s}$ has momentum $${x}\\ \\text{kg·m/s}$.`, `$p=mu=${m * u}$.`); },
      (r) => { const m = ri(r, 2, 10), w = +(9.8 * m).toFixed(1); return num(r, w, [m], (x) => `A $${m}\\ \\text{kg}$ mass weighs $${x}\\ \\text{N}$.`, `$W=mg=${m}\\cdot9.8=${w}$ N. Kilograms measure mass, not weight.`); },
      (r) => { const m = pk(r, [2, 4, 5]), a = ri(r, 2, 6), F = m * a; return num(r, a, [F * m, a + m], (x) => `A net force of $${F}\\ \\text{N}$ on $${m}\\ \\text{kg}$ gives $${x}\\ \\text{m/s}^2$.`, `$a=F/m=${F}/${m}=${a}$.`); },
      (r) => { const F = pk(r, [10, 20]), d = pk(r, [2, 5]), [th, k] = pk(r, [[0, 1], [60, 0.5], [90, 0], [180, -1]]), W = F * d * k; return num(r, W, [F * d, -F * d, 0].filter((x) => x !== W), (x) => `$${F}\\ \\text{N}$ at $${th}^\\circ$ to a $${d}\\ \\text{m}$ displacement does $${x}\\ \\text{J}$ of work.`, `$W=Fd\\cos${th}^\\circ=${W}$.`); },
      (r) => { const [m1, u, m2, v] = pk(r, [[2, 6, 1, 4], [3, 4, 1, 3], [1, 6, 2, 2], [2, 5, 3, 2], [4, 3, 2, 2]]); return num(r, v, [u / 2, v + 1].filter((x) => x !== v), (x) => `$${m1}\\ \\text{kg}$ at $${u}\\ \\text{m/s}$ hits $${m2}\\ \\text{kg}$ at rest and they stick. They move at $${x}\\ \\text{m/s}$.`, `$${m1}\\cdot${u}=(${m1}+${m2})v$, so $v=${v}$.`); },
      (r) => { const [x, y, m] = pk(r, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]]); return num(r, m, [x + y], (v) => `The vector $(${x},\\,${y})$ has magnitude $${v}$.`, `$\\sqrt{${x}^2+${y}^2}=${m}$.`); },
    ],
  };

  /* the deck for a day and a set of courses: each fixed card once, each numbered card twice with different numbers */
  const dayNum = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  function deal(day, cs) {
    const key = cs.slice().sort().join('+'); let h = day; for (const ch of key) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
    const r = rng(h), pool = [];
    for (const co of cs.slice().sort()) for (const m of D[co] || []) { if (typeof m === 'function') { pool.push([co, m], [co, m]); } else pool.push([co, m]); }
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const seen = new Set(), out = [];
    for (const [co, m] of pool) { let card = typeof m === 'function' ? m(r) : m; if (seen.has(card[0]) && typeof m === 'function') card = m(r); if (seen.has(card[0])) continue; seen.add(card[0]); out.push([co, card[0], card[1] ? 1 : 0, card[2]]); }
    return out;
  }

  const load = () => { let s = {}; try { s = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) {} return { days: {}, best: 0, ...s }; };
  const save = (s) => { try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {} };
  const count = (p, t) => { try { window.VARRO_EV && window.VARRO_EV(p, t); } catch (e) {} };
  const mine = () => { const S = load(); if (S.c && S.c.length) return S.c.filter((x) => D[x]); try { const P = JSON.parse(localStorage.getItem('stoa:plan') || '{}'); if (P.picked || (P.off && Object.keys(P.off).length)) { const m = COURSES.map((x) => x[0]).filter((x) => !(P.off || {})[x]); if (m.length) return m; } } catch (e) {} return COURSES.map((x) => x[0]); };
  const prev = (n) => { const d = new Date(Math.floor(n / 10000), (Math.floor(n / 100) % 100) - 1, n % 100); d.setDate(d.getDate() - 1); return dayNum(d); };
  const streak = (S, today) => { let n = 0, d = S.days[today] ? today : prev(today); while (S.days[d]) { n++; d = prev(d); } return n; };
  const nice = (n) => new Date(Math.floor(n / 10000), (Math.floor(n / 100) % 100) - 1, n % 100).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  const CSS = `.sp-tag{font:800 12px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#1F4FE0}
.sp h1{font:900 clamp(72px,19vw,150px)/.84 Inter,sans-serif;letter-spacing:-.07em;margin:10px 0 14px}.sp h1 em{font-style:normal;color:#1F4FE0}
.sp-lede{margin:0 0 22px;color:#777;font-weight:700;max-width:40ch}
.sp-ch{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px}.sp-ch button{min-height:44px;padding:0 14px;border:1px solid #111;background:#fff;color:#111;font:800 14px Inter,sans-serif;cursor:pointer}.sp-ch button[aria-pressed=true]{background:#111;color:#fff}
.sp-go{display:block;width:100%;min-height:60px;border:0;background:#1F4FE0;color:#fff;font:800 19px Inter,sans-serif;cursor:pointer;text-align:center;text-decoration:none;line-height:60px}
.sp-go.ghost{background:#fff;color:#111;border:2px solid #111;line-height:56px;margin-top:10px}
.sp-row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:14px 0;border-bottom:1px solid #E3E3E3;font-weight:700}.sp-row b{font:900 24px Inter,sans-serif;letter-spacing:-.04em}.sp-row:first-of-type{border-top:1px solid #111;margin-top:22px}
.sp-friend{margin:0 0 18px;padding:12px 14px;border-left:4px solid #1F4FE0;font-weight:800}
.sp-top{display:flex;justify-content:space-between;align-items:baseline;margin-top:22px}.sp-pts{font:900 34px Inter,sans-serif;letter-spacing:-.05em;font-variant-numeric:tabular-nums}.sp-sec{font:800 14px Inter,sans-serif;color:#777;font-variant-numeric:tabular-nums}
.sp-clock{height:6px;background:#E3E3E3;margin:4px 0 18px}.sp-clock i{display:block;height:100%;width:100%;background:#1F4FE0}
.sp-deck{position:relative;height:min(46vh,300px);min-height:230px;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.sp-card{position:absolute;inset:0;border:2px solid #111;background:#fff;display:flex;flex-direction:column;justify-content:center;padding:34px 18px 18px;font:800 22px/1.3 Inter,sans-serif;letter-spacing:-.01em;cursor:grab;will-change:transform;overflow:hidden}
.sp-card code{font:600 .8em/1.4 ui-monospace,Menlo,Consolas,monospace;background:#F2F2F2;padding:1px 4px;letter-spacing:0}
.sp-card .sp-tag{position:absolute;top:14px;left:18px}.sp-card.under{transform:scale(.96) translateY(10px);border-color:#E3E3E3}
.sp-stamp{position:absolute;top:10px;right:16px;font:900 20px Inter,sans-serif;opacity:0}
.sp-two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.sp-two button{min-height:60px;border:2px solid #111;background:#fff;color:#111;font:800 18px Inter,sans-serif;cursor:pointer}.sp-two button:active{background:#111;color:#fff}
.sp-score{font:900 clamp(96px,26vw,170px)/.84 Inter,sans-serif;letter-spacing:-.07em;margin:14px 0 4px;font-variant-numeric:tabular-nums}.sp-score small{font:800 18px Inter,sans-serif;letter-spacing:0;color:#777;margin-left:8px}
.sp-strip{display:flex;flex-wrap:wrap;gap:4px;margin:12px 0 18px}.sp-strip i{width:18px;height:18px;background:#1F4FE0}.sp-strip i.x{background:#fff;border:2px solid #C8102E}
.sp-miss{border-top:1px solid #111;margin-top:26px}.sp-miss h2{font:900 15px Inter,sans-serif;margin:12px 0 0}.sp-miss div{padding:12px 0;border-bottom:1px solid #E3E3E3;font-weight:700}.sp-miss small{display:block;color:#777;font-weight:600;font-size:14px;margin-top:2px}.sp-miss code{font:600 .88em ui-monospace,Menlo,Consolas,monospace;background:#F2F2F2;padding:1px 4px}
.sp button:focus-visible,.sp a:focus-visible{outline:3px solid #1F4FE0;outline-offset:2px}
@media (prefers-reduced-motion:no-preference){.sp-shake{animation:spsh .3s}@keyframes spsh{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}}
@media(min-width:1100px){.sp{max-width:620px}}`;
  const style = () => { if (!document.getElementById('vsprint-css')) { const s = document.createElement('style'); s.id = 'vsprint-css'; s.textContent = CSS; document.head.appendChild(s); } };
  const tex = (el) => { if (window.renderMathInElement) try { renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) {} };

  function page(el, base = '../') {
    style(); el.classList.add('sp');
    const q = new URLSearchParams(location.search), today = /^\d{8}$/.test(q.get('day') || '') ? +q.get('day') : dayNum();
    const secs = +q.get('secs') > 0 ? +q.get('secs') : SECS, real = secs === SECS && !q.get('day');
    const fromLink = (q.get('c') || '').split(/[+ ]/).filter((x) => D[x]);
    const friend = fromLink.length && +q.get('d') === today && /^\d+$/.test(q.get('s') || '') ? +q.get('s') : null;
    let cs = fromLink.length ? fromLink : mine(), timer = null;
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const key = () => cs.slice().sort().join('+');
    const put = (html) => { el.innerHTML = html; tex(el); };

    function start() {
      stop(); const S = load(), mineToday = S.days[today], st = streak(S, today);
      put(`<div class="sp-tag">${nice(today)}</div><h1>Sprint<em>.</em></h1><p class="sp-lede">60 seconds. True or false. The same cards for everyone today.</p>
${friend != null ? `<p class="sp-friend">A classmate got ${friend}. Your turn.</p>` : ''}
<div class="sp-ch" role="group" aria-label="Courses">${COURSES.map(([id, code]) => `<button type="button" data-c="${id}" aria-pressed="${cs.includes(id)}">${code}</button>`).join('')}</div>
<button type="button" class="sp-go" id="sp-go">${mineToday ? 'Play again for practice' : 'Start'}</button>
${mineToday ? `<div class="sp-row"><span>Today</span><b>${mineToday[0]}</b></div>` : ''}${st > 1 || (st === 1 && !mineToday) ? `<div class="sp-row"><span>Days in a row</span><b>${st}</b></div>` : ''}${S.best ? `<div class="sp-row"><span>Your best</span><b>${S.best}</b></div>` : ''}`);
      el.querySelectorAll('.sp-ch button').forEach((b) => (b.onclick = () => { const id = b.dataset.c; if (cs.includes(id)) { if (cs.length > 1) cs = cs.filter((x) => x !== id); } else cs = cs.concat(id); const s = load(); s.c = cs; save(s); start(); }));
      el.querySelector('#sp-go').onclick = play;
    }

    function play() {
      const deck = deal(today, cs), log = []; let n = 0, left = secs, busy = false;
      count('sprint/start/' + key(), 'Sprint started · ' + cs.map(CODE).join(', '));
      put(`<div class="sp-top"><span class="sp-pts" id="sp-pts">0</span><span class="sp-sec" id="sp-sec">${secs} s</span></div><div class="sp-clock"><i id="sp-clk"></i></div><div class="sp-deck" id="sp-deck"></div><div class="sp-two"><button type="button" id="sp-f">← False</button><button type="button" id="sp-t">True →</button></div>`);
      const deckEl = el.querySelector('#sp-deck'), pts = el.querySelector('#sp-pts');
      const card = () => {
        if (n >= deck.length) return end();
        const cd = deck[n]; busy = false;
        deckEl.innerHTML = (deck[n + 1] ? '<div class="sp-card under"></div>' : '') + `<div class="sp-card" id="sp-cx"><span class="sp-tag">${CODE(cd[0])}</span><span class="sp-stamp" id="sp-st"></span><span>${cd[1]}</span></div>`; tex(deckEl);
        const cx = deckEl.querySelector('#sp-cx'), stp = deckEl.querySelector('#sp-st'); let x0 = null, dx = 0;
        const move = (v) => { dx = v; cx.style.transform = `translateX(${v}px) rotate(${v / 22}deg)`; stp.style.opacity = Math.min(1, Math.abs(v) / 70); stp.textContent = v > 0 ? 'TRUE' : 'FALSE'; stp.style.color = v > 0 ? '#1F4FE0' : '#111'; };
        cx.onpointerdown = (e) => { x0 = e.clientX; try { cx.setPointerCapture(e.pointerId); } catch (x) {} cx.style.transition = 'none'; };
        cx.onpointermove = (e) => { if (x0 != null) move(e.clientX - x0); };
        cx.onpointerup = cx.onpointercancel = () => { if (x0 == null) return; x0 = null; if (Math.abs(dx) > 70) ans(dx > 0 ? 1 : 0); else { cx.style.transition = 'transform .2s'; move(0); } };
      };
      const ans = (v) => {
        if (busy || !timer) return; busy = true;
        const cd = deck[n], ok = v === cd[2]; log.push([cd, ok]); pts.textContent = log.filter((x) => x[1]).length;
        const cx = deckEl.querySelector('#sp-cx'); cx.style.transition = 'transform .2s, opacity .2s'; cx.style.transform = `translateX(${v ? 420 : -420}px) rotate(${v ? 18 : -18}deg)`; cx.style.opacity = 0;
        if (!ok) { pts.classList.add('sp-shake'); try { navigator.vibrate && navigator.vibrate(40); } catch (e) {} setTimeout(() => pts.classList.remove('sp-shake'), 320); }
        n++; setTimeout(() => { if (timer) card(); }, 170);
      };
      el.querySelector('#sp-f').onclick = () => ans(0); el.querySelector('#sp-t').onclick = () => ans(1);
      const keys = (e) => { if (!timer) return document.removeEventListener('keydown', keys); if (e.key === 'ArrowLeft') ans(0); else if (e.key === 'ArrowRight') ans(1); };
      document.addEventListener('keydown', keys);
      const t0 = Date.now();
      timer = setInterval(() => { left = secs - (Date.now() - t0) / 1000; const clk = el.querySelector('#sp-clk'); if (clk) { clk.style.width = Math.max(0, (100 * left) / secs) + '%'; el.querySelector('#sp-sec').textContent = Math.ceil(Math.max(0, left)) + ' s'; } if (left <= 0) end(); }, 100);
      const end = () => {
        stop(); const ok = log.filter((x) => x[1]).length, miss = log.filter((x) => !x[1]), S = load(); let first = false, best = false;
        if (real) { if (!S.days[today]) { S.days[today] = [ok, log.length]; first = true; } if (ok > (S.best || 0)) { S.best = ok; best = true; } S.c = cs; save(S); count(`sprint/done/${key()}/${ok}-of-${log.length}`, `Sprint · ${ok} of ${log.length}`); }
        const mineToday = real && S.days[today] ? S.days[today][0] : ok, st = real ? streak(S, today) : 0;
        const url = location.origin + location.pathname + `?c=${key()}&d=${today}&s=${mineToday}`;
        const txt = `Varro sprint · ${nice(today)} · ${cs.map(CODE).join(' + ')}\n${ok} right, ${miss.length} wrong in 60 s\n${log.map((x) => (x[1] ? '🟦' : '⬜')).join('')}\nSame cards for you today:`;
        put(`<div class="sp-tag">${nice(today)} · ${cs.map(CODE).join(' + ')}</div><div class="sp-score">${ok}<small>right in ${secs} s${best && real ? ' · your best' : ''}</small></div>
${friend != null ? `<p class="sp-friend">${ok > friend ? `You beat your classmate's ${friend}.` : ok === friend ? `Level with your classmate on ${friend}.` : `Your classmate got ${friend}.`}</p>` : ''}
<div class="sp-strip" aria-label="${ok} right, ${miss.length} wrong">${log.map((x) => `<i class="${x[1] ? '' : 'x'}"></i>`).join('')}</div>
${real ? `<button type="button" class="sp-go" id="sp-share">Send to the group chat</button>` : ''}<button type="button" class="sp-go ghost" id="sp-again">${first || !real ? 'Play again for practice' : 'Again'}</button>
${real && !first ? `<div class="sp-row"><span>Today's first run</span><b>${mineToday}</b></div>` : ''}${st > 1 ? `<div class="sp-row"><span>Days in a row</span><b>${st}</b></div>` : ''}
${miss.length ? `<div class="sp-miss"><h2>Worth a second look</h2>${miss.map(([cd]) => `<div>${cd[1]}<small>${cd[2] ? 'True' : 'False'}. ${cd[3]}</small></div>`).join('')}</div>` : ''}`);
        window.scrollTo(0, 0);
        el.querySelector('#sp-again').onclick = play;
        const sh = el.querySelector('#sp-share');
        if (sh) sh.onclick = async () => { count('share/sprint', 'Sprint shared'); try { if (navigator.share) { await navigator.share({ text: txt, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(txt + '\n' + url); sh.textContent = 'Copied. Paste it in the chat'; } catch (e) { sh.textContent = 'Copy this page’s address to share'; } };
      };
      card();
    }
    start();
  }

  /* the home page: one row */
  function home(el, base = '') {
    const S = load(), today = dayNum(), t = S.days[today], st = streak(S, today);
    el.innerHTML = `<style>#sprint{margin:28px 0 8px;border-top:2px solid #111}#sprint a{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:16px 0;border-bottom:1px solid #E3E3E3;color:#111;text-decoration:none}#sprint b{display:block;font:900 22px Inter,system-ui,sans-serif;letter-spacing:-.02em}#sprint small{display:block;color:#777;font:700 14px Inter,sans-serif;margin-top:2px}#sprint .go{flex:none;font:800 15px Inter,sans-serif;background:#1F4FE0;color:#fff;padding:12px 16px;white-space:nowrap}#sprint .go.done{background:#fff;color:#111;border:1px solid #111}#sprint a:hover b{color:#1F4FE0}</style>
<a href="${base}sprint/"><span><b>Today's sprint</b><small>${t ? `You got ${t[0]}${st > 1 ? ` · ${st} days in a row` : ''}. New cards tomorrow.` : '60 seconds, true or false. Same cards for everyone.'}</small></span><span class="go${t ? ' done' : ''}">${t ? t[0] + ' ✓' : 'Start ›'}</span></a>`;
    el.hidden = false;
  }

  window.VSPRINT = { page, home, deal, D, dayNum };
  const h = document.getElementById('sprint'); if (h) home(h, ''); // the home page's row
})();
