#!/usr/bin/env python3
"""Build the generated labs: src/labs/<name>.js + common.js + engine.js + style.css -> <course>/labs/<name>-lab.html.
COMP-113 labs also get cs.js (code, stack, struct, grid helpers) and cs.css.
PHYS-150 labs get phys.js (scene pieces) and phys.css, and run on phys-engine.js (plates with Watch / Predict / Your turn).
ECE-100 labs run on the same engine and pieces, plus circ.js (circuit parts, current as moving beads).
MATH-195 labs run on the same engine and pieces, plus calc.js (graph panels: curves, holes, asymptotes, beads).
Then run tools/stoa_shell.py so they get the Stoa bar."""
import pathlib, subprocess, sys
here = pathlib.Path(__file__).resolve().parent
root = here.parent.parent
LABS = {  # source -> (course folder, output, title, search text)
    'sets.js': ('math-101', 'sets-lab.html', 'Sets lab', 'A tap-through sets lab: set expressions read off a Venn diagram, three-set inclusion-exclusion filled region by region, expressing sets with operations, and set identities proved law by law.'),
    'relations.js': ('math-101', 'relations-lab.html', 'Relations lab', 'A tap-through relations lab: a relation as pairs, matrix and digraph; classifying reflexive, symmetric, antisymmetric, transitive; closures in passes; predecessor tables and Hasse diagrams.'),
    'functions.js': ('math-101', 'functions-lab.html', 'Functions lab', 'A tap-through functions lab: arrow diagrams, injective and surjective with proofs and counterexamples, a rational bijection and its inverse, composition, and the pigeonhole principle.'),
    'cfuncs.js': ('comp-113', 'functions-lab.html', 'Functions · COMP-113', 'A C++ functions lab where you type what prints: pass by value against pass by reference, swap, local and global scope, default arguments, prototypes, what a function returns, finding the bug, and an exam problem from the mock midterm.'),
    'arrays1d.js': ('comp-113', 'arrays1d-lab.html', '1D arrays · COMP-113', 'A C++ one-dimensional arrays lab where you type what prints: start values and the zeros, passes that build on each other, the smallest and its place, linear search, arrays passed by address, whole-number averages, pairs, finding the bug, and an exam problem from the mock midterm.'),
    'loops.js': ('comp-113', 'loops-lab.html', 'Loops · COMP-113', 'A C++ loops lab where you type what prints: what a loop leaves behind, break and continue pass by pass, do while against while, the semicolon after for, nested loop patterns, integer division, finding the bug, and exam problems from the mock midterm.'),
    'recursion.js': ('comp-113', 'recursion-lab.html', 'Recursion · COMP-113', 'A C++ recursion lab where you type what prints: the call stack going down and values coming back up, output before and after the call, Rev, the Fibonacci tree, recursion on a C-string, and finding the bug.'),
    'structs.js': ('comp-113', 'structs-lab.html', 'Structures · COMP-113', 'A C++ structures lab where you type what prints: copy on =, by value against by reference, dot or arrow, pointers to structs, searching an array of structs, and finding the bug.'),
    'arrays2d.js': ('comp-113', 'arrays2d-lab.html', '2D arrays · COMP-113', 'A C++ two-dimensional arrays lab where you type what prints: initialising, where total = 0 sits, rows, columns and diagonals, passing to a function, a char grid up to a star, and finding the bug.'),
    'vectors.js': ('phys-150', 'vectors-lab.html', 'Vectors · PHYS-150', 'A PHYS-150 lab on vectors: components that change sign by quadrant, adding vectors by components, and the dot and cross products drawn as a projection and an area.'),
    'line.js': ('phys-150', 'line-lab.html', 'Straight line · PHYS-150', 'A PHYS-150 lab on motion in a straight line: x-t and u-t graphs drawn as a car drives, constant acceleration and stopping distances, free fall up and down.'),
    'projectile.js': ('phys-150', 'projectile-lab.html', 'Projectiles · PHYS-150', 'A PHYS-150 lab on motion in two dimensions: a dropped ball and a thrown ball landing together, launches at an angle, and uniform circular motion.'),
    'newton.js': ('phys-150', 'newton-lab.html', "Newton's laws · PHYS-150", "A PHYS-150 lab on Newton's laws: free-body diagrams with a rope at an angle, from a speed and a stopping distance to a force, and the Atwood machine."),
    'apply.js': ('phys-150', 'apply-lab.html', "Applying Newton · PHYS-150", "A PHYS-150 lab on applications of Newton's laws: a ramp tilted until the block slips, friction on an incline, and a car over a hump."),
    'work.js': ('phys-150', 'work-lab.html', 'Work and kinetic energy · PHYS-150', 'A PHYS-150 lab on work and kinetic energy: the sign of work as a force turns, the work-energy theorem, and the area under a spring force.'),
    'energy.js': ('phys-150', 'energy-lab.html', 'Energy conservation · PHYS-150', 'A PHYS-150 lab on potential energy and conservation: energy bars on a track, friction as W other, and a spring launcher.'),
    'rl.js': ('ece-100', 'rl-lab.html', 'RL circuits · ECE-100', 'An ECE-100 lab on first-order RL circuits: the current rising through an inductor, a switch opening and the inductor voltage jumping, what the time constant L/R does, and two switchings in turn.'),
    'rlc.js': ('ece-100', 'rlc-lab.html', 'RLC circuits · ECE-100', 'An ECE-100 lab on second-order RLC circuits: three dampings side by side, the first instant after a switch, reading ωd and α off a scope trace, the step response and its overshoot, dragging R to move the roots, and exam Problem 2.'),
    'exam101.js': ('math-101', 'exam-lab.html', 'Exam problems · MATH-101', 'MATH-101 practice-paper questions answered by doing: fill the truth table, order the induction proof, run Euclid, give verdicts with witnesses for Kn and degrees, run Dijkstra and Kruskal on the figure.'),
    'exam101a.js': ('math-101', 'exam1-lab.html', 'Chapters 1–3 problems · MATH-101', 'MATH-101 Practice Midterm 1 answered by doing: tap the elements of each set on the Venn, fill the counting diagram from the centre out, tap the pairs of a relation, add the pairs a closure needs, build the Hasse diagram, type the inverse and the composition, and pigeonhole.'),
    'stats101.js': ('math-101', 'stats-lab.html', 'Statistics · MATH-101', 'MATH-101 descriptive statistics answered by doing: mean, median, mode, range and standard deviation from a list, a frequency table and grouped classes, combined means, and summary data with sums of x and x squared.'),
    'limits101.js': ('math-101', 'graph-lab.html', 'Limits from a graph · MATH-101', 'MATH-101 introduction to calculus answered by doing: read values and one-sided limits off a graph, decide where a limit exists, and tap where the function is not continuous or not differentiable.'),
    'limits.js': ('math-195', 'limits-lab.html', 'Limits · MATH-195', 'A MATH-195 lab on limits: a bead sliding into a 0/0 hole from both sides, one-sided infinite limits, limits at infinity, the square root of x squared, and sin x over x, with every answer typed.'),
    'continuity.js': ('math-195', 'continuity-lab.html', 'Continuity · MATH-195', 'A MATH-195 lab on continuity: piecewise functions that meet or jump, finding k so the pieces join, and every point where a fraction breaks.'),
    'derivative.js': ('math-195', 'derivative-lab.html', 'The derivative · MATH-195', 'A MATH-195 lab on the derivative: the secant turning into the tangent, the power rule, the slope traced as a graph, and the product and quotient rules, with derivatives typed and checked.'),
    'momentum.js': ('phys-150', 'momentum-lab.html', 'Momentum · PHYS-150', 'A PHYS-150 lab on momentum, impulse and collisions: a ball bouncing off a wall, gliders that stick or bounce, and the ballistic pendulum.'),
}
PH_ENGINE = {'exam101.js', 'exam101a.js', 'stats101.js', 'limits101.js'}
CALC = {'limits101.js'}  # MATH-101 labs that also draw graph panels  # MATH-101 exam problems run on the plate engine (exam plates, gaps, doing answers)
CHAP = {}  # per-lab colour overrides (none: Agora uses one cobalt everywhere)
shell = (here / 'shell.html').read_text()
common, engine, style = (here / 'common.js').read_text(), (here / 'engine.js').read_text(), (here / 'style.css').read_text()
cs_js, cs_css = (here / 'cs.js').read_text(), (here / 'cs.css').read_text()
ph_js, ph_css, ph_engine = (here / 'phys.js').read_text(), (here / 'phys.css').read_text(), (here / 'phys-engine.js').read_text()
circ_js = (here / 'circ.js').read_text() + '\n' + (here / 'eqn.js').read_text()  # circuit parts, and typing an equation (KINDS.eqn)
calc_js = (here / 'calc.js').read_text()  # MATH-195 graph panels
due_js = (here / 'due.js').read_text() + '\n' + (here / 'next.js').read_text() + '\n' + (here / 'wide.js').read_text()  # Due today queue, the one Next button, laptop two-pane layout: in every lab
do_js = (here / 'phys-do.js').read_text()  # PHYS-150 answers by doing, gaps
sketch_js = (here / 'sketch.js').read_text()  # Sketch it: draw the curve, in every lab on the PHYS engine (after phys-do.js, which makes KINDS)
for src, (course, out, title, search) in LABS.items():
    if not (here / src).exists():
        continue
    cs, ph = course == 'comp-113', course in ('phys-150', 'ece-100', 'math-195') or src in PH_ENGINE
    extra_css = '\n' + cs_css if cs else '\n' + ph_css if ph else ''
    extra_js = '\n' + cs_js if cs else '\n' + ph_js + ('\n' + circ_js if course == 'ece-100' else '') + ('\n' + calc_js if course == 'math-195' or src in CALC else '') + ('\n' + do_js if course == 'phys-150' else '') + '\n' + sketch_js if ph else ''
    page = (shell.replace('{{TITLE}}', title).replace('{{SEARCH}}', search).replace('{{STYLE}}', style + extra_css).replace('{{CHAP}}', CHAP.get(src, ''))
            .replace('{{SRC}}', src).replace('{{COMMON}}', common + '\n' + due_js + extra_js).replace('{{LAB}}', (here / src).read_text())
            .replace('{{ENGINE}}', ph_engine if ph else engine))
    dest = root / course / 'labs'
    dest.mkdir(parents=True, exist_ok=True)
    (dest / out).write_text(page)
    print('built', course + '/labs/' + out)
