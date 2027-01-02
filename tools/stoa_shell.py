#!/usr/bin/env python3
"""Varro's shared shell (the tool keeps its stoa_ name and markers): the breadcrumb bar and the head tags every page gets.

Run after copying in a fresh build (Diakrita, Hodos, a lab):  python3 tools/stoa_shell.py
Idempotent: everything it adds sits between <!--stoa:...--> markers and is replaced on each run.
The bar hides itself when the page is shown inside the MATH-101 hub's frame (the hub has its own bar).
"""
import pathlib, re, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://nikolasneofytou.github.io/varro/"

# path -> (trail of (name, href relative to the page), page title, description)
PAGES = {
    "math-101/labs/sets-lab.html": ([("MATH-101", "../")], "Sets", "Set expressions on a Venn diagram, inclusion-exclusion, expressing sets and set laws, one tap at a time."),
    "math-101/labs/relations-lab.html": ([("MATH-101", "../")], "Relations", "Relations as pairs, matrix and digraph; properties, closures and Hasse diagrams, one tap at a time."),
    "math-101/labs/functions-lab.html": ([("MATH-101", "../")], "Functions", "Arrow diagrams, one-to-one and onto, a rational bijection, composition and pigeonhole, one tap at a time."),
    "math-101/labs/logic-lab.html": ([("MATH-101", "../")], "Logic", "Truth tables, tautologies and equivalence, one tap at a time."),
    "math-101/labs/proofs-lab.html": ([("MATH-101", "../")], "Induction and Euclid", "Induction proofs and Euclid's algorithm, one tap at a time."),
    "math-101/labs/direct-contradiction-lab.html": ([("MATH-101", "../")], "Direct proof and contradiction", "Direct proofs and proof by contradiction, in the notes' phrasing."),
    "math-101/labs/graphs-lab.html": ([("MATH-101", "../")], "Graphs", "Degrees, Euler, Hamilton, Dirac and planar graphs, one tap at a time."),
    "math-101/labs/graphs3-lab.html": ([("MATH-101", "../")], "Matrices, isomorphism, trees", "Adjacency matrices, isomorphism and trees, one tap at a time."),
    "math-101/labs/algorithms-lab.html": ([("MATH-101", "../")], "Dijkstra and Kruskal", "Shortest paths and minimum spanning trees, one tap at a time."),
    "math-101/labs/exam-lab.html": ([("MATH-101", "../")], "Exam problems", "MATH-101 practice-paper questions answered by doing, one tap at a time."),
    "math-101/labs/exam1-lab.html": ([("MATH-101", "../")], "Chapters 1–3 problems", "Practice Midterm 1 answered by doing: Venn elements, counting regions, relation pairs, closures, Hasse diagrams, inverses and pigeonhole."),
    "math-101/labs/mock-lab.html": ([("MATH-101", "../")], "Mock final", "Whole exam problems from all nine chapters: fresh numbers, a clock, marks part by part, and a printable paper with its answer key."),
    "math-101/labs/stats-lab.html": ([("MATH-101", "../")], "Statistics", "Mean, median, mode, range and standard deviation from lists, tables and grouped classes, with every answer typed."),
    "math-101/labs/graph-lab.html": ([("MATH-101", "../")], "Limits from a graph", "Values and one-sided limits read off a graph, then every point where it breaks or has a corner."),
    "comp-113/labs/pointers-lab.html": ([("COMP-113", "../")], "Pointers", "Pointers drawn as boxes and arrows: watch a line run, predict it, then tap the box each arrow points at."),
    "comp-113/labs/loops-lab.html": ([("COMP-113", "../")], "Loops", "Type what a C++ loop prints: what it leaves behind, break and continue, do while, the semicolon after for, nested loops, and mock midterm Q1 and Q2."),
    "comp-113/labs/functions-lab.html": ([("COMP-113", "../")], "Functions", "Type what C++ functions print: by value or by reference, swap, local and global, default parameters, return, and mock midterm Q3."),
    "comp-113/labs/arrays1d-lab.html": ([("COMP-113", "../")], "1D arrays", "Type what C++ arrays print: start values, the smallest and its place, linear search, arrays passed by address, averages, and mock midterm Q4."),
    "math-101/sandbox/index.html": ([("MATH-101", "../")], "Graph sandbox", "Draw any graph and see what it is: degrees, Euler, Hamilton, planar bounds. Run Dijkstra, Kruskal, Prim, BFS and DFS on it one step at a time."),
    "math-195/playground/index.html": ([("MATH-195", "../")], "Function playground", "Type any function, drag the tangent along it, see the secant become the tangent, and check your own derivative or limit."),
    "phys-150/sims/index.html": ([("PHYS-150", "../")], "Simulations", "Mechanics problems to work out on paper, then test in free PhET simulations: projectiles, forces, energy, collisions, vectors."),
    "ece-100/sim/index.html": ([("ECE-100", "../")], "Simulator", "The RL circuits from the lab live in a circuit simulator: change the values, flip the switch, watch the inductor current and voltage."),
    "comp-113/playground/index.html": ([("COMP-113", "../")], "Playground", "Write C++ and run it in the browser, nothing to install, with compiler errors and crashes explained in plain words."),
    "comp-113/labs/recursion-lab.html": ([("COMP-113", "../")], "Recursion", "The call stack as glass frames: calls going down, values coming back up, output before and after the call."),
    "comp-113/labs/structs-lab.html": ([("COMP-113", "../")], "Structures", "Structs as boxes of members: copy on =, by value or by reference, dot or arrow, searching an array of structs."),
    "comp-113/labs/arrays2d-lab.html": ([("COMP-113", "../")], "2D arrays", "Two-dimensional arrays as grids: initialising, rows, columns, diagonals, where total = 0 sits, passing to a function."),
    "phys-150/labs/vectors-lab.html": ([("PHYS-150", "../")], "Vectors", "Components by quadrant, adding by components, and the dot and cross products drawn as a shadow and an area."),
    "phys-150/labs/line-lab.html": ([("PHYS-150", "../")], "Straight line", "x-t and u-t graphs drawn as a car drives, stopping distances, and free fall up and down."),
    "phys-150/labs/projectile-lab.html": ([("PHYS-150", "../")], "Projectiles", "A dropped ball and a thrown ball landing together, launches at an angle, and circular motion."),
    "phys-150/labs/newton-lab.html": ([("PHYS-150", "../")], "Newton's laws", "Free-body diagrams, from a speed and a stopping distance to a force, and the Atwood machine."),
    "phys-150/labs/apply-lab.html": ([("PHYS-150", "../")], "Applying Newton", "A ramp tilted until the block slips, friction on an incline, and a car over a hump."),
    "phys-150/labs/work-lab.html": ([("PHYS-150", "../")], "Work and kinetic energy", "The sign of work as a force turns, the work-energy theorem, and the area under a spring force."),
    "phys-150/labs/energy-lab.html": ([("PHYS-150", "../")], "Energy conservation", "Energy bars on a track, friction as W other, and a spring launcher."),
    "phys-150/labs/momentum-lab.html": ([("PHYS-150", "../")], "Momentum", "A ball bouncing off a wall, gliders that stick or bounce, and the ballistic pendulum."),
    "phys-150/labs/mock-lab.html": ([("PHYS-150", "../")], "Mock final", "Whole exam problems from every lecture: fresh numbers, a clock, marks part by part, and a printable paper with its answer key."),
    "math-195/labs/limits-lab.html": ([("MATH-195", "../")], "Limits", "Holes, one-sided and infinite limits, limits at infinity and sin x over x, with every answer typed."),
    "math-195/labs/continuity-lab.html": ([("MATH-195", "../")], "Continuity", "Pieces that meet or jump, a k that joins them, and every point where a fraction breaks."),
    "math-195/labs/derivative-lab.html": ([("MATH-195", "../")], "The derivative", "The secant turning into the tangent, the power rule, the slope as a graph, product and quotient rules."),
    "ece-100/labs/rl-lab.html": ([("ECE-100", "../")], "RL circuits", "First-order RL circuits you can watch: the current rising, a switch opening, what τ = L/R does, two switchings."),
    "ece-100/labs/rlc-lab.html": ([("ECE-100", "../")], "RLC circuits", "Second-order RLC circuits you can watch: three ways to settle, the first instant, reading the scope, the step response."),
    "ece-100/labs/mock-lab.html": ([("ECE-100", "../")], "Mock final", "Whole circuit problems from mesh analysis to RLC: fresh numbers, a clock, marks part by part, and a printable paper with its answer key."),
    "math-101/diakrita.html": ([("MATH-101", "./")], "Animations", "Discrete maths drawn step by step: sets, relations, functions, graphs, logic, Euclid, proofs, pigeonhole."),
    "ece-100/hodos/index.html": ([("ECE-100", "../")], "Hodos", None),
    "math-195/riemann/index.html": ([("MATH-195", "../")], "Riemann sums", None),
}

