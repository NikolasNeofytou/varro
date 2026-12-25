# Varro

UNIC study tools in one site: https://nikolasneofytou.github.io/varro/

- `math-101/`: Discrete maths. Tap-through drills plus Diakrita's step-by-step animations (`diakrita.html` is the build of the private `diakrita` repo). `labs/mock-lab.html` is the Mock final, built like PHYS-150's from the two practice midterms, statistics and graph reading (`MOCKS` in `build.py`): a full paper is 8 problems in 120 min (3 from chapters 1–3, 3 from 4–7, 1 statistics, 1 graph), a quick one 3 in 45. The labs' question ids clash, so the build puts a letter in front of each lab's ids (`PRE`) and a paper kind's `pick` says how many to take from each letter.
- `ece-100/`: Electric Circuits I. A hub (`index.html`) with Hodos (`hodos/`, circuits step by step, the build of the private `hodos` repo) and generated labs in `labs/`: RL circuits (first-order RL transients) and RLC circuits (second order: the three cases, roots, scope, step response), on the PHYS-150 engine with `circ.js` circuit parts.
- `comp-113/`: Programming Principles II (C++). A hub like MATH-101's, the Pointers lab (`labs/pointers-lab.html`, the Pointer Plate from the private `university` repo dressed by `tools/comp113_pointers.py`) and generated Recursion, Structures and 2D-arrays labs.
- `phys-150/`: General Physics I, mechanics (Lectures 1–8). A hub and eight generated labs, each a list of plates with three tabs: Watch (an animated scene with pause, replay and a scrubber, live numbers), Predict (the scene stops before the moment that matters, then plays out) and Your turn (fresh numbers, one tap per line of the exam answer). Letters follow the final's equation sheet (u for velocity, g = 9.8). `labs/mock-lab.html` is the Mock final: every lab's exam problems gathered into a timed paper (full: 6 problems, 120 min; quick: 3, 55 min), fresh numbers from a seeded random so the same paper prints with its answer key, progress and clock kept across reloads, and a review of marks per part that feeds Due today. `build.py` makes it from the lab sources (`MOCKS`), each run in its own scope.
- `math-195/`: Calculus I. A hub (`index.html`) with three generated labs in `labs/` (Limits, Continuity, The derivative, from HW1 and HW2) and Riemann sums (`riemann/`, the build of the private `kinema` repo, `spike/`, dressed by `tools/riemann_agora.css`). Answers are typed: numbers read fractions, roots and π (−4/5, sqrt(5)), limits take ∞, −∞ and does not exist, and derivatives are typed as expressions, checked by value at random points and shown back as maths. One plate has you drag a tangent to the right slope.

- `plan/`: Countdown. Each course's final date (from the UNIC portal, or set by the student) becomes a few study tasks a day (3 by default, 2–5), linked to the labs: a first pass through every topic, a second from memory, mocks and one-offs once, then reviews and the night before. The course whose final is nearest with the most left gets the most slots. Today's tasks stay fixed once dealt; what isn't done rolls on. A task ticks itself when its lab records a finished activity that day (`stoa:due`, or the PHYS-150 mock's results). The home page shows today's tasks. All in `assets/plan.js`, stored on the device in `stoa:plan`; `?today=YYYY-MM-DD` tries another day.