# Mock papers (14 Dec 2026): one page per course that gathers every lab's exam problems into a timed paper.
# Each lab's source runs in its own function scope (so their names never clash) and hands back its LAB; the mock's
# LAB merges their exams, gaps, method sheets and plates (the plates give the gap fixes their scenes).
MOCKS = {  # course -> (output, title, search, lab sources, paper kinds)
    'phys-150': ('mock-lab.html', 'Mock final · PHYS-150', 'A PHYS-150 mock final: whole exam problems from every lecture with fresh numbers, a clock, marks part by part, a review of where the marks went, and a printable paper with its answer key.',
                 ['vectors.js', 'line.js', 'projectile.js', 'newton.js', 'apply.js', 'work.js', 'energy.js', 'momentum.js'],
                 "{ full: { name: 'Full paper', n: 6, min: 120 }, quick: { name: 'Quick paper', n: 3, min: 55 } }"),
    # MATH-101 (25 Dec 2026): the two practice midterms, statistics and graph reading. Their question ids clash (q1, q2, ...),
    # so each lab's ids get a letter in front (PRE), and a paper takes a set number from each letter (pick): every part of
    # the course is on every paper, as on a final that covers all nine chapters.
    'math-101': ('mock-lab.html', 'Mock final · MATH-101', 'A MATH-101 mock final: whole exam problems from all nine chapters with fresh numbers, a clock, marks part by part, a review of where the marks went, and a printable paper with its answer key.',
                 ['exam101a.js', 'exam101.js', 'stats101.js', 'limits101.js'],
                 "{ full: { name: 'Full paper', n: 8, min: 120, pick: [['a', 3], ['b', 3], ['s', 1], ['g', 1]] }, quick: { name: 'Quick paper', n: 3, min: 45, pick: [['a', 1], ['b', 1], ['s', 1]] } }"),
    # ECE-100 (25 Dec 2026): sixteen whole problems written for the mock (exam100a/b/c.js) plus Problem 2 of the RL and RLC
    # labs. One problem per slot, in chapter order: m nodes and meshes, t Thévenin, o op amps, c RC, l RL, r RLC step,
    # q from the response back to the circuit. The full paper adds to 100 marks.
    'ece-100': ('mock-lab.html', 'Mock final · ECE-100', 'An ECE-100 mock final: whole circuit problems on mesh and node analysis, Thévenin, op amps, RC, RL and RLC with fresh numbers, a clock, marks part by part, a review of where the marks went, and a printable paper with its answer key.',
                 ['exam100a.js', 'exam100b.js', 'rl.js', 'rlc.js', 'exam100c.js'],
                 "{ full: { name: 'Full paper', n: 7, min: 120, pick: [['m', 1], ['t', 1], ['o', 1], ['c', 1], ['l', 1], ['r', 1], ['q', 1]] }, quick: { name: 'Quick paper', n: 3, min: 50, pick: [['o', 1], ['c', 1], ['r', 1]] } }"),
}
PRE = {'math-101': ['a', 'b', '', ''],  # a = chapters 1-3, b = chapters 4-7; statistics (s1...) and the graph (g1) keep theirs
       'ece-100': ['', '', 'l', 'r', '']}  # both labs call their problem p2: lp2 is the RL one, rp2 the RLC one