# extra CSS for pages whose own layout fills the screen
EXTRA = {
    "ece-100/hodos/index.html": "#stoa-bar{position:fixed;top:0;left:0;right:0;z-index:70}body{padding-top:46px!important;box-sizing:border-box}.hodos-intro{top:46px!important}",
}

CSS = """#stoa-bar{all:initial;display:flex;align-items:center;gap:.55em;flex-wrap:wrap;box-sizing:border-box;width:100%;
padding:0 18px;min-height:50px;background:#fff;border-bottom:1px solid #111;color:#777;
font:700 14px/1.3 Inter,system-ui,sans-serif;position:relative;z-index:50}
#stoa-bar a{color:#111;text-decoration:none;display:inline-flex;align-items:center;min-height:44px;padding:0 2px}
#stoa-bar a:hover{color:#1F4FE0}#stoa-bar a:focus-visible{outline:3px solid #1F4FE0;outline-offset:2px}
#stoa-bar b{font:900 20px Inter,system-ui,sans-serif;letter-spacing:-.04em;color:#111}#stoa-bar b::after{content:".";color:#1F4FE0}#stoa-bar span[aria-current]{color:#777}
#stoa-bar i{font-style:normal;color:#BBB}
#stoa-bar img{height:26px;width:auto;margin-right:7px}
html.stoa-framed #stoa-bar{display:none}"""