- `sprint/`: Daily sprint. 60 seconds of true or false, one card at a time: swipe right for true, left for false (or the buttons, or the arrow keys). The deck is dealt from the date and the chosen courses (the planner's by default), so classmates with the same courses get the same cards in the same order that day, and new ones tomorrow. The end screen shows the score, a strip of right and wrong, what was missed with one line of why, and "Send to the group chat": the phone's share sheet with a link that carries the courses, the day and the score (`?c=…&d=…&s=…`), which opens as "A classmate got 14. Your turn." The first run of a day counts; later ones are practice. The home page has a row for it. All in `assets/sprint.js` (about 150 fixed cards and 40 numbered ones whose truth is worked out in code), stored on the device in `stoa:sprint`. Counts: `sprint/start/<courses>`, `sprint/done/<courses>/<right>-of-<answered>`, `share/sprint`. `?day=20270105` deals another day, `?secs=5` shortens the clock (such runs are not kept).

- Search: press `/` (or Ctrl K) on any page, or the Search button in its bar: courses, hub topics, every lab activity and exam problem, Diakrita figures, the tools. `assets/varro.js`, over `assets/search-index.js`.
- The app: `manifest.webmanifest` + `sw.js` make Varro installable (Install button on the home page; iPhone: Share, Add to Home Screen) and save the whole site on the device, KaTeX included, so it works offline. Pages are network-first, files cache-first; a new version replaces the saved copy when it installs.

Plain static files, no build step. House rules: light theme only, as little text as possible.

- The front door (`assets/plan.js` too). The home page asks a new visitor once, "Which courses are you taking?" (`VPLAN.mine`, `#mine`); the answer is the planner's own "not taking it" marks, so Today, the plan and the home list (theirs first, the rest dimmed under "Other courses") all follow it. Each course hub has one button for the next unfinished topic in study order (`VPLAN.start`, `#start`: Start here, then Continue, then the course's review) and "Send to a classmate" (the phone's share sheet, or the link copied). Shared links show a picture: `assets/share/<course>.jpg`, named in each page's `og:image`.

## Tools

- `python3 tools/stoa_shell.py`: adds the shared Varro bar (Varro › course › page) and head tags to the pages listed in it. Run it after copying in a fresh build of Diakrita, Hodos or a lab. Diakrita comes from its `dist/local.html` (the one with the phone viewport), not `dist/index.html`.
- `node tools/site_index.mjs`: rebuilds `assets/search-index.js` and `assets/precache.js` (what search finds, what the offline app saves, and its version). Run it after any change to the site; CI fails when they're stale.
- `node tools/share_cards.mjs`: draws the 1200 × 630 link-preview cards in `assets/share/` from the home page's mark, cameos and course figures. Rerun it when a course is added or renamed, then `python3 tools/stoa_shell.py`.
- `node tools/check.mjs`: every page on a phone, no script errors, no sideways scroll, no broken local links. Runs on every push (`.github/workflows/check.yml`).
- `python3 src/labs/build.py`: builds the generated labs from `src/labs/` (one engine, one style, one file of activities per lab): Sets, Relations and Functions into `math-101/labs/`; Recursion, Structures and 2D arrays into `comp-113/labs/` (these also get `cs.js` and `cs.css`: code listings, the call stack, structs and grids as glass); the PHYS-150 labs into `phys-150/labs/` (these run on `phys-engine.js` with `phys.js` scene pieces and `phys.css`); the MATH-195 labs into `math-195/labs/` (the same engine, plus `calc.js` graph panels). Then it reapplies the shell.
- Sketch it (`src/labs/sketch.js`, in every lab on the PHYS engine): a step that carries `sketch: {x, y, f, checks, over?}` has the learner draw the curve freehand, left to right. It is checked by named features (where it starts, where it crosses zero, straight or not, rings or not; helpers in `SK`), not by pixel distance; two misses show the true curve. First uses, each the last step of a Your turn: the u–t line of a throw off a cliff (PHYS-150 Free fall), f′ drawn under f (MATH-195 The slope, everywhere), the decaying i_L (ECE-100 RL, The switch opens) and the ringing v_C of a step response (ECE-100 RLC).
- `python3 tools/comp113_pointers.py SRC`: rebuilds `comp-113/labs/pointers-lab.html` from the Pointer Plate (`university` repo, `.../comp-113-programming-principles-2/personal_files/midterm/pointer-plate-b-alt.html`): Agora styles, a full page for the Varro bar, personal wording made general. It stops if a sentence it rewords has moved. `node src/labs/test.cjs` taps through every activity of every generated lab (and draws every PHYS-150 scene at 40 moments, looking for NaN) (set `KATEX_DIR` to a local KaTeX `dist/` if cdnjs is blocked).

## Usage counts

`assets/count.js` sends anonymous counts to GoatCounter (no cookies, no IDs, nothing stored on the device): page views,
and lab events as short paths: `open/`, `done/`, `clean/`, `left/<lab>/<activity>/<i>-of-<N>` (where people stop),
`miss/<lab>/<activity>/step-<i>` (wrong first taps), `gap/` and `gap-closed/` (named misunderstandings), `due/shown/` and
`due/open/` (Due today), `pick/<courses>` (the home page's course choice), `start/<course>/<topic>` (a hub's Start button) and `share/<course>`. It hooks what the engines already do, so the labs need no changes; `tools/stoa_shell.py` adds it
to every page it dresses, and the home page, hubs and 404 load it by hand. It is off until `SITE` in the file is set,
on localhost and in automated browsers. Open any page with `#no-count` to stop counting your own device (`#count` undoes it).

## Studying together

`assets/together.js` (loaded in the head of every lab by `tools/stoa_shell.py`) adds two icons to a lab's top bar and a question and a box to its end screen, with no accounts and nothing stored anywhere:

- **Send this step**: a link that opens exactly that step with the same numbers (`#<activity>~s=<seed>&at=<step>`). The earlier steps are answered out of sight, and the friend's own progress is left as it was.
- **Challenge a friend**: after a run, a link with the score (`…&c=<score>.<of>.<misses>&n=<name>`). The friend gets the same questions in the same order, then both scores step by step, and can send theirs back (`…&r=…&m=…&v=1`, shown as a scoreboard).
- **Did it click?**: three buttons on the end screen (Yes, Almost, Lost), one anonymous count, `felt/<lab>/<activity>/<answer>`. It is the site's only measure of how a run felt; `done/` and `clean/` say what was learned. After the tap it shows how many activities this device has finished, and how many clean.
- **Something's wrong here**: one anonymous count, `flag/<lab>/<activity>/step-<i>`, plus an optional note sent as `note/<…>` with the text as its title. Both show up in GoatCounter.

Same numbers on every phone: each run draws from its own seed. `Math.random` is a seeded generator from the moment an activity sets its `#address` until the learner leaves it, so nothing else on a lab page may call `Math.random` while a run is open (`count.js` uses `crypto` for this reason).

## The name

The site was called Stoa until December 2026. Its tools keep their `stoa_` names and the `stoa:` markers and storage keys, so
students' saved progress carries over. The mark and the course cameos (`assets/varro/`) are AI-generated (GPT Image, via
Higgsfield) from Nikolas's own briefs and picks; the study and its job ids are in the `apelles` repo,
`studies/2026-12-13-varro-mark/`. The home frieze is drawn live from that picture in maths characters.