for course, (out, title, search, srcs, kinds) in MOCKS.items():
    pre = PRE.get(course, [''] * len(srcs))
    parts = ',\n'.join(f'(() => {{\n{(here / s).read_text()}\n(LAB.exams || []).forEach((e) => (e.id = {q!r} + e.id));\nreturn LAB;\n}})()' for s, q in zip(srcs, pre))
    lab = (f'/* The mock paper: every lab of the course, each in its own scope. */\nconst LAB = (() => {{\nconst L = [\n{parts}\n];\n'
           f"const sheet = []; L.forEach((l) => (l.sheet || []).forEach((r) => {{ if (!sheet.some((x) => x[0] === r[0])) sheet.push(r); }}));\n"
           f"return {{ key: '{course.replace('-', '')}mock', title: 'Mock final', mock: {{ kinds: {kinds} }}, plates: L.flatMap((l) => l.plates), exams: L.flatMap((l) => l.exams || []), gaps: Object.assign({{}}, ...L.map((l) => l.gaps || {{}})), prefix: L.some((l) => l.prefix), sheet{': []' if course == 'ece-100' else ''} }};\n}})();")
    # ECE-100 has no method sheet for most problems, so its paper asks no 'Say why' and has no First moves (sheet: [])
    extra_js = '\n' + ph_js + ('\n' + circ_js if course == 'ece-100' else '') + ('\n' + do_js if course == 'phys-150' else '') + ('\n' + calc_js if any(x in CALC for x in srcs) else '') + '\n' + sketch_js
    page = (shell.replace('{{TITLE}}', title).replace('{{SEARCH}}', search).replace('{{STYLE}}', style + '\n' + ph_css).replace('{{CHAP}}', '')
            .replace('{{SRC}}', ' + '.join(srcs)).replace('{{COMMON}}', common + '\n' + due_js + extra_js).replace('{{LAB}}', lab).replace('{{ENGINE}}', ph_engine))
    (root / course / 'labs' / out).write_text(page)
    print('built', course + '/labs/' + out)
subprocess.run([sys.executable, str(root / 'tools' / 'stoa_shell.py')], check=True, stdout=subprocess.DEVNULL)