# Agora theme for the six hand-made labs (13 Dec 2026): the generated labs' style.css, in the chapter's colours
OLD_LABS = {
    "math-101/labs/logic-lab.html": "",
    "math-101/labs/proofs-lab.html": "",
    "math-101/labs/direct-contradiction-lab.html": "",
    "math-101/labs/graphs-lab.html": "",
    "math-101/labs/graphs3-lab.html": "",
    "math-101/labs/algorithms-lab.html": "",
}
FONT = '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&display=swap" rel="stylesheet">'


GLASS_DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><radialGradient id="gbead" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#EEF2FD"/><stop offset="1" stop-color="#C3D2F7"/></radialGradient><radialGradient id="gbeadOn" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#A9BEF8"/><stop offset=".45" stop-color="#1F4FE0"/><stop offset="1" stop-color="#14389F"/></radialGradient><radialGradient id="gsheen" cx="34%" cy="24%" r="62%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".6" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="gpane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".97"/><stop offset="1" stop-color="#DCE5FB" stop-opacity=".85"/></linearGradient><filter id="gsh" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2.4" flood-color="#1F4FE0" flood-opacity=".28"/></filter><filter id="gsoft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#1F4FE0" flood-opacity=".18"/></filter></defs></svg>'

def block(name, body):
    return f"<!--stoa:{name}-->{body}<!--/stoa:{name}-->"

def strip(s, name):
    return re.sub(rf"<!--stoa:{name}-->.*?<!--/stoa:{name}-->\n?", "", s, flags=re.S)

def apply(rel, trail, title, desc):
    p = ROOT / rel
    s = p.read_bytes().decode("utf-8")  # bytes: keep the file's own line endings
    for n in ("head", "bar", "theme"):
        s = strip(s, n)
    depth = rel.count("/")
    home = "../" * depth or "./"
    crumbs = [f'<a href="{home}"><img src="{home}assets/varro/mark-small.svg" alt="" width="26" height="26"><b>VARRO</b></a>'] + [f'<i>›</i><a href="{h}">{html.escape(n)}</a>' for n, h in trail]
    crumbs.append(f'<i>›</i><span aria-current="page">{html.escape(title)}</span>')
    bar = block("bar", f'<nav id="stoa-bar" aria-label="Varro">{"".join(crumbs)}</nav>{GLASS_DEFS}') + "\n"
    head = [f"<style>{CSS}{EXTRA.get(rel, '')}</style>",
            "<script>try{if(self!==top)document.documentElement.classList.add('stoa-framed')}catch(e){document.documentElement.classList.add('stoa-framed')}</script>",
            f'<link rel="icon" href="{home}favicon.svg">', FONT,
            f'<script src="{home}assets/count.js" defer></script>',  # anonymous usage counts (assets/count.js)
            f'<link rel="manifest" href="{home}manifest.webmanifest"><link rel="apple-touch-icon" href="{home}assets/app/apple-touch-icon.png">',
            f'<script src="{home}assets/varro.js" defer></script>']  # search (the / key) and the offline app (assets/varro.js)
    if "/labs/" in rel:  # challenge links, send this step, the flag; in <head> so it runs before the lab's engine
        head.append(f'<script src="{home}assets/together.js"></script>')
        head.append(f'<script src="{home}assets/bet.js"></script>')
    if 'name="viewport"' not in s:
        head.append('<meta name="viewport" content="width=device-width,initial-scale=1">')
    if desc and 'name="description"' not in s:
        head.append(f'<meta name="description" content="{html.escape(desc)}">')
    if desc:
        head.append(f'<meta property="og:title" content="{html.escape(title)} · Varro">')
        head.append(f'<meta property="og:description" content="{html.escape(desc)}">')
        head.append(f'<meta property="og:url" content="{SITE}{rel.replace("index.html", "")}">')
        # the picture a shared link shows (WhatsApp, iMessage): the course's card, made by tools/share_cards.mjs
        card = rel.split("/")[0] if (ROOT / "assets/share" / (rel.split("/")[0] + ".jpg")).exists() else "varro"
        head.append(f'<meta property="og:type" content="website"><meta property="og:site_name" content="Varro"><meta property="og:image" content="{SITE}assets/share/{card}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">')
    headblk = block("head", "".join(head)) + "\n"
    if not re.search(r"<html[^>]*\blang=", s):
        s = re.sub(r"<html(?=[\s>])", '<html lang="en"', s, count=1)
    # head block right after <head>, bar right after <body>
    # after <meta charset> when there is one, so the charset stays in the first 1024 bytes
    m = re.search(r"<meta charset=[^>]*>\n?", s, flags=re.I) or re.search(r"<head[^>]*>\n?", s)
    s = s[:m.end()] + headblk + s[m.end():]
    m = re.search(r"<body[^>]*>\n?", s)
    s = s[:m.end()] + bar + s[m.end():]
    DRESS = {"math-101/diakrita.html": "diakrita_agora.css", "ece-100/hodos/index.html": "hodos_agora.css", "math-195/riemann/index.html": "riemann_agora.css"}
    if rel in DRESS:  # built elsewhere; Stoa dresses them in the house style
        css = (ROOT / "tools" / DRESS[rel]).read_text()
        theme = block("theme", f"<style>{css}</style>") + "\n"
        i = s.rindex("</body>")  # its own styles sit in <body>, so ours go last
        s = s[:i] + theme + s[i:]
    if rel in OLD_LABS:  # last in <head>, so it wins over the lab's own styles
        css = (ROOT / "src" / "labs" / "style.css").read_text()
        wide = (ROOT / "src" / "labs" / "wide.js").read_text()  # laptop two-pane layout, as in the generated labs
        # the one Next button and #next, as in the generated labs (they have no Due today queue)
        wide += "</script><script>const DUE={btn:()=>''};" + (ROOT / "src" / "labs" / "next.js").read_text() + "addEventListener('DOMContentLoaded',()=>NEXT.old());"
        theme = block("theme", f"<style>{css}\n:root{{{OLD_LABS[rel]}}}\n.sub,.facts,.menu small{{display:none}}th,td,p,span,div,small,b,strong,li,label,input,select{{font-family:inherit}}*{{border-radius:0!important}}.menu button{{border:0!important;border-bottom:1px solid var(--line)!important;box-shadow:none!important;background:none!important}}.opts button,.tog button{{box-shadow:none!important}}</style><script>{wide}</script>") + "\n"
        i = s.index("</head>")
        s = s[:i] + theme + s[i:]
    p.write_bytes(s.encode("utf-8"))
    print("shell:", rel)

# Small fixes to built files we copy in (re-applied on every run, harmless when already applied)
PATCHES = {
    # Hodos plays its launch art only on a browser's first-ever visit (localStorage). Stoa shares the origin with the
    # old hodos-app site, so returning students never saw it again. Once per visit instead, like Stoa's own launch.
    "ece-100/hodos/index.html": [
        ("localStorage.getItem(`hodos.launch`)", "sessionStorage.getItem(`hodos.launch`)"),
        ("localStorage.setItem(Cm,`1`)", "sessionStorage.setItem(Cm,`1`)"),
    ],
}

def patch(rel, pairs):
    p = ROOT / rel
    s = p.read_bytes().decode("utf-8")
    for old, new in pairs:
        if old in s:
            s = s.replace(old, new)
        elif new not in s:
            print(f"patch: {rel}: pattern not found, check the new build: {old[:50]}")
    p.write_bytes(s.encode("utf-8"))

if __name__ == "__main__":
    for rel, pairs in PATCHES.items():
        patch(rel, pairs)
    for rel, (trail, title, desc) in PAGES.items():
        if not (ROOT / rel).exists():
            print("shell: missing, skipped:", rel)
            continue
        apply(rel, trail, title, desc)
